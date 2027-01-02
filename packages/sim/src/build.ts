import type { TipoDeArma } from './armas.ts';
import type { Botao, IdDeHabilidade } from './equipamento.ts';
import type { Grupo } from './poderes/grupos.ts';

// O que a árvore e os entalhes mudam em alguém. As regras só leem isto: quem sabe de pontos, ligações e
// textos é o pacote da árvore. As duas listas são fechadas: um efeito que não está aqui não existe.

/** Somas: começam em zero. As de tempo são em segundos e `soproPorSegundo`, em Sopro; as outras, partes de um (0,15 é 15%). */
export const SOMAS = [
  'area', 'danoDePerto', 'danoDoFogo', 'duracaoDoFogo',
  'critico', 'criticoDeLonge', 'velocidadeDosProjeteis', 'alcanceDosProjeteis', 'recargaDasBotas',
  'vida', 'defesa', 'defesaDeAvisos', 'duracaoDosEstados', 'duracaoDoPeito',
  'danoDoBasico', 'ritmoDoBasico', 'alcanceDoBasico', 'criticoDoBasico',
  'danoDaPrincipal', 'recargaDaPrincipal', 'custoDaPrincipal', 'empurraoDaPrincipal',
  'danoDaSuprema', 'recargaDaSuprema', 'areaDaSuprema', 'duracaoDaSuprema',
  'dano', 'danoCritico', 'velocidade', 'soproPorSegundo', 'soproMaximo', 'recarga', 'recargaDoPeito', 'recargaDoElmo', 'cura', 'pocoes',
  'danoDeGolpe', 'danoDeProjetil', 'danoDeArea', 'danoDeCompanhia', 'danoConstante',
  'recargaDeGolpe', 'recargaDeProjetil', 'recargaDeArea', 'recargaDeCompanhia', 'custoConstante', 'tempoDeCompanhia',
] as const;
export type Soma = (typeof SOMAS)[number];

/** O que não é só um número maior. Cada uma tem o seu lugar nas regras da luta. */
export const REGRAS = [
  'faisca', 'fagulha', 'cinzaQuente', 'pira', 'corpoEmBrasa',
  'rajada', 'peLeve', 'golpeDeAr', 'semParar', 'tudoOuNada',
  'laco', 'seiva', 'meuChao', 'plantado', 'ultimaSeiva',
  'voltaInteira', 'contraCorte', 'laminaDeSopro', 'passoLargo', 'embalo', 'idaEVolta',
  'pesLivres', 'redemoinho', 'oitavoGolpe', 'dancaSemFim',
  'cordaTensa', 'tiroAndando', 'flechaPerfeita', 'lequeFechado', 'setePontas', 'boaMira', 'flechasQueVoltam',
  'olhoDoTemporal', 'nuvemViva',
  'brasaDupla', 'estouro', 'calorGuardado', 'brasaViva', 'esferaPesada', 'estilhacos', 'rescaldo', 'estouroNaHora',
  'passagem', 'duasMuralhas',
  'fogoDePalha', 'marSemFundo', 'aguaSalgada', 'luzEmprestada', 'aindaNao', 'umSoNome', 'semRosto',
  'golpeQueAbala', 'golpeSemFim', 'saltoLongo', 'primeiroAlvo', 'areaLenta', 'companhiaGrande',
  'ultimoBaile', 'umaFlechaSo', 'aljavaDeSopro', 'velaUnica', 'ceraDerretida', 'fogoManso',
] as const;
export type Regra = (typeof REGRAS)[number];

export const ENTALHES = [
  'repetir', 'partir', 'juntar', 'atravessar', 'alargar', 'apertar', 'guardar', 'apressar', 'poupar', 'gastar',
  'demorar', 'acender', 'abalar', 'prender', 'puxar', 'colher', 'proteger', 'reagir',
] as const;
export type IdDeEntalhe = (typeof ENTALHES)[number];

/** Horas em que um número vale. `condicoes.ts` diz quando cada uma é verdade. */
export const QUANDOS = [
  'parado', 'correndo', 'vidaBaixa', 'vidaCheia', 'cercado', 'sozinho', 'semDano', 'soproCheio', 'soproBaixo', 'depoisDasBotas', 'depoisDaSuprema',
  'alvoQueimando', 'alvoAbalado', 'alvoPreso', 'alvoCheio', 'alvoFraco', 'alvoForte', 'alvoLonge', 'pelasCostas',
] as const;
export type Quando = (typeof QUANDOS)[number];
/** Estas dependem de um inimigo: só dá para saber no golpe. */
export const DO_GOLPE: ReadonlySet<Quando> = new Set<Quando>([
  'cercado', 'sozinho', 'alvoQueimando', 'alvoAbalado', 'alvoPreso', 'alvoCheio', 'alvoFraco', 'alvoForte', 'alvoLonge', 'pelasCostas',
]);
/** O que vale a mais agora, por soma. */
export type Extras = Readonly<Partial<Record<Soma, number>>>;
export const SEM_EXTRAS: Extras = {};
export interface SomaDaHora {
  soma: Soma;
  valor: number;
  quando: Quando;
}

/** O que pode fazer algo acontecer. */
export const MOMENTOS = [
  'derrubar', 'derrubarQueimando', 'acertar', 'critico', 'abalar', 'levarDano', 'botas', 'peito', 'elmo', 'principal', 'suprema', 'beber',
] as const;
/** Usar um poder de um grupo também é um momento. */
export type Momento = (typeof MOMENTOS)[number] | Grupo;
export type Acontece =
  | { cura: number }
  | { sopro: number }
  | { recarga: Botao; menos: number }
  | { estado: 'queimando' | 'abalado' | 'preso'; raio: number }
  /** Uma explosão em volta do alvo ou de você, com parte do dano do ataque básico. */
  | { explode: number; raio: number }
  /** O poder que foi usado sai de novo logo depois, com esta parte do dano. */
  | { repete: number }
  /** Um número maior por um tempo. Com `ate`, soma de novo a cada vez. */
  | { soma: Soma; valor: number; tempo: number; ate?: number };
