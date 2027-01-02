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
  /** Quantas cores diferentes há no bando. */
  variantes: number;
  /** Quadro de quem caiu há tantos segundos. */
  caido(tempo: number): number;
  /** Qual quadro mostrar para o que ele está fazendo, depois de andar tantos metros. */
  coluna(inimigo: InimigoNaFoto, relogio: number, andou: number): number;
}

interface Caido {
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
  let vistos: { tipo: TipoDeInimigo; x: number; z: number; variante: number }[] = [];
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

  function por(
    aparencia: Aparencia,
    { x, z, linha, variante }: Pick<Caido, 'x' | 'z' | 'linha' | 'variante'>,
    coluna: number,
    clarao: number,
    altura = 0,
  ) {
    const tela = paraTela(x, z);
    const subida = altura * PIXELS_POR_METRO_DE_ALTURA;
    aparencia.lote.por(tela.x, tela.y - subida, linha * aparencia.colunas + coluna, tela.y, clarao, variante);
    aparencia.sombra.por(tela.x, tela.y, 0, CAMADA_DAS_SOMBRAS);
    return tela;
  }

  return {
    grupo,
    ouvir(evento) {
      if (evento.tipo !== 'abate') return;
      const { inimigo: tipo, x, z, dirX, dirZ, olharX, olharZ } = evento;
      const linha = linhaDaDirecao(olharX, olharZ, DIRECOES);
      const empurrao = 5 / FICHAS[tipo].peso;
      const variante = varianteDeQuemCaiu(tipo, x, z);
      caidos.push({ tipo, x, z, velX: dirX * empurrao, velZ: dirZ * empurrao, linha, variante, tempo: 0 });
    },
    limpar: () => (caidos = []),
    atualizar(vista, fracao, segundos, marcas) {
      relogio += segundos;
      for (const lote of lotes) lote.limpar();
      vistos = [];

      for (const inimigo of vista.inimigos) {
        const aparencia = aparencias[inimigo.tipo];
        const x = inimigo.xAnterior + (inimigo.x - inimigo.xAnterior) * fracao;
        const z = inimigo.zAnterior + (inimigo.z - inimigo.zAnterior) * fracao;
        const { andou, linha = 0 } = passadas.seguir(inimigo, x, z, DIRECOES, segundos);
        const variante = inimigo.id % aparencia.variantes;
        vistos.push({ tipo: inimigo.tipo, x, z, variante });
        const clarao = inimigo.clarao > 0 ? FORCA_DO_CLARAO : 0;
        const tela = por(aparencia, { x, z, linha, variante }, aparencia.coluna(inimigo, relogio, andou), clarao);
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

      for (const caido of caidos) {
        caido.tempo += segundos;
        const freio = Math.exp(-5 * segundos);
        caido.x += caido.velX * segundos;
        caido.z += caido.velZ * segundos;
        caido.velX *= freio;
        caido.velZ *= freio;
        if (caido.tempo > COMECO_DO_PISCAR && Math.floor(caido.tempo * 24) % 2) continue;
        // Um pulinho no ar antes de cair
        const altura = Math.max(0, Math.sin(Math.min(1, caido.tempo / 0.25) * Math.PI)) * 0.5;
        const aparencia = aparencias[caido.tipo];
        por(aparencia, caido, aparencia.caido(caido.tempo), caido.tempo < 0.06 ? FORCA_DO_CLARAO : 0, altura);
      }
      caidos = caidos.filter((c) => c.tempo < DURACAO_DA_QUEDA);

      for (const lote of lotes) lote.enviar();
    },
  };
}
