import { Group } from 'three';
import type { Jogador } from '@segundo-sopro/sim';
import { desenharHeroi, DIRECOES_DO_HEROI, QUADROS_ANDANDO, QUADROS_PARADO } from './arte/heroi.ts';
import { desenharSombra } from './arte/sombra.ts';
import { criarMira } from './mira.ts';
import { paraTela } from './projecao.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from './sprites.ts';

/** Metros percorridos em um ciclo completo de passada. */
const PASSADA = 2.4;
const SEGUNDOS_POR_RESPIRO = 0.7;

export interface Heroi {
  grupo: Group;
  /** Onde ele foi desenhado neste quadro, em pixels de arte. */
  readonly lugar: { x: number; y: number };
  /** Fração de 0 a 1 entre o passo anterior e o atual da simulação. */
  atualizar(jogador: Jogador, fracao: number, segundos: number): void;
}

export function criarHeroi(): Heroi {
  const corpo = new LoteDeSprites(desenharHeroi(), 1);
  const sombra = new LoteDeSprites(desenharSombra(11), 1, { transparente: true });
  const mira = criarMira();
  const grupo = new Group();
  grupo.add(corpo.malha, sombra.malha, mira.malha, corpo.criarSilhueta('#7fe0d4'));

  const lugar = { x: 0, y: 0 };
  let ciclo = 0;
  let respiro = 0;

  return {
    grupo,
    lugar,
    atualizar(jogador, fracao, segundos) {
      const { olharX, olharZ, velX, velZ } = jogador;
      const x = jogador.xAnterior + (jogador.x - jogador.xAnterior) * fracao;
      const z = jogador.zAnterior + (jogador.z - jogador.zAnterior) * fracao;
      Object.assign(lugar, paraTela(x, z));

      const voltas = Math.atan2(olharX, olharZ) / (Math.PI * 2);
      const direcao = (Math.round(voltas * DIRECOES_DO_HEROI) + DIRECOES_DO_HEROI) % DIRECOES_DO_HEROI;

      const velocidade = Math.hypot(velX, velZ);
      let quadro: number;
      if (velocidade < 0.5) {
        ciclo = 0;
        respiro += segundos;
        quadro = Math.floor(respiro / SEGUNDOS_POR_RESPIRO) % QUADROS_PARADO;
      } else {
        // Andando de costas para a mira, as pernas giram ao contrário
        const sentido = velX * olharX + velZ * olharZ < -0.1 * velocidade ? -1 : 1;
        ciclo = (ciclo + 1 + (sentido * velocidade * segundos) / PASSADA) % 1;
        quadro = QUADROS_PARADO + (Math.floor(ciclo * QUADROS_ANDANDO) % QUADROS_ANDANDO);
      }

      corpo.limpar();
      corpo.por(lugar.x, lugar.y, direcao * (QUADROS_PARADO + QUADROS_ANDANDO) + quadro);
      corpo.enviar();
      sombra.limpar();
      sombra.por(lugar.x, lugar.y, 0, CAMADA_DAS_SOMBRAS);
      sombra.enviar();
      mira.atualizar(lugar.x, lugar.y, olharX, olharZ);
    },
  };
}
