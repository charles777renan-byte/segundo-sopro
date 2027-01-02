import { FICHAS, tentarAtacar, type Inimigo, type Visao } from './inimigos.ts';
import { frear, irPara, mudarDeEstado, olharPara } from './locomocao.ts';
import type { Mundo } from './mundo.ts';
import { atirar } from './projeteis.ts';
import { sortear } from './sorteio.ts';

/** Provocado, larga a distância e vem para cima sem atirar. */
const PRESSA = 1.5;
const COLADO = 1.2;
const PERTO_DEMAIS = 5.5;
const LONGE_DEMAIS = 9;
/** No fim do preparo a mira trava. É o tempo que o jogador tem para sair da linha. */
export const TRAVA_DA_MIRA = 0.3;
export const VELOCIDADE_DA_FLECHA = 13;

/** Mantém distância, mira com um aviso no chão e atira. */
export function agirComoArqueiro(arqueiro: Inimigo, mundo: Mundo, visao: Visao): void {
  const { jogador } = visao;
  const ficha = FICHAS.arqueiro;

  switch (arqueiro.estado) {
    case 'perseguindo':
      if (arqueiro.provocado > 0) {
        if (visao.distancia > COLADO) return irPara(arqueiro, visao.x, visao.z, ficha.velocidade * PRESSA);
        return frear(arqueiro);
      }
      if (visao.distancia < PERTO_DEMAIS) return irPara(arqueiro, jogador.x, jogador.z, -ficha.velocidade);
      if (visao.direto && visao.distancia < ficha.alcance && tentarAtacar(arqueiro, mundo)) return;
      if (!visao.direto || visao.distancia > LONGE_DEMAIS) return irPara(arqueiro, visao.x, visao.z, ficha.velocidade);
      frear(arqueiro);
      return olharPara(arqueiro, jogador.x, jogador.z);

    case 'preparando':
      frear(arqueiro);
      if (arqueiro.tempo < ficha.preparo - TRAVA_DA_MIRA) olharPara(arqueiro, jogador.x, jogador.z);
      if (arqueiro.tempo < ficha.preparo) return;
      atirar(mundo, 'flecha', 0, arqueiro, { velocidade: VELOCIDADE_DA_FLECHA, dano: ficha.dano * arqueiro.forca });
      return mudarDeEstado(arqueiro, 'recuperando');

    case 'atacando':
    case 'recuperando':
    default:
      frear(arqueiro);
      if (arqueiro.tempo < ficha.recuperacao) return;
      arqueiro.recarga = 0.8 + sortear(mundo) * 1.4;
      return mudarDeEstado(arqueiro, 'perseguindo');
  }
}
