import { hex } from '../material.ts';
import { ruido } from '../ruido.ts';
import { ARO, BOTAO, PLACA, QUADRO, RAIO_DO_MAPA, VAO_DA_VIDA, VAO_DO_SOPRO } from './medidas.ts';

/** Do contorno ao brilho. */
export const PEDRA = ['#121018', '#2a2833', '#444250', '#666372', '#8f8b97', '#c4bfc4'].map(hex);
export const METAIS = {
  /** Você, a suprema e tudo o que é da interface. */
  bronze: ['#24120c', '#5a3218', '#96602a', '#cf9a45', '#f6d88a', '#fffbe0'].map(hex),
  /** Os inimigos e os botões comuns. */
  ferro: ['#0e0d14', '#262631', '#434454', '#6b6e80', '#a3a8b6', '#e6eaf0'].map(hex),
};
export type Metal = keyof typeof METAIS;
const FUNDO_DO_NOME = hex('#14121b');

/** Pinta uma peça plana, pixel a pixel. Menos um é vazio. */
export const pintarPeca = (largura: number, altura: number, corDe: (x: number, y: number) => number): Int32Array =>
  Int32Array.from({ length: largura * altura }, (_, i) => corDe(i % largura, Math.floor(i / largura)));

const daBeira = (x: number, y: number, largura: number, altura: number) =>
  Math.min(x, y, largura - 1 - x, altura - 1 - y);

/** Placa de pedra com filete de bronze: a base da barra. */
export function desenharPlaca(): Int32Array {
  const { largura, altura } = PLACA;
  const { bronze } = METAIS;
  return pintarPeca(largura, altura, (x, y) => {
    const d = daBeira(x, y, largura, altura);
    const naLuz = y === d || x === d;
    if (d === 0 || d === 3) return PEDRA[0]!;
    if (d === 1) return bronze[naLuz ? 4 : 2]!;
    if (d === 2) return bronze[naLuz ? 3 : 1]!;
    if (d === 4) return PEDRA[naLuz ? 4 : 1]!;
    const mancha = ruido(x / 9, y / 5, 7) * 0.6 + ruido(x / 2.4, y / 2.4, 9) * 0.4;
    const rachadura = Math.abs(ruido(x / 13, y / 11, 15) - 0.5) < 0.012;
    return PEDRA[rachadura ? 1 : mancha > 0.62 ? 3 : mancha > 0.34 ? 2 : 1]!;
  });
}

/** Moldura de um botão, com o meio vazio. */
export function desenharMoldura(metal: Metal): Int32Array {
  const tons = METAIS[metal];
  return pintarPeca(BOTAO, BOTAO, (x, y) => {
    const d = daBeira(x, y, BOTAO, BOTAO);
    const doCanto = Math.min(x, BOTAO - 1 - x) + Math.min(y, BOTAO - 1 - y);
    if (d > 2 || doCanto < 2) return -1;
    if (d !== 1 || doCanto === 2) return tons[0]!;
    const naLuz = x + y < BOTAO;
    if (doCanto < 6) return tons[naLuz ? 5 : 4]!;
    return tons[naLuz ? 4 : 2]!;
  });
}

/** Faixa do nome em cima e um vão para cada barra embaixo. */
export function desenharQuadro(de: 'voce' | 'alvo'): Int32Array {
  const [tons, vaos, altura] =
    de === 'voce'
      ? [METAIS.bronze, [VAO_DA_VIDA, VAO_DO_SOPRO], QUADRO.altura]
      : [METAIS.ferro, [VAO_DA_VIDA], QUADRO.alturaDoAlvo];
  return pintarPeca(QUADRO.largura, QUADRO.altura, (x, y) => {
    if (y >= altura) return -1;
    const d = daBeira(x, y, QUADRO.largura, altura);
    if (d === 1) return tons[y === 1 || x === 1 ? 4 : 2]!;
    if (d < 3) return tons[0]!;
    if (vaos.some((v) => y >= v.y && y < v.y + v.altura)) return -1;
    return y < VAO_DA_VIDA.y - 1 ? FUNDO_DO_NOME : tons[0]!;
  });
}

/** Aro do mapa redondo, com quatro pontas. */
export function desenharAro(): Int32Array {
  const { bronze } = METAIS;
  const raio = RAIO_DO_MAPA;
  return pintarPeca(ARO, ARO, (x, y) => {
    const [u, v] = [x + 0.5 - ARO / 2, y + 0.5 - ARO / 2];
    const longe = Math.hypot(u, v);
    const [curto, comprido] = [Math.min(Math.abs(u), Math.abs(v)), Math.max(Math.abs(u), Math.abs(v))];
    const meiaPonta = (raio + 7 - comprido) * 0.9;
    if (longe > raio && comprido > raio && curto < meiaPonta) {
      return bronze[curto > meiaPonta - 0.9 ? 0 : u + v < 0 ? 5 : 3]!;
    }
    if (longe > raio + 4.5 || longe < raio - 0.5) return -1;
    if (longe > raio + 3.5 || longe < raio + 0.6) return bronze[0]!;
    const luz = (-u - v) / longe / Math.SQRT2;
    return bronze[luz > 0.55 ? 4 : luz > -0.2 ? 3 : 2]!;
  });
}
