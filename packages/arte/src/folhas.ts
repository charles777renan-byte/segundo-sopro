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
import {
  AREA_DA_BARREIRA,
  AREA_DO_ESCUDO,
  desenharBarreira,
  DIRECOES_DO_ESCUDO,
  escudo,
  QUADROS_DA_BARREIRA,
} from './efeitos/auras.ts';
import {
  AREA_DA_CHUVA,
  AREA_DA_FLECHA,
  desenharChuva,
  desenharFlecha,
  DIRECOES_DA_FLECHA,
  type FLECHAS,
} from './efeitos/flechas.ts';
import {
  AREA_DA_BOLA,
  AREA_DA_EXPLOSAO,
  AREA_DA_LABAREDA,
  desenharBola,
  desenharExplosao,
  desenharLabareda,
  DIRECOES_DA_BOLA,
  QUADROS_DA_BOLA,
  QUADROS_DA_EXPLOSAO,
  QUADROS_DA_LABAREDA,
  type TipoDeBola,
  type TipoDeLabareda,
} from './efeitos/fogo.ts';
import { FOLHAS_DE_CENARIO } from './folhasNovas/cenario.ts';
import { FOLHAS_DE_INIMIGOS } from './folhasNovas/inimigos.ts';
import { FOLHAS_DE_MORADORES } from './folhasNovas/moradores.ts';
import { FOLHAS_DE_PODERES } from './folhasNovas/poderes.ts';
import { AREA_DO_ICONE, desenharIcone, ICONES, type Icone } from './icones.ts';
import { desenharCoruja, type Ponta } from './interface/coruja.ts';
import {
  desenharAlgarismo,
  desenharTecla,
  NOMES_DAS_TECLAS,
  NOMES_DOS_ALGARISMOS,
  NUMEROS_DOURADOS,
} from './interface/letras.ts';
import { ALGARISMO, ARO, BOTAO, CORUJA, PLACA, QUADRO, RETRATO, TECLA } from './interface/medidas.ts';
import { desenharAro, desenharMoldura, desenharPlaca, desenharQuadro, type Metal } from './interface/pedra.ts';
import { desenharRetrato, RETRATADOS } from './interface/retratos.ts';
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

/** Peças da interface: um quadro para cada nome, no tamanho exato. */
function pecas<Nome extends string>(
  { largura, altura }: { largura: number; altura: number },
  nomes: readonly Nome[],
  desenharPeca: (nome: Nome) => Int32Array,
): Folha {
  return {
    area: { largura, altura, ancoraX: 0, ancoraY: 0 },
    animacoes: Object.fromEntries(nomes.map((nome) => [nome, 1])),
    direcoes: 1,
    inteira: true,
    desenhar: (nome) => desenharPeca(nome as Nome),
  };
}
const quadrada = (lado: number) => ({ largura: lado, altura: lado });

export const FOLHAS: Readonly<Record<string, Folha>> = {
  ...FOLHAS_DE_INIMIGOS,
  ...FOLHAS_DE_CENARIO,
  ...FOLHAS_DE_MORADORES,
  ...FOLHAS_DE_PODERES,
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
  flechas: {
    area: AREA_DA_FLECHA,
    animacoes: { inimiga: 1, jogador: 1, dividida: 1 },
    direcoes: DIRECOES_DA_FLECHA,
    desenhar: (nome, _, giro) => desenharFlecha(nome as keyof typeof FLECHAS, giro),
  },
  chuva: {
    area: AREA_DA_CHUVA,
    animacoes: { caindo: 1, fincada: 3 },
    direcoes: 1,
    desenhar: (nome, i) => desenharChuva(nome === 'fincada' ? i : undefined),
  },
  labaredas: {
    area: AREA_DA_LABAREDA,
    animacoes: { alta: QUADROS_DA_LABAREDA, baixa: QUADROS_DA_LABAREDA },
    direcoes: 1,
    desenhar: (nome, i) => desenharLabareda(nome as TipoDeLabareda, i),
  },
  bolasDeFogo: {
    area: AREA_DA_BOLA,
    animacoes: { brasa: QUADROS_DA_BOLA, esfera: QUADROS_DA_BOLA },
    direcoes: DIRECOES_DA_BOLA,
    desenhar: (nome, i, giro) => desenharBola(nome as TipoDeBola, i, giro),
  },
  explosao: {
    area: AREA_DA_EXPLOSAO,
    animacoes: { explosao: QUADROS_DA_EXPLOSAO },
    direcoes: 1,
    desenhar: (_, i) => desenharExplosao(i),
  },
  escudos: {
    area: AREA_DO_ESCUDO,
    animacoes: { escudo: 1 },
    direcoes: DIRECOES_DO_ESCUDO,
    desenhar: (_nome, _i, giro) => desenhar(escudo(), giro, AREA_DO_ESCUDO).cores,
  },
  barreira: {
    area: AREA_DA_BARREIRA,
    animacoes: { barreira: QUADROS_DA_BARREIRA },
    direcoes: 1,
    desenhar: (_, i) => desenharBarreira(i),
  },
  icones: {
    area: AREA_DO_ICONE,
    animacoes: Object.fromEntries(ICONES.map((icone) => [icone, 1])),
    direcoes: 1,
    inteira: true,
    desenhar: (nome) => desenharIcone(nome as Icone),
  },
  retratos: pecas(quadrada(RETRATO), RETRATADOS, desenharRetrato),
  corujas: pecas<Ponta>(CORUJA, ['esquerda', 'direita'], desenharCoruja),
  placa: pecas(PLACA, ['placa'], desenharPlaca),
  molduras: pecas<Metal>(quadrada(BOTAO), ['ferro', 'bronze'], desenharMoldura),
  quadros: pecas(QUADRO, ['voce', 'alvo'], desenharQuadro),
  aro: pecas(quadrada(ARO), ['aro'], desenharAro),
  algarismos: { ...pecas(ALGARISMO, NOMES_DOS_ALGARISMOS, desenharAlgarismo), variacoes: [NUMEROS_DOURADOS] },
  teclas: pecas(TECLA, NOMES_DAS_TECLAS, desenharTecla),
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
