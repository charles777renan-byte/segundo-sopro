import { criarFolha, pintar, type Folha } from './assador.ts';
import { cor } from './cores.ts';

export const QUADROS_DO_FOGO = 6;
/** Do miolo para a borda. */
const [CLARO, AMARELO, LARANJA, VERMELHO] = ['#fff0a8', '#ffb03a', '#f2682c', '#b8332e'].map(cor);

/** Labareda em pé, presa ao chão pelo meio da base. */
export function desenharFogo(largura: number, altura: number): Folha {
  const folha = criarFolha(largura, altura, QUADROS_DO_FOGO, 1, largura / 2, altura - 1);
  for (let q = 0; q < QUADROS_DO_FOGO; q++) {
    const fase = (q * Math.PI * 2) / QUADROS_DO_FOGO;
    const ponta = 0.86 + 0.14 * Math.sin(fase);
    for (let py = 0; py < altura; py++) {
      const h = (altura - py - 0.5) / altura / ponta;
      if (h > 1) continue;
      const centro = largura / 2 + Math.sin(h * 5 - fase) * h * largura * 0.2;
      const gota = Math.min(1, 0.5 + h * 3) * (1 - h) ** 0.7;
      const meia = largura * 0.46 * gota * (0.88 + 0.12 * Math.sin(h * 11 - fase * 2));
      for (let px = 0; px < largura; px++) {
        const d = Math.abs(px + 0.5 - centro) / meia;
        if (d > 1) continue;
        const calor = (1 - d) * (1 - h * 0.75);
        const tom = calor > 0.5 ? CLARO : calor > 0.3 ? AMARELO : calor > 0.12 ? LARANJA : VERMELHO;
        pintar(folha, q * largura + px, py, tom!);
      }
    }
  }
  return folha;
}

/** Bola de fogo que gira sobre si mesma. */
export function desenharBrasa(diametro: number): Folha {
  const folha = criarFolha(diametro, diametro, QUADROS_DO_FOGO, 1, diametro / 2, diametro / 2);
  for (let q = 0; q < QUADROS_DO_FOGO; q++) {
    const fase = (q * Math.PI * 2) / QUADROS_DO_FOGO;
    for (let py = 0; py < diametro; py++) {
      for (let px = 0; px < diametro; px++) {
        const x = (px + 0.5) / diametro - 0.5;
        const y = (py + 0.5) / diametro - 0.5;
        const distancia = Math.hypot(x, y) * 2;
        const borda = 0.88 + 0.12 * Math.sin(Math.atan2(y, x) * 5 + fase);
        if (distancia > borda) continue;
        const calor = distancia + 0.12 * Math.sin(Math.atan2(y, x) * 3 - fase);
        const tom = calor < 0.38 ? CLARO : calor < 0.62 ? AMARELO : calor < 0.84 ? LARANJA : VERMELHO;
        pintar(folha, q * diametro + px, py, tom!);
      }
    }
  }
  return folha;
}
