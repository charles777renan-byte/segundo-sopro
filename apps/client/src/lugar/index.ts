import { Group } from 'three';
import { COLUNA, PREDIOS } from '@segundo-sopro/arte/predios';
import { decodificar, OBJETOS, TERRENOS, type MapaPronto } from '@segundo-sopro/mapas';
import type { SalaNaFoto } from '@segundo-sopro/rede';
import type { Arte } from '../arte/carregar.ts';
import { paredeDe } from '../luz/fontes.ts';
import { paraTela, PIXELS_POR_METRO_X, PIXELS_POR_METRO_Y } from '../projecao.ts';
import { LoteDeSprites } from '../sprites.ts';
import { QUADROS_DO_VENTO } from '../trigal.ts';
import { criarChao } from './chao.ts';
import { pedacoDe, pedacosNaTela, type Peca, type Quadro } from './pecas.ts';
import { sombrear } from './sombras.ts';
import { plantar, type Moita } from './trigo.ts';

const SEGUNDOS_POR_QUADRO_DO_VENTO = 0.24;
const QUADROS_POR_SEGUNDO = 8;
/** O prédio mais alto tem uns 410 pixels acima da base. */
const SOBRA_DOS_OBJETOS = [90, 440] as const;
const SOBRA_DO_TRIGO = [30, 60] as const;
/** Nenhuma vista mostra mais do que isto de uma folha só. */
const MAXIMO_POR_FOLHA = 6000;

/** O que muda no cenário durante o jogo. */
export interface EstadoDoLugar {
  /** Obstáculos que já saíram do caminho: portas e pilares. */
  abertos: readonly number[];
  salas: readonly SalaNaFoto[];
  coletasVazias: ReadonlySet<number>;
}

export interface Lugar {
  grupo: Group;
  atualizar(segundos: number, quadro: Quadro, estado: EstadoDoLugar): void;
  descartar(): void;
}

