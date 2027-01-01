import type { Acao } from './acoes.ts';
import { conjuntosIniciais, type Atributos, type Vestido } from './atributos.ts';
import type { Arena } from './arena.ts';
import { resolverParedes, type Corpo } from './colisao.ts';
import type { Comandos } from './comandos.ts';
import type { IdDeConsumivel } from './consumiveis.ts';
import {
  ACELERACAO_DO_JOGADOR,
  DT,
  MAXIMO_DE_POCOES,
  POCOES_NO_COMECO,
  RAIO_DO_JOGADOR,
  VELOCIDADE_DO_JOGADOR,
} from './constantes.ts';
import { HABILIDADES, type Botao, type Equipamento, type IdDeHabilidade } from './equipamento.ts';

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
  /** O que as peças vestidas mudam. */
  atributos: Atributos;
  /** Qual dos três conjuntos está vestido. */
  conjunto: 1 | 2 | 3;
  /** Cargas prontas de cada habilidade e segundos até a próxima. Vale para qualquer conjunto. */
  usos: Record<IdDeHabilidade, { cargas: number; recarga: number }>;
  /** Ataque ou habilidade em andamento. */
  acao: Acao | undefined;
  impulso: Impulso | undefined;
  /** Segundos em que o último aperto de cada botão ainda vale. */
  pedidos: Record<Botao | 'basico', number>;
  /** As espadadas alternam: uma da direita para a esquerda, outra de volta. */
  ladoDoGolpe: 0 | 1;
  /** Segundos que faltam de cada proteção ou reforço. */
  invulneravel: number;
  muralha: number;
  instinto: number;
  /** Preso pelas cordas: não anda, mas as botas soltam. */
  preso: number;
  tempoDaBarreira: number;
  /** Dano que a barreira ainda aguenta. */
  barreira: number;
  /** As do Farol, de graça a cada partida. */
  pocoes: number;
  /** O que foi escolhido na bolsa para a tecla F, e quantos restam. */
  consumivel: IdDeConsumivel | undefined;
  guardados: number;
  /** Segundos que faltam de cada consumível demorado. */
  oleo: number;
  ensopado: number;
  pao: number;
  /** Segundos até a luta contar como terminada. */
  emCombate: number;
  /** Segundos com um pouco mais de velocidade: a Bênção Fome do Abismo. */
  pressa: number;
  recargaDaPocao: number;
  recargaDaTroca: number;
  /** Conjunto pedido no meio de um golpe: a troca acontece quando ele acaba. */
  proximoConjunto: Comandos['conjunto'];
  /** Segundos até poder avisar de novo que falta Sopro. */
  esperaDoAviso: number;
}

const PRESSA = 0.05;

export function criarJogador(id: number, { equipamento, atributos }: Vestido = conjuntosIniciais()[0]): Jogador {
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
    vida: atributos.vidaMaxima,
    sopro: atributos.soproMaximo,
    equipamento: { ...equipamento },
    atributos: { ...atributos },
    conjunto: 1,
    usos: usos as Jogador['usos'],
    acao: undefined,
    impulso: undefined,
    pedidos: { basico: 0, principal: 0, suprema: 0, peito: 0, elmo: 0, botas: 0 },
    ladoDoGolpe: 1,
    invulneravel: 0,
    muralha: 0,
    instinto: 0,
    preso: 0,
    tempoDaBarreira: 0,
    barreira: 0,
    pocoes: POCOES_NO_COMECO,
    consumivel: undefined,
    guardados: 0,
    oleo: 0,
    ensopado: 0,
    pao: 0,
    emCombate: 0,
    pressa: 0,
    recargaDaPocao: 0,
    recargaDaTroca: 0,
    proximoConjunto: 0,
    esperaDoAviso: 0,
  };
}

const VIDA_DO_ENSOPADO = 1.15;
const PRECO_COM_PAO = 0.8;

export function vidaMaxima({ atributos, ensopado }: Jogador): number {
  return ensopado > 0 ? Math.round(atributos.vidaMaxima * VIDA_DO_ENSOPADO) : atributos.vidaMaxima;
}

export function soproMaximo({ atributos }: Jogador): number {
  return atributos.soproMaximo;
}

/** O Sopro que a habilidade gasta agora. */
export function custoDe({ pao }: Pick<Jogador, 'pao'>, id: IdDeHabilidade): number {
  return HABILIDADES[id].custo * (pao > 0 ? PRECO_COM_PAO : 1);
}

/** Muda a roupa sem mudar a situação: quem estava com metade da vida continua com metade. */
export function trocarRoupa(jogador: Jogador, { equipamento, atributos }: Vestido): void {
  const [vida, sopro] = [vidaMaxima(jogador), soproMaximo(jogador)];
  jogador.equipamento = { ...equipamento };
  jogador.atributos = { ...atributos };
  // Sem mudança não há conta: a divisão deixa restos
  if (vidaMaxima(jogador) !== vida) jogador.vida *= vidaMaxima(jogador) / vida;
  if (soproMaximo(jogador) !== sopro) jogador.sopro *= soproMaximo(jogador) / sopro;
}

/** Volta à vida em outro lugar, inteiro e com as poções do Farol. */
export function reviver(jogador: Jogador, x: number, z: number): void {
  Object.assign(jogador, {
    vida: vidaMaxima(jogador), sopro: soproMaximo(jogador), pocoes: MAXIMO_DE_POCOES, preso: 0, emCombate: 0, barreira: 0, invulneravel: 1.5,
  });
  colocar(jogador, x, z);
}

/** Muda de lugar de uma vez, sem deslizar até lá. */
export function colocar(jogador: Jogador, x: number, z: number): void {
  Object.assign(jogador, { x, z, xAnterior: x, zAnterior: z, velX: 0, velZ: 0, acao: undefined, impulso: undefined });
}

/** O ponto sob o mouse, trazido para dentro do alcance. */
export function pontoDaMira({ x, z, miraX, miraZ, olharX, olharZ }: Jogador, alcance: number): { x: number; z: number } {
  const distancia = Math.min(alcance, Math.hypot(miraX - x, miraZ - z));
  return { x: x + olharX * distancia, z: z + olharZ * distancia };
}

export function avancarJogador(jogador: Jogador, comandos: Comandos, arena: Arena): void {
  jogador.xAnterior = jogador.x;
  jogador.zAnterior = jogador.z;
  if (jogador.vida <= 0) return;
  if (jogador.impulso) {
    jogador.preso = 0;
    seguirImpulso(jogador, jogador.impulso);
  } else if (jogador.preso > 0) jogador.velX = jogador.velZ = 0;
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
  const folga = (jogador.emCombate > 0 ? 1 : jogador.atributos.velocidade) * (jogador.pressa > 0 ? 1 + PRESSA : 1);
  const maxima = VELOCIDADE_DO_JOGADOR * folga * (jogador.acao?.passo ?? 1);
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
