/** Linha da folha de sprites para uma direção no chão. A linha 0 olha para +z. */
export function linhaDaDirecao(x: number, z: number, direcoes: number): number {
  const voltas = Math.atan2(x, z) / (Math.PI * 2);
  return (Math.round(voltas * direcoes) + direcoes) % direcoes;
}
