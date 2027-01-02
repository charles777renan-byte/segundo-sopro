import type { Acao } from './acoes.ts';
import { vestidoCom, type Atributos, type Mao, type Vestido } from './atributos.ts';
import type { Arena } from './arena.ts';
import { LIMITES, NUMEROS, SEM_BUILD, type Build } from './build.ts';
import { resolverParedes, type Corpo } from './colisao.ts';
import type { Comandos } from './comandos.ts';
import { extra } from './condicoes.ts';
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
import { comArvore, fichaDe, type Ficha, type Forca } from './ficha.ts';
import { ehPoder, SEM_CINTO, type Cinto, type Escolha } from './poderes/cinto.ts';
import { fichaDoPoder } from './poderes/fichas.ts';
import { semPoderes, type PoderesDoJogador } from './poderes/estado.ts';
import { manterGatilhos, type EstadoDoGatilho } from './gatilhos.ts';

/** Movimento forçado: avanço do corte, carga ou rolamento. */
export interface Impulso {
  id: IdDeHabilidade;
  velX: number;
  velZ: number;
  resta: number;
  /** Quem já levou dano neste impulso. */
  atingidos: number[];
  /** Só o servidor precisa saber com que força ele começou. */
  forca?: Forca;
}

/** Um golpe que ainda vai sair: o do Demorar e o do Repetir. */
export interface Eco {
  acao: Acao;
  forca: Forca;
  resta: number;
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
  /** O que as peças vestidas mudam, já com a vida, a defesa e o crítico da árvore. */
  atributos: Atributos;
  /** O que a árvore e os entalhes mudam com esta arma. */
  ficha: Ficha;
  /** Qual das duas armas está na mão. */
  mao: Mao;
  /** Cargas prontas de cada habilidade e segundos até a próxima. Vale com qualquer arma. */
  /** O descanso conta do uso até o efeito poder valer de novo. */
  usos: Record<IdDeHabilidade, { cargas: number; recarga: number; descanso: number }>;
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
  /** A troca foi pedida no meio de um golpe: acontece quando ele acaba. */
  vaiTrocar: boolean;
  /** Segundos até poder avisar de novo que falta Sopro. */
  esperaDoAviso: number;
  /** Segundos correndo sem parar, e segundos parado. */
  correndo: number;
  parado: number;
  /** Segundos sem levar dano, e sem usar o ataque básico. */
  semDano: number;
  semAtirar: number;
  /** Ataques básicos seguidos: alguns pontos contam o terceiro ou o quarto. */
  seguidos: number;
  /** Segundos andando mais rápido por causa da árvore. */
  ligeiro: number;
  /** Quanto Sopro e quanta vida a árvore ainda pode devolver neste segundo. */
  folgaDeSopro: number;
  folgaDeCura: number;
  /** Segundos em que o Corte que avança ainda pode voltar, e a direção em que ele foi. */
  volta: number;
  voltaX: number;
  voltaZ: number;
  /** A principal estava apertada no passo anterior, e há quanto tempo ela foi apertada de novo. */
  principalPresa: number;
  reaperto: number;
  /** Segundos até o Proteger poder valer de novo, e até o Corpo em brasa queimar em volta. */
  esperaDoProteger: number;
  esperaDoCorpo: number;
  ecos: Eco[];
  /** O que está em cada botão com esta arma. Vazio, vale a habilidade da peça. */
  cinto: Cinto;
  /** Os poderes de achar e escolher, em andamento. */
  poderes: PoderesDoJogador;
  /** Segundos em que ainda vale o que vem depois das botas e da suprema. */
  aposBotas: number;
  aposSuprema: number;
  /** Segundos até o Ainda não poder salvar de novo. */
  esperaDoAindaNao: number;
  /** Segundos desde o último dano ou o último golpe do Sem rosto. */
  semRosto: number;
  folgaDeRecarga: number;
  /** Como está cada gatilho da ficha, pelo lugar dele na lista. Só os que têm o que contar. */
  gatilhos: Record<number, EstadoDoGatilho>;
}

const PRESSA = 0.05;
/** Mais devagar do que isto é estar parado. */
const ANDANDO = 0.5;

