import type { Acao } from './acoes.ts';
import type { Arena } from './arena.ts';
import { resolverParedes, type Corpo } from './colisao.ts';
import type { Comandos } from './comandos.ts';
import {
  ACELERACAO_DO_JOGADOR,
  CHANCE_DE_CRITICO,
  DT,
  POCOES_NO_COMECO,
  RAIO_DO_JOGADOR,
  SOPRO_MAXIMO,
  VELOCIDADE_DO_JOGADOR,
  VIDA_DO_JOGADOR,
} from './constantes.ts';
import { CONJUNTOS, HABILIDADES, type Botao, type Equipamento, type IdDeHabilidade } from './equipamento.ts';

/** Movimento forçado: avanço do corte, carga ou rolamento. */
export interface Impulso {
  id: IdDeHabilidade;
  velX: number;
  velZ: number;
  resta: number;
  /** Quem já levou dano neste impulso. */
  atingidos: number[];
}

export interface Jogador extends Corpo {
  id: number;
  xAnterior: number;
  zAnterior: number;
  velX: number;
  velZ: number;
  /** Para onde olha: vetor de tamanho 1. */
  olharX: number;
  olharZ: number;
  /** Ponto do chão sob o mouse. */
  miraX: number;
  miraZ: number;
  /** Com zero, o jogador caiu e só volta em uma partida nova. */
  vida: number;
  sopro: number;
  equipamento: Equipamento;
  /** Cargas prontas de cada habilidade e segundos até a próxima. Vale para qualquer conjunto. */
  usos: Record<IdDeHabilidade, { cargas: number; recarga: number }>;
  /** Ataque ou habilidade em andamento. */
  acao: Acao | undefined;
  impulso: Impulso | undefined;
  /** Segundos em que o último aperto de cada botão ainda vale. */
  pedidos: Record<Botao | 'basico', number>;
  /** As espadadas alternam: uma da direita para a esquerda, outra de volta. */
  ladoDoGolpe: 0 | 1;
  chanceDeCritico: number;
  /** Segundos que faltam de cada proteção ou reforço. */
  invulneravel: number;
  muralha: number;
  instinto: number;
  tempoDaBarreira: number;
  /** Dano que a barreira ainda aguenta. */
  barreira: number;
  pocoes: number;
  recargaDaPocao: number;
  recargaDaTroca: number;
  /** Conjunto pedido no meio de um golpe: a troca acontece quando ele acaba. */
  proximoConjunto: Comandos['conjunto'];
  /** Segundos até poder avisar de novo que falta Sopro. */
  esperaDoAviso: number;
}

export function criarJogador(id: number): Jogador {
  const ids = Object.keys(HABILIDADES) as IdDeHabilidade[];
  const usos = Object.fromEntries(ids.map((id) => [id, { cargas: HABILIDADES[id].cargas, recarga: 0 }]));
  return {
    id,
    x: 0,
    z: 0,
    raio: RAIO_DO_JOGADOR,
    xAnterior: 0,
    zAnterior: 0,
    velX: 0,
    velZ: 0,
    olharX: 0,
    olharZ: 1,
    miraX: 0,
    miraZ: 1,
    vida: VIDA_DO_JOGADOR,
    sopro: SOPRO_MAXIMO,
    equipamento: { ...CONJUNTOS[0] },
    usos: usos as Jogador['usos'],
    acao: undefined,
    impulso: undefined,
    pedidos: { basico: 0, principal: 0, suprema: 0, peito: 0, elmo: 0, botas: 0 },
    ladoDoGolpe: 1,
    chanceDeCritico: CHANCE_DE_CRITICO,
    invulneravel: 0,
    muralha: 0,
    instinto: 0,
    tempoDaBarreira: 0,
    barreira: 0,
    pocoes: POCOES_NO_COMECO,
    recargaDaPocao: 0,
    recargaDaTroca: 0,
    proximoConjunto: 0,
    esperaDoAviso: 0,
  };
}

export function avancarJogador(jogador: Jogador, comandos: Comandos, arena: Arena): void {
  jogador.xAnterior = jogador.x;
  jogador.zAnterior = jogador.z;
  if (jogador.vida <= 0) return;
  if (jogador.impulso) seguirImpulso(jogador, jogador.impulso);
  else acelerar(jogador, comandos);
  jogador.x += jogador.velX * DT;
  jogador.z += jogador.velZ * DT;
  resolverParedes(jogador, arena);
  mirar(jogador, comandos);
}

function seguirImpulso(jogador: Jogador, impulso: Impulso): void {
  jogador.velX = impulso.velX;
  jogador.velZ = impulso.velZ;
  impulso.resta -= DT;
  if (impulso.resta > DT / 2) return;
  jogador.impulso = undefined;
}

function acelerar(jogador: Jogador, { moverX, moverZ }: Comandos): void {
  // Divide só acima de 1: a diagonal não corre mais, e um comando exagerado também não.
  const maxima = VELOCIDADE_DO_JOGADOR * (jogador.acao?.passo ?? 1);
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
  jogador.miraX = miraX;
  jogador.miraZ = miraZ;
  const dx = miraX - jogador.x;
  const dz = miraZ - jogador.z;
  const distancia = Math.hypot(dx, dz);
  // Com o mouse em cima do personagem a direção não quer dizer nada, e ele giraria sem parar.
  if (distancia < 0.1) return;
  jogador.olharX = dx / distancia;
  jogador.olharZ = dz / distancia;
}
