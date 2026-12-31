import type { Arena } from './arena.ts';
import { resolverParedes, type Corpo } from './colisao.ts';
import type { Comandos } from './comandos.ts';
import {
  ACELERACAO_DO_JOGADOR,
  DT,
  POCOES_NO_COMECO,
  RAIO_DO_JOGADOR,
  VELOCIDADE_DO_JOGADOR,
  VIDA_DO_JOGADOR,
} from './constantes.ts';

export interface Jogador extends Corpo {
  xAnterior: number;
  zAnterior: number;
  velX: number;
  velZ: number;
  /** Para onde olha: vetor de tamanho 1. */
  olharX: number;
  olharZ: number;
  /** Com zero, o jogador caiu e só volta em uma partida nova. */
  vida: number;
  /** Golpe em andamento. A direção é a da mira no momento em que ele começou. */
  golpe: { tempo: number; dirX: number; dirZ: number } | undefined;
  /** Os golpes alternam: um da direita para a esquerda, outro de volta. */
  ladoDoGolpe: 0 | 1;
  /** Segundos em que o último clique ainda vale. */
  pedidoDeGolpe: number;
  pocoes: number;
  /** Segundos até poder beber de novo. */
  recargaDaPocao: number;
}

/** Golpear prende um pouco os pés no chão: atacar e fugir ao mesmo tempo tem custo. */
const VELOCIDADE_GOLPEANDO = 0.5;

export function criarJogador(): Jogador {
  return {
    x: 0,
    z: 0,
    raio: RAIO_DO_JOGADOR,
    xAnterior: 0,
    zAnterior: 0,
    velX: 0,
    velZ: 0,
    olharX: 0,
    olharZ: 1,
    vida: VIDA_DO_JOGADOR,
    golpe: undefined,
    ladoDoGolpe: 1,
    pedidoDeGolpe: 0,
    pocoes: POCOES_NO_COMECO,
    recargaDaPocao: 0,
  };
}

export function avancarJogador(jogador: Jogador, comandos: Comandos, arena: Arena): void {
  jogador.xAnterior = jogador.x;
  jogador.zAnterior = jogador.z;
  if (jogador.vida <= 0) return;
  acelerar(jogador, comandos);
  jogador.x += jogador.velX * DT;
  jogador.z += jogador.velZ * DT;
  resolverParedes(jogador, arena);
  mirar(jogador, comandos);
}

function acelerar(jogador: Jogador, { moverX, moverZ }: Comandos): void {
  // Divide só acima de 1: a diagonal não corre mais, e um comando exagerado também não.
  const maxima = VELOCIDADE_DO_JOGADOR * (jogador.golpe ? VELOCIDADE_GOLPEANDO : 1);
  const escala = maxima / Math.max(1, Math.hypot(moverX, moverZ));
  const alvoX = moverX * escala;
  const alvoZ = moverZ * escala;
  const difX = alvoX - jogador.velX;
  const difZ = alvoZ - jogador.velZ;
  const diferenca = Math.hypot(difX, difZ);
  const mudanca = ACELERACAO_DO_JOGADOR * DT;
  if (diferenca <= mudanca) {
    jogador.velX = alvoX;
    jogador.velZ = alvoZ;
    return;
  }
  jogador.velX += (difX / diferenca) * mudanca;
  jogador.velZ += (difZ / diferenca) * mudanca;
}

function mirar(jogador: Jogador, { miraX, miraZ }: Comandos): void {
  const dx = miraX - jogador.x;
  const dz = miraZ - jogador.z;
  const distancia = Math.hypot(dx, dz);
  // Com o mouse em cima do personagem a direção não quer dizer nada, e ele giraria sem parar.
  if (distancia < 0.1) return;
  jogador.olharX = dx / distancia;
  jogador.olharZ = dz / distancia;
}
