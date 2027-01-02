import type { Acao } from '../acoes.ts';
import type { TipoDeArma } from '../armas.ts';
import { ARCO, CAJADO_DE_BRASA, ESPADA_LONGA } from '../armas.ts';
import { NUMEROS } from '../build.ts';
import type { Comandos } from '../comandos.ts';
import { DT } from '../constantes.ts';
import { ferirNoArco } from '../dano.ts';
import { forcaDe, novoUso, recargaDe } from '../ficha.ts';
import { disparar } from '../gatilhos.ts';
import { custoDe, podePagar, type Jogador } from '../jogador.ts';
import type { Mundo } from '../mundo.ts';
import { atirar } from '../projeteis.ts';
import { BOTOES_DE_PODER, combina, type BotaoDePoder } from './cinto.ts';
import { origemDe, type Atrasada, type Lembranca, type Origem } from './estado.ts';
import { DOS_PODERES as N, fichaDoPoder, type IdDePoder } from './fichas.ts';
import { avancarLobo, contarPoder, soltar, soprarOForno, voltarASerGente } from './mecanicas.ts';

export * from './cinto.ts';
export * from './fichas.ts';
export { semPoderes, type Atrasada, type Ente, type EventoDePoder, type PoderesDoJogador, type Poderes } from './estado.ts';
export { alcanceDoForno } from './mecanicas.ts';

/** Um aperto dado um pouco antes da hora ainda vale, como nas habilidades. */
const MEMORIA_DO_APERTO = 0.15;
const ESPERA_ENTRE_AVISOS = 0.6;

const bitDo = (botao: BotaoDePoder): number => 1 << BOTOES_DE_PODER.indexOf(botao);
const apertado = (comandos: Comandos, botao: BotaoDePoder): boolean => comandos[botao] || ((comandos.presos ?? 0) & bitDo(botao)) > 0;

/** O começo do passo de quem joga: as recargas, o que gasta aos poucos e o que está sendo segurado. */
export function comecarPasso(mundo: Mundo, jogador: Jogador, comandos: Comandos): void {
  const meu = jogador.poderes;
  meu.feitos = [];
  for (const chave in meu.usos) {
    const id = chave as IdDePoder;
    const uso = meu.usos[id]!;
    const { cargas } = jogador.ficha.poderes[id];
    uso.recarga -= DT;
    if (uso.recarga > 0) continue;
    uso.cargas++;
    // Cheio, não há mais o que contar
    if (uso.cargas >= cargas) delete meu.usos[id];
    else uso.recarga = recargaDe(jogador, id);
  }
  if (meu.inverno) {
    jogador.sopro -= fichaDoPoder('inverno').porSegundo * DT;
    if (jogador.sopro <= 0) [jogador.sopro, meu.inverno] = [0, false];
  }
  if (meu.segurando) seguirSegurando(mundo, jogador, comandos);
}

/** Um botão que tem um poder. O aperto novo vale uma vez; preso, o que sai na hora sai de novo quando puder. */
export function apertarPoder(mundo: Mundo, jogador: Jogador, botao: BotaoDePoder, id: IdDePoder, comandos: Comandos): void {
  const { pedidos, poderes: meu } = jogador;
  const agora = apertado(comandos, botao);
  const novo = agora && (meu.presos & bitDo(botao)) === 0;
  pedidos[botao] = novo ? MEMORIA_DO_APERTO : Math.max(0, pedidos[botao] - DT);
  const pediu = pedidos[botao] > 0;
  if ((!agora && !pediu) || meu.segurando || !combina(id, jogador.equipamento.arma)) return;
  const ficha = fichaDoPoder(id);
  // Ligar e desligar, virar e voltar: só com um aperto de verdade
  if (!pediu && (ficha.jeito === 'ligar' || id === 'pele' || id === 'troca')) return;
  if (id === 'inverno' && meu.inverno) {
    pedidos[botao] = 0;
    meu.inverno = false;
    return;
  }
  if (id === 'pele' && meu.lobo > 0) {
    pedidos[botao] = 0;
    return voltarASerGente(mundo, jogador);
  }
  // Um lobo não tem mãos para os outros
  if (meu.lobo > 0 || jogador.impulso || !maosLivres(jogador)) return;
  const uso = meu.usos[id];
  if (uso && uso.cargas <= 0) return;
  if (!podePagar(jogador, custoDe(jogador, id))) {
    if (pediu && jogador.esperaDoAviso === 0) mundo.eventos.push({ tipo: 'semSopro', jogador: jogador.id });
    if (pediu) jogador.esperaDoAviso = ESPERA_ENTRE_AVISOS;
    return;
  }
  if (ficha.jeito === 'segurar' || ficha.jeito === 'carregar') {
    pedidos[botao] = 0;
    meu.segurando = { poder: id, botao: BOTOES_DE_PODER.indexOf(botao), tempo: 0, proximo: 0 };
    return posar(jogador, 'lancar', 0.5);
  }
  if (usar(mundo, jogador, botao, id, 0, pediu)) pedidos[botao] = 0;
}

