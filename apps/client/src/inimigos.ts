import { Group } from 'three';
import { CANTO, DURACAO_DA_PROVOCACAO, DURACAO_DO_TOQUE, FICHAS, type Evento, type TipoDeInimigo } from '@segundo-sopro/sim';
import type { InimigoNaFoto } from '@segundo-sopro/rede';
import { desenharBarras, QUADROS_DA_BARRA } from './arte/barra.ts';
import type { Arte, FolhaAnimada } from './arte/carregar.ts';
import { cor } from './arte/cores.ts';
import { desenharEstados, ESTADOS } from './arte/efeitos.ts';
import { quadroDe } from './arte/folha.ts';
import { desenharSombra } from './arte/sombra.ts';
import { linhaDaDirecao } from './direcao.ts';
import type { Marcas } from './marcas.ts';
import { Passadas } from './passadas.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from './projecao.ts';
import { caidoDe, colunaDaRezadeira, colunaDoCapitao, colunaDoCarrasco, colunaDoChoro, colunaDoLobo, colunaDoSussurro } from './quadrosDeInimigos.ts';
import { colunaDoDesertor, colunaDoEspantalho, colunaDoRato, DIRECOES, quadroDoCaido } from './quadros.ts';
import type { Vista } from './rede/vista.ts';
import { CAMADA_DAS_SOMBRAS, CAMADA_DOS_NUMEROS, LoteDeSprites } from './sprites.ts';

/** Vivos e caídos juntos. */
const CAPACIDADE = 500;
const POUCOS = 20;
const DURACAO_DA_QUEDA = 0.7;
/** O sinal de provocado aparece só no começo, para não cobrir a luta. */
const TEMPO_DO_SINAL = 0.8;
/** Quanto o inimigo clareia ao levar um golpe. */
const FORCA_DO_CLARAO = 0.6;
/** Perto do fim, o caído pisca antes de sumir. */
const COMECO_DO_PISCAR = 0.4;
const OURO = cor('#ffc23d');
/** Em volta dos pés de um elite. Não é cor de aviso nem de Sopro. */
const REALEZA = cor('#c79bff');
/** Uma ajuda por vir: o canto que levanta mortos e a trompa que chama reforço. */
const CHAMADO = cor('#e8d9ff');

interface Aparencia {
  /** Em metros: onde ficam a barra de vida e os sinais. */
  altura: number;
  lote: LoteDeSprites;
  sombra: LoteDeSprites;
  colunas: number;
  /** Os mesmos desenhos em uma cor só. Nascem no primeiro golpe que precisar. */
  vultos: Record<Vulto, LoteDeSprites> | undefined;
  /** Quantas cores diferentes há no bando. */
  variantes: number;
  /** Quadro de quem caiu há tantos segundos. */
  caido(tempo: number): number;
  /** Qual quadro mostrar para o que ele está fazendo, depois de andar tantos metros. */
  coluna(inimigo: InimigoNaFoto, relogio: number, andou: number): number;
}

/** O que um poder faz com o corpo de quem apanhou. É só desenho: onde cada um está quem diz são as regras. */
export interface GolpeNoCorpo {
  /** Segundos parado no lugar, enquanto as regras continuam. */
  para?: number;
  treme?: number;
  /** Metros por segundo para cima. */
  sobe?: number;
  /** Vira silhueta por um instante. */
  vulto?: Vulto;
  tempoDoVulto?: number;
  /** Quantas vezes mais longe voa quem cai com ele. */
  empurra?: number;
}
export type Vulto = 'tinta' | 'papel';
const CORES_DO_VULTO: Record<Vulto, string> = { tinta: '#140c1c', papel: '#fffaec' };
/** O servidor conta o golpe e a queda no mesmo instante, mas em qualquer ordem. */
const MESMO_INSTANTE = 0.09;
const QUEDA_LIVRE = 24;

