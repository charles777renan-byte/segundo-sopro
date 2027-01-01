import { cruzar, escalar, uni, type V3 } from '../vetores.ts';
import type { Superficie } from './obra.ts';

const CASAS = 48;

/** Diz se há algo entre um ponto e uma luz distante. As superfícies ficam separadas em casas, vistas da luz. */
export class Sombreador {
  readonly #direcao: V3;
  readonly #a: V3;
  readonly #b: V3;
  readonly #casas: Superficie[][] = Array.from({ length: CASAS * CASAS }, () => []);
  readonly #de: readonly [number, number];
  readonly #lado: readonly [number, number];

  constructor(superficies: readonly Superficie[], direcao: V3) {
    this.#direcao = direcao;
    this.#a = uni(cruzar([0, 1, 0], direcao));
    this.#b = cruzar(direcao, this.#a);
    const caixas = superficies.map(({ cantos }) => {
      const us = cantos.map((p) => escalar(p, this.#a));
      const vs = cantos.map((p) => escalar(p, this.#b));
      return [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)] as const;
    });
    const menor = (i: 0 | 1) => caixas.reduce((n, c) => Math.min(n, c[i]), Infinity) - 0.01;
    const maior = (i: 2 | 3) => caixas.reduce((n, c) => Math.max(n, c[i]), -Infinity) + 0.01;
    this.#de = [menor(0), menor(1)];
    this.#lado = [(maior(2) - this.#de[0]) / CASAS, (maior(3) - this.#de[1]) / CASAS];
    superficies.forEach((superficie, i) => {
      const [u0, v0, u1, v1] = caixas[i]!;
      const casa = (valor: number, eixo: 0 | 1) => Math.max(0, Math.min(CASAS - 1, Math.floor((valor - this.#de[eixo]) / this.#lado[eixo])));
      for (let v = casa(v0, 1); v <= casa(v1, 1); v++) {
        for (let u = casa(u0, 0); u <= casa(u1, 0); u++) this.#casas[v * CASAS + u]!.push(superficie);
      }
    });
  }

  tapa(p: V3, ate: number): boolean {
    const u = Math.floor((escalar(p, this.#a) - this.#de[0]) / this.#lado[0]);
    const v = Math.floor((escalar(p, this.#b) - this.#de[1]) / this.#lado[1]);
    if (u < 0 || v < 0 || u >= CASAS || v >= CASAS) return false;
    const d = this.#direcao;
    for (const superficie of this.#casas[v * CASAS + u]!) {
      const encontro = superficie.encontrar(p, d, 0.01);
      if (!encontro || encontro.t > ate) continue;
      if (!superficie.vazada) return true;
      const onde: V3 = [p[0] + d[0] * encontro.t, p[1] + d[1] * encontro.t, p[2] + d[2] * encontro.t];
      if (superficie.pintar(encontro.u, encontro.v, { p: onde, px: 0, py: 0 })) return true;
    }
    return false;
  }
}