/** O golpe comum que já acertou pode ser cortado por um poder: a mão não precisa voltar antes. */
const maosLivres = ({ acao }: Jogador): boolean => !acao || acao.pose === true || (acao.id === 'basico' && acao.etapa >= acao.etapas.length);

/** O fim do passo: o lobo anda, e a sombra vive o que aconteceu um segundo atrás. */
export function terminarPasso(mundo: Mundo, jogador: Jogador, comandos: Comandos): void {
  jogador.poderes.presos = BOTOES_DE_PODER.reduce((bits, botao) => bits | (apertado(comandos, botao) ? bitDo(botao) : 0), 0);
  avancarLobo(mundo, jogador, comandos.atacar);
  lembrar(mundo, jogador);
}

function gastar(jogador: Jogador, id: IdDePoder): void {
  const custo = custoDe(jogador, id);
  // Com a Água salgada, a vida cobre o que falta
  if (custo > jogador.sopro) jogador.vida -= custo - jogador.sopro;
  jogador.sopro = Math.max(0, jogador.sopro - custo);
  gastarCarga(jogador, id);
}
function gastarCarga(jogador: Jogador, id: IdDePoder): void {
  const { usos } = jogador.poderes;
  const uso = (usos[id] ??= { cargas: jogador.ficha.poderes[id].cargas, recarga: recargaDe(jogador, id) });
  uso.cargas--;
}

function usar(mundo: Mundo, jogador: Jogador, botao: BotaoDePoder, id: IdDePoder, nivel: number, avisa = true): boolean {
  const meu = jogador.poderes;
  const origem = origemDe(jogador);
  if (!soltar(mundo, jogador.id, id, origem, nivel)) {
    if (avisa && jogador.esperaDoAviso === 0) contarPoder(mundo, jogador.id, { tipo: 'naoDeu', x: jogador.x, z: jogador.z });
    if (avisa) jogador.esperaDoAviso = ESPERA_ENTRE_AVISOS;
    return false;
  }
  gastar(jogador, id);
  if (id === 'inverno') meu.inverno = true;
  contarPoder(mundo, jogador.id, { tipo: 'usou', poder: id, x: origem.x, z: origem.z, dirX: origem.dirX, dirZ: origem.dirZ, nivel, daSombra: false });
  if (id !== 'pele') posar(jogador, NO_CHAO.has(id) ? 'chao' : 'lancar', 0.34);
  else jogador.acao = undefined;
  meu.feitos.push({ poder: id, nivel, basico: false });
  contarUso(mundo, jogador, botao);
  return true;
}

/** O que a teia dá a quem usa o botão vale para o que estiver nele. */
function contarUso(mundo: Mundo, jogador: Jogador, botao: BotaoDePoder): void {
  if (botao === 'suprema') jogador.aposSuprema = NUMEROS.quando.suprema;
  if (botao !== 'quarto') disparar(mundo, jogador, botao);
}

const NO_CHAO: ReadonlySet<IdDePoder> = new Set(['sino', 'poco', 'inverno', 'sombra']);

function seguirSegurando(mundo: Mundo, jogador: Jogador, comandos: Comandos): void {
  const meu = jogador.poderes;
  const segura = meu.segurando!;
  const ficha = fichaDoPoder(segura.poder);
  const botao = BOTOES_DE_PODER[segura.botao]!;
  const soltou = !apertado(comandos, botao) || jogador.impulso !== undefined || jogador.cinto[botao] !== segura.poder;
  segura.tempo += DT;
  if (segura.poder === 'forno') {
    jogador.sopro = Math.max(0, jogador.sopro - ficha.porSegundo * DT);
    if (soltou || jogador.sopro <= 0) {
      meu.segurando = undefined;
      gastarCarga(jogador, 'forno');
      if (jogador.acao?.pose) jogador.acao = undefined;
      return contarUso(mundo, jogador, botao);
    }
    manterPose(jogador, true, N.forno.passo);
    segura.proximo -= DT;
    if (segura.proximo > 0) return;
    segura.proximo = N.forno.intervalo;
    soprarOForno(mundo, jogador.id, origemDe(jogador), segura.tempo);
    meu.feitos.push({ poder: 'forno', nivel: segura.tempo, basico: false });
    return;
  }
  if (!soltou) return manterPose(jogador, false, N.aurora.passo);
  meu.segurando = undefined;
  usar(mundo, jogador, botao, segura.poder, nivelDaAurora(segura.tempo));
}

/** Até onde a lança já carregou: 0, 1 ou 2. */
export function nivelDaAurora(tempo: number): number {
  return N.aurora.niveis.findLastIndex((quando) => tempo >= quando);
}

