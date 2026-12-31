import type { Area } from '../desenhar.ts';
import { acaso, hex } from '../material.ts';

export const VARIACOES_DE_TRIGO = 5;
/** Quadros de uma balançada ao vento. */
export const QUADROS_DO_VENTO = 4;
export const AREA_DO_TRIGO: Area = { largura: 72, altura: 72, ancoraX: 36, ancoraY: 56 };

const HASTE = ['#7d5230', '#96683a', '#b97f3a'].map(hex);
const ESPIGA = [
  ['#96683a', '#b97f3a', '#d39d48'],
  ['#b97f3a', '#dba84e', '#f0c66c'],
  ['#d39d48', '#f0c66c', '#fbe6a2'],
].map((tons) => tons.map(hex));

/** Moita de trigo com cerca de um metro, haste por haste. O quadro inclina todas para o lado do vento. */
export function desenharTrigo(variacao: number, quadro: number): Int32Array {
  const { largura, altura, ancoraX, ancoraY } = AREA_DO_TRIGO;
  const cores = new Int32Array(largura * altura).fill(-1);
  const por = (x: number, y: number, cor: number) => {
    const [i, j] = [Math.round(x), Math.round(y)];
    if (i >= 0 && j >= 0 && i < largura && j < altura) cores[j * largura + i] = cor;
  };
  const vento = 0.5 + 0.5 * Math.sin((quadro / QUADROS_DO_VENTO) * Math.PI * 2);
  const quantas = 30;
  for (let h = 0; h < quantas; h++) {
    // As de trás primeiro, para as da frente cobrirem
    const fundo = h / quantas;
    const abertura = 23 * Math.sin(Math.PI * (0.15 + 0.7 * fundo));
    const x0 = ancoraX + (acaso(h, 1, variacao) * 2 - 1) * abertura;
    const chao = ancoraY - 11 + fundo * 22;
    const alto = 22 + Math.floor(acaso(h, 2, variacao) * 11);
    const curva = (acaso(h, 3, variacao) - 0.45) * 8 + vento * (3 + 2 * acaso(h, 5, variacao));
    const claro = Math.min(2, Math.floor(acaso(h, 4, variacao) * 1.7 + fundo * 1.5));
    const [sombra, meio, luz] = ESPIGA[claro]! as [number, number, number];
    const espiga = 9;
    for (let y = 0; y < alto; y++) {
      const x = x0 + curva * (y / alto) ** 2;
      const daPonta = alto - y;
      if (daPonta > espiga) {
        por(x, chao - y, HASTE[y < 6 ? 0 : Math.min(2, claro + (y > alto * 0.5 ? 1 : 0))]!);
        continue;
      }
      // Grãos dos dois lados, clareando para a esquerda, de onde vem o sol
      const cheia = daPonta > 1 && daPonta < espiga;
      por(x, chao - y, meio);
      if (cheia) {
        por(x - 1, chao - y, daPonta % 3 ? luz : meio);
        por(x + 1, chao - y, daPonta % 3 ? sombra : meio);
      }
    }
  }
  return cores;
}
