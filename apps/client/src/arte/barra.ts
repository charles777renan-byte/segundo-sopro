import { cor } from './cores.ts';
import type { Folha } from './folha.ts';
import { criarFolha, pintar } from './pintura.ts';

const [LARGURA, ALTURA] = [38, 6];
const CHEIO = LARGURA - 2;
export const QUADROS_DA_BARRA = CHEIO + 1;

/** Barrinha de vida dos inimigos fortes. O número do quadro é quantos pixels estão cheios. */
export function desenharBarras(): Folha {
  const folha = criarFolha(LARGURA, ALTURA, 1, QUADROS_DA_BARRA, LARGURA / 2, ALTURA);
  const [contorno, vazio] = ['#1d1520', '#4a2430'].map(cor);
  const vida = ['#ffb0b4', '#ea4f66', '#ea4f66', '#a32c4c'].map(cor);
  for (let cheio = 0; cheio < QUADROS_DA_BARRA; cheio++) {
    for (let y = 0; y < ALTURA; y++) {
      for (let x = 0; x < LARGURA; x++) {
        const naPonta = x === 0 || x === LARGURA - 1;
        const naBorda = y === 0 || y === ALTURA - 1;
        // Cantos cortados
        if (naPonta && naBorda) continue;
        const tom = naPonta || naBorda ? contorno : x > cheio ? vazio : vida[y - 1];
        pintar(folha, x, cheio * ALTURA + y, tom!);
      }
    }
  }
  return folha;
}
