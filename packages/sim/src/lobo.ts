import { ferirJogador } from './dano.ts';
import { FICHAS, tentarAtacar, type Inimigo, type Visao } from './inimigos.ts';
import { frear, irPara, mudarDeEstado, olharPara } from './locomocao.ts';
import type { Mundo } from './mundo.ts';
import { sortear } from './sorteio.ts';

const VELOCIDADE_DO_BOTE = 13;
const DURACAO_DO_BOTE = 0.42;
/** Metros que o bote percorre: é o tamanho do aviso no chão. */
export const ALCANCE_DO_BOTE = VELOCIDADE_DO_BOTE * DURACAO_DO_BOTE;
/** A direção trava antes do bote: é o tempo de sair da linha. */
const TRAVA = 0.3;
const FOLGA_DA_MORDIDA = 0.15;
const RAIO_DO_CERCO = 3.8;
/** Um pela frente e dois pelos lados. */
const LADOS = [0, 2, -2] as const;

export function agirComoLobo(lobo: Inimigo, mundo: Mundo, visao: Visao): void {
  const { jogador } = visao;
  const ficha = FICHAS.lobo;
  switch (lobo.estado) {
    case 'preparando':
      frear(lobo);
      if (lobo.tempo < ficha.preparo - TRAVA) olharPara(lobo, jogador.x, jogador.z);
      if (lobo.tempo < ficha.preparo) return;
      lobo.velX = lobo.olharX * VELOCIDADE_DO_BOTE;
      lobo.velZ = lobo.olharZ * VELOCIDADE_DO_BOTE;
      return mudarDeEstado(lobo, 'atacando');
    case 'atacando':
      if (visao.distancia < lobo.raio + jogador.raio + FOLGA_DA_MORDIDA) {
        ferirJogador(mundo, jogador, ficha.dano * lobo.forca, lobo);
        lobo.velX = lobo.velZ = 0;
        return mudarDeEstado(lobo, 'recuperando');
      }
      if (lobo.tempo >= DURACAO_DO_BOTE) mudarDeEstado(lobo, 'recuperando');
      return;
    case 'recuperando':
      frear(lobo);
      if (lobo.tempo < ficha.recuperacao) return;
      lobo.recarga = 0.6 + sortear(mundo) * 1.2;
      return mudarDeEstado(lobo, 'perseguindo');
    default: {
      if (!visao.direto || visao.distancia > RAIO_DO_CERCO * 2.2) return irPara(lobo, visao.x, visao.z, ficha.velocidade);
      if (visao.distancia < ficha.alcance && tentarAtacar(lobo, mundo)) return;
      // Fica no lado que lhe cabe, contado a partir de para onde o jogador olha
      const angulo = Math.atan2(jogador.olharX, jogador.olharZ) + LADOS[lobo.id % LADOS.length]!;
      const [x, z] = [jogador.x + Math.sin(angulo) * RAIO_DO_CERCO, jogador.z + Math.cos(angulo) * RAIO_DO_CERCO];
      if (Math.hypot(x - lobo.x, z - lobo.z) > 0.6) return irPara(lobo, x, z, ficha.velocidade);
      frear(lobo);
      return olharPara(lobo, jogador.x, jogador.z);
    }
  }
}
