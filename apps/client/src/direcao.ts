/** Linha da folha de sprites para uma direção no chão. A linha 0 olha para +z. */
export function linhaDaDirecao(x: number, z: number, direcoes: number): number {
  const voltas = Math.atan2(x, z) / (Math.PI * 2);
  return (Math.round(voltas * direcoes) + direcoes) % direcoes;
}

/** A direção em que alguém está desenhado, e quanto falta para poder passar à vizinha. */
export interface Virada {
  /** Linha da folha. Antes do primeiro desenho, não há nenhuma. */
  linha: number | undefined;
  espera: number;
}

/** Segundos em cada direção vizinha enquanto o corpo se vira. */
const TEMPO_DA_VIRADA = 0.035;
/** Quanto o olhar passa da divisa entre duas direções antes de o corpo virar, em direções: sem isto, ele treme. */
const FOLGA_DA_VIRADA = 0.1;

/** O corpo passa depressa pelas direções vizinhas, pelo lado mais curto, em vez de saltar. */
export function virarAosPoucos(virada: Virada, x: number, z: number, direcoes: number, segundos: number, porDirecao = TEMPO_DA_VIRADA): number {
  const alvo = (Math.atan2(x, z) / (Math.PI * 2)) * direcoes;
  let linha = virada.linha ?? linhaDaDirecao(x, z, direcoes);
  virada.espera = Math.max(0, virada.espera - segundos);
  for (;;) {
    // Menos de meia volta para um lado ou para o outro
    const falta = ((alvo - linha + direcoes * 2.5) % direcoes) - direcoes / 2;
    if (virada.espera > 0 || Math.abs(falta) < 0.5 + FOLGA_DA_VIRADA) break;
    linha = (linha + Math.sign(falta) + direcoes) % direcoes;
    virada.espera += porDirecao;
  }
  virada.linha = linha;
  return linha;
}

/** Quem ataca já sai virado para o golpe. */
export function virarNaHora(virada: Virada, x: number, z: number, direcoes: number): number {
  virada.espera = 0;
  return (virada.linha = linhaDaDirecao(x, z, direcoes));
}
