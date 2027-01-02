import { ferirJogador } from './dano.ts';
import { FICHAS, tentarAtacar, type Inimigo, type Visao } from './inimigos.ts';
import { frear, irPara, mudarDeEstado, olharPara } from './locomocao.ts';
import type { Mundo } from './mundo.ts';
import { sortear } from './sorteio.ts';

/** Provocado, corre mais. */
const PRESSA = 1.3;
const DURACAO_DO_BOTE = 0.22;
const VELOCIDADE_DO_BOTE = 9;
const FOLGA_DA_MORDIDA = 0.12;
/** Perto do jogador, cada rato procura um lugar diferente em volta dele, e o bando fecha o cerco. */
const DISTANCIA_DO_CERCO = 5;
const RAIO_DO_CERCO = 1.3;
/** Sem vaga para atacar, eles esperam em camadas em vez de se espremer na primeira fila. */
const CAMADAS_DE_ESPERA = 4;
const LARGURA_DA_CAMADA = 0.7;
const ANGULO_ENTRE_LUGARES = 2.4;

/** O rato e o Sussurro. Corre até o jogador, encolhe-se e dá um bote em linha reta. */
export function agirComoEnxame(rato: Inimigo, mundo: Mundo, visao: Visao): void {
  const { jogador } = visao;
  const ficha = FICHAS[rato.tipo];

  switch (rato.estado) {
    case 'perseguindo': {
      const velocidade = ficha.velocidade * (rato.provocado > 0 ? PRESSA : 1);
      if (visao.direto && visao.distancia < ficha.alcance && tentarAtacar(rato, mundo)) return;
      if (!visao.direto || visao.distancia > DISTANCIA_DO_CERCO) {
        return irPara(rato, visao.x, visao.z, velocidade);
      }
      const angulo = rato.id * ANGULO_ENTRE_LUGARES;
      const temVaga = rato.recarga <= 0 && mundo.atacando[jogador.id]![rato.tipo] < ficha.simultaneos;
      const raio = RAIO_DO_CERCO + (temVaga ? 0 : (rato.id % CAMADAS_DE_ESPERA) * LARGURA_DA_CAMADA);
      const x = jogador.x + Math.cos(angulo) * raio;
      const z = jogador.z + Math.sin(angulo) * raio;
      if (Math.hypot(x - rato.x, z - rato.z) > 0.3) return irPara(rato, x, z, velocidade);
      frear(rato);
      return olharPara(rato, jogador.x, jogador.z);
    }

    case 'preparando':
      frear(rato);
      olharPara(rato, jogador.x, jogador.z);
      if (rato.tempo < ficha.preparo) return;
      // A direção trava aqui: quem saiu da frente durante o aviso escapa
      rato.velX = rato.olharX * VELOCIDADE_DO_BOTE;
      rato.velZ = rato.olharZ * VELOCIDADE_DO_BOTE;
      return mudarDeEstado(rato, 'atacando');

    case 'atacando':
      if (visao.distancia < rato.raio + jogador.raio + FOLGA_DA_MORDIDA) {
        ferirJogador(mundo, jogador, ficha.dano * rato.forca, rato);
        rato.velX = rato.velZ = 0;
        return mudarDeEstado(rato, 'recuperando');
      }
      if (rato.tempo >= DURACAO_DO_BOTE) mudarDeEstado(rato, 'recuperando');
      return;

    default:
    case 'recuperando':
      frear(rato);
      if (rato.tempo < ficha.recuperacao) return;
      rato.recarga = sortear(mundo) * 0.8;
      return mudarDeEstado(rato, 'perseguindo');
  }
}
