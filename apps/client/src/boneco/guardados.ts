/** Guarda o que foi usado por último até um peso máximo. Os mais recentes ficam mesmo que passem dele. */
export class Guardados<V> {
  readonly #itens = new Map<string, V>();
  readonly #peso: (v: V) => number;
  readonly #maximo: number;
  readonly #minimo: number;

  constructor(peso: (v: V) => number, maximo: number, minimo: number) {
    this.#peso = peso;
    this.#maximo = maximo;
    this.#minimo = minimo;
  }

  pegar(chave: string): V | undefined {
    const item = this.#itens.get(chave);
    if (item === undefined) return undefined;
    this.#itens.delete(chave);
    this.#itens.set(chave, item);
    return item;
  }

  por(chave: string, item: V): void {
    this.#itens.delete(chave);
    this.#itens.set(chave, item);
    let soma = 0;
    for (const v of this.#itens.values()) soma += this.#peso(v);
    for (const [antiga, v] of this.#itens) {
      if (soma <= this.#maximo || this.#itens.size <= this.#minimo) break;
      this.#itens.delete(antiga);
      soma -= this.#peso(v);
    }
  }
}
