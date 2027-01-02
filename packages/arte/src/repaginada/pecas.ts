import { METAIS, PEDRA, pintarPeca } from '../interface/pedra.ts';
import { acaso, hex } from '../material.ts';
import { ruido } from '../ruido.ts';

// As peças das janelas da Clássica repaginada: a mesma pedra e o mesmo bronze da barra de baixo. Cada uma
// estica pelo meio, e os cantos ficam do tamanho certo.

const { bronze, ferro } = METAIS;
const VAZIO = -1;
const beira = (x: number, y: number, l: number, a: number) => Math.min(x, y, l - 1 - x, a - 1 - y);

/** Lado da moldura inteira e quanto dela é canto. */
export const JANELA = { lado: 60, canto: 22 };
const COURO = ['#0f0d16', '#15121e', '#1a1725', '#201c2d'].map(hex);

/** Pedra por fora, um filete de bronze e, nos cantos, uma chapa com rebite. */
export function janela(): Int32Array {
  const { lado } = JANELA;
  return pintarPeca(lado, lado, (x, y) => {
    const d = beira(x, y, lado, lado);
    const [u, v] = [Math.min(x, lado - 1 - x), Math.min(y, lado - 1 - y)];
    const naLuz = y === d || x === d;
    // A chapa do canto é um losango cortado, com um rebite no meio
    const chapa = u + v < 21 && u < 15 && v < 15;
    const rebite = Math.hypot(u - 5.5, v - 5.5);
    if (d === 0) return PEDRA[0]!;
    if (chapa && d < 11) {
      if (rebite < 1.6) return bronze[5]!;
      if (rebite < 2.9) return bronze[rebite < 2.2 ? 3 : 0]!;
      const borda = u + v === 20 || u === 14 || v === 14;
      if (borda) return bronze[0]!;
      if (d === 1) return bronze[naLuz ? 5 : 3]!;
      return bronze[u + v === 19 || u === 13 || v === 13 ? 4 : ruido(x / 3, y / 3, 3) > 0.52 ? 3 : 2]!;
    }
    if (d === 1) return bronze[naLuz ? 4 : 2]!;
    if (d === 2) return PEDRA[0]!;
    if (d < 7) {
      const mancha = ruido(x / 6, y / 4, 21) * 0.6 + ruido(x / 2, y / 2, 23) * 0.4;
      return PEDRA[d === 3 ? (naLuz ? 4 : 2) : d === 6 ? 1 : mancha > 0.6 ? 3 : mancha > 0.3 ? 2 : 1]!;
    }
    if (d === 7) return PEDRA[0]!;
    return d === 8 ? bronze[naLuz ? 1 : 2]! : VAZIO;
  });
}

/** O fundo das janelas: couro escuro, que se repete sem emenda. */
export const FUNDO = 64;
export const fundo = (): Int32Array => pintarPeca(FUNDO, FUNDO, (x, y) => {
  // Somar quatro cópias deslocadas fecha a emenda
  const em = (a: number, b: number) => ruido(a / 9, b / 9, 41) * 0.7 + ruido(a / 3, b / 3, 43) * 0.3;
  const [s, t] = [x / FUNDO, y / FUNDO];
  const v = em(x, y) * (1 - s) * (1 - t) + em(x - FUNDO, y) * s * (1 - t) + em(x, y - FUNDO) * (1 - s) * t + em(x - FUNDO, y - FUNDO) * s * t;
  if (acaso(x, y, 47) > 0.985) return COURO[3]!;
  return COURO[v > 0.56 ? 2 : v > 0.42 ? 1 : 0]!;
});