// --- As mãos -----------------------------------------------------------------------------------------

/** Os movimentos que cada arma já tem, um para lançar e outro para o que nasce no chão. */
const POSES = {
  espada: { lancar: 'corteQueAvanca', chao: 'corteQueAvanca' },
  arco: { lancar: 'flechaDividida', chao: 'temporal' },
  cajado: { lancar: 'esfera', chao: 'chamas' },
} as const satisfies Record<TipoDeArma, Record<string, Acao['id']>>;

function posar(jogador: Jogador, qual: 'lancar' | 'chao', duracao: number): void {
  const { arma } = jogador.equipamento;
  const { olharX: dirX, olharZ: dirZ } = jogador;
  // A etapa já começa contada: o corpo faz o golpe, mas quem age é o poder
  jogador.acao = { id: POSES[arma][qual], arma, tempo: 0.06, duracao, passo: 0.5, etapas: [0.06], etapa: 1, dirX, dirZ, uso: novoUso(), pose: true };
}

/** Enquanto se segura, o corpo fica parado no meio do golpe, ou na hora de armar. */
function manterPose(jogador: Jogador, aberto: boolean, passo: number): void {
  if (!jogador.acao?.pose) posar(jogador, 'lancar', 0.5);
  const { olharX: dirX, olharZ: dirZ } = jogador;
  Object.assign(jogador.acao!, { tempo: aberto ? 0.2 : 0.02, etapa: aberto ? 1 : 0, etapas: [aberto ? 0.06 : 9], duracao: 10, passo, dirX, dirZ });
}

// --- A sombra ----------------------------------------------------------------------------------------

/** Guarda por onde se passou e o que se fez. A sombra vive essa lembrança com um atraso. */
function lembrar(mundo: Mundo, jogador: Jogador): void {
  const meu = jogador.poderes;
  // O que foi feito logo antes de ela aparecer não conta: ela começa do lugar onde nasceu
  if (meu.sombra <= 0) {
    if (meu.lembrancas.length > 0) Object.assign(meu, { lembrancas: [], atrasada: undefined });
    return;
  }
  const { atraso, fator } = N.sombra;
  const { velX, velZ, acao } = jogador;
  meu.lembrancas.push({ passo: mundo.passo, origem: origemDe(jogador, fator), velX, velZ, acao: acao && { ...acao }, feitos: meu.feitos });
  const quando = mundo.passo - Math.round(atraso / DT);
  while (meu.lembrancas.length > 1 && meu.lembrancas[1]!.passo <= quando) meu.lembrancas.shift();
  meu.sombra = Math.max(0, meu.sombra - DT);
  const [daqui] = meu.lembrancas;
  // No navegador a memória recomeça a cada foto: vale a sombra que o servidor contou
  if (!daqui || daqui.passo !== quando) {
    meu.atrasada ??= atrasadaDe(daqui);
    return;
  }
  meu.atrasada = atrasadaDe(daqui);
  for (const { poder, nivel, basico } of daqui.feitos) {
    if (basico) golpearDaSombra(mundo, jogador, daqui.origem);
    else if (poder === 'forno') soprarOForno(mundo, jogador.id, daqui.origem, nivel);
    else if (poder && soltar(mundo, jogador.id, poder, daqui.origem, nivel)) {
      const { x, z, dirX, dirZ } = daqui.origem;
      contarPoder(mundo, jogador.id, { tipo: 'usou', poder, x, z, dirX, dirZ, nivel, daSombra: true });
    }
  }
}

function atrasadaDe(daqui: Lembranca | undefined): Atrasada | undefined {
  if (!daqui) return undefined;
  const { origem: { x, z, dirX, dirZ }, velX, velZ, acao, feitos } = daqui;
  return { x, z, dirX, dirZ, velX, velZ, acao, forno: feitos.find(({ poder }) => poder === 'forno')?.nivel ?? -1 };
}

function golpearDaSombra(mundo: Mundo, jogador: Jogador, { x, z, dirX, dirZ, fator }: Origem): void {
  const forca = { ...forcaDe(jogador, 'basico'), fator };
  const daqui = { x, z, olharX: dirX, olharZ: dirZ };
  switch (jogador.equipamento.arma) {
    case 'espada': {
      const { alcance, abertura } = ESPADA_LONGA;
      mundo.eventos.push({ tipo: 'golpe', jogador: jogador.id, x, z, dirX, dirZ, lado: 0, alcance });
      ferirNoArco(mundo, jogador.id, { ...ESPADA_LONGA, forca }, { x, z, dirX, dirZ, alcance, abertura });
      return;
    }
    case 'arco':
      return atirar(mundo, 'flecha', jogador.id, daqui, { ...ARCO, forca });
    case 'cajado':
      atirar(mundo, 'brasa', jogador.id, daqui, { ...CAJADO_DE_BRASA, forca });
  }
}
