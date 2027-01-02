import { hex } from '../material.ts';
import { ALGARISMO, TECLA } from './medidas.ts';
import { pintarPeca } from './pedra.ts';

const CONTORNO = hex('#1c1018');
const CLARO = hex('#fff6df');
const OURO = hex('#ffd75e');
const CORPO_DO_MOUSE = hex('#f2ead8');
const BOTAO_APERTADO = hex('#ffc23d');

const ALGARISMOS = {
  '0': '0110 1001 1001 1001 1001 1001 0110',
  '1': '0010 0110 0010 0010 0010 0010 0111',
  '2': '0110 1001 0001 0010 0100 1000 1111',
  '3': '1110 0001 0001 0110 0001 0001 1110',
  '4': '1001 1001 1001 1111 0001 0001 0001',
  '5': '1111 1000 1110 0001 0001 1001 0110',
  '6': '0110 1000 1000 1110 1001 1001 0110',
  '7': '1111 0001 0001 0010 0010 0100 0100',
  '8': '0110 1001 1001 0110 1001 1001 0110',
  '9': '0110 1001 1001 0111 0001 0001 0110',
  mais: '0000 0100 1110 0100 0000 0000 0000',
  barra: '0001 0001 0010 0010 0100 0100 1000',
};
const LETRAS = {
  Q: '0110 1001 1001 1001 1001 1010 0101',
  E: '1111 1000 1000 1110 1000 1000 1111',
  R: '1110 1001 1001 1110 1010 1001 1001',
  F: '1111 1000 1000 1110 1000 1000 1000',
  C: '0111 1000 1000 1000 1000 1000 0111',
  espaco: '0000000 0000000 0000000 1000001 1000001 1111111 0000000',
};
/** `a` é o botão esquerdo e `b`, o direito. */
const MOUSE = [
  '..#####..',
  '.#aa#bb#.',
  '#aaa#bbb#',
  '#aaa#bbb#',
  '#########',
  '#ooooooo#',
  '#ooooooo#',
  '#ooooooo#',
  '.#ooooo#.',
  '..#####..',
];

export type Algarismo = keyof typeof ALGARISMOS;
export type Tecla = 'esquerdo' | 'direito' | keyof typeof LETRAS;
export const NOMES_DOS_ALGARISMOS = Object.keys(ALGARISMOS) as Algarismo[];
export const NOMES_DAS_TECLAS = ['esquerdo', 'direito', ...Object.keys(LETRAS)] as Tecla[];
/** A segunda paleta é dourada: os segundos que faltam para uma habilidade. */
export const NUMEROS_DOURADOS: ReadonlyMap<number, number> = new Map([[CLARO, OURO]]);

/** Letra clara com contorno escuro: precisa ser lida por cima de qualquer coisa. Encosta no alto, à direita. */
function comContorno(forma: string, largura: number, altura: number): Int32Array {
  const linhas = forma.split(' ');
  const x0 = largura - linhas[0]!.length - 1;
  const aceso = (x: number, y: number) => linhas[y - 1]?.[x - x0] === '1';
  return pintarPeca(largura, altura, (x, y) => {
    if (aceso(x, y)) return CLARO;
    return [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => aceso(x + a, y + b))) ? CONTORNO : -1;
  });
}

export const desenharAlgarismo = (nome: Algarismo): Int32Array =>
  comContorno(ALGARISMOS[nome], ALGARISMO.largura, ALGARISMO.altura);

/** A letra da tecla, ou um mouse com o botão certo pintado. */
export function desenharTecla(nome: Tecla): Int32Array {
  if (nome !== 'esquerdo' && nome !== 'direito') return comContorno(LETRAS[nome], TECLA.largura, TECLA.altura);
  const apertado = nome === 'esquerdo' ? 'a' : 'b';
  return pintarPeca(TECLA.largura, TECLA.altura, (x, y) => {
    const c = MOUSE[y]![x]!;
    if (c === '.') return -1;
    return c === '#' ? CONTORNO : c === apertado ? BOTAO_APERTADO : CORPO_DO_MOUSE;
  });
}