/** O alto da janela: pedra mais clara, com a luz em cima. */
export const CABECALHO = { largura: 64, altura: 26 };
export const cabecalho = (): Int32Array => pintarPeca(CABECALHO.largura, CABECALHO.altura, (x, y) => {
  if (y === CABECALHO.altura - 1) return PEDRA[0]!;
  if (y === CABECALHO.altura - 2) return bronze[2]!;
  if (y === CABECALHO.altura - 3) return bronze[4]!;
  if (y === CABECALHO.altura - 4) return PEDRA[0]!;
  if (y === 0) return PEDRA[3]!;
  const u = x / CABECALHO.largura;
  const em = (a: number) => ruido(a / 8, y / 5, 31) * 0.65 + ruido(a / 2.5, y / 2.5, 33) * 0.35;
  const mancha = em(x) * (1 - u) + em(x - CABECALHO.largura) * u;
  return PEDRA[mancha + (1 - y / CABECALHO.altura) * 0.35 > 0.72 ? 2 : 1]!;
});

// --- Casas -------------------------------------------------------------------------------------------

export const CASA = 36;
const GEMAS = {
  comum: ['#3a3842', '#6d6a72', '#a8a49c', '#d6d1c4', '#fffdf2'],
  incomum: ['#1c3a1a', '#36702e', '#5aa848', '#8bdc70', '#e4ffd0'],
  rara: ['#16285e', '#2a55b4', '#4f86e0', '#8dbcff', '#eaf4ff'],
} as const;
export type Casa = 'vazia' | keyof typeof GEMAS | 'sobre';

/** Um vão na pedra. Com um item dentro, a borda tem a cor da raridade e os cantos, uma gema. */
export function casa(qual: Casa): Int32Array {
  if (qual === 'sobre') {
    // O realce de quem está debaixo do mouse: só os quatro cantos
    return pintarPeca(CASA, CASA, (x, y) => {
      const d = beira(x, y, CASA, CASA);
      const [u, v] = [Math.min(x, CASA - 1 - x), Math.min(y, CASA - 1 - y)];
      if (d > 2 || Math.max(u, v) > 10) return VAZIO;
      return d === 1 ? bronze[5]! : d === 0 || Math.max(u, v) === 10 ? bronze[0]! : bronze[3]!;
    });
  }
  const vazia = qual === 'vazia';
  const tons = vazia ? ferro : GEMAS[qual].map(hex);
  return pintarPeca(CASA, CASA, (x, y) => {
    const d = beira(x, y, CASA, CASA);
    const [u, v] = [Math.min(x, CASA - 1 - x), Math.min(y, CASA - 1 - y)];
    if (d === 0) return PEDRA[0]!;
    if (vazia) {
      if (d === 1) return ferro[y === 1 || x === 1 ? 1 : 2]!;
      if (d === 2) return PEDRA[0]!;
      // Mais fundo no alto: a borda faz sombra dentro do vão
      const funda = Math.min(3, Math.floor((y - 3) / 5));
      return COURO[Math.max(0, funda - (acaso(x, y, 51) > 0.8 ? 1 : 0))]!;
    }
    if (u + v < 5) return tons[u + v < 2 ? 1 : x + y < CASA ? 4 : 3]!;
    if (u + v === 5) return PEDRA[0]!;
    if (d === 1) return tons[x + y < CASA ? 3 : 1]!;
    if (d === 2) return tons[x + y < CASA ? 2 : 0]!;
    return VAZIO;
  });
}

// --- Botões e abas -----------------------------------------------------------------------------------

export const BOTAO_LARGO = { largura: 30, altura: 24, canto: 7 };
export type Botao = 'comum' | 'sobre' | 'forte' | 'forteSobre' | 'desligado';

