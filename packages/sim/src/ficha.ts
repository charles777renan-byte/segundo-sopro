import type { Acao } from './acoes.ts';
import type { TipoDeArma } from './armas.ts';
import { atributosBase, type Atributos } from './atributos.ts';
import {
  DO_GOLPE, LIMITES, NUMEROS, SEM_BUILD, SEM_EXTRAS, SOMAS, type Build, type Efeitos, type Extras, type Gatilho, type IdDeEntalhe, type Regra, type Soma, type SomaDaHora,
} from './build.ts';
import { extrasDe } from './condicoes.ts';
import { HABILIDADES, habilidadeDoBotao, TIPOS_DA_HABILIDADE, type IdDeHabilidade } from './equipamento.ts';
import type { Jogador } from './jogador.ts';

// A ficha pronta: a árvore e os entalhes já somados, para uma arma. É feita uma vez para cada arma de
// cada build, e não a cada golpe. O que vem das peças continua nos atributos.

/** O que a árvore e os entalhes mudam em uma habilidade. */
export interface FichaPronta {
  /** Multiplica o custo. */
  custo: number;
  /** Soma à recarga das peças, e o que os entalhes multiplicam depois. */
  recarga: number;
  fatorDaRecarga: number;
  cargas: number;
  /** Soma ao dano das peças, e o que os entalhes multiplicam depois. */
  dano: number;
  fator: number;
  area: number;
  fatorDaArea: number;
  /** Segundos a mais. */
  duracao: number;
  empurrao: number;
  /** Inimigos a mais que os projéteis atravessam, e projéteis a mais. */
  perfura: number;
  projeteis: number;
  /** De quantas fontes vem cada estado: com duas, ele dura mais. */
  queima: number;
  abala: number;
  prende: number;
  entalhes: ReadonlySet<IdDeEntalhe>;
  /** De que botão da arma ela é. */
  daArma: 'principal' | 'suprema' | undefined;
}

export interface Ficha {
  somas: Readonly<Record<Soma, number>>;
  tem: ReadonlySet<Regra>;
  /** Os números que só valem em certa hora: os que dependem só de quem joga, e os que precisam de um inimigo por perto. */
  daHora: readonly SomaDaHora[];
  doGolpe: readonly SomaDaHora[];
  /** Os do tronco vêm primeiro: trocar de arma não muda o número deles. */
  gatilhos: readonly Gatilho[];
  habilidades: Readonly<Record<IdDeHabilidade, FichaPronta>>;
}

const prontas = new WeakMap<Build, Partial<Record<TipoDeArma, Ficha>>>();

export function fichaDe(build: Build, arma: TipoDeArma): Ficha {
  let dela = prontas.get(build);
  if (!dela) prontas.set(build, (dela = {}));
  return (dela[arma] ??= montar(build, arma));
}

const SEM_EFEITOS: Efeitos = { somas: {}, regras: [] };

function montar({ tronco, galhos, entalhes }: Build, arma: TipoDeArma): Ficha {
  const galho = galhos[arma] ?? SEM_EFEITOS;
  const somas = Object.fromEntries(SOMAS.map((soma) => [soma, (tronco.somas[soma] ?? 0) + (galho.somas[soma] ?? 0)])) as Record<Soma, number>;
  const tem = new Set<Regra>([...tronco.regras, ...galho.regras]);
  const ids = Object.keys(HABILIDADES) as IdDeHabilidade[];
  const habilidades = Object.fromEntries(ids.map((id) => [id, prepararHabilidade(id, arma, somas, tem, entalhes[id] ?? [])]));
  const horas = [...(tronco.daHora ?? []), ...(galho.daHora ?? [])];
  return {
    somas, tem, habilidades: habilidades as Record<IdDeHabilidade, FichaPronta>,
    daHora: horas.filter(({ quando }) => !DO_GOLPE.has(quando)),
    doGolpe: horas.filter(({ quando }) => DO_GOLPE.has(quando)),
    gatilhos: [...(tronco.gatilhos ?? []), ...(galho.gatilhos ?? [])],
  };
}

const BOTAS: readonly IdDeHabilidade[] = ['carga', 'rolamento', 'teleporte'];
const PRINCIPAIS: readonly IdDeHabilidade[] = ['corteQueAvanca', 'flechaDividida', 'esfera'];
const SUPREMAS: readonly IdDeHabilidade[] = ['danca', 'temporal', 'chamas'];
const ELMOS: readonly IdDeHabilidade[] = ['provocar', 'marcar', 'recuperar'];
/** As do peito: o efeito tem de acabar, e passar um tempo, antes de valer outra vez. */
export const COM_DESCANSO: ReadonlySet<IdDeHabilidade> = new Set(['muralha', 'instinto', 'barreira']);

