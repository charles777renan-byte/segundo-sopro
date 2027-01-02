import { virarAosPoucos, virarNaHora, type Virada } from './direcao.ts';

/** O que se lembra de cada inimigo entre um desenho e outro. */
interface Passada extends Virada {
  x: number;
  z: number;
  /** Metros que as pernas dele já andaram. */
  andou: number;
  /** O último desenho em que ele apareceu. */
  visto: number;
}

interface Andarilho {
  id: number;
  estado: string;
  velX: number;
  velZ: number;
  olharX: number;
  olharZ: number;
}

/** Empurrado ou preso no bando, ele ainda tenta andar: as pernas não param no ar. */
const NO_MINIMO = 0.35;
/** Mais do que isto de uma vez não é andar: é ser posto em outro lugar. Em metros. */
const SALTO = 1;

/**
 * As pernas seguem a distância que cada um andou de verdade, e não o relógio: o pé não escorrega quando a
 * velocidade muda ou quando algo está no caminho. Quem some da tela é esquecido.
 */
export class Passadas {
  readonly #de = new Map<number, Passada>();
  #desenho = 0;

  get lembrados(): number {
    return this.#de.size;
  }

  /** Chamar uma vez para cada um em cada desenho, com o lugar em que ele aparece. */
  seguir({ id, estado, velX, velZ, olharX, olharZ }: Andarilho, x: number, z: number, direcoes: number, segundos: number): Readonly<Passada> {
    let passada = this.#de.get(id);
    if (!passada) this.#de.set(id, (passada = { x, z, andou: 0, visto: 0, linha: undefined, espera: 0 }));
    const paraFrente = (x - passada.x) * olharX + (z - passada.z) * olharZ;
    const querAndar = Math.hypot(velX, velZ) * segundos;
    if (querAndar > 0 && paraFrente < SALTO) passada.andou += Math.max(paraFrente, querAndar * NO_MINIMO);
    passada.x = x;
    passada.z = z;
    passada.visto = this.#desenho;
    // O golpe sai para onde vai acertar
    if (estado === 'atacando') virarNaHora(passada, olharX, olharZ, direcoes);
    else virarAosPoucos(passada, olharX, olharZ, direcoes, segundos);
    return passada;
  }

  /** No fim de cada desenho. */
  esquecerQuemSaiu(presentes: number): void {
    if (this.#de.size > presentes) for (const [id, { visto }] of this.#de) if (visto !== this.#desenho) this.#de.delete(id);
    this.#desenho++;
  }
}
