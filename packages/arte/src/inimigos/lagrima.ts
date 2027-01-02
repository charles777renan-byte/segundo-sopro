import type { Area } from '../desenhar.ts';
import { Quadro } from '../efeitos/quadro.ts';
import { LAGRIMA, VOLTA } from './almas.ts';

/** A lágrima do Choro distante, voando devagar. A âncora é o meio da gota, e não o chão. */
export const QUADROS_DA_LAGRIMA = 4;
export const AREA_DA_LAGRIMA: Area = { largura: 48, altura: 60, ancoraX: 24, ancoraY: 32 };

const RAIO = 8;
const BRILHO = LAGRIMA.tons[3]!;

export function desenharLagrima(i: number): Int32Array {
  const fase = (VOLTA * i) / QUADROS_DA_LAGRIMA;
  // Treme como água: ora larga, ora comprida
  const [rx, ry] = [RAIO * (1 + 0.08 * Math.sin(fase)), RAIO * (1 - 0.08 * Math.sin(fase))];
  const ponta = 17 + 1.5 * Math.cos(fase);
  const quadro = new Quadro(AREA_DA_LAGRIMA);
  quadro.pintar((x, y) => {
    const alto = Math.max(0, -y / ponta);
    // A ponta entorta para o lado, atrasada
    const meio = Math.sin(fase - 1) * 3 * alto * alto;
    const largura = y > 0 ? rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)) : rx * Math.max(0, 1 - alto) ** 0.8 * (1 + 0.25 * alto);
    if (Math.abs(x - meio) >= largura) return undefined;
    const u = (x - meio) / largura;
    // Luz do alto, à esquerda; a borda de baixo, à direita, acende por dentro
    const luz = -u * 0.55 - (y / ry) * 0.5;
    if (Math.hypot(x + 2.6, (y + 1.5) * 0.7) < 1.7) return BRILHO;
    if (Math.hypot(u, y / ry) > 0.72 && luz < -0.45) return LAGRIMA.tons[2];
    return LAGRIMA.tons[luz > 0.15 ? 2 : luz > -0.3 ? 1 : 0];
  });
  // Duas gotinhas se soltam da ponta e ficam para trás
  for (const k of [0, 1]) {
    const vida = (i / QUADROS_DA_LAGRIMA + k * 0.5) % 1;
    const [cx, cy] = [(k ? 5 : -5) * (0.5 + vida * 0.7), -12 - 9 * vida];
    quadro.pintar((x, y) => (Math.hypot(x - cx, y - cy) < 2 - 1.2 * vida ? LAGRIMA.tons[2] : undefined));
  }
  return quadro.contornar(LAGRIMA.linha).cores;
}
