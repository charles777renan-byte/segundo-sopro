import { ARENA_DE_HALMERE, CONJUNTOS, type Equipamento } from '@segundo-sopro/sim';
import { areaDoChao, desenharChao } from './cenario/chao.ts';
import { AREA_DA_FATIA, desenharFatia, fatiasDe } from './cenario/fatias.ts';
import {
  AREA_DO_FENO,
  AREA_DOS_ENFEITES,
  desenharArvore,
  desenharFeno,
  desenharPoste,
} from './cenario/objetos.ts';
import { AREA_DO_TRIGO, desenharTrigo, QUADROS_DO_VENTO, VARIACOES_DE_TRIGO } from './cenario/plantas.ts';
import { desenhar, type Area } from './desenhar.ts';
import { COM_ARCO } from './heroi/comArco.ts';
import { COM_CAJADO } from './heroi/comCajado.ts';
import { COM_ESPADA } from './heroi/comEspada.ts';
import type { Movimentos } from './heroi/poses.ts';
import { vestir } from './heroi/roupa.ts';
import { DESERTOR, desertor, TROCAS_DE_FARDA } from './desertor.ts';
import { ANIMACOES_DO_ESPANTALHO, espantalho, TROCAS_DE_CASACO, type AnimacaoDoEspantalho } from './espantalho.ts';
import { ANIMACOES_DO_RATO, rato, TROCAS_DE_PELO, type AnimacaoDoRato } from './rato.ts';

export const DIRECOES = 8;

/** Uma imagem com todos os quadros de um personagem ou de uma parte do cenário. */
export interface Folha {
  /** Espaço de sobra para desenhar; o que não for usado em nenhum quadro é cortado no fim. */
  area: Area;
  /** Quantos quadros cada movimento tem em uma direção. */
  animacoes: Readonly<Record<string, number>>;
  /** Oito nos personagens. O cenário tem uma só. */
  direcoes: number;
  /** Ocupa a área toda, até a beirada. */
  inteira?: boolean;
  /** Cores da área toda, linha por linha; -1 é vazio. */
  desenhar(animacao: string, quadro: number, giro: number): Int32Array;
  /** Outras versões do mesmo desenho, trocando cores: de uma cor para outra. */
  variacoes?: readonly ReadonlyMap<number, number>[];
}

const HEROI: Area = { largura: 160, altura: 130, ancoraX: 80, ancoraY: 92 };
const RATO: Area = { largura: 120, altura: 96, ancoraX: 60, ancoraY: 60 };

const ESPANTALHO: Area = { largura: 220, altura: 200, ancoraX: 110, ancoraY: 128 };

const MUROS = fatiasDe(ARENA_DE_HALMERE, 'parede');
const CERCAS = fatiasDe(ARENA_DE_HALMERE, 'cerca');

const quantosEm = (movimentos: Movimentos): Folha['animacoes'] =>
  Object.fromEntries(Object.entries(movimentos).map(([nome, { quadros }]) => [nome, quadros]));

function folhaDoHeroi(equipamento: Equipamento, movimentos: Movimentos): Folha {
  return {
    area: HEROI,
    animacoes: quantosEm(movimentos),
    direcoes: DIRECOES,
    desenhar: (nome, quadro, giro) => desenhar(vestir(equipamento, movimentos[nome]!.pose(quadro)), giro, HEROI).cores,
  };
}

export const FOLHAS: Readonly<Record<string, Folha>> = {
  guardiao: folhaDoHeroi(CONJUNTOS[0], COM_ESPADA),
  cacador: folhaDoHeroi(CONJUNTOS[1], COM_ARCO),
  arcanista: folhaDoHeroi(CONJUNTOS[2], COM_CAJADO),
  rato: {
    area: RATO,
    animacoes: ANIMACOES_DO_RATO,
    direcoes: DIRECOES,
    desenhar: (animacao, quadro, giro) => desenhar(rato(animacao as AnimacaoDoRato, quadro), giro, RATO).cores,
    variacoes: TROCAS_DE_PELO,
  },
  espantalho: {
    area: ESPANTALHO,
    animacoes: ANIMACOES_DO_ESPANTALHO,
    direcoes: DIRECOES,
    desenhar: (nome, quadro, giro) =>
      desenhar(espantalho(nome as AnimacaoDoEspantalho, quadro), giro, ESPANTALHO).cores,
    variacoes: TROCAS_DE_CASACO,
  },
  desertor: {
    area: HEROI,
    animacoes: quantosEm(DESERTOR),
    direcoes: DIRECOES,
    desenhar: (nome, quadro, giro) =>
      desenhar(desertor(DESERTOR[nome as keyof typeof DESERTOR].pose(quadro)), giro, HEROI).cores,
    variacoes: TROCAS_DE_FARDA,
  },
  chao: {
    area: areaDoChao(ARENA_DE_HALMERE),
    animacoes: { chao: 1 },
    direcoes: 1,
    inteira: true,
    desenhar: () => desenharChao(ARENA_DE_HALMERE),
  },
  muros: {
    area: AREA_DA_FATIA,
    animacoes: { fatias: MUROS.length },
    direcoes: 1,
    desenhar: (_, i) => desenharFatia(MUROS[i]!).cores,
  },
  cercas: {
    area: AREA_DA_FATIA,
    animacoes: { fatias: CERCAS.length },
    direcoes: 1,
    desenhar: (_, i) => desenharFatia(CERCAS[i]!).cores,
  },
  feno: {
    area: AREA_DO_FENO,
    animacoes: { fardos: 4 },
    direcoes: 1,
    desenhar: (_, i) => desenharFeno(i).cores,
  },
  trigo: {
    area: AREA_DO_TRIGO,
    // Os quadros do vento de uma moita ficam juntos
    animacoes: { moitas: VARIACOES_DE_TRIGO * QUADROS_DO_VENTO },
    direcoes: 1,
    desenhar: (_, i) => desenharTrigo(Math.floor(i / QUADROS_DO_VENTO), i % QUADROS_DO_VENTO),
  },
  enfeites: {
    area: AREA_DOS_ENFEITES,
    animacoes: { arvores: 3, poste: 1 },
    direcoes: 1,
    desenhar: (nome, i) => (nome === 'poste' ? desenharPoste() : desenharArvore(i)).cores,
  },
};
