import type { Acao } from '../acoes.ts';
import type { TipoDeArma } from '../armas.ts';
import { ARCO, CAJADO_DE_BRASA, ESPADA_LONGA } from '../armas.ts';
import type { Comandos, ComandosDeTodos } from '../comandos.ts';
import { DT } from '../constantes.ts';
import { ferirNoArco } from '../dano.ts';
import { forcaDe, novoUso } from '../ficha.ts';
import type { Jogador } from '../jogador.ts';
import { avancar, type Mundo } from '../mundo.ts';
import { atirar } from '../projeteis.ts';
import { doJogador, origemDe, type DoJogador, type Poderes } from './estado.ts';
import { DOS_PODERES as N, fichaDoPoder, type IdDePoder } from './fichas.ts';
import { avancarEntes, avancarFrio, avancarLobo, soltar, soprarOForno, voltarASerGente } from './mecanicas.ts';

export * from './fichas.ts';
export { criarPoderes, doJogador, escolherPoder, type DoJogador, type Ente, type EventoDePoder, type Poderes } from './estado.ts';
export { alcanceDoForno } from './mecanicas.ts';

/** Quais botões de poder estão apertados agora, na ordem dos escolhidos. */
export type BotoesDePoder = readonly boolean[];

/** Ainda fora da luta do jogo: esta arena junta os dois até o jeito de escolher poderes ser aprovado. */
export function avancarComPoderes(mundo: Mundo, poderes: Poderes, comandos: ComandosDeTodos, botoes: Readonly<Record<number, BotoesDePoder>>): void {
  poderes.eventos = [];
  const atacavam = new Map(mundo.jogadores.map((j) => [j.id, j.acao?.id === 'basico' ? j.acao.etapa : -1]));
  const deles: Record<number, Comandos> = {};
  for (const jogador of mundo.jogadores) {
    const meu = doJogador(poderes, jogador.id);
    const dele = comandos[jogador.id];
    if (!dele) continue;
    segurarPose(jogador, meu);
    // Os botões das habilidades de hoje são destes poderes, aqui
    deles[jogador.id] = { ...dele, atacar: dele.atacar && meu.lobo === 0, principal: false, suprema: false, peito: false, elmo: false };
  }
  avancar(mundo, deles);
  for (const jogador of mundo.jogadores) {
    if (jogador.vida <= 0) continue;
    const meu = doJogador(poderes, jogador.id);
    const feitos: DoJogador['lembrancas'][number]['feitos'] = [];
    const { acao } = jogador;
    // A espadada ou o tiro acabou de sair das mãos: a sombra vai fazer igual
    if (acao?.id === 'basico' && acao.etapa > 0 && atacavam.get(jogador.id) === 0) feitos.push({ basico: true, nivel: 0 });
    passarTempo(jogador, meu);
    apertar(mundo, poderes, jogador, meu, botoes[jogador.id] ?? [], feitos);
    avancarLobo(mundo, poderes, jogador, comandos[jogador.id]?.atacar ?? false);
    lembrar(mundo, poderes, jogador, meu, feitos);
  }
  avancarEntes(mundo, poderes);
  avancarFrio(mundo, poderes);
}

/** Quem está com esta arma pode usar este poder? */
export function combina(id: IdDePoder, arma: TipoDeArma): boolean {
  const { armas } = fichaDoPoder(id);
  return !armas || armas.includes(arma);
}

function passarTempo(jogador: Jogador, meu: DoJogador): void {
  for (const id in meu.usos) {
    const uso = meu.usos[id as IdDePoder]!;
    const { cargas, recarga } = fichaDoPoder(id as IdDePoder);
    if (uso.cargas >= cargas) continue;
    uso.recarga -= DT;
    if (uso.recarga > 0) continue;
    uso.cargas++;
    uso.recarga = uso.cargas < cargas ? recarga : 0;
  }
  if (!meu.inverno) return;
  jogador.sopro -= fichaDoPoder('inverno').porSegundo * DT;
  if (jogador.sopro > 0) return;
  jogador.sopro = 0;
  meu.inverno = false;
}