export function criarJogador(id: number, { equipamento, atributos: dasPecas }: Vestido = vestidoCom('espada'), build: Build = SEM_BUILD, cinto: Cinto = SEM_CINTO): Jogador {
  const ficha = fichaDe(build, equipamento, cinto);
  const atributos = comArvore(dasPecas, ficha);
  const ids = Object.keys(HABILIDADES) as IdDeHabilidade[];
  const usos = Object.fromEntries(ids.map((id) => [id, { cargas: ficha.habilidades[id].cargas, recarga: 0, descanso: 0 }]));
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
    atributos,
    ficha,
    mao: 1,
    usos: usos as Jogador['usos'],
    acao: undefined,
    impulso: undefined,
    pedidos: { basico: 0, principal: 0, suprema: 0, peito: 0, elmo: 0, quarto: 0, botas: 0 },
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
    vaiTrocar: false,
    esperaDoAviso: 0,
    correndo: 0,
    parado: 0,
    semDano: 0,
    semAtirar: 0,
    seguidos: 0,
    ligeiro: 0,
    folgaDeSopro: 0,
    folgaDeCura: 0,
    volta: 0,
    voltaX: 0,
    voltaZ: 0,
    principalPresa: 0,
    reaperto: 0,
    esperaDoProteger: 0,
    esperaDoCorpo: 0,
    ecos: [],
    cinto,
    poderes: semPoderes(),
    aposBotas: 0,
    aposSuprema: 0,
    esperaDoAindaNao: 0,
    semRosto: 0,
    folgaDeRecarga: 0,
    gatilhos: {},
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

/** O Sopro que a habilidade ou o poder gasta agora. */
export function custoDe(jogador: Jogador, id: Escolha): number {
  const { pao, ficha } = jogador;
  const { custo, daArma } = ehPoder(id) ? ficha.poderes[id] : ficha.habilidades[id];
  return (ehPoder(id) ? fichaDoPoder(id) : HABILIDADES[id]).custo * (pao > 0 ? PRECO_COM_PAO : 1) * Math.max(0, custo + (daArma === 'principal' ? extra(jogador, 'custoDaPrincipal') : 0));
}

/** Se dá para usar agora. Com a Água salgada, a vida cobre o Sopro que falta, mas nunca a última gota. Com a Cera derretida, ela paga tudo. */
export function podePagar({ sopro, vida, ficha }: Jogador, custo: number): boolean {
  if (ficha.tem.has('ceraDerretida')) return vida > custo * NUMEROS.ceraDerretida.vida + 1;
  return sopro >= custo || (ficha.tem.has('aguaSalgada') && vida > custo - sopro + 1);
}

export function pagar(jogador: Jogador, custo: number): void {
  if (jogador.ficha.tem.has('ceraDerretida')) return void (jogador.vida -= custo * NUMEROS.ceraDerretida.vida);
  if (custo > jogador.sopro) jogador.vida -= custo - jogador.sopro;
  jogador.sopro = Math.max(0, jogador.sopro - custo);
}

/** O que se gasta aos poucos, enquanto algo está ligado ou segurado. Responde se ainda dá para continuar. */
export function pagarAosPoucos(jogador: Jogador, custo: number): boolean {
  if (!jogador.ficha.tem.has('ceraDerretida')) return (jogador.sopro = Math.max(0, jogador.sopro - custo)) > 0;
  return (jogador.vida = Math.max(1, jogador.vida - custo * NUMEROS.ceraDerretida.vida)) > 1;
}

/** Muda a roupa sem mudar a situação: quem estava com metade da vida continua com metade. */
export function trocarRoupa(jogador: Jogador, { equipamento, atributos }: Vestido, build: Build = SEM_BUILD, cinto: Cinto = SEM_CINTO): void {
  const [vida, sopro, antes] = [vidaMaxima(jogador), soproMaximo(jogador), jogador.ficha];
  // O golpe começado com uma arma não acaba com outra
  if (equipamento.arma !== jogador.equipamento.arma) jogador.acao = undefined;
  jogador.equipamento = { ...equipamento };
  jogador.cinto = cinto;
  // O que não está mais nos botões não tem como ser desligado
  if (jogador.poderes.inverno && !Object.values(cinto).includes('inverno')) jogador.poderes.inverno = false;
  jogador.ficha = fichaDe(build, equipamento, cinto);
  jogador.atributos = comArvore(atributos, jogador.ficha);
  if (jogador.ficha !== antes) manterGatilhos(jogador, antes);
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
  Object.assign(jogador, { x, z, xAnterior: x, zAnterior: z, velX: 0, velZ: 0, acao: undefined, impulso: undefined, ecos: [] });
  Object.assign(jogador.poderes, { segurando: undefined, bote: undefined, lembrancas: [], atrasada: undefined });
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
  const andando = Math.hypot(jogador.velX, jogador.velZ) > ANDANDO;
  jogador.correndo = andando ? jogador.correndo + DT : 0;
  jogador.parado = andando ? 0 : jogador.parado + DT;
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
  const folga = (jogador.emCombate > 0 ? 1 : jogador.atributos.velocidade) * (jogador.pressa > 0 ? 1 + PRESSA : 1) * (1 + Math.min(LIMITES.velocidade, jogador.ficha.somas.velocidade + extra(jogador, 'velocidade') + (jogador.ligeiro > 0 ? NUMEROS.peLeve.velocidade : 0)));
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
