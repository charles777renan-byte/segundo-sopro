import { FICHAS, RAIO_DO_IMPACTO } from '@segundo-sopro/sim';
import { cor } from './arte/cores.ts';
import type { Marcas } from './marcas.ts';
import type { Vista } from './rede/vista.ts';

const PERIGO = cor('#ff5a36');
const ALCANCE_DA_LINHA = 10;
/** Quanto o aviso aparece por cima de quem está em cima dele. */
const POR_CIMA = 0.4;

/** Todo ataque forte é avisado no chão. A marca enche até o momento do golpe. */
export function desenharAvisos({ inimigos }: Pick<Vista, 'inimigos'>, marcas: Marcas): void {
  for (const inimigo of inimigos) {
    if (inimigo.estado !== 'preparando' || inimigo.tipo === 'rato') continue;
    const progresso = Math.min(1, inimigo.tempo / FICHAS[inimigo.tipo].preparo);
    const { x, z, raio, olharX, olharZ, alvoX, alvoZ } = inimigo;
    if (inimigo.tipo === 'espantalho') {
      marcas.circulo(alvoX, alvoZ, RAIO_DO_IMPACTO, progresso, PERIGO, POR_CIMA);
    } else {
      marcas.linha(x + olharX * raio, z + olharZ * raio, olharX, olharZ, ALCANCE_DA_LINHA, progresso, PERIGO, POR_CIMA);
    }
  }
}