function prepararHabilidade(
  id: IdDeHabilidade, arma: TipoDeArma, somas: Ficha['somas'], tem: ReadonlySet<Regra>, postos: readonly IdDeEntalhe[],
): FichaPronta {
  const roupa = { arma, peito: 'guardiao', elmo: 'guardiao', botas: 'guardiao' } as const;
  const principal = id === habilidadeDoBotao(roupa, 'principal');
  const suprema = id === habilidadeDoBotao(roupa, 'suprema');
  const tipos = TIPOS_DA_HABILIDADE[id];
  const fere = tipos.includes('dano');
  const ficha: FichaPronta = {
    custo: 1 + (principal ? somas.custoDaPrincipal : 0),
    recarga: somas.recarga + (COM_DESCANSO.has(id) ? somas.recargaDoPeito : 0) + (ELMOS.includes(id) ? somas.recargaDoElmo : 0) + (principal ? somas.recargaDaPrincipal : 0) + (suprema ? somas.recargaDaSuprema : 0) + (BOTAS.includes(id) ? somas.recargaDasBotas : 0),
    fatorDaRecarga: 1,
    cargas: HABILIDADES[id].cargas,
    dano: (principal ? somas.danoDaPrincipal : 0) + (suprema ? somas.danoDaSuprema : 0),
    fator: 1,
    area: (tipos.includes('area') ? somas.area : 0) + (suprema ? somas.areaDaSuprema : 0),
    fatorDaArea: 1,
    duracao: (suprema ? somas.duracaoDaSuprema : 0) + (COM_DESCANSO.has(id) ? somas.duracaoDoPeito : 0),
    empurrao: 1 + (principal ? somas.empurraoDaPrincipal : 0),
    perfura: 0,
    projeteis: 0,
    queima: principal && tem.has('faisca') ? 1 : 0,
    abala: principal && tem.has('rajada') ? 1 : 0,
    prende: principal && tem.has('laco') ? 1 : 0,
    entalhes: new Set(postos),
    daArma: PRINCIPAIS.includes(id) ? 'principal' : SUPREMAS.includes(id) ? 'suprema' : undefined,
  };
  if (id === 'esfera' && tem.has('esferaPesada')) ficha.area += NUMEROS.esferaPesada.area;
  if (id === 'flechaDividida' && tem.has('setePontas')) {
    ficha.projeteis += NUMEROS.setePontas.flechas;
  }
  for (const entalhe of postos) gravar(ficha, entalhe, fere);
  return ficha;
}

/** O que cada entalhe muda nos números. O resto do que eles fazem está junto de cada regra. */
function gravar(ficha: FichaPronta, entalhe: IdDeEntalhe, fere: boolean): void {
  switch (entalhe) {
    case 'repetir': ficha.custo *= 1.6; return;
    case 'partir': ficha.projeteis += 2; ficha.fator *= 0.75; return;
    case 'atravessar': ficha.perfura += 3; ficha.fator *= 0.85; return;
    case 'alargar':
      ficha.fatorDaArea *= 1.25;
      if (fere) ficha.fator *= 0.85;
      else ficha.fatorDaRecarga *= 1.25;
      return;
    case 'apertar': ficha.fatorDaArea *= 0.65; ficha.fator *= 1.25; return;
    case 'guardar': ficha.cargas++; ficha.fatorDaRecarga *= 1.4; return;
    case 'apressar': ficha.fatorDaRecarga *= 0.75; ficha.custo *= 1.4; return;
    case 'poupar': ficha.custo *= 0.65; ficha.fator *= 0.85; return;
    case 'gastar': ficha.custo *= 1.5; ficha.fator *= 1.3; return;
    case 'demorar': ficha.fator *= 1.35; return;
    case 'acender': ficha.queima++; ficha.fator *= 0.85; return;
    case 'abalar': ficha.abala++; ficha.fator *= 0.85; return;
    case 'prender': ficha.prende++; ficha.fator *= 0.8; return;
    case 'puxar': ficha.fator *= 0.85; return;
    case 'colher': ficha.custo *= 1.2; return;
    case 'proteger': ficha.fatorDaRecarga *= 1.25; return;
    case 'reagir': ficha.fatorDaRecarga *= 1.5; return;
    case 'juntar': return;
  }
}

