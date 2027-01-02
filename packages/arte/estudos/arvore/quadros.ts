import type { TipoDePonto } from '@segundo-sopro/arvore';

/** A ordem dos desenhos dos pontos na folha: o gerador e a página contam com a mesma. */
export const LADO_DA_PECA = 76;
const TIPOS: readonly TipoDePonto[] = ['broto', 'fruto', 'final', 'juramento'];
const CORES = ['brasa', 'vendaval', 'raiz', 'arma'] as const;
const ESTADOS = ['apagado', 'perto', 'aceso'] as const;
export type Cor = (typeof CORES)[number];
export type Estado = (typeof ESTADOS)[number];
export const ORDEM_DAS_PECAS = TIPOS.flatMap((tipo) => CORES.flatMap((cor) => ESTADOS.map((estado) => [tipo, cor, estado] as const)));
export const quadroDa = (tipo: TipoDePonto, cor: Cor, estado: Estado): number => TIPOS.indexOf(tipo) * 12 + CORES.indexOf(cor) * 3 + ESTADOS.indexOf(estado);
