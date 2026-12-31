import { cor } from './cores.ts';
import type { Folha } from './folha.ts';
import { criarFolha, pintar } from './pintura.ts';

/** Mancha oval embaixo de quem se move. */
export function desenharSombra(raioEmPixels: number): Folha {
  const meiaAltura = raioEmPixels / 2;
  const folha = criarFolha(raioEmPixels * 2, raioEmPixels, 1, 1, raioEmPixels, meiaAltura);
  const tom = cor('#2a1f45');
  for (let y = 0; y < folha.altura; y++) {
    for (let x = 0; x < folha.largura; x++) {
      const dx = (x + 0.5 - raioEmPixels) / raioEmPixels;
      const dy = (y + 0.5 - meiaAltura) / meiaAltura;
      if (dx * dx + dy * dy < 1) pintar(folha, x, y, tom, 105);
    }
  }
  return folha;
}
