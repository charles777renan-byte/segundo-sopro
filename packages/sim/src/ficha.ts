import type { Acao } from './acoes.ts';
import { DA_ARMADURA } from './armadura.ts';
import type { TipoDeArma } from './armas.ts';
import { atributosBase, type Atributos } from './atributos.ts';
import {
  DO_GOLPE, LIMITES, NUMEROS, SEM_BUILD, SEM_EXTRAS, SOMAS, type Build, type Efeitos, type Extras, type Gatilho, type IdDeEntalhe, type Regra, type Soma, type SomaDaHora,
} from './build.ts';
import { extrasDe } from './condicoes.ts';
import { CONJUNTOS, HABILIDADES, habilidadeDoBotao, TIPOS_DA_HABILIDADE, type Botao, type Equipamento, type IdDeHabilidade } from './equipamento.ts';
import type { Jogador } from './jogador.ts';
import { BOTOES_DE_PODER, ehPoder, HABILIDADES_VEM_DA_PECA, SEM_CINTO, type Cinto, type Escolha } from './poderes/cinto.ts';
import { fichaDoPoder, PODERES_EM_ORDEM, type IdDePoder } from './poderes/fichas.ts';
import { gruposDe, type Grupo } from './poderes/grupos.ts';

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
  /** Se está na principal ou na suprema. Fora das duas, a da arma continua sendo o que sempre foi. */
  daArma: 'principal' | 'suprema' | undefined;
  grupos: readonly Grupo[];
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
  poderes: Readonly<Record<IdDePoder, FichaPronta>>;
}

const prontas = new WeakMap<Build, WeakMap<Cinto, Record<string, Ficha>>>();

/** O cinto diz em que botão está cada poder: é por ele que um ponto da principal serve ao que estiver nela. */
export function fichaDe(build: Build, roupa: Equipamento, cinto: Cinto = SEM_CINTO): Ficha {
  let dela = prontas.get(build);
  if (!dela) prontas.set(build, (dela = new WeakMap()));
  let doCinto = dela.get(cinto);
  if (!doCinto) dela.set(cinto, (doCinto = {}));
  return (doCinto[`${roupa.arma} ${roupa.peito} ${roupa.elmo}`] ??= montar(build, roupa, cinto));
}

const SEM_EFEITOS: Efeitos = { somas: {}, regras: [] };

function montar({ tronco, galhos, entalhes }: Build, { arma, peito, elmo }: Equipamento, cinto: Cinto): Ficha {
  const partes = [tronco, galhos[arma] ?? SEM_EFEITOS, ...(HABILIDADES_VEM_DA_PECA ? [] : [DA_ARMADURA.peito[peito], DA_ARMADURA.elmo[elmo]])];
  const somas = Object.fromEntries(SOMAS.map((soma) => [soma, partes.reduce((total, parte) => total + (parte.somas[soma] ?? 0), 0)])) as Record<Soma, number>;
  const tem = new Set<Regra>(partes.flatMap(({ regras }) => regras));
  const ids = Object.keys(HABILIDADES) as IdDeHabilidade[];
  const habilidades = Object.fromEntries(ids.map((id) => [id, prepararHabilidade(id, botaoDe(id, arma, cinto), somas, tem, entalhes[id] ?? [])]));
  const poderes = Object.fromEntries(PODERES_EM_ORDEM.map((id) => [id, prepararPoder(id, botaoDe(id, arma, cinto), somas, tem)]));
  const horas = partes.flatMap(({ daHora = [] }) => daHora);
  return {
    somas, tem, habilidades: habilidades as Record<IdDeHabilidade, FichaPronta>, poderes: poderes as Record<IdDePoder, FichaPronta>,
    daHora: horas.filter(({ quando }) => !DO_GOLPE.has(quando)),
    doGolpe: horas.filter(({ quando }) => DO_GOLPE.has(quando)),
    gatilhos: partes.flatMap(({ gatilhos: dela = [] }) => dela),
  };
}

/** Em que botão ele está: onde foi posto ou, se aquele botão está livre, onde a peça o põe. */
function botaoDe(id: Escolha, arma: TipoDeArma, cinto: Cinto): Botao | undefined {
  for (const botao of BOTOES_DE_PODER) if (cinto[botao] === id) return botao;
  const daPeca = lugarNaPeca(id, arma);
  return daPeca && daPeca !== 'botas' && cinto[daPeca] !== undefined ? undefined : daPeca;
}
function lugarNaPeca(id: Escolha, arma: TipoDeArma): Exclude<Botao, 'quarto'> | undefined {
  if (ehPoder(id)) return undefined;
  if (BOTAS.includes(id)) return 'botas';
  if (COM_DESCANSO.has(id)) return 'peito';
  if (ELMOS.includes(id)) return 'elmo';
  const roupa = { arma, peito: 'guardiao', elmo: 'guardiao', botas: 'guardiao' } as const;
  return (['principal', 'suprema'] as const).find((botao) => habilidadeDoBotao(roupa, botao) === id);
}

