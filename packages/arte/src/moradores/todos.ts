import { anselmo } from './anselmo.ts';
import { bento } from './bento.ts';
import { corva } from './corva.ts';
import { dalia } from './dalia.ts';
import type { Morador } from './gente.ts';
import { gorete } from './gorete.ts';
import { isaure } from './isaure.ts';
import { lia } from './lia.ts';
import { mariel } from './mariel.ts';
import { odalia } from './odalia.ts';
import { ontem } from './ontem.ts';
import { pilar } from './pilar.ts';
import { pipa } from './pipa.ts';
import { tobias } from './tobias.ts';
import { zita } from './zita.ts';

/** Os moradores de Halmere, com o mesmo id de `docs/conteudo/historia.json`. */
export const MORADORES = {
  odalia, lia, corva, bento, isaure, mariel, ontem, tobias, dalia, gorete, pilar, anselmo, zita, pipa,
} satisfies Record<string, Morador>;
export type IdDeMorador = keyof typeof MORADORES;
