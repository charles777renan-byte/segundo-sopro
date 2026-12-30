import { Group } from 'three';
import { ESPADA_LONGA, type Jogador } from '@segundo-sopro/sim';
import {
  COLUNA_DO_GOLPE,
  COLUNAS_DO_HEROI,
  desenharHeroi,
  DIRECOES_DO_HEROI,
  QUADROS_ANDANDO,
  QUADROS_DO_GOLPE,
  QUADROS_PARADO,
} from './arte/heroi.ts';
import { desenharSombra } from './arte/sombra.ts';
import { linhaDaDirecao } from './direcao.ts';
import { criarMira } from './mira.ts';
import { paraTela } from './projecao.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from './sprites.ts';

/** Metros percorridos em um ciclo completo de passada. */
const PASSADA = 2.4;
const SEGUNDOS_POR_RESPIRO = 0.7;
const DURACAO_DO_CLARAO = 0.12;

export interface Heroi {
  grupo: Group;
  /** Onde ele foi desenhado neste quadro, em pixels de arte. */
  readonly lugar: { x: number; y: number };
  /** Pisca em branco, para avisar que levou dano. */
  piscar(): void;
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
  let clarao = 0;

  function coluna(jogador: Jogador, segundos: number): number {
    const { olharX, olharZ, velX, velZ, golpe } = jogador;
    if (golpe) {
      const q = Math.min(QUADROS_DO_GOLPE - 1, Math.floor((golpe.tempo / ESPADA_LONGA.duracao) * QUADROS_DO_GOLPE));
      return COLUNA_DO_GOLPE + jogador.ladoDoGolpe * QUADROS_DO_GOLPE + q;
    }
    const velocidade = Math.hypot(velX, velZ);
    if (velocidade < 0.5) {
      ciclo = 0;
      respiro += segundos;
      return Math.floor(respiro / SEGUNDOS_POR_RESPIRO) % QUADROS_PARADO;
    }
    // Andando de costas para a mira, as pernas giram ao contrário
    const sentido = velX * olharX + velZ * olharZ < -0.1 * velocidade ? -1 : 1;
    ciclo = (ciclo + 1 + (sentido * velocidade * segundos) / PASSADA) % 1;
    return QUADROS_PARADO + (Math.floor(ciclo * QUADROS_ANDANDO) % QUADROS_ANDANDO);
  }

  return {
    grupo,
    lugar,
    piscar: () => (clarao = DURACAO_DO_CLARAO),
    atualizar(jogador, fracao, segundos) {
      const x = jogador.xAnterior + (jogador.x - jogador.xAnterior) * fracao;
      const z = jogador.zAnterior + (jogador.z - jogador.zAnterior) * fracao;
      Object.assign(lugar, paraTela(x, z));

      // Quem cai não deixa corpo: a alma volta ao Farol, e os efeitos mostram o Sopro subindo
      grupo.visible = jogador.vida > 0;
      if (!grupo.visible) return;

      clarao = Math.max(0, clarao - segundos);
      const { golpe, olharX, olharZ } = jogador;
      const linha = linhaDaDirecao(golpe?.dirX ?? olharX, golpe?.dirZ ?? olharZ, DIRECOES_DO_HEROI);
      corpo.limpar();
      corpo.por(lugar.x, lugar.y, linha * COLUNAS_DO_HEROI + coluna(jogador, segundos), lugar.y, clarao > 0 ? 0.8 : 0);
      corpo.enviar();
      sombra.limpar();
      sombra.por(lugar.x, lugar.y, 0, CAMADA_DAS_SOMBRAS);
      sombra.enviar();
      mira.atualizar(lugar.x, lugar.y, olharX, olharZ);
    },
  };
}
