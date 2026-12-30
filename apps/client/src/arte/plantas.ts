import { criarFolha, pintar, type Folha } from './assador.ts';
import { acaso, cor } from './cores.ts';

export const VARIACOES_DE_TRIGO = 4;

const HASTES = ['#6e5a2c', '#8a7033', '#a5863a'].map(cor);
const ESPIGAS = ['#b98b38', '#d9ae4b', '#f0d074'].map(cor);

/** Moita de trigo com cerca de um metro, desenhada haste por haste. */
export function desenharTrigo(): Folha {
  const folha = criarFolha(36, 40, VARIACOES_DE_TRIGO, 1, 18, 34);
  for (let v = 0; v < VARIACOES_DE_TRIGO; v++) {
    const quantas = 26;
    for (let h = 0; h < quantas; h++) {
      // As de trás primeiro, para as da frente cobrirem
      const fundo = h / quantas;
      const abertura = 15 * Math.sin(Math.PI * (0.15 + 0.7 * fundo));
      const x0 = 18 + Math.round((acaso(h, 1, v) * 2 - 1) * abertura);
      const base = 28 + Math.round(fundo * 9);
      const altura = 15 + Math.floor(acaso(h, 2, v) * 8);
      const curva = (acaso(h, 3, v) - 0.4) * 5;
      const claro = Math.min(2, Math.floor(acaso(h, 4, v) * 2 + fundo * 1.4));
      for (let y = 0; y < altura; y++) {
        const x = x0 + Math.round(curva * (y / altura) ** 2);
        const espiga = y > altura - 7;
        const tom = y < 5 ? HASTES[0]! : espiga ? ESPIGAS[claro]! : HASTES[claro]!;
        marcar(folha, v, x, base - y, tom);
        if (espiga && y % 2 === 0) marcar(folha, v, x + (y % 4 === 0 ? 1 : -1), base - y, ESPIGAS[Math.max(0, claro - 1)]!);
      }
    }
  }
  return folha;
}

function marcar(folha: Folha, quadro: number, x: number, y: number, tom: (typeof HASTES)[number]): void {
  if (x < 0 || y < 0 || x >= folha.larguraDoQuadro || y >= folha.alturaDoQuadro) return;
  pintar(folha, quadro * folha.larguraDoQuadro + x, y, tom);
}
