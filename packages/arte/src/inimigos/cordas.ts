import { material } from '../material.ts';
import type { Modelo } from '../modelo.ts';
import { apontar, em, misV, som, sub, uni, vez, type V3 } from '../vetores.ts';

const CANHAMO = material('#3b2818', '#73573a #ab8a5c #d8bb86 #f5e3b4');
const VOLTA = Math.PI * 2;

export { CANHAMO };

/** Laço de forca: a corda desce até o nó de várias voltas, e dele sai a argola. `cai` é para onde ela pende. */
export function forca(m: Modelo, comeco: V3, cai: V3, comprimento: number, raio: number, lado: V3, grosso = 0.032): void {
  const d = uni(cai);
  const no = som(comeco, vez(d, comprimento));
  m.grupo(0).cone(CANHAMO, comeco, no, grosso, grosso);
  for (let k = 0; k < 3; k++) {
    const o = som(no, vez(d, k * grosso * 1.9));
    m.grupo(0).cone(CANHAMO, o, som(o, vez(d, grosso * 0.7)), grosso * 1.9, grosso * 1.9, k === 1 ? -0.12 : 0.05);
  }
  argola(m, som(no, vez(d, grosso * 6 + raio)), d, lado, raio, grosso);
}

/** Volta de corda justa em volta de um braço ou de uma perna. */
export function anel(m: Modelo, a: V3, b: V3, t: number, raio: number): void {
  m.grupo(0).ovo(CANHAMO, apontar(misV(a, b, t), sub(b, a), [1, 0, 0]), [raio, 0.032, raio], -0.06);
}

export function argola(m: Modelo, centro: V3, cima: V3, lado: V3, raio: number, grosso: number): void {
  const b = apontar(centro, cima, lado);
  const partes = 9;
  const ponto = (k: number) => em(b, [Math.sin((VOLTA * k) / partes) * raio * 0.8, Math.cos((VOLTA * k) / partes) * raio, 0]);
  m.grupo(0.01);
  for (let k = 0; k < partes; k++) m.cone(CANHAMO, ponto(k), ponto(k + 1), grosso * 0.9, grosso * 0.9);
}

/** Corda solta no ar entre dois pontos, com uma barriga para cima ou para baixo. */
export function cordaNoAr(m: Modelo, a: V3, b: V3, barriga: number, grosso = 0.034): void {
  const partes = 7;
  const ponto = (t: number): V3 => som(misV(a, b, t), [0, barriga * 4 * t * (1 - t), 0]);
  m.grupo(0.01);
  for (let k = 0; k < partes; k++) m.cone(CANHAMO, ponto(k / partes), ponto((k + 1) / partes), grosso, grosso);
}

export const direcaoFinal = (a: V3, b: V3, barriga: number): V3 => uni(som(sub(b, a), [0, -barriga * 4, 0]));
