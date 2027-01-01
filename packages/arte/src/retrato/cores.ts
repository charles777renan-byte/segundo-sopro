import { criarPaleta, MATERIAIS_DO_BONECO } from '../boneco/paleta.ts';
import { FUNDOS } from '../interface/fichas.ts';
import { METAIS } from '../interface/pedra.ts';
import { hex } from '../material.ts';

// A tabela de cores do retrato. Começa com os materiais do boneco, e termina com as cores do que é
// desenhado à mão. O jogo troca as que dependem de quem é: pele, cabelo, olhos e pelo.

/** Cada letra dos desenhos de `pinturas.ts`. */
export const LETRAS = {
  /** Cílios e pupila. */
  E: '#23122b',
  B: '#ffffff',
  /** O branco do olho na sombra da pálpebra. */
  b: '#c9bfd6',
  // Íris: escura, média e clara. Trocadas pela cor dos olhos
  '1': '#4a2f1c',
  '2': '#8a6236',
  '3': '#d0a868',
  // Sobrancelha: troca com o cabelo
  S: '#3a2342',
  // Feitas da pele: linha do rosto, sombra, luz, boca, rubor
  P: '#b5625a',
  Q: '#e79a7a',
  L: '#ffe9d0',
  R: '#a8574f',
  r: '#e0877a',
  /** Barba por fazer: a pele com um pouco do cabelo. */
  q: '#b9735f',
  // Marcas: cicatriz e a beira dela, sarda, queimadura e a beira dela
  K: '#ffe0d8',
  k: '#a8505a',
  F: '#b5625a',
  Z: '#b0606a',
  z: '#8a4150',
  /** Tinta de tatuagem. */
  T: '#3b3f74',
  /** Olho cego. */
  V: '#dfe3ea',
  v: '#a9b2c4',
  // Marca do Farol: ouro e a luz dele
  O: '#96681c',
  o: '#ffe48a',
  // Pelo no rosto dos Kharu: o do cabelo, o escuro e o claro
  H: '#a35c5a',
  G: '#3a2342',
  g: '#ffd9a0',
} as const;
export type Letra = keyof typeof LETRAS;

/** Aro e fundo não são de ninguém: vão na tabela como as letras. */
const ARO = METAIS.bronze;
const FUNDO = FUNDOS.azul.map(hex);

const doRosto = Object.values(LETRAS).map(hex);
export const PALETA_DO_RETRATO = criarPaleta(MATERIAIS_DO_BONECO, [...doRosto, ...ARO, ...FUNDO]);

const inicio = PALETA_DO_RETRATO.rosto[0];
/** O número de cada letra na tabela. */
export const NUMERO_DA_LETRA = Object.fromEntries(Object.keys(LETRAS).map((letra, i) => [letra, inicio + i])) as Record<Letra, number>;
export const NUMEROS_DO_ARO = ARO.map((_, i) => inicio + doRosto.length + i);
/** O escuro e o claro. */
export const NUMEROS_DO_FUNDO = FUNDO.map((_, i) => inicio + doRosto.length + ARO.length + i) as [number, number];
