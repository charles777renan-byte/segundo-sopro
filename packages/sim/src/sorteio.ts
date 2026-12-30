/** Número de 0 a 1. A semente fica no mundo, então a mesma semente repete a mesma partida. */
export function sortear(dono: { semente: number }): number {
  dono.semente = (dono.semente + 0x6d2b79f5) | 0;
  let n = Math.imul(dono.semente ^ (dono.semente >>> 15), 1 | dono.semente);
  n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
}
