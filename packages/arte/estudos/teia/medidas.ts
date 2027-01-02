import { COMECO_DA_TEIA, PONTOS_DA_TEIA, REGIOES_DA_TEIA, RAIO_DA_TEIA, type RegiaoDaTeia, type TipoDePonto } from '@segundo-sopro/arvore';

// O que o gerador e a página usam juntos. Em pixels de arte.
export const PASSO = 26;
export const RAIO = Math.round((RAIO_DA_TEIA + 1.6) * PASSO);
export const LADO = (RAIO + 60) * 2;
export const MEIO = LADO / 2;
export type XY = readonly [number, number];
export const LUGARES: ReadonlyMap<string, XY> = new Map<string, XY>([
  [COMECO_DA_TEIA, [MEIO, MEIO]],
  ...PONTOS_DA_TEIA.map((p): [string, XY] => [p.id, [Math.round(MEIO + p.x * PASSO), Math.round(MEIO + p.y * PASSO)]]),
]);

/** As cores para o Charles comparar. */
export const TEMAS = ['noite', 'viva', 'beirada'] as const;
export type Tema = (typeof TEMAS)[number];

export const LADO_DA_PECA = 52;
export const TIPOS: readonly TipoDePonto[] = ['broto', 'fruto', 'final', 'juramento'];
export const ESTADOS = ['apagado', 'perto', 'aceso'] as const;
export type Estado = (typeof ESTADOS)[number];
/** Uma linha por região; em cada uma, os tipos, e em cada tipo os estados. */
export const quadroDa = (tipo: TipoDePonto, regiao: RegiaoDaTeia, estado: Estado): readonly [coluna: number, linha: number] => [TIPOS.indexOf(tipo) * 3 + ESTADOS.indexOf(estado), REGIOES_DA_TEIA.indexOf(regiao)];
