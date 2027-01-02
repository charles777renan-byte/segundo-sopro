import type { Group, Mesh } from 'three';
import type { FolhaAnimada } from '../arte/carregar.ts';
import { LoteDeSprites } from '../sprites.ts';

const COR_DO_SOPRO = '#7fe0d4';
/** Os três conjuntos de quem joga e mais um, para quem mexe na bolsa. */
const MONTADAS = 4;

/** O que a placa de vídeo precisa para desenhar um personagem com uma folha: corpo, rastro e silhueta. */
export interface Roupa {
  corpo: LoteDeSprites;
  vultos: LoteDeSprites;
  silhueta: Mesh;
}

export function criarRoupa(folha: FolhaAnimada, nome: string, grupo: Group): Roupa {
  const corpo = new LoteDeSprites(folha, 1);
  const vultos = corpo.criarVultos(COR_DO_SOPRO, 16);
  vultos.malha.name = `vultos de ${nome}`;
  const silhueta = corpo.criarSilhueta(COR_DO_SOPRO);
  grupo.add(corpo.malha, vultos.malha, silhueta);
  return { corpo, vultos, silhueta };
}

/** As roupas em camadas de um personagem. Guarda as últimas: trocar de conjunto não refaz nada. */
export class RoupasMontadas {
  readonly #grupo: Group;
  readonly #montadas = new Map<FolhaAnimada, Roupa>();

  constructor(grupo: Group) {
    this.#grupo = grupo;
  }

  get todas(): Iterable<Roupa> {
    return this.#montadas.values();
  }

  /** As que estão em `emUso` nunca saem: o rastro de quem correu ainda pode estar na tela. */
  de(folha: FolhaAnimada, emUso: ReadonlySet<Roupa>): Roupa {
    const roupa = this.#montadas.get(folha) ?? criarRoupa(folha, 'boneco', this.#grupo);
    this.#montadas.delete(folha);
    this.#montadas.set(folha, roupa);
    for (const [antiga, r] of this.#montadas) {
      if (this.#montadas.size <= MONTADAS) break;
      if (r === roupa || emUso.has(r)) continue;
      this.#montadas.delete(antiga);
      this.#soltar(r);
    }
    return roupa;
  }

  /** Devolve a memória da placa de vídeo. Se outro personagem usa a mesma folha, ela sobe de novo sozinha. */
  #soltar({ corpo, vultos, silhueta }: Roupa): void {
    this.#grupo.remove(corpo.malha, vultos.malha, silhueta);
    for (const { malha } of [corpo, vultos]) {
      malha.geometry.dispose();
      malha.material.dispose();
    }
    (silhueta.material as typeof corpo.malha.material).dispose();
    const { uFolha, uPaleta } = corpo.malha.material.uniforms;
    uFolha?.value?.dispose();
    uPaleta?.value?.dispose();
  }

  limpar(): void {
    for (const roupa of this.#montadas.values()) this.#soltar(roupa);
    this.#montadas.clear();
  }
}
