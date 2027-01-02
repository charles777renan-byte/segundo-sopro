import { NUMEROS } from './build.ts';
import { DT, LIMITE_DE_ALVOS } from './constantes.ts';
import { ferirEmVolta } from './dano.ts';
import { forcaDe, type Forca } from './ficha.ts';
import { disparar } from './gatilhos.ts';
import type { Inimigo } from './inimigos.ts';
import type { Mundo } from './mundo.ts';

// Queimando, Abalado e Preso, e o que acontece quando dois se encontram no mesmo inimigo.

const QUEIMANDO = { duracao: 3, intervalo: 0.5, dano: 3 };
const ABALADO = 3;
const PRESO = 0.6;
/** O que um ponto prende em volta dura mais: não veio de um golpe mirado. */
const PRESO_EM_VOLTA = 1;
const ONDA_DO_ESTADO = { queimando: 'brasas', abalado: 'abalo', preso: 'raizes' } as const;
/** Segundos livre depois de se soltar. */
const FOLGA_DO_PRESO = 2;
/** Dado duas vezes pela mesma habilidade, o estado dura mais. */
const DOBRADO = 1.5;
/** Segundos até o mesmo inimigo poder reagir de novo. */
const ENTRE_REACOES = 1;
export const SALTO_DO_FOGO = 3;
export const ESTOURO_DO_PRESO = { raio: 2, dano: 10 };
export const ALCANCE_DA_FAGULHA = 6;
/** Segundos sem ação depois de bater na parede. */
const BATEU_NA_PAREDE = 1;

/** O que reage espera o fim do passo: no meio de um golpe, a lista de inimigos ainda está sendo lida. */
export type Reacao = { autor: number; x: number; z: number } & (
  /** O fogo que passa adiante é o mesmo, com a mesma força. */
  | { tipo: 'estouro' | 'salto' | 'fagulha'; fogo: number; de: number }
  /** O que um ponto da árvore soltou. */
  | { tipo: 'explosao'; raio: number; dano: number }
  | { tipo: 'estado'; raio: number; estado: 'queimando' | 'abalado' | 'preso' }
);

export function danoDoFogo({ atributos, ficha, agora }: Forca, comum = false): number {
  const pira = !comum && ficha.tem.has('pira') ? NUMEROS.pira.fogo : 0;
  return QUEIMANDO.dano * (atributos.dano + (agora.dano ?? 0)) * atributos.danoDeBrasa * (1 + ficha.somas.danoDoFogo + (agora.danoDoFogo ?? 0) + pira);
}
export const INTERVALO_DO_FOGO = QUEIMANDO.intervalo;

const tempoDosEstados = ({ atributos, ficha }: Forca) => atributos.duracao + ficha.somas.duracaoDosEstados;

export function queimar(mundo: Mundo, autor: number, inimigo: Inimigo, forca: Forca, { fontes = 1, comum = false } = {}): void {
  const tempo = (QUEIMANDO.duracao * tempoDosEstados(forca) + forca.ficha.somas.duracaoDoFogo) * (fontes > 1 ? DOBRADO : 1);
  por(inimigo, autor, danoDoFogo(forca, comum), tempo, false, forca.ficha.tem.has('fogoDePalha'));
  if (!comum) combinar(mundo, autor, inimigo);
}

/** Um fogo de cada vez: vale o mais forte. Quem já queima mantém o ritmo e só ganha mais tempo. */
function por(inimigo: Inimigo, autor: number, fogo: number, tempo: number, passado: boolean, dePalha = false): void {
  if (inimigo.queimando <= 0) Object.assign(inimigo, { proximaQueimadura: QUEIMANDO.intervalo, fogo: 0, fogoPassado: passado, fogoDePalha: dePalha });
  inimigo.queimando = Math.max(inimigo.queimando, tempo);
  if (!passado) inimigo.fogoPassado = false;
  if (fogo < inimigo.fogo) return;
  inimigo.fogo = fogo;
  inimigo.fogoDePalha = dePalha;
  inimigo.queimandoPor = autor;
}

export function abalar(mundo: Mundo, autor: number, inimigo: Inimigo, forca: Forca, fontes = 1): void {
  const dono = inimigo.abalado <= 0 && forca.origem !== 'reacao' ? mundo.jogadores.find(({ id }) => id === autor) : undefined;
  inimigo.abalado = Math.max(inimigo.abalado, ABALADO * tempoDosEstados(forca) * (fontes > 1 ? DOBRADO : 1));
  if (dono) disparar(mundo, dono, 'abalar', { onde: inimigo });
  combinar(mundo, autor, inimigo);
}

/** Chefes não ficam presos: andam mais devagar. */
export function prender(mundo: Mundo, autor: number, inimigo: Inimigo, forca: Forca, { fontes = 1, tempo = PRESO } = {}): void {
  const quanto = tempo * tempoDosEstados(forca) * (fontes > 1 ? DOBRADO : 1);
  if (inimigo.tipo === 'carrasco') {
    inimigo.lento = Math.max(inimigo.lento, quanto * 2);
    return;
  }
  if (inimigo.preso > 0 || inimigo.folgaDoPreso > 0) return;
  inimigo.preso = quanto;
  combinar(mundo, autor, inimigo);
}

