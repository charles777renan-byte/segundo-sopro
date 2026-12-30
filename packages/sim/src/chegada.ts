import { DISTANCIA_MINIMA_DA_CHEGADA, DT, ESPERA_ENTRE_CHEGADAS } from './constantes.ts';
import { FICHAS, surgir } from './inimigos.ts';
import type { Mundo } from './mundo.ts';
import { sortear } from './sorteio.ts';

/** Repõe inimigos até a quantidade desejada. Eles saem do trigal, nunca em cima do jogador. */
export function avancarChegada(mundo: Mundo): void {
  if (mundo.jogador.vida <= 0 || mundo.inimigos.length >= mundo.inimigosDesejados) {
    mundo.esperaDaChegada = ESPERA_ENTRE_CHEGADAS;
    return;
  }
  mundo.esperaDaChegada -= DT;
  if (mundo.esperaDaChegada > 0) return;
  mundo.esperaDaChegada = ESPERA_ENTRE_CHEGADAS;

  const limiteX = mundo.arena.meiaLargura - FICHAS.rato.raio;
  const limiteZ = mundo.arena.meiaProfundidade - FICHAS.rato.raio;
  let x = 0;
  let z = 0;
  // O limite só importa em arenas pequenas demais para respeitar a distância
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const naLateral = sortear(mundo) < 0.5;
    const ponta = sortear(mundo) < 0.5 ? -1 : 1;
    const aoLongo = sortear(mundo) * 2 - 1;
    x = limiteX * (naLateral ? ponta : aoLongo);
    z = limiteZ * (naLateral ? aoLongo : ponta);
    if (Math.hypot(x - mundo.jogador.x, z - mundo.jogador.z) >= DISTANCIA_MINIMA_DA_CHEGADA) break;
  }
  surgir(mundo, 'rato', x, z);
}