const BOTAS: readonly IdDeHabilidade[] = ['carga', 'rolamento', 'teleporte'];
const PRINCIPAIS: readonly IdDeHabilidade[] = ['corteQueAvanca', 'flechaDividida', 'esfera'];
const SUPREMAS: readonly IdDeHabilidade[] = ['danca', 'temporal', 'chamas'];
const ELMOS: readonly IdDeHabilidade[] = ['provocar', 'marcar', 'recuperar'];
/** As do peito: o efeito tem de acabar, e passar um tempo, antes de valer outra vez. */
export const COM_DESCANSO: ReadonlySet<IdDeHabilidade> = new Set(['muralha', 'instinto', 'barreira']);

/** O número de cada grupo. O dano também pode mudar na hora do golpe. */
export const DANO_DO_GRUPO = { golpe: 'danoDeGolpe', projetil: 'danoDeProjetil', area: 'danoDeArea', companhia: 'danoDeCompanhia', constante: 'danoConstante' } as const satisfies Record<Grupo, Soma>;
const RECARGA_DO_GRUPO = { golpe: 'recargaDeGolpe', projetil: 'recargaDeProjetil', area: 'recargaDeArea', companhia: 'recargaDeCompanhia' } as const satisfies Partial<Record<Grupo, Soma>>;

/** O que o grupo dá, somado ao que o botão já deu. */
function doGrupo(id: Escolha, botao: Botao | undefined, ficha: FichaPronta, somas: Ficha['somas'], tem: ReadonlySet<Regra>): void {
  for (const grupo of ficha.grupos) {
    ficha.dano += somas[DANO_DO_GRUPO[grupo]];
    if (grupo !== 'constante') ficha.recarga += somas[RECARGA_DO_GRUPO[grupo]];
    if (grupo === 'companhia') ficha.duracao += somas.tempoDeCompanhia;
    if (grupo === 'golpe' && tem.has('golpeQueAbala')) ficha.abala++;
    if (grupo === 'golpe' && tem.has('passoLargo')) ficha.area += NUMEROS.passoLargo.area;
    if (grupo === 'constante') ficha.custo = Math.max(0, ficha.custo + somas.custoConstante);
  }
  if (botao === 'principal' && tem.has('velaUnica')) {
    ficha.cargas = 1;
    ficha.dano += NUMEROS.velaUnica.dano;
    ficha.recarga += NUMEROS.velaUnica.recarga;
  }
  if (tem.has('ceraDerretida')) ficha.dano += NUMEROS.ceraDerretida.dano;
  if (id === 'semente' && tem.has('companhiaGrande')) ficha.cargas += NUMEROS.companhiaGrande.sementes;
}

/** O que o botão dá a quem está nele. */
function doBotao(botao: Botao | undefined, somas: Ficha['somas'], tem: ReadonlySet<Regra>): Pick<FichaPronta, 'custo' | 'recarga' | 'dano' | 'area' | 'duracao' | 'empurrao' | 'queima' | 'abala' | 'prende'> {
  const [principal, suprema] = [botao === 'principal', botao === 'suprema'];
  const daRecarga = { principal: somas.recargaDaPrincipal, suprema: somas.recargaDaSuprema, peito: somas.recargaDoPeito, elmo: somas.recargaDoElmo, botas: somas.recargaDasBotas, quarto: 0 };
  const baile = suprema && tem.has('ultimoBaile');
  return {
    custo: baile ? 0 : 1 + (principal ? somas.custoDaPrincipal : 0),
    recarga: somas.recarga + (botao ? daRecarga[botao] : 0) + (baile ? NUMEROS.ultimoBaile.recarga : 0),
    dano: (principal ? somas.danoDaPrincipal : 0) + (suprema ? somas.danoDaSuprema : 0),
    area: suprema ? somas.areaDaSuprema : 0,
    duracao: suprema ? somas.duracaoDaSuprema : 0,
    empurrao: 1 + (principal ? somas.empurraoDaPrincipal : 0),
    queima: principal && tem.has('faisca') ? 1 : 0,
    abala: principal && tem.has('rajada') ? 1 : 0,
    prende: principal && tem.has('laco') ? 1 : 0,
  };
}
const grupoDo = (botao: Botao | undefined) => (botao === 'principal' || botao === 'suprema' ? botao : undefined);