export interface Gatilho {
  /** De que ponto veio. Trocar de build não mistura a conta de um com a de outro. */
  id: string;
  ao: Momento;
  acontece: Acontece;
  /** Só na terceira vez, na quinta… */
  cada?: number;
  /** Segundos até poder acontecer de novo. */
  espera?: number;
}

/** O que o tronco ou um galho dão. */
export interface Efeitos {
  somas: Readonly<Partial<Record<Soma, number>>>;
  regras: readonly Regra[];
  daHora?: readonly SomaDaHora[];
  gatilhos?: readonly Gatilho[];
}

export interface Build {
  /** Vale com qualquer arma. */
  tronco: Efeitos;
  /** Só vale o da arma na mão. */
  galhos: Readonly<Partial<Record<TipoDeArma, Efeitos>>>;
  entalhes: Readonly<Partial<Record<IdDeHabilidade, readonly IdDeEntalhe[]>>>;
}

export const SEM_BUILD: Build = { tronco: { somas: {}, regras: [] }, galhos: {}, entalhes: {} };

/** Os números das regras. Os textos da tela são escritos com estes mesmos. */
export const NUMEROS = {
  cinzaQuente: { sopro: 2 },
  pira: { fogo: 1, diretos: -0.3 },
  corpoEmBrasa: { raio: 2.5, pocoes: 0.5 },
  peLeve: { velocidade: 0.2, tempo: 2 },
  semParar: { dano: 0.2, subida: 2, parado: -0.3, espera: 1 },
  tudoOuNada: { critico: 3, outros: -0.25 },
  danoDePerto: { distancia: 3 },
  criticoDeLonge: { distancia: 6 },
  seiva: { espera: 3, porSegundo: 0.02 },
  meuChao: { espera: 1, defesa: 0.1 },
  plantado: { raio: 3.5, preso: 1.5, defesa: 0.15 },
  ultimaSeiva: { cura: 1, porSegundo: 5 },
  contraCorte: { sopro: 3 },
  laminaDeSopro: { alcance: 5 },
  passoLargo: { metros: 1, area: 0.15 },
  embalo: { derrubados: 3, recarga: 0.5 },
  idaEVolta: { tempo: 1 },
  dancaSemFim: { cada: 5, maximo: 12 },
  cordaTensa: { cada: 3, atravessa: 2 },
  flechaPerfeita: { espera: 1, dano: 2 },
  lequeFechado: { abertura: 0.5 },
  setePontas: { flechas: 2, dano: -0.2 },
  boaMira: { recarga: 0.2, maximo: 1 },
  flechasQueVoltam: { dano: 0.5 },
  olhoDoTemporal: { critico: 0.1 },
  brasaDupla: { cada: 4 },
  estouro: { raio: 1 },
  calorGuardado: { sopro: 1 },
  brasaViva: { recarga: 0.3 },
  esferaPesada: { area: 0.25, velocidade: -0.3 },
  estilhacos: { brasas: 3 },
  rescaldo: { tempo: 2 },
  estouroNaHora: { dano: 0.3 },
  passagem: { velocidade: 0.2, tempo: 3 },
  duasMuralhas: { dano: 0.6 },
  fogoDePalha: { ritmo: 3 },
  marSemFundo: { sopro: 2 },
  aguaSalgada: { volta: 0.5 },
  luzEmprestada: { escudo: 40, tempo: 8 },
  aindaNao: { espera: 60, vida: -0.2, folga: 0.5 },
  umSoNome: { dano: -0.15, distancia: 6 },
  semRosto: { espera: 3, dano: 3, semCritico: 1 },
  golpeSemFim: { recarga: 0.4, maximo: 4 },
  saltoLongo: { batidas: 5, amarrados: 4, largura: 0.4 },
  primeiroAlvo: { marcado: 4 },
  areaLenta: { tempo: 1.5 },
  companhiaGrande: { corvos: 2, sino: 0.25, sementes: 2, sombra: 4 },
  ultimoBaile: { vida: 0.15, recarga: -0.5 },
  umaFlechaSo: { dano: 2.5 },
  aljavaDeSopro: { sopro: 3, flechas: 3, abertura: 0.16 },
  velaUnica: { dano: 0.8, recarga: 0.4 },
  ceraDerretida: { vida: 0.5, dano: 0.3 },
  repete: { depois: 0.35 },
  /** As horas dos números da teia. */
  quando: { parte: 1 / 3, soproCheio: 0.75, soproBaixo: 0.25, cercado: 4, raioDoCercado: 3, raioDoSozinho: 6, semDano: 3, longe: 6, botas: 3, suprema: 5 },
} as const;

/** O que impede o jogo de travar ou de perder a graça, somando tudo. */
export const LIMITES = {
  /** A recarga nunca fica abaixo desta parte da normal. */
  recarga: 0.5,
  critico: 0.6,
  soproPorSegundo: 5,
  projeteis: 12,
  juramentos: 3,
  /** Parte do dano que nem a maior defesa segura. */
  defesa: 0.75,
  velocidade: 0.5,
  /** Segundos de recarga que derrubar, acertar e dar críticos cortam, em um segundo. */
  recargaPorSegundo: 1,
  /** Segundos entre o fim de um efeito com duração e o próximo uso. */
  descanso: 5,
} as const;
