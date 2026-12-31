export type V3 = readonly [x: number, y: number, z: number];

export const som = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vez = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const escalar = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruzar = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const tam = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const uni = (a: V3): V3 => vez(a, 1 / (tam(a) || 1));
export const mis = (a: number, b: number, t: number): number => a + (b - a) * t;
export const misV = (a: V3, b: V3, t: number): V3 => som(a, vez(sub(b, a), t));
export const prender = (v: number, menor: number, maior: number): number => Math.max(menor, Math.min(maior, v));

/**
 * Um ponto com três eixos. Tudo no corpo é posto em relação a uma base.
 * No personagem, x aponta para a esquerda dele, y para cima e z para a frente.
 */
export interface Base {
  o: V3;
  x: V3;
  y: V3;
  z: V3;
}

export const base = (o: V3 = [0, 0, 0]): Base => ({ o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
/** Direção escrita nos eixos da base. */
export const rumo = (b: Base, [x, y, z]: V3): V3 => som(vez(b.x, x), som(vez(b.y, y), vez(b.z, z)));
/** Ponto escrito nos eixos da base. */
export const em = (b: Base, p: V3): V3 => som(b.o, rumo(b, p));
export const mover = (b: Base, p: V3): Base => ({ ...b, o: em(b, p) });

function girarPar(u: V3, v: V3, a: number): [V3, V3] {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [som(vez(u, c), vez(v, s)), som(vez(v, c), vez(u, -s))];
}
/** Inclina para a frente. */
export function inclinar(b: Base, a: number): Base {
  const [y, z] = girarPar(b.y, b.z, a);
  return { ...b, y, z };
}
/** Vira para a esquerda do personagem. */
export function virar(b: Base, a: number): Base {
  const [z, x] = girarPar(b.z, b.x, a);
  return { ...b, x, z };
}
/** Tomba para a direita do personagem. */
export function tombar(b: Base, a: number): Base {
  const [x, y] = girarPar(b.x, b.y, a);
  return { ...b, x, y };
}

/** Base com y ao longo de uma direção e x o mais perto possível de um lado. */
export function apontar(o: V3, direcao: V3, lado: V3): Base {
  const y = uni(direcao);
  let z = cruzar(lado, y);
  if (tam(z) < 1e-3) z = cruzar([0, 0, 1], y);
  z = uni(z);
  return { o, x: cruzar(y, z), y, z };
}

/** Junta do meio de um braço ou de uma perna. O polo diz para que lado ela dobra. */
export function dobrar(comeco: V3, alvo: V3, l1: number, l2: number, polo: V3): { meio: V3; fim: V3 } {
  let ate = sub(alvo, comeco);
  let n = tam(ate);
  const alcance = (l1 + l2) * 0.999;
  if (n > alcance) {
    ate = vez(ate, alcance / n);
    n = alcance;
  }
  const u = uni(ate);
  const p = uni(sub(polo, vez(u, escalar(polo, u))));
  const aoLongo = (l1 * l1 - l2 * l2 + n * n) / (2 * n);
  const paraFora = Math.sqrt(Math.max(0, l1 * l1 - aoLongo * aoLongo));
  return { meio: som(comeco, som(vez(u, aoLongo), vez(p, paraFora))), fim: som(comeco, ate) };
}