function apertar(mundo: Mundo, poderes: Poderes, jogador: Jogador, meu: DoJogador, botoes: BotoesDePoder, feitos: DoJogador['lembrancas'][number]['feitos']): void {
  if (meu.segurando) seguirSegurando(mundo, poderes, jogador, meu, botoes, feitos);
  meu.escolhidos.forEach((id, botao) => {
    const agora = botoes[botao] ?? false;
    const novo = agora && !meu.presos[botao];
    meu.presos[botao] = agora;
    // Um aperto só vale uma vez, mas um poder de toque com o botão preso sai de novo quando puder
    if (!id || !agora || meu.segurando || !combina(id, jogador.equipamento.arma)) return;
    const ficha = fichaDoPoder(id);
    if (!novo && (ficha.jeito === 'ligar' || id === 'pele' || id === 'troca')) return;
    if (id === 'inverno' && meu.inverno) return void (meu.inverno = false);
    if (id === 'pele' && meu.lobo > 0) return voltarASerGente(mundo, poderes, jogador);
    // Um lobo não tem mãos para os outros
    if (meu.lobo > 0 || (jogador.acao && jogador.acao !== meu.pose) || jogador.impulso) return;
    const uso = (meu.usos[id] ??= { cargas: ficha.cargas, recarga: 0 });
    if (uso.cargas <= 0) return;
    if (jogador.sopro < ficha.custo) {
      if (novo) poderes.eventos.push({ tipo: 'naoDeu', x: jogador.x, z: jogador.z, motivo: 'semSopro' });
      return;
    }
    if (ficha.jeito === 'segurar' || ficha.jeito === 'carregar') {
      meu.segurando = { poder: id, botao, tempo: 0, proximo: 0 };
      posar(jogador, meu, 'lancar', 0.5);
      return;
    }
    usar(mundo, poderes, jogador, meu, id, 0, feitos, novo);
  });
}

function usar(mundo: Mundo, poderes: Poderes, jogador: Jogador, meu: DoJogador, id: IdDePoder, nivel: number, feitos: DoJogador['lembrancas'][number]['feitos'], avisa = true): boolean {
  const ficha = fichaDoPoder(id);
  const origem = origemDe(jogador);
  if (!soltar(mundo, poderes, jogador.id, id, origem, nivel)) {
    if (avisa) poderes.eventos.push({ tipo: 'naoDeu', x: jogador.x, z: jogador.z, motivo: 'semAlvo' });
    return false;
  }
  const uso = (meu.usos[id] ??= { cargas: ficha.cargas, recarga: 0 });
  uso.cargas--;
  if (uso.recarga <= 0) uso.recarga = ficha.recarga;
  jogador.sopro = Math.max(0, jogador.sopro - ficha.custo);
  if (id === 'inverno') meu.inverno = true;
  poderes.eventos.push({ tipo: 'usou', poder: id, x: origem.x, z: origem.z, dirX: origem.dirX, dirZ: origem.dirZ, nivel, daSombra: false });
  if (id !== 'pele') posar(jogador, meu, NO_CHAO.has(id) ? 'chao' : 'lancar', 0.34);
  feitos.push({ poder: id, nivel, basico: false });
  return true;
}

const NO_CHAO: ReadonlySet<IdDePoder> = new Set(['sino', 'poco', 'inverno', 'sombra']);

