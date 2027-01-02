import type { TipoDeArma } from './armas.ts';
import type { IdDeHabilidade } from './equipamento.ts';

// O que a árvore e os entalhes mudam em alguém. As regras só leem isto: quem sabe de pontos, ligações e
// textos é o pacote da árvore. As duas listas são fechadas: um efeito que não está aqui não existe.

/** Somas: começam em zero. As de tempo são em segundos; as outras, partes de um (0,15 é 15%). */
export const SOMAS = [
  'area', 'danoDePerto', 'danoDoFogo', 'duracaoDoFogo',
  'critico', 'criticoDeLonge', 'velocidadeDosProjeteis', 'alcanceDosProjeteis', 'recargaDasBotas',
  'vida', 'defesa', 'defesaDeAvisos', 'duracaoDosEstados', 'duracaoDoPeito',
  'danoDoBasico', 'ritmoDoBasico', 'alcanceDoBasico', 'criticoDoBasico',
  'danoDaPrincipal', 'recargaDaPrincipal', 'custoDaPrincipal', 'empurraoDaPrincipal',
  'danoDaSuprema', 'recargaDaSuprema', 'areaDaSuprema', 'duracaoDaSuprema',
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
] as const;
export type Regra = (typeof REGRAS)[number];

export const ENTALHES = [
  'repetir', 'partir', 'juntar', 'atravessar', 'alargar', 'apertar', 'guardar', 'apressar', 'poupar', 'gastar',
  'demorar', 'acender', 'abalar', 'prender', 'puxar', 'colher', 'proteger', 'reagir',
] as const;
export type IdDeEntalhe = (typeof ENTALHES)[number];

/** O que o tronco ou um galho dão. */
export interface Efeitos {
  somas: Readonly<Partial<Record<Soma, number>>>;
  regras: readonly Regra[];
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
  passoLargo: { metros: 1 },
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
} as const;

/** O que impede o jogo de travar ou de perder a graça, somando tudo. */
export const LIMITES = {
  /** A recarga nunca fica abaixo desta parte da normal. */
  recarga: 0.5,
  critico: 0.6,
  soproPorSegundo: 5,
  projeteis: 12,
  juramentos: 2,
  /** Segundos entre o fim de um efeito com duração e o próximo uso. */
  descanso: 5,
} as const;
