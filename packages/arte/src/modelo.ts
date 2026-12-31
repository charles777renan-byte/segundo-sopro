import type { Material } from './material.ts';
import { escalar, som, sub, tam, vez, type Base, type V3 } from './vetores.ts';

interface Comum {
  material: Material;
  grupo: number;
  /** Clareia ou escurece só esta peça. */
  luz: number;
  centro: V3;
  /** Raio de uma esfera que contém a peça: descarta depressa o que está longe. */
  raio: number;
}
interface Cone extends Comum {
  forma: 'cone';
  a: V3;
  ra: number;
  rb: number;
  ate: V3;
  l2: number;
  a2: number;
}
interface Ovo extends Comum {
  forma: 'ovo';
  base: Base;
  raios: V3;
}
interface Caixa extends Comum {
  forma: 'caixa';
  base: Base;
  meia: V3;
  quina: number;
}
export type Peca = Cone | Ovo | Caixa;

/** Desenho feito à mão, pixel por pixel, colado em um ponto do corpo. Serve para olhos e boca. */
export interface Carimbo {
  p: V3;
  normal: V3;
  cores: Record<string, number>;
  /** Linhas de letras; ponto é vazio. Pode mudar conforme o rosto está de frente (1) ou de lado (0). */
  desenho: readonly string[] | ((frente: number, lado: number) => readonly string[]);
  minimo?: number;
  folga?: number;
}

/** Formas arredondadas em metros. As do mesmo grupo se fundem, como carne e pano. */
export class Modelo {
  readonly pecas: Peca[] = [];
  readonly carimbos: Carimbo[] = [];
  /** Maciez da emenda de cada grupo, em metros. */
  readonly grupos: number[] = [0];

  grupo(maciez: number): this {
    this.grupos.push(maciez);
    return this;
  }

  /** Barra redonda, com um raio em cada ponta. */
  cone(material: Material, a: V3, b: V3, ra: number, rb: number, luz = 0): this {
    const ate = sub(b, a);
    const l2 = escalar(ate, ate) || 1e-9;
    const a2 = l2 - (ra - rb) ** 2;
    const comum = this.#comum(material, vez(som(a, b), 0.5), tam(ate) / 2 + Math.max(ra, rb), luz);
    this.pecas.push({ forma: 'cone', a, ra, rb, ate, l2, a2, ...comum });
    return this;
  }

  ovo(material: Material, b: Base, raios: V3, luz = 0): this {
    this.pecas.push({ forma: 'ovo', base: b, raios, ...this.#comum(material, b.o, Math.max(...raios), luz) });
    return this;
  }

  caixa(material: Material, b: Base, [x, y, z]: V3, quina: number, luz = 0): this {
    const encolher = (v: number) => Math.max(0.001, v - quina);
    const meia: V3 = [encolher(x), encolher(y), encolher(z)];
    this.pecas.push({ forma: 'caixa', base: b, meia, quina, ...this.#comum(material, b.o, tam([x, y, z]), luz) });
    return this;
  }

  carimbo(c: Carimbo): this {
    this.carimbos.push(c);
    return this;
  }

  #comum(material: Material, centro: V3, raio: number, luz: number): Comum {
    return { material, centro, raio, luz, grupo: this.grupos.length - 1 };
  }
}

/** Distância com sinal até a peça: negativa do lado de dentro. */
export function distancia(p: Peca, x: number, y: number, z: number): number {
  if (p.forma === 'cone') {
    const { a, ate, l2, a2, ra, rb } = p;
    const rr = ra - rb;
    const [px, py, pz] = [x - a[0], y - a[1], z - a[2]];
    const yy = px * ate[0] + py * ate[1] + pz * ate[2];
    const zz = yy - l2;
    const qx = px * l2 - ate[0] * yy;
    const qy = py * l2 - ate[1] * yy;
    const qz = pz * l2 - ate[2] * yy;
    const x2 = qx * qx + qy * qy + qz * qz;
    const y2 = yy * yy * l2;
    const z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) / l2 - rb;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) / l2 - ra;
    return (Math.sqrt((x2 * a2) / l2) + yy * rr) / l2 - ra;
  }
  const b = p.base;
  const [dx, dy, dz] = [x - b.o[0], y - b.o[1], z - b.o[2]];
  const u = dx * b.x[0] + dy * b.x[1] + dz * b.x[2];
  const v = dx * b.y[0] + dy * b.y[1] + dz * b.y[2];
  const w = dx * b.z[0] + dy * b.z[1] + dz * b.z[2];
  if (p.forma === 'ovo') {
    const r = p.raios;
    const [a1, a2, a3] = [u / r[0], v / r[1], w / r[2]];
    const k0 = Math.sqrt(a1 * a1 + a2 * a2 + a3 * a3);
    const k1 = Math.sqrt((a1 / r[0]) ** 2 + (a2 / r[1]) ** 2 + (a3 / r[2]) ** 2);
    return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
  }
  const fa = Math.abs(u) - p.meia[0];
  const fc = Math.abs(v) - p.meia[1];
  const fd = Math.abs(w) - p.meia[2];
  const fora = Math.sqrt(Math.max(fa, 0) ** 2 + Math.max(fc, 0) ** 2 + Math.max(fd, 0) ** 2);
  return fora + Math.min(Math.max(fa, fc, fd), 0) - p.quina;
}