export function soltar(inimigo: Inimigo): void {
  inimigo.preso = 0;
  inimigo.folgaDoPreso = FOLGA_DO_PRESO;
}

function combinar(mundo: Mundo, autor: number, inimigo: Inimigo): void {
  const { queimando, abalado, preso, x, z, fogo } = inimigo;
  if (queimando <= 0 || (abalado <= 0 && preso <= 0) || inimigo.reagiu > 0) return;
  inimigo.reagiu = ENTRE_REACOES;
  if (preso > 0) soltar(inimigo);
  // O Fogo de palha não passa a ninguém
  else if (inimigo.fogoDePalha) return;
  mundo.reacoes.push({ tipo: preso > 0 ? 'estouro' : 'salto', autor, fogo, x, z, de: inimigo.id });
}

/** Empurrado contra a parede enquanto está Abalado e Preso. */
export function baterNaParede(mundo: Mundo, inimigo: Inimigo): void {
  if (inimigo.abalado <= 0 || inimigo.preso <= 0 || inimigo.atordoado >= BATEU_NA_PAREDE || inimigo.reagiu > 0) return;
  inimigo.reagiu = ENTRE_REACOES;
  inimigo.atordoado = BATEU_NA_PAREDE;
  const { x, z } = inimigo;
  mundo.eventos.push({ tipo: 'reacao', qual: 'parede', x, z, paraX: x, paraZ: z, raio: inimigo.raio });
}

/** Passa o tempo dos estados de um inimigo. */
export function passarEstados(inimigo: Inimigo): void {
  inimigo.abalado = Math.max(0, inimigo.abalado - DT);
  inimigo.folgaDoPreso = Math.max(0, inimigo.folgaDoPreso - DT);
  inimigo.reagiu = Math.max(0, inimigo.reagiu - DT);
  if (inimigo.preso <= 0) return;
  inimigo.preso -= DT;
  if (inimigo.preso <= 0) soltar(inimigo);
}

/** O que reagiu neste passo. Nada daqui causa outra reação: o fogo que chega por elas não passa adiante. */
export function avancarReacoes(mundo: Mundo): void {
  for (const reacao of mundo.reacoes.splice(0)) {
    const { tipo, autor, x, z } = reacao;
    if (tipo === 'explosao' || tipo === 'estado') {
      soltarDaArvore(mundo, reacao);
      continue;
    }
    const { fogo, de } = reacao;
    if (tipo === 'estouro') {
      const { raio, dano } = ESTOURO_DO_PRESO;
      mundo.eventos.push({ tipo: 'reacao', qual: 'estouro', x, z, paraX: x, paraZ: z, raio });
      const jogador = mundo.jogadores.find(({ id }) => id === autor);
      ferirEmVolta(mundo, autor, { dano, empurrao: 4, ...(jogador && { forca: forcaDe(jogador, 'reacao') }) }, x, z, raio);
      continue;
    }
    const alcance = tipo === 'salto' ? SALTO_DO_FOGO : ALCANCE_DA_FAGULHA;
    const perto = mundo.inimigos
      .filter((i) => i.id !== de && i.queimando <= 0 && i.estado !== 'rendido')
      .map((inimigo) => ({ inimigo, longe: Math.hypot(inimigo.x - x, inimigo.z - z) - inimigo.raio }))
      .filter(({ longe }) => longe <= alcance)
      .sort((a, b) => a.longe - b.longe || a.inimigo.id - b.inimigo.id)
      .slice(0, tipo === 'salto' ? LIMITE_DE_ALVOS : 1);
    for (const { inimigo } of perto) {
      por(inimigo, autor, fogo, QUEIMANDO.duracao, true);
      mundo.eventos.push({ tipo: 'reacao', qual: tipo, x, z, paraX: inimigo.x, paraZ: inimigo.z, raio: inimigo.raio });
    }
  }
}

/** O que um ponto da árvore soltou: uma explosão, ou um estado em quem está em volta. */
function soltarDaArvore(mundo: Mundo, reacao: Extract<Reacao, { tipo: 'explosao' | 'estado' }>): void {
  const { autor, x, z, raio } = reacao;
  const jogador = mundo.jogadores.find(({ id }) => id === autor);
  if (!jogador) return;
  const forca = forcaDe(jogador, 'reacao');
  if (reacao.tipo === 'explosao') {
    mundo.eventos.push({ tipo: 'reacao', qual: 'estouro', x, z, paraX: x, paraZ: z, raio });
    ferirEmVolta(mundo, autor, { dano: reacao.dano, empurrao: 3, forca }, x, z, raio);
    return;
  }
  const { estado } = reacao;
  mundo.eventos.push({ tipo: 'reacao', qual: ONDA_DO_ESTADO[estado], x, z, paraX: x, paraZ: z, raio });
  for (const inimigo of mundo.inimigos.filter((i) => i.estado !== 'rendido' && Math.hypot(i.x - x, i.z - z) <= raio + i.raio).slice(0, LIMITE_DE_ALVOS)) {
    if (estado === 'queimando') queimar(mundo, autor, inimigo, forca);
    else if (estado === 'abalado') abalar(mundo, autor, inimigo, forca);
    else prender(mundo, autor, inimigo, forca, { tempo: PRESO_EM_VOLTA });
  }
}