export function botaoLargo(qual: Botao): Int32Array {
  const { largura, altura } = BOTAO_LARGO;
  const forte = qual.startsWith('forte');
  const metal = forte ? bronze : ferro;
  const claro = qual.endsWith('obre') ? 1 : 0;
  return pintarPeca(largura, altura, (x, y) => {
    const d = beira(x, y, largura, altura);
    const canto = Math.min(x, largura - 1 - x) + Math.min(y, altura - 1 - y);
    if (canto < 2) return VAZIO;
    if (d === 0 || canto === 2) return PEDRA[0]!;
    if (qual === 'desligado') return d === 1 ? PEDRA[2]! : PEDRA[1]!;
    if (d === 1) return metal[y === 1 ? 4 + claro : y === altura - 2 ? 1 : 3]!;
    if (d === 2 && y === altura - 3) return metal[0]!;
    const parte = (y - 2) / (altura - 4);
    if (forte) return hex(parte < 0.45 ? (claro ? '#8a5a26' : '#6e441c') : claro ? '#6e441c' : '#532f14');
    return PEDRA[parte < 0.45 ? 2 + claro : 1 + claro]!;
  });
}

export const ABA = { largura: 34, altura: 26, canto: 9 };
/** A aba aberta se junta com a janela; a fechada fica atrás. */
export const aba = (qual: 'aberta' | 'fechada'): Int32Array => pintarPeca(ABA.largura, ABA.altura, (x, y) => {
  const u = Math.min(x, ABA.largura - 1 - x);
  if (u + y < 3) return VAZIO;
  const d = Math.min(u, y);
  if (d === 0 || u + y === 3) return PEDRA[0]!;
  if (d === 1) return bronze[qual === 'aberta' ? (y === 1 ? 5 : 4) : y === 1 ? 2 : 1]!;
  if (qual === 'aberta') return d === 2 ? PEDRA[0]! : COURO[y < 9 ? 3 : 2]!;
  return y > ABA.altura - 4 ? PEDRA[0]! : PEDRA[y < 10 ? 2 : 1]!;
});

/** Um campo afundado: busca, lista, painel de dentro. */
export const CAMPO = { lado: 20, canto: 5 };
export const campo = (): Int32Array => pintarPeca(CAMPO.lado, CAMPO.lado, (x, y) => {
  const d = beira(x, y, CAMPO.lado, CAMPO.lado);
  if (d === 0) return PEDRA[y === CAMPO.lado - 1 || x === CAMPO.lado - 1 ? 3 : 1]!;
  if (d === 1) return PEDRA[0]!;
  return d === 2 && y === 2 ? hex('#08070c') : hex('#0c0a12');
});

/** A linha que separa partes: um fio de bronze com um losango no meio. */
export const DIVISOR = { largura: 61, altura: 7 };
export const divisor = (): Int32Array => pintarPeca(DIVISOR.largura, DIVISOR.altura, (x, y) => {
  const [u, v] = [Math.abs(x - 30), Math.abs(y - 3)];
  if (u + v < 2) return bronze[5]!;
  if (u + v < 4) return bronze[u + v === 3 ? 0 : 3]!;
  if (v === 0 && u > 5) return bronze[3]!;
  return v === 1 && y > 3 && u > 5 ? bronze[0]! : VAZIO;
});

/** O trilho de Vida e Sopro de perto da barra. */
export const TRILHO = { largura: 152, altura: 19 };
export const trilho = (): Int32Array => pintarPeca(TRILHO.largura, TRILHO.altura, (x, y) => {
  const d = beira(x, y, TRILHO.largura, TRILHO.altura);
  const u = Math.min(x, TRILHO.largura - 1 - x);
  const doCanto = u + Math.min(y, TRILHO.altura - 1 - y);
  if (doCanto < 3) return VAZIO;
  if (d === 0 || doCanto === 3) return bronze[0]!;
  const naLuz = y < TRILHO.altura / 2;
  if (d === 1) return bronze[naLuz ? 4 : 2]!;
  if (u < 17) {
    const gema = Math.abs(u - 9) + Math.abs(y - 9);
    if (gema < 2) return bronze[5]!;
    if (gema < 5) return bronze[gema === 4 ? 0 : naLuz ? 4 : 3]!;
    return PEDRA[ruido(x / 3, y / 3, 61) > 0.5 ? 2 : 1]!;
  }
  return d < 4 ? PEDRA[d === 3 ? 0 : naLuz ? 3 : 1]! : VAZIO;
});