interface Corpo {
  para: number;
  treme: number;
  alto: number;
  velAlto: number;
  vulto: Vulto | undefined;
  resta: number;
  /** Onde ele parou, se estiver parado, e quanto falta para voltar ao lugar certo. */
  foraX: number;
  foraZ: number;
  parouEm?: { x: number; z: number } | undefined;
}

interface Caido {
  alto: number;
  velAlto: number;
  vulto: Vulto | undefined;
  tipo: TipoDeInimigo;
  x: number;
  z: number;
  velX: number;
  velZ: number;
  linha: number;
  variante: number;
  tempo: number;
}

export interface DesenhoDosInimigos {
  grupo: Group;
  ouvir(evento: Evento): void;
  limpar(): void;
  /** Um poder acertou quem está neste círculo. */
  bater(x: number, z: number, raio: number, golpe: GolpeNoCorpo): void;
  /** Todos viram silhueta, enquanto a tela inteira é tinta. */
  silhuetas: Vulto | undefined;
  atualizar(vista: Pick<Vista, 'inimigos'>, fracao: number, segundos: number, marcas: Marcas): void;
}

export function criarInimigos(arte: Pick<
  Arte,
  'rato' | 'espantalho' | 'desertor' | 'labaredas' | 'rezadeira' | 'lobo' | 'capitao' | 'sussurro' | 'choro' | 'carrasco'
>): DesenhoDosInimigos {
  const aparencia = (
    folha: FolhaAnimada,
    raioDaSombra: number,
    resto: Pick<Aparencia, 'altura' | 'caido' | 'coluna'>,
    capacidade = CAPACIDADE,
  ): Aparencia => ({
    ...resto,
    lote: new LoteDeSprites(folha, capacidade),
    sombra: new LoteDeSprites(desenharSombra(raioDaSombra), capacidade, { transparente: true }),
    colunas: folha.porDirecao,
    variantes: folha.paletas.length,
    vultos: undefined,
  });
  const aparencias: Record<TipoDeInimigo, Aparencia> = {
    rato: aparencia(arte.rato, 16, { altura: 1.1, caido: quadroDoCaido('rato'), coluna: colunaDoRato }),
    espantalho: aparencia(arte.espantalho, 24, {
      altura: 2.75,
      caido: quadroDoCaido('espantalho'),
      coluna: colunaDoEspantalho,
    }),
    arqueiro: aparencia(arte.desertor, 16, {
      altura: 1.95,
      caido: quadroDoCaido('desertor'),
      coluna: colunaDoDesertor,
    }),
    rezadeira: aparencia(arte.rezadeira, 16, { altura: 2.25, caido: caidoDe('rezadeira'), coluna: colunaDaRezadeira }),
    lobo: aparencia(arte.lobo, 20, { altura: 1.7, caido: caidoDe('lobo'), coluna: colunaDoLobo }),
    capitao: aparencia(arte.capitao, 24, { altura: 2.7, caido: caidoDe('capitao'), coluna: colunaDoCapitao }, POUCOS),
    sussurro: aparencia(arte.sussurro, 9, { altura: 1.75, caido: caidoDe('sussurro'), coluna: colunaDoSussurro }),
    choro: aparencia(arte.choro, 13, { altura: 2, caido: caidoDe('choro'), coluna: colunaDoChoro }),
    carrasco: aparencia(arte.carrasco, 40, { altura: 4.3, caido: caidoDe('carrasco'), coluna: colunaDoCarrasco }, POUCOS),
  };
  const chamas = new LoteDeSprites(arte.labaredas, CAPACIDADE);
  const estados = new LoteDeSprites(desenharEstados(), CAPACIDADE, { porCima: 5 });
  const barras = new LoteDeSprites(desenharBarras(), CAPACIDADE, { porCima: 5 });
  const lotes = [...Object.values(aparencias).flatMap((a) => [a.lote, a.sombra]), chamas, estados, barras];
  const grupo = new Group();
  grupo.add(...lotes.map((l) => l.malha));

  let caidos: Caido[] = [];
  /** Onde cada um foi desenhado por último: o aviso de que alguém caiu não diz a cor dele. */
  let vistos: { id: number; tipo: TipoDeInimigo; x: number; z: number; variante: number; preparando: boolean }[] = [];
  const corpos = new Map<number, Corpo>();
  let golpes: { x: number; z: number; raio: number; golpe: GolpeNoCorpo; tempo: number }[] = [];
  let silhuetas: Vulto | undefined;
  let relogio = 0;
  const passadas = new Passadas();

  function varianteDeQuemCaiu(tipo: TipoDeInimigo, x: number, z: number): number {
    let [perto, variante] = [Infinity, 0];
    for (const visto of vistos) {
      const distancia = Math.hypot(visto.x - x, visto.z - z);
      if (visto.tipo === tipo && distancia < perto) [perto, variante] = [distancia, visto.variante];
    }
    return variante;
  }

  /** Parado no golpe, o que as regras já o moveram fica guardado, e é devolvido depois. */
  function mexerNoCorpo(c: Corpo, x: number, z: number, segundos: number): [number, number] {
    if (c.para > 0) {
      if (!c.parouEm) c.parouEm = { x: x + c.foraX, z: z + c.foraZ };
      c.para -= segundos;
      [c.foraX, c.foraZ] = [c.parouEm.x - x, c.parouEm.z - z];
    } else {
      c.parouEm = undefined;
      const volta = Math.exp(-13 * segundos);
      c.foraX *= volta;
      c.foraZ *= volta;
      c.velAlto -= QUEDA_LIVRE * segundos;
      c.alto = Math.max(0, c.alto + c.velAlto * segundos);
      if (c.alto <= 0) c.velAlto = 0;
    }
    c.treme = Math.max(0, c.treme - segundos * 26);
    c.resta -= segundos;
    if (c.resta <= 0) c.vulto = undefined;
    return [x + c.foraX, z + c.foraZ];
  }

  function por(
    aparencia: Aparencia,
    { x, z, linha, variante }: Pick<Caido, 'x' | 'z' | 'linha' | 'variante'>,
    coluna: number,
    clarao: number,
    altura = 0,
    vulto?: Vulto,
    treme = 0,
  ) {
    const tela = paraTela(x, z);
    if (treme > 0.5) tela.x += Math.round((Math.random() - 0.5) * 2 * treme);
    const subida = altura * PIXELS_POR_METRO_DE_ALTURA;
    aparencia.lote.por(tela.x, tela.y - subida, linha * aparencia.colunas + coluna, tela.y, clarao, variante);
    if (vulto) vultosDe(aparencia)[vulto].por(tela.x, tela.y - subida, linha * aparencia.colunas + coluna, tela.y + 0.1, 1);
    aparencia.sombra.por(tela.x, tela.y, 0, CAMADA_DAS_SOMBRAS);
    return tela;
  }

  function vultosDe(aparencia: Aparencia): Record<Vulto, LoteDeSprites> {
    if (aparencia.vultos) return aparencia.vultos;
    const criar = (cor: string) => {
      const lote = aparencia.lote.criarVultos(cor, CAPACIDADE);
      lote.malha.renderOrder = 7;
      grupo.add(lote.malha);
      lotes.push(lote);
      lote.limpar();
      return lote;
    };
    return (aparencia.vultos = { tinta: criar(CORES_DO_VULTO.tinta), papel: criar(CORES_DO_VULTO.papel) });
  }

  /** Quem cai com o golpe voa em tinta. Os pesados mal saem do chão. */
  function derrubarCom(caido: Caido, { sobe = 0, empurra = 1, vulto }: GolpeNoCorpo): void {
    const leve = 1 / Math.sqrt(FICHAS[caido.tipo].peso);
    caido.velAlto = Math.max(caido.velAlto, sobe * 1.35 * leve);
    caido.velX *= empurra;
    caido.velZ *= empurra;
    if (vulto) caido.vulto = 'tinta';
  }

  return {
    grupo,
    get silhuetas() {
      return silhuetas;
    },
    set silhuetas(qual) {
      silhuetas = qual;
    },
    bater(x, z, raio, golpe) {
      golpes.push({ x, z, raio, golpe, tempo: 0 });
      const { para = 0, treme = 0, sobe = 0, vulto, tempoDoVulto = 0.08 } = golpe;
      for (const v of vistos) {
        if (Math.hypot(v.x - x, v.z - z) > raio) continue;
        const c: Corpo = corpos.get(v.id) ?? { para: 0, treme: 0, alto: 0, velAlto: 0, vulto: undefined, resta: 0, foraX: 0, foraZ: 0 };
        corpos.set(v.id, c);
        const leve = FICHAS[v.tipo].peso < 3;
        // Quem prepara um golpe não para: o corpo dele também é aviso
        if (leve && !v.preparando) c.para = Math.max(c.para, para);
        c.treme = Math.max(c.treme, leve ? treme : treme * 0.5);
        if (leve) c.velAlto = Math.max(c.velAlto, sobe);
        if (vulto) [c.vulto, c.resta] = [vulto, tempoDoVulto];
      }
      for (const caido of caidos) if (caido.tempo < MESMO_INSTANTE && !caido.vulto && Math.hypot(caido.x - x, caido.z - z) < raio + 0.5) derrubarCom(caido, golpe);
    },
    ouvir(evento) {
      if (evento.tipo !== 'abate') return;
      const { inimigo: tipo, x, z, dirX, dirZ, olharX, olharZ } = evento;
      const linha = linhaDaDirecao(olharX, olharZ, DIRECOES);
      const empurrao = 5 / FICHAS[tipo].peso;
      const variante = varianteDeQuemCaiu(tipo, x, z);
      const caido: Caido = { tipo, x, z, velX: dirX * empurrao, velZ: dirZ * empurrao, linha, variante, tempo: 0, alto: 0, velAlto: 0, vulto: undefined };
      const com = golpes.findLast((g) => Math.hypot(g.x - x, g.z - z) < g.raio + 0.5);
      if (com) derrubarCom(caido, com.golpe);
      caidos.push(caido);
    },
    limpar() {
      caidos = [];
      golpes = [];
      corpos.clear();
      silhuetas = undefined;
    },
    atualizar(vista, fracao, segundos, marcas) {
      relogio += segundos;
      for (const lote of lotes) lote.limpar();
      vistos = [];
      for (const g of golpes) g.tempo += segundos;
      golpes = golpes.filter((g) => g.tempo < MESMO_INSTANTE);

      for (const inimigo of vista.inimigos) {
        const aparencia = aparencias[inimigo.tipo];
        let x = inimigo.xAnterior + (inimigo.x - inimigo.xAnterior) * fracao;
        let z = inimigo.zAnterior + (inimigo.z - inimigo.zAnterior) * fracao;
        const { andou, linha = 0 } = passadas.seguir(inimigo, x, z, DIRECOES, segundos);
        const variante = inimigo.id % aparencia.variantes;
        const corpo = corpos.get(inimigo.id);
        if (corpo) {
          [x, z] = mexerNoCorpo(corpo, x, z, segundos);
          if (corpo.para <= 0 && corpo.alto <= 0 && corpo.treme <= 0 && !corpo.vulto && Math.abs(corpo.foraX) + Math.abs(corpo.foraZ) < 0.02) corpos.delete(inimigo.id);
        }
        vistos.push({ id: inimigo.id, tipo: inimigo.tipo, x, z, variante, preparando: inimigo.estado === 'preparando' });
        const clarao = inimigo.clarao > 0 ? FORCA_DO_CLARAO : 0;
        const tela = por(aparencia, { x, z, linha, variante }, aparencia.coluna(inimigo, relogio, andou), corpo?.vulto ? 0 : clarao, corpo?.alto, silhuetas ?? corpo?.vulto, corpo?.treme);
        if (inimigo.queimando > 0) {
          chamas.por(tela.x, tela.y + 1, quadroDe(arte.labaredas, 'baixa', relogio * 15 + inimigo.id), tela.y + 0.5);
        }
        const topo = tela.y - aparencia.altura * PIXELS_POR_METRO_DE_ALTURA;
        if (inimigo.marcado > 0) {
          marcas.anel(x, z, inimigo.raio + 0.35, 0.07, 0.95, OURO);
          estados.por(tela.x, topo - 9 + Math.sin(relogio * 6) * 2, ESTADOS.marcado, CAMADA_DOS_NUMEROS - 1);
        } else if (inimigo.provocado > DURACAO_DA_PROVOCACAO - TEMPO_DO_SINAL) {
          estados.por(tela.x, topo - 8, ESTADOS.provocado, CAMADA_DOS_NUMEROS - 2);
        } else if (inimigo.preso > 0 || inimigo.abalado > 0) {
          // Preso diz mais do que Abalado: é o que muda para onde ir
          estados.por(tela.x, topo - 8, inimigo.preso > 0 ? ESTADOS.preso : ESTADOS.abalado, CAMADA_DOS_NUMEROS - 2);
        }
        const { elite, estado, vidaMaxima, tipo } = inimigo;
        if (elite) marcas.anel(x, z, inimigo.raio + 0.55, 0.06, 0.85, REALEZA);
        if (estado === 'cantando' || estado === 'tocando') {
          const quanto = (inimigo.tempo / (estado === 'cantando' ? CANTO : DURACAO_DO_TOQUE)) % 1;
          marcas.anel(x, z, 0.8 + 2.4 * quanto, 0.09, 1 - quanto * 0.6, CHAMADO);
        }
        // O chefe tem a barra dele no alto da tela
        const comBarra = elite || tipo === 'espantalho' || tipo === 'capitao';
        if (!comBarra || inimigo.vida >= vidaMaxima) continue;
        const cheio = Math.ceil((inimigo.vida / vidaMaxima) * (QUADROS_DA_BARRA - 1));
        barras.por(tela.x, topo, cheio, CAMADA_DOS_NUMEROS - 1);
      }

      passadas.esquecerQuemSaiu(vista.inimigos.length);
      if (corpos.size > vista.inimigos.length + 60) for (const id of corpos.keys()) if (!vistos.some((v) => v.id === id)) corpos.delete(id);

      for (const caido of caidos) {
        caido.tempo += segundos;
        const freio = Math.exp(-5 * segundos);
        caido.x += caido.velX * segundos;
        caido.z += caido.velZ * segundos;
        caido.velX *= freio;
        caido.velZ *= freio;
        if (caido.tempo > COMECO_DO_PISCAR && Math.floor(caido.tempo * 24) % 2) continue;
        // Um pulinho no ar antes de cair
        const pulo = Math.max(0, Math.sin(Math.min(1, caido.tempo / 0.25) * Math.PI)) * 0.5;
        if (caido.velAlto > 0 || caido.alto > 0) {
          caido.alto = Math.max(0, caido.alto + caido.velAlto * segundos);
          caido.velAlto = caido.alto > 0 ? caido.velAlto - QUEDA_LIVRE * segundos : 0;
        }
        const altura = Math.max(pulo, caido.alto);
        const aparencia = aparencias[caido.tipo];
        por(aparencia, caido, aparencia.caido(caido.tempo), caido.tempo < 0.06 && !caido.vulto ? FORCA_DO_CLARAO : 0, altura, silhuetas ?? caido.vulto);
      }
      caidos = caidos.filter((c) => c.tempo < DURACAO_DA_QUEDA);

      for (const lote of lotes) lote.enviar();
    },
  };
}