function seguirSegurando(mundo: Mundo, poderes: Poderes, jogador: Jogador, meu: DoJogador, botoes: BotoesDePoder, feitos: DoJogador['lembrancas'][number]['feitos']): void {
  const segura = meu.segurando!;
  const ficha = fichaDoPoder(segura.poder);
  const soltou = !botoes[segura.botao] || jogador.impulso !== undefined || meu.escolhidos[segura.botao] !== segura.poder;
  segura.tempo += DT;
  if (segura.poder === 'forno') {
    jogador.sopro -= ficha.porSegundo * DT;
    if (soltou || jogador.sopro <= 0) {
      jogador.sopro = Math.max(0, jogador.sopro);
      meu.segurando = undefined;
      const uso = (meu.usos.forno ??= { cargas: 1, recarga: 0 });
      Object.assign(uso, { cargas: 0, recarga: ficha.recarga });
      jogador.acao = undefined;
      return;
    }
    manterPose(jogador, meu, true, N.forno.passo);
    segura.proximo -= DT;
    if (segura.proximo > 0) return;
    segura.proximo = N.forno.intervalo;
    soprarOForno(mundo, jogador.id, origemDe(jogador), segura.tempo);
    feitos.push({ poder: 'forno', nivel: segura.tempo, basico: false });
    return;
  }
  if (!soltou) return manterPose(jogador, meu, false, N.aurora.passo);
  meu.segurando = undefined;
  usar(mundo, poderes, jogador, meu, segura.poder, nivelDaAurora(segura.tempo), feitos);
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

function posar(jogador: Jogador, meu: DoJogador, qual: 'lancar' | 'chao', duracao: number): void {
  const { arma } = jogador.equipamento;
  const { olharX: dirX, olharZ: dirZ } = jogador;
  // A etapa já começa contada: o corpo faz o golpe, mas quem age é o poder
  meu.pose = jogador.acao = { id: POSES[arma][qual], arma, tempo: 0.06, duracao, passo: 0.5, etapas: [0.06], etapa: 1, dirX, dirZ, uso: novoUso() };
}

/** Enquanto se segura, o corpo fica parado no meio do golpe, ou na hora de armar. */
function manterPose(jogador: Jogador, meu: DoJogador, aberto: boolean, passo: number): void {
  if (!meu.pose || jogador.acao !== meu.pose) posar(jogador, meu, 'lancar', 0.5);
  const { olharX: dirX, olharZ: dirZ } = jogador;
  Object.assign(meu.pose!, { tempo: aberto ? 0.2 : 0.02, etapa: aberto ? 1 : 0, etapas: [aberto ? 0.06 : 9], duracao: 10, passo, dirX, dirZ });
}

function segurarPose(jogador: Jogador, meu: DoJogador): void {
  if (meu.pose && jogador.acao !== meu.pose) meu.pose = undefined;
}

// --- A sombra ----------------------------------------------------------------------------------------

/** Guarda por onde se passou e o que se fez. A sombra vive essa lembrança com um atraso. */
function lembrar(mundo: Mundo, poderes: Poderes, jogador: Jogador, meu: DoJogador, feitos: DoJogador['lembrancas'][number]['feitos']): void {
  const { atraso, fator } = N.sombra;
  const { velX, velZ, acao } = jogador;
  meu.lembrancas.push({ passo: mundo.passo, origem: origemDe(jogador, fator), velX, velZ, acao: acao && { ...acao }, feitos });
  const quando = mundo.passo - Math.round(atraso / DT);
  while (meu.lembrancas.length > 1 && meu.lembrancas[1]!.passo <= quando) meu.lembrancas.shift();
  if (meu.sombra <= 0) return;
  meu.sombra = Math.max(0, meu.sombra - DT);
  const [daqui] = meu.lembrancas;
  if (!daqui || daqui.passo !== quando) return;
  for (const { poder, nivel, basico } of daqui.feitos) {
    if (basico) golpearDaSombra(mundo, jogador, daqui.origem);
    else if (poder === 'forno') soprarOForno(mundo, jogador.id, daqui.origem, nivel);
    else if (poder && soltar(mundo, poderes, jogador.id, poder, daqui.origem, nivel)) {
      const { x, z, dirX, dirZ } = daqui.origem;
      poderes.eventos.push({ tipo: 'usou', poder, x, z, dirX, dirZ, nivel, daSombra: true });
    }
  }
}

function golpearDaSombra(mundo: Mundo, jogador: Jogador, { x, z, dirX, dirZ, fator }: ReturnType<typeof origemDe>): void {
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
