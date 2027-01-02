import { ferirJogador } from './dano.ts';
import { FICHAS, tentarAtacar, type Inimigo, type Visao } from './inimigos.ts';
import { frear, irPara, mudarDeEstado, olharPara } from './locomocao.ts';
import type { Mundo } from './mundo.ts';

export const RAIO_DO_IMPACTO = 1.9;
/** O golpe cai à frente dele, mais ou menos onde o jogador estava. */
const DISTANCIA_DO_IMPACTO = 1.7;
/** Quem lhe dá as costas é perseguido mais depressa. Quem o provoca, também. */
const PRESSA = 2;

/** Anda devagar, marca um círculo no chão e bate nele com os dois braços. */
export function agirComoEspantalho(espantalho: Inimigo, mundo: Mundo, visao: Visao): void {
  const { jogador } = visao;
  const ficha = FICHAS.espantalho;

  switch (espantalho.estado) {
    case 'perseguindo': {
      if (visao.direto && visao.distancia < ficha.alcance && tentarAtacar(espantalho, mundo)) {
        olharPara(espantalho, jogador.x, jogador.z);
        const ate = Math.min(visao.distancia, DISTANCIA_DO_IMPACTO);
        espantalho.alvoX = espantalho.x + espantalho.olharX * ate;
        espantalho.alvoZ = espantalho.z + espantalho.olharZ * ate;
        return;
      }
      const ladoX = espantalho.x - jogador.x;
      const ladoZ = espantalho.z - jogador.z;
      const deCostas = ladoX * jogador.olharX + ladoZ * jogador.olharZ < 0;
      const pressa = deCostas || espantalho.provocado > 0 ? PRESSA : 1;
      return irPara(espantalho, visao.x, visao.z, ficha.velocidade * pressa);
    }

    case 'preparando': {
      frear(espantalho);
      if (espantalho.tempo < ficha.preparo) return;
      const { alvoX: x, alvoZ: z } = espantalho;
      mundo.eventos.push({ tipo: 'impacto', x, z, raio: RAIO_DO_IMPACTO });
      // Fere todos os que estão nela. Vale o centro do jogador: encostar só a beirada do corpo na marca não conta
      for (const perto of mundo.jogadores) {
        if (Math.hypot(perto.x - x, perto.z - z) < RAIO_DO_IMPACTO) ferirJogador(mundo, perto, ficha.dano * espantalho.forca, espantalho, true);
      }
      return mudarDeEstado(espantalho, 'recuperando');
    }

    case 'atacando':
    case 'recuperando':
    default:
      frear(espantalho);
      if (espantalho.tempo >= ficha.recuperacao) mudarDeEstado(espantalho, 'perseguindo');
      return;
  }
}
