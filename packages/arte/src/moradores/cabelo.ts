import type { Material } from '../material.ts';
import { mover, type V3 } from '../vetores.ts';
import { naCabeca, type Gente } from './gente.ts';

/** De onde a mecha sai e até onde vai, em raios da cabeça; a grossura na raiz; quanto balança. */
export type Mecha = readonly [raiz: V3, ponta: V3, grossura: number, solta?: number];

export const espelhadas = (lista: readonly Mecha[]): Mecha[] =>
  lista.flatMap(([a, b, ...resto]): Mecha[] => [
    [a, b, ...resto],
    [[-a[0], a[1], a[2]], [-b[0], b[1], b[2]], ...resto],
  ]);

/** O couro cabeludo e as mechas por cima dele. `fino` é o raio da ponta. */
export function cabelo(g: Gente, material: Material, lista: readonly Mecha[], { touca = 1, fino = 0.05 } = {}): void {
  const { m, c, p } = g;
  const r = g.k.cabeca;
  const h = naCabeca(g);
  m.grupo(0.03);
  if (touca) m.ovo(material, mover(c.cabeca, [0, r * 0.3, -r * 0.14]), [r * touca, r * 0.86 * touca, r * 0.98 * touca]);
  for (const [raiz, [x, y, z], grossura, solta = 0.3] of lista) {
    const balanco = 0.14 * p.lado * solta;
    m.cone(material, h(...raiz), h(x + balanco, y, z), grossura * r, fino * r);
  }
}

/** Uma bola de cabelo: coque, cacho ou rabo preso. */
export function coque(g: Gente, material: Material, onde: V3, raio: number): void {
  const r = g.k.cabeca * raio;
  g.m.grupo(0.01).ovo(material, { ...g.c.cabeca, o: naCabeca(g)(...onde) }, [r, r * 0.92, r]);
}

export const FRANJA_DE_LADO: readonly Mecha[] = [
  [[0.35, 0.95, 0.35], [-0.5, 0.5, 0.86], 0.26],
  [[0.3, 0.96, 0.35], [-0.95, 0.1, 0.45], 0.26],
  [[0.45, 0.9, 0.3], [0.85, 0.35, 0.6], 0.26],
];
export const COSTELETAS: readonly Mecha[] = espelhadas([[[0.84, 0.35, -0.05], [0.98, -0.35, 0.12], 0.2]]);
export const NUCA: readonly Mecha[] = [
  [[-0.5, 0, -0.7], [-0.62, -0.62, -0.84], 0.3],
  [[0, 0, -0.84], [0, -0.72, -0.98], 0.34],
  [[0.5, 0, -0.7], [0.62, -0.62, -0.84], 0.3],
];

/** Barba em pontas, do queixo até onde o comprimento mandar, em raios da cabeça. */
export function barba(g: Gente, material: Material, comprimento: number): void {
  const { m, c, p } = g;
  const r = g.k.cabeca;
  const h = naCabeca(g);
  m.grupo(0.03);
  for (const s of [-1, 1]) m.cone(material, h(s * 0.82, 0, 0.1), h(s * 0.5, -0.72, 0.5), r * 0.13, r * 0.26);
  m.cone(material, h(-0.3, -0.72, 0.55), h(0.3, -0.72, 0.55), r * 0.28, r * 0.28);
  // Pende para baixo de verdade, e não para onde a cabeça se inclina
  const queixo = h(0, -0.75, 0.6);
  for (const [x, k] of [[-0.3, 0.7], [0.3, 0.72], [0, 1]] as const) {
    const ponta: V3 = [queixo[0] + c.cabeca.x[0] * x * r * 0.7 + 0.02 * p.lado, queixo[1] - comprimento * r * k, queixo[2] + 0.02];
    m.cone(material, h(x, -0.72, 0.55), ponta, r * 0.34, r * 0.07);
  }
}

/** `curva` positiva levanta as pontas. */
export function bigode(g: Gente, material: Material, largura: number, curva: number, grosso = 1): void {
  const r = g.k.cabeca;
  const h = naCabeca(g);
  for (const s of [-1, 1]) {
    g.m
      .grupo(0.01)
      .cone(material, h(0, -0.45, 0.92), h(s * largura * 0.6, -0.55, 0.84), r * 0.13 * grosso, r * 0.15 * grosso)
      .cone(material, h(s * largura * 0.6, -0.55, 0.84), h(s * largura, -0.55 + curva, 0.72), r * 0.15 * grosso, r * 0.05);
  }
}
