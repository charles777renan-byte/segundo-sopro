/** Ruído suave de 0 a 1, sempre igual para a mesma semente. Só contas exatas: dá o mesmo em qualquer computador. */
export function RUIDO(semente: number): (x: number, z: number) => number {
  const ponto = (x: number, z: number): number => {
    let n = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(semente, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const suave = (t: number) => t * t * (3 - 2 * t);
  const camada = (x: number, z: number): number => {
    const [x0, z0] = [Math.floor(x), Math.floor(z)];
    const [tx, tz] = [suave(x - x0), suave(z - z0)];
    const cima = ponto(x0, z0) * (1 - tx) + ponto(x0 + 1, z0) * tx;
    const baixo = ponto(x0, z0 + 1) * (1 - tx) + ponto(x0 + 1, z0 + 1) * tx;
    return cima * (1 - tz) + baixo * tz;
  };
  return (x, z) => camada(x, z) * 0.68 + camada(x * 2.1 + 17, z * 2.1 - 9) * 0.32;
}
