/** Como uma pata de bicho anda. O tempo vai de 0 a 1, e no zero ela toca o chão. */
export interface Galope {
  /** Metros que o corpo avança em um ciclo. */
  metros: number;
  /** Parte do ciclo em que a pata fica no chão. */
  apoio: number;
  /** Quanto ela sobe no ar, em metros. */
  alto: number;
}

/**
 * Frente e altura da pata em relação ao meio do passo dela. No chão, vai para trás na velocidade do corpo, e
 * por isso não escorrega; no ar, sai e chega nessa mesma velocidade.
 */
export function pisada({ metros, apoio, alto }: Galope, tempo: number): { y: number; z: number } {
  const t = ((tempo % 1) + 1) % 1;
  const meio = (metros * apoio) / 2;
  if (t <= apoio) return { y: 0, z: meio - metros * t };
  const k = (t - apoio) / (1 - apoio);
  const puxada = -metros * (1 - apoio);
  const [k2, k3] = [k * k, k * k * k];
  const z = (2 * k3 - 3 * k2 + 1) * -meio + (k3 - 2 * k2 + k) * puxada + (3 * k2 - 2 * k3) * meio + (k3 - k2) * puxada;
  return { y: alto * Math.sin(Math.PI * k) ** 1.3, z };
}
