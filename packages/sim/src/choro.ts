import { FICHAS, tentarAtacar, type Inimigo, type Visao } from './inimigos.ts';
import { frear, irPara, mudarDeEstado, olharPara } from './locomocao.ts';
import type { Mundo } from './mundo.ts';
import { atirar, VELOCIDADE_DA_LAGRIMA } from './projeteis.ts';
import { sortear } from './sorteio.ts';

const PERTO_DEMAIS = 4.5;
const LONGE_DEMAIS = 9.5;
const TRAVA_DO_CHORO = 0.25;

/** Fica longe e lança uma lágrima lenta que atravessa paredes. Por isso não precisa ver o jogador. */
export function agirComoChoro(choro: Inimigo, mundo: Mundo, visao: Visao): void {
  const { jogador, distancia } = visao;
  const ficha = FICHAS.choro;
  switch (choro.estado) {
    case 'preparando':
      frear(choro);
      if (choro.tempo < ficha.preparo - TRAVA_DO_CHORO) olharPara(choro, jogador.x, jogador.z);
      if (choro.tempo < ficha.preparo) return;
      atirar(mundo, 'lagrima', 0, choro, { velocidade: VELOCIDADE_DA_LAGRIMA, dano: ficha.dano * choro.forca });
      return mudarDeEstado(choro, 'recuperando');
    case 'recuperando':
      frear(choro);
      if (choro.tempo < ficha.recuperacao) return;
      choro.recarga = 1.2 + sortear(mundo) * 1.6;
      return mudarDeEstado(choro, 'perseguindo');
    default:
      if (distancia < ficha.alcance && tentarAtacar(choro, mundo)) return;
      if (distancia < PERTO_DEMAIS) return irPara(choro, jogador.x, jogador.z, -ficha.velocidade);
      if (distancia > LONGE_DEMAIS) return irPara(choro, visao.x, visao.z, ficha.velocidade);
      frear(choro);
      return olharPara(choro, jogador.x, jogador.z);
  }
}
