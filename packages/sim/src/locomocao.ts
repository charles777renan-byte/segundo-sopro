import { DT } from './constantes.ts';
import type { EstadoDeInimigo, Inimigo } from './inimigos.ts';

/** Quanto maior, mais rápido ele muda de direção. */
const AGILIDADE = 9;
/** Quanto do movimento se perde por segundo ao frear ou ser empurrado. */
const ATRITO = 9;

export function mudarDeEstado(inimigo: Inimigo, estado: EstadoDeInimigo): void {
  inimigo.estado = estado;
  inimigo.tempo = 0;
}

/** Quanto um Comandante por perto apressa os outros. */
const PRESSA_DO_COMANDANTE = 1.3;

/** Anda na direção de um ponto. Velocidade negativa se afasta dele. */
export function irPara(inimigo: Inimigo, x: number, z: number, velocidade: number): void {
  const dx = x - inimigo.x;
  const dz = z - inimigo.z;
  const distancia = Math.hypot(dx, dz) || 1;
  const quanto = Math.min(1, AGILIDADE * DT);
  const rapida = velocidade * (inimigo.lento > 0 ? 0.5 : 1) * (inimigo.apressado > 0 ? PRESSA_DO_COMANDANTE : 1);
  inimigo.velX += ((dx / distancia) * rapida - inimigo.velX) * quanto;
  inimigo.velZ += ((dz / distancia) * rapida - inimigo.velZ) * quanto;
  const rapidez = Math.hypot(inimigo.velX, inimigo.velZ);
  if (rapidez > 0.1) olharNaDirecao(inimigo, inimigo.velX / rapidez, inimigo.velZ / rapidez);
}

export function frear(inimigo: Inimigo): void {
  const resto = Math.max(0, 1 - ATRITO * DT);
  inimigo.velX *= resto;
  inimigo.velZ *= resto;
}

export function olharPara(inimigo: Inimigo, x: number, z: number): void {
  const dx = x - inimigo.x;
  const dz = z - inimigo.z;
  const distancia = Math.hypot(dx, dz);
  if (distancia > 0.01) olharNaDirecao(inimigo, dx / distancia, dz / distancia);
}

function olharNaDirecao(inimigo: Inimigo, x: number, z: number): void {
  inimigo.olharX = x;
  inimigo.olharZ = z;
}
