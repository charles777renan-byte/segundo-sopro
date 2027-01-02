import { acaso } from '../arte/cores.ts';
import { LADO_DO_PEDACO } from './pecas.ts';

const ESPACO = 0.85;

export interface Moita {
  x: number;
  z: number;
  /** Qual dos desenhos de moita. */
  variacao: number;
  /** Atraso do vento: a onda atravessa o trigal. */
  onda: number;
}

/** As moitas de um pedaço do mapa, sempre as mesmas. Só nasce trigo onde o terreno é trigal. */
export function plantar(coluna: number, linha: number, variacoes: number, ehTrigal: (x: number, z: number) => boolean): Moita[] {
  const moitas: Moita[] = [];
  const [x0, z0] = [coluna * LADO_DO_PEDACO, linha * LADO_DO_PEDACO];
  for (let j = Math.ceil(z0 / ESPACO); j * ESPACO < z0 + LADO_DO_PEDACO; j++) {
    for (let i = Math.ceil(x0 / ESPACO); i * ESPACO < x0 + LADO_DO_PEDACO; i++) {
      const x = i * ESPACO + (acaso(i, j, 31) - 0.5) * 0.6;
      const z = j * ESPACO + (acaso(i, j, 32) - 0.5) * 0.6;
      if (!ehTrigal(x, z)) continue;
      moitas.push({
        x,
        z,
        variacao: Math.floor(acaso(i, j, 33) * variacoes),
        onda: Math.floor((x - z) * 0.35 + acaso(i, j, 34) * 1.2 + 1000),
      });
    }
  }
  return moitas;
}