function prepararHabilidade(id: IdDeHabilidade, botao: Botao | undefined, somas: Ficha['somas'], tem: ReadonlySet<Regra>, postos: readonly IdDeEntalhe[]): FichaPronta {
  const tipos = TIPOS_DA_HABILIDADE[id];
  const fere = tipos.includes('dano');
  const dele = doBotao(botao, somas, tem);
  const ficha: FichaPronta = {
    ...dele,
    fatorDaRecarga: 1,
    cargas: HABILIDADES[id].cargas,
    fator: 1,
    area: dele.area + (tipos.includes('area') ? somas.area : 0),
    fatorDaArea: 1,
    duracao: dele.duracao + (COM_DESCANSO.has(id) ? somas.duracaoDoPeito : 0),
    perfura: 0,
    projeteis: 0,
    entalhes: new Set(postos),
    daArma: grupoDo(botao) ?? (PRINCIPAIS.includes(id) ? 'principal' : SUPREMAS.includes(id) ? 'suprema' : undefined),
    grupos: gruposDe(id),
  };
  doGrupo(id, botao, ficha, somas, tem);
  if (id === 'esfera' && tem.has('esferaPesada')) ficha.area += NUMEROS.esferaPesada.area;
  if (id === 'flechaDividida' && tem.has('setePontas')) {
    ficha.projeteis += NUMEROS.setePontas.flechas;
  }
  for (const entalhe of postos) gravar(ficha, entalhe, fere);
  return ficha;
}

function prepararPoder(id: IdDePoder, botao: Botao | undefined, somas: Ficha['somas'], tem: ReadonlySet<Regra>): FichaPronta {
  const dele = doBotao(botao, somas, tem);
  const ficha: FichaPronta = {
    ...dele, fatorDaRecarga: 1, cargas: fichaDoPoder(id).cargas, fator: 1, area: dele.area + (temArea(id) ? somas.area : 0), fatorDaArea: 1,
    perfura: 0, projeteis: 0, entalhes: SEM_ENTALHES, daArma: grupoDo(botao), grupos: gruposDe(id),
  };
  doGrupo(id, botao, ficha, somas, tem);
  return ficha;
}
const SEM_ENTALHES: ReadonlySet<IdDeEntalhe> = new Set();
const temArea = (id: IdDePoder): boolean => fichaDoPoder(id).tipos.some((tipo) => tipo === 'area' || tipo === 'aura' || tipo === 'forma');

/** O que muda na habilidade ou no poder que deu um golpe. O ataque básico e as reações não têm. */
export function prontaDe({ habilidades, poderes }: Ficha, origem: Forca['origem']): FichaPronta | undefined {
  return origem === 'basico' || origem === 'reacao' ? undefined : ehPoder(origem) ? poderes[origem] : habilidades[origem];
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
export function recargaDe({ atributos, ficha }: DeQuem, id: Escolha): number {
  const { recarga, fatorDaRecarga } = ehPoder(id) ? ficha.poderes[id] : ficha.habilidades[id];
  return (ehPoder(id) ? fichaDoPoder(id) : HABILIDADES[id]).recarga * Math.max(LIMITES.recarga, (atributos.recarga + recarga) * fatorDaRecarga);
}

/** Quanto a área de um poder vale. Os que não têm área não mudam. */
export function areaDoPoder({ atributos, ficha, agora = SEM_EXTRAS }: DeQuem, id: IdDePoder): number {
  const { area, fatorDaArea, daArma } = ficha.poderes[id];
  const aMais = (agora.area ?? 0) + (daArma === 'suprema' ? (agora.areaDaSuprema ?? 0) : 0);
  return temArea(id) ? (atributos.area + area + aMais) * fatorDaArea : 1;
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
  /** O Primeiro alvo já foi marcado, e quem leva a Uma flecha só. */
  marcou: boolean;
  unico: number | undefined;
}
export const novoUso = (): Uso => ({ prendeu: false, derrubados: 0, cortou: 0, explodidos: [], perfeita: false, acertou: false, semRosto: -1, marcou: false, unico: undefined });

/**
 * Como estava quem golpeou na hora do golpe. Projéteis, áreas e fogo guardam a sua: trocar de arma não
 * muda o que já saiu.
 */
export interface Forca {
  /** `reacao` é o que acontece sem apertar nada, e nunca causa outra reação. */
  origem: Acao['id'] | IdDePoder | 'reacao';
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
  origem: 'reacao', atributos: atributosBase(), ficha: fichaDe(SEM_BUILD, CONJUNTOS[0]), soma: 0, agora: SEM_EXTRAS, fator: 1, uso: novoUso(),
};
