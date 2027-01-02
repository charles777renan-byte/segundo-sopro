import { cabe } from './acampamentos.ts';
import type { Arena } from './arena.ts';
import { RAIO_DO_JOGADOR } from './constantes.ts';

const CASA = 0.5;
/** Metros em volta da partida: a volta maior que isto não conta como caminho. */
const ALCANCE = 40;
const LADO = (2 * ALCANCE) / CASA + 1;
const MEIO = ALCANCE / CASA;
const VIZINHAS = [1, -1, LADO, -LADO] as const;
const FOLGA = RAIO_DO_JOGADOR - 0.02;

/** Responde se dá para chegar a um ponto a pé. Procura aos poucos, e guarda o que já procurou. */
export function alcanceAPe(arena: Arena, deX: number, deZ: number): (x: number, z: number) => boolean {
  const visto = new Uint8Array(LADO * LADO);
  const livre = (casa: number) => cabe({ arena }, deX + ((casa % LADO) - MEIO) * CASA, deZ + (Math.floor(casa / LADO) - MEIO) * CASA, FOLGA);
  const fila = [MEIO * LADO + MEIO];
  visto[fila[0]!] = 1;
  let lida = 0;

  return (x, z) => {
    if (!cabe({ arena }, x, z, FOLGA)) return false;
    const [a, b] = [Math.round((x - deX) / CASA) + MEIO, Math.round((z - deZ) / CASA) + MEIO];
    // Encostado em algo, a casa exata pode não servir: vale qualquer uma grudada nela
    const perto = [-1, 0, 1].flatMap((l) => [-1, 0, 1].map((c) => (b + l) * LADO + a + c));
    const chegou = () => perto.some((casa) => visto[casa] === 1);
    while (!chegou() && lida < fila.length) {
      const casa = fila[lida++]!;
      const coluna = casa % LADO;
      if (coluna === 0 || coluna === LADO - 1) continue;
      for (const passo of VIZINHAS) {
        const ali = casa + passo;
        if (ali < 0 || ali >= visto.length || visto[ali] || !livre(ali)) continue;
        visto[ali] = 1;
        fila.push(ali);
      }
    }
    return chegou();
  };
}
