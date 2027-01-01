import type { Material } from '../material.ts';
import { cruzar, som, sub, tam, uni, vez, type V3 } from '../vetores.ts';
import { liso, type Obra, type Pintor } from './obra.ts';
import { PX, PY } from './texturas.ts';
import { VIGA } from './tintas.ts';

// Telhados que não são de duas águas: quatro águas, pirâmide e uma água só.

/** Uma água de quatro cantos: os dois de cima e os dois de baixo, na mesma ordem. */
export function agua(o: Obra, [c0, c1]: readonly [V3, V3], [b0, b1]: readonly [V3, V3], pintar: Pintor): void {
  const ao = uni(sub(b1, b0));
  const normal = cruzar(ao, sub(c0, b0));
  let desce = uni(cruzar(normal, ao));
  if (desce[1] > 0) desce = vez(desce, -1);
  const em = (p: V3): [number, number] => {
    const d = sub(p, c0);
    return [d[0] * ao[0] + d[1] * ao[1] + d[2] * ao[2], d[0] * desce[0] + d[1] * desce[1] + d[2] * desce[2]];
  };
  const contorno = [em(c0), em(c1), em(b1), em(b0)];
  o.placa(c0, ao, desce, contorno, (u, v, q) => pintar(u + 40, v, q));
}

export interface QuatroAguas {
  x: readonly [number, number];
  z: readonly [number, number];
  y: number;
  alto: number;
  /** Recuo das pontas da cumeeira. Metade do lado menor dá uma pirâmide quando a base é quadrada. */
  recuo: number;
  pintar: Pintor;
  cumeeira: Material;
  beira?: Material;
  grossura?: number;
}

/** Cumeeira ao longo de x. */
export function quatroAguas(o: Obra, { x: [x0, x1], z: [z0, z1], y, alto, recuo, pintar, cumeeira, beira = VIGA, grossura = 0.16 }: QuatroAguas): void {
  const meio = (z0 + z1) / 2;
  const [e, d]: [V3, V3] = [[x0 + recuo, y + alto, meio], [x1 - recuo, y + alto, meio]];
  const canto = (x: number, z: number): V3 => [x, y, z];
  o.junto(() => {
    agua(o, [e, d], [canto(x0, z1), canto(x1, z1)], pintar);
    // A água do fundo aparece de raspão: telhas ali virariam ruído
    agua(o, [e, d], [canto(x0, z0), canto(x1, z0)], liso(cumeeira, 0.08));
    agua(o, [d, d], [canto(x1, z1), canto(x1, z0)], pintar);
    agua(o, [e, e], [canto(x0, z1), canto(x0, z0)], pintar);
  });
  const testa: Pintor = (_, v) => ({ m: beira, luz: v > grossura - PY ? 0.14 : -0.04 });
  o.junto(() => {
    o.placa([x0, y - grossura, z1], [1, 0, 0], [0, 1, 0], [x1 - x0, grossura], testa);
    o.placa([x1, y - grossura, z1], [0, 0, -1], [0, 1, 0], [z1 - z0, grossura], testa);
  });
  const telhaDeCanto: Pintor = (u) => ({ m: cumeeira, luz: u % 0.36 < PX ? -0.25 : 0.06 });
  if (tam(sub(d, e)) > 0.05) o.barra(e, d, 0.1, telhaDeCanto);
  for (const [de, ate] of [[d, canto(x1, z1)], [e, canto(x0, z1)], [d, canto(x1, z0)]] as const) o.barra(de, ate, 0.075, telhaDeCanto);
}

/** Puxado: uma água que desce para +x, da parede até os postes. */
export function puxado(o: Obra, [x0, x1]: readonly [number, number], [z0, z1]: readonly [number, number], [de, ate]: readonly [number, number], pintar: Pintor, beira: Material = VIGA): void {
  const grossura = 0.14;
  o.junto(() => {
    agua(o, [[x0, de, z1], [x0, de, z0]], [[x1, ate, z1], [x1, ate, z0]], pintar);
    o.placa([x1, ate - grossura, z1], [0, 0, -1], [0, 1, 0], [z1 - z0, grossura], (_, v) => ({ m: beira, luz: v > grossura - PY ? 0.14 : 0 }));
    o.placa([x0, 0, z1], [1, 0, 0], [0, 1, 0], [[0, de], [0, de - grossura], [x1 - x0, ate - grossura], [x1 - x0, ate]], liso(beira, 0.08));
  });
}

/** Tronco fino que se curva por vários pontos, afinando. */
export function curva(o: Obra, pontos: readonly V3[], r0: number, r1: number, pintar: Pintor): void {
  o.junto(() => {
    for (let i = 1; i < pontos.length; i++) {
      const r = (k: number) => r0 + ((r1 - r0) * k) / (pontos.length - 1);
      const [a, b] = [pontos[i - 1]!, pontos[i]!];
      // Em dois passos, para a grossura mudar sem degrau
      const meio = vez(som(a, b), 0.5);
      o.barra(a, meio, r(i - 1), pintar);
      o.barra(meio, b, r(i - 0.5), pintar);
    }
  });
}

export const arcoDePontos = (quantos: number, em: (f: number) => V3): V3[] => Array.from({ length: quantos + 1 }, (_, i) => em(i / quantos));
