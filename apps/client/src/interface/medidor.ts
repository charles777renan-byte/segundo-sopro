/** Partes da barra por segundo: devagar o bastante para o olho ver o que se perdeu. */
const VELOCIDADE_DO_RASTRO = 0.4;
export const VIDA_BAIXA = 0.35;

/** O rastro claro desce atrás do valor, e sobe junto com ele. */
export const seguirRastro = (rastro: number, quanto: number, segundos: number): number =>
  Math.max(quanto, rastro - segundos * VELOCIDADE_DO_RASTRO);

/** Arredonda para cima: zero é só para quem caiu. */
export const fraseDoMedidor = (valor: number, maximo: number, extra = 0): string =>
  `${Math.ceil(Math.max(0, valor))}/${maximo}${extra > 0 ? `+${Math.ceil(extra)}` : ''}`;

/** Quanto a borda da tela acende, de 0 a 1, conforme a parte da vida que resta. */
export function forcaDoPerigo(vida: number): number {
  if (vida <= 0 || vida >= VIDA_BAIXA) return 0;
  return 0.35 + 0.65 * (1 - vida / VIDA_BAIXA);
}