/** O que a árvore soma aos números das peças entra nos atributos: todos já olham para eles. */
export function comArvore(atributos: Atributos, { somas, tem }: Ficha): Atributos {
  const vida = 1 + somas.vida + (tem.has('aindaNao') ? NUMEROS.aindaNao.vida : 0);
  const sopro = (1 + somas.soproMaximo) * (tem.has('marSemFundo') ? NUMEROS.marSemFundo.sopro : 1);
  return {
    ...atributos,
    vidaMaxima: vida === 1 ? atributos.vidaMaxima : Math.max(1, Math.round(atributos.vidaMaxima * vida)),
    soproMaximo: sopro === 1 ? atributos.soproMaximo : Math.round(atributos.soproMaximo * sopro),
    dano: Math.max(0.1, atributos.dano + somas.dano),
    danoCritico: atributos.danoCritico * (1 + somas.danoCritico),
    curaRecebida: atributos.curaRecebida + somas.cura,
    resistencia: atributos.resistencia + somas.defesa,
    chanceDeCritico: atributos.chanceDeCritico + somas.critico,
  };
}

// --- Os números de uma habilidade agora --------------------------------------------------------------

type DeQuem = Pick<Jogador, 'atributos' | 'ficha'> & { agora?: Extras };

/** Segundos para recuperar uma carga. Nunca menos que metade do normal. */
export function recargaDe({ atributos, ficha }: DeQuem, id: IdDeHabilidade): number {
  const { recarga, fatorDaRecarga } = ficha.habilidades[id];
  return HABILIDADES[id].recarga * Math.max(LIMITES.recarga, (atributos.recarga + recarga) * fatorDaRecarga);
}

/** Quanto a área dela vale, comparada à comum. */
export function areaDa({ atributos, ficha, agora = SEM_EXTRAS }: DeQuem, id: IdDeHabilidade): number {
  const { area, fatorDaArea, daArma } = ficha.habilidades[id];
  const aMais = (TIPOS_DA_HABILIDADE[id].includes('area') ? (agora.area ?? 0) : 0) + (daArma === 'suprema' ? (agora.areaDaSuprema ?? 0) : 0);
  return (atributos.area + area + aMais) * fatorDaArea;
}

// --- A força de um golpe ---------------------------------------------------------------------------

/** O que é de um uso só, do primeiro golpe ao último pedaço dele. */
export interface Uso {
  prendeu: boolean;
  derrubados: number;
  /** Segundos já cortados da recarga. */
  cortou: number;
  /** Quem já levou uma explosão deste uso. */
  explodidos: number[];
  /** A Flecha perfeita. */
  perfeita: boolean;
  /** Já contou como um acerto. Uma espadada em dez inimigos conta uma vez. */
  acertou: boolean;
  /** O passo em que o golpe do Sem rosto caiu: todos os daquele passo levam o triplo. */
  semRosto: number;
}
export const novoUso = (): Uso => ({ prendeu: false, derrubados: 0, cortou: 0, explodidos: [], perfeita: false, acertou: false, semRosto: -1 });

/**
 * Como estava quem golpeou na hora do golpe. Projéteis, áreas e fogo guardam a sua: trocar de arma não
 * muda o que já saiu.
 */
export interface Forca {
  /** `reacao` é o que acontece sem apertar nada, e nunca causa outra reação. */
  origem: Acao['id'] | 'reacao';
  atributos: Atributos;
  ficha: Ficha;
  /** De quem corre sem parar, ou de quem parou. */
  soma: number;
  /** Os números que só valiam naquela hora. */
  agora: Extras;
  /** O eco do Repetir, a flecha que volta. */
  fator: number;
  uso: Uso;
}

export function forcaDe(jogador: Jogador, origem: Forca['origem'], uso: Uso = novoUso()): Forca {
  const { atributos, ficha, correndo, parado } = jogador;
  let soma = 0;
  if (ficha.tem.has('semParar')) {
    const { dano, subida, espera, parado: castigo } = NUMEROS.semParar;
    soma = parado >= espera ? castigo : dano * Math.min(1, correndo / subida);
  }
  return { origem, atributos, ficha, soma, agora: extrasDe(jogador), fator: 1, uso };
}

/** De quem já saiu do jogo. */
export const FORCA_DE_NINGUEM: Forca = {
  origem: 'reacao', atributos: atributosBase(), ficha: fichaDe(SEM_BUILD, 'espada'), soma: 0, agora: SEM_EXTRAS, fator: 1, uso: novoUso(),
};