/** Um mapa grande. Só vai para a placa de vídeo o que está perto da câmera. */
export function criarLugar(mapa: MapaPronto, arte: Arte): Lugar {
  const { largura, fundo, tipos, objetos, obstaculos, coletas, salas = [] } = mapa;
  const casas = decodificar(mapa.chao, largura * fundo);
  const grupo = new Group();
  const chao = criarChao({ largura, fundo, fora: mapa.fora, casas }, sombrear(mapa), arte.terrenos);
  grupo.add(chao.malha);

  const folhaDe = (nome: string) => arte[nome as keyof Arte];
  const contagem = new Map<string, number>();
  for (const [qual] of objetos) {
    const { folha, quadros, predio } = OBJETOS[tipos[qual]!]!;
    contagem.set(folha, (contagem.get(folha) ?? 0) + (predio ? quadros : 1));
  }
  if (coletas.length) contagem.set('coletas', coletas.length);
  const lotes = new Map<string, LoteDeSprites>();
  const loteDe = (nome: string): LoteDeSprites => {
    const pronto = lotes.get(nome) ?? new LoteDeSprites(folhaDe(nome), Math.min(MAXIMO_POR_FOLHA, contagem.get(nome) ?? 1), { abre: true, luz: nome === 'coletas' ? 'coleta' : 'cenario' });
    if (!lotes.has(nome)) grupo.add(pronto.malha);
    lotes.set(nome, pronto);
    return pronto;
  };

  const parados = new Map<string, Peca[]>();
  const guardar = (x: number, z: number, peca: Peca) => {
    const chave = pedacoDe(x, z);
    parados.set(chave, [...(parados.get(chave) ?? []), peca]);
  };
  /** Mexem sozinhos: bandeiras, fogueiras e portais. São poucos, e vão em lotes só deles. */
  const mexem: (Peca & { quadros: number; atraso: number })[] = [];
  /** Mudam conforme o jogo: portas, pilares, o baú, a fonte e as coletas. */
  const mudam: ((estado: EstadoDoLugar) => Peca | undefined)[] = [];

  objetos.forEach(([qual, quadro, x, z], i) => {
    const tipo = tipos[qual]!;
    const { folha, animacao, quadros, mexe, predio } = OBJETOS[tipo]!;
    const inicio = folhaDe(folha).animacoes[animacao]![0]!;
    const tela = paraTela(x, z);
    if (predio) {
      const lote = loteDe(folha);
      const { primeira } = PREDIOS[predio];
      for (let c = 0; c < quadros; c++) {
        const px = primeira + c * COLUNA;
        guardar(x, z, { lote, x: tela.x + px, y: tela.y, quadro: inicio + c, camada: tela.y + frenteDaBase(predio, px + COLUNA / 2), inclina: paredeDe(predio, px + COLUNA / 2).paraZ ? 0.5 : -0.5 });
      }
      return;
    }
    if (mexe) {
      const nome = `${folha} que mexe`;
      if (!lotes.has(nome)) {
        const lote = new LoteDeSprites(folhaDe(folha), objetos.length < 200 ? objetos.length : 200, { abre: true, luz: 'cenario' });
        lotes.set(nome, lote);
        grupo.add(lote.malha);
      }
      mexem.push({ lote: lotes.get(nome)!, ...tela, quadro: inicio, camada: tela.y, quadros, atraso: i * 3 });
      return;
    }
    const peca: Peca = { lote: loteDe(folha), ...tela, quadro: inicio + quadro, camada: tela.y, inclina: inclinacaoDe(tipo) };
    const qualObstaculo = tipo.startsWith('porta') || tipo === 'pilar' ? obstaculos.findIndex(([, a, b]) => Math.abs(a - x) < 0.1 && Math.abs(b - z) < 0.1) : -1;
    if (tipo.startsWith('porta') && qualObstaculo >= 0) {
      mudam.push(({ abertos }) => (abertos.includes(qualObstaculo) ? undefined : peca));
    } else if (tipo === 'pilar' && qualObstaculo >= 0) {
      const quebrado = { ...peca, quadro: folhaDe(folha).animacoes['pilarQuebrado']![0]! };
      mudam.push(({ abertos }) => (abertos.includes(qualObstaculo) ? quebrado : peca));
    } else if (tipo === 'bau' && salas.length) {
      const sala = salas.findIndex((s) => s.tipo === 'escolha');
      mudam.push((estado) => ({ ...peca, quadro: inicio + (estado.salas[sala]?.escolha === 'bau' ? 1 : 0) }));
    } else guardar(x, z, peca);
  });
  coletas.forEach(({ tipo, x, z }, i) => {
    const inicio = arte.coletas.animacoes[tipo]![0]!;
    const tela = paraTela(x, z);
    const peca: Peca = { lote: loteDe('coletas'), ...tela, quadro: inicio, camada: tela.y };
    mudam.push(({ coletasVazias }) => (coletasVazias.has(i) ? { ...peca, quadro: inicio + 1 } : peca));
  });

  // --- O trigo nasce do terreno, também fora do mapa -------------------------------------------------
  const trigal = TERRENOS.indexOf('trigal');
  const temTrigo = mapa.fora === 'trigal' || casas.includes(trigal);
  const ehTrigal = (x: number, z: number): boolean => {
    const [c, l] = [Math.floor(x + largura / 2), Math.floor(z + fundo / 2)];
    return c < 0 || l < 0 || c >= largura || l >= fundo ? mapa.fora === 'trigal' : casas[l * largura + c] === trigal;
  };
  const variacoes = arte.trigo.animacoes['moitas']![1]! / QUADROS_DO_VENTO;
  const plantados = new Map<string, Moita[]>();
  const trigo = temTrigo ? new LoteDeSprites(arte.trigo, MAXIMO_POR_FOLHA, { luz: 'cenario' }) : undefined;
  if (trigo) grupo.add(trigo.malha);

  let relogio = 0;
  let desenhado = '';
  let vento = '';

  function desenharParados(quadro: Quadro, estado: EstadoDoLugar): void {
    const visiveis = pedacosNaTela(quadro, ...SOBRA_DOS_OBJETOS);
    const chave = `${visiveis.map(({ coluna, linha }) => `${coluna} ${linha}`).join()}|${estado.abertos.join()}|${[...estado.coletasVazias].join()}|${estado.salas.map(({ escolha }) => escolha ?? '').join()}`;
    if (chave === desenhado) return;
    desenhado = chave;
    for (const [nome, lote] of lotes) if (!nome.endsWith('mexe')) lote.limpar();
    const por = ({ lote, x, y, quadro: q, camada, inclina }: Peca) => lote.por(x, y, q, camada, 0, 0, inclina);
    for (const { coluna, linha } of visiveis) parados.get(`${coluna} ${linha}`)?.forEach(por);
    for (const mudar of mudam) {
      const peca = mudar(estado);
      if (peca) por(peca);
    }
    for (const [nome, lote] of lotes) if (!nome.endsWith('mexe')) lote.enviar();
  }

  function ventar(quadro: Quadro): void {
    if (!trigo) return;
    const agora = Math.floor(relogio / SEGUNDOS_POR_QUADRO_DO_VENTO);
    const visiveis = pedacosNaTela(quadro, ...SOBRA_DO_TRIGO);
    const chave = `${agora}|${visiveis.map(({ coluna, linha }) => `${coluna} ${linha}`).join()}`;
    if (chave === vento) return;
    vento = chave;
    trigo.limpar();
    for (const { coluna, linha } of visiveis) {
      const qual = `${coluna} ${linha}`;
      let moitas = plantados.get(qual);
      if (!moitas) plantados.set(qual, (moitas = plantar(coluna, linha, variacoes, ehTrigal)));
      for (const { x, z, variacao, onda } of moitas) {
        const tela = paraTela(x, z);
        trigo.por(tela.x, tela.y, variacao * QUADROS_DO_VENTO + ((agora + onda) % QUADROS_DO_VENTO));
      }
    }
    trigo.enviar();
  }

  return {
    grupo,
    atualizar(segundos, quadro, estado) {
      relogio += segundos;
      chao.atualizar(segundos);
      desenharParados(quadro, estado);
      ventar(quadro);
      const usados = new Set(mexem.map(({ lote }) => lote));
      for (const lote of usados) lote.limpar();
      for (const { lote, x, y, quadro: q, camada, quadros, atraso } of mexem) {
        if (x < quadro.x - 120 || x > quadro.x + quadro.largura + 120 || y < quadro.y - 60 || y > quadro.y + quadro.altura + 200) continue;
        lote.por(x, y, q + ((Math.floor(relogio * QUADROS_POR_SEGUNDO) + atraso) % quadros), camada);
      }
      for (const lote of usados) lote.enviar();
    },
    descartar() {
      chao.descartar();
      for (const lote of [...lotes.values(), ...(trigo ? [trigo] : [])]) lote.descartar();
      grupo.removeFromParent();
    },
  };
}

/** Muros, cercas e paredes correm ao longo de um eixo do mapa, e o nome diz qual. */
const inclinacaoDe = (tipo: string): number => (/^(muralha|cerca|muro|parede|porta)X$/.test(tipo) ? 0.5 : /^(muralha|cerca|muro|parede|porta)Z$/.test(tipo) ? -0.5 : 0);

/** Pixels, abaixo do centro, da beirada da frente da base na altura desta coluna. É o que decide quem cobre quem. */
export function frenteDaBase(predio: keyof typeof PREDIOS, px: number): number {
  const { largura, fundo } = PREDIOS[predio];
  const [a, b] = [largura / 2, fundo / 2];
  const lado = Math.max(-a - b, Math.min(a + b, px / PIXELS_POR_METRO_X));
  // De um lado do canto da frente fica a face de z maior; do outro, a de x maior
  const [x, z] = lado <= a - b ? [lado + b, b] : [a, a - lado];
  return (x + z) * PIXELS_POR_METRO_Y;
}
