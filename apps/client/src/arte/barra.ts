import { criarFolha, pintar, type Folha } from './assador.ts';
import { cor } from './cores.ts';

const LARGURA = 26;
const CHEIO = LARGURA - 2;
export const QUADROS_DA_BARRA = CHEIO + 1;

/** Barrinha de vida dos inimigos fortes. O número do quadro é quantos pixels estão cheios. */
export function desenharBarras(): Folha {
  const folha = criarFolha(LARGURA, 4, 1, QUADROS_DA_BARRA, LARGURA / 2, 4);
  const [contorno, vazio, claro, escuro] = ['#1d1520', '#4a2430', '#ff8a5c', '#d9584e'].map(cor);
  for (let cheio = 0; cheio < QUADROS_DA_BARRA; cheio++) {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < LARGURA; x++) {
        const borda = y === 0 || y === 3 || x === 0 || x === LARGURA - 1;
        const tom = borda ? contorno : x > cheio ? vazio : y === 1 ? claro : escuro;
        pintar(folha, x, cheio * 4 + y, tom!);
      }
    }
  }
  return folha;
}
