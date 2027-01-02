import type { Regra, Soma } from '@segundo-sopro/sim';
import { DAS_REGRAS, DAS_SOMAS, mais, maior, numero, porcento, segundos } from '../textos.ts';

// Do que um ponto da teia é feito: um número maior, às vezes só em certa hora; algo que acontece quando
// você faz alguma coisa; ou uma regra própria. O texto sai das mesmas peças que a luta vai ler.

export type SomaDaTeia = Soma | 'dano' | 'danoCritico' | 'velocidade' | 'soproPorSegundo' | 'soproMaximo' | 'recarga' | 'recargaDoPeito' | 'recargaDoElmo' | 'cura' | 'pocoes';

const NOVAS: Record<Exclude<SomaDaTeia, Soma>, (n: number) => string> = {
  dano: (n) => `${porcento(n)} ${mais(n)} dano`,
  danoCritico: (n) => `Críticos causam ${porcento(n)} ${mais(n)} dano`,
  velocidade: (n) => `Você anda ${porcento(n)} ${mais(n)} rápido`,
  soproPorSegundo: (n) => `Recupera ${numero(n)} de Sopro a mais por segundo`,
  soproMaximo: (n) => `${porcento(n)} ${mais(n)} Sopro máximo`,
  recarga: (n) => `Todas as recargas ficam ${porcento(n)} ${maior(n)}es`,
  recargaDoPeito: (n) => `A recarga do peito fica ${porcento(n)} ${maior(n)}`,
  recargaDoElmo: (n) => `A recarga do elmo fica ${porcento(n)} ${maior(n)}`,
  cura: (n) => `Toda cura em você é ${porcento(n)} ${maior(n)}`,
  pocoes: (n) => `Poções curam ${porcento(n)} ${mais(n)}`,
};
export const SOMAS_DA_TEIA = { ...DAS_SOMAS, ...NOVAS } satisfies Record<SomaDaTeia, (n: number) => string>;

/** O nome curto dos pontos pequenos. */
export const NOMES_DAS_SOMAS: Record<SomaDaTeia, string> = {
  area: 'Área', danoDePerto: 'Dano de perto', danoDoFogo: 'Dano do fogo', duracaoDoFogo: 'Duração do fogo', critico: 'Crítico', criticoDeLonge: 'Crítico de longe',
  velocidadeDosProjeteis: 'Projéteis rápidos', alcanceDosProjeteis: 'Projéteis longos', recargaDasBotas: 'Recarga das botas', vida: 'Vida', defesa: 'Defesa',
  defesaDeAvisos: 'Defesa de avisos', duracaoDosEstados: 'Duração dos estados', duracaoDoPeito: 'Duração do peito', danoDoBasico: 'Dano do básico', ritmoDoBasico: 'Ritmo do básico',
  alcanceDoBasico: 'Alcance do básico', criticoDoBasico: 'Crítico do básico', danoDaPrincipal: 'Dano da principal', recargaDaPrincipal: 'Recarga da principal',
  custoDaPrincipal: 'Custo da principal', empurraoDaPrincipal: 'Empurrão', danoDaSuprema: 'Dano da suprema', recargaDaSuprema: 'Recarga da suprema', areaDaSuprema: 'Área da suprema',
  duracaoDaSuprema: 'Duração da suprema', dano: 'Dano', danoCritico: 'Dano crítico', velocidade: 'Velocidade', soproPorSegundo: 'Sopro por segundo', soproMaximo: 'Sopro máximo',
  recarga: 'Recargas', recargaDoPeito: 'Recarga do peito', recargaDoElmo: 'Recarga do elmo', cura: 'Cura', pocoes: 'Poções',
};

export const QUANDO = {
  parado: 'enquanto você está parado',
  correndo: 'enquanto você corre',
  vidaBaixa: 'com menos de um terço da vida',
  vidaCheia: 'com a vida cheia',
  cercado: 'com quatro ou mais inimigos a até 3 metros',
  sozinho: 'com um só inimigo a até 6 metros',
  semDano: 'depois de 3 segundos sem levar dano',
  soproCheio: 'com mais de três quartos do Sopro',
  soproBaixo: 'com menos de um quarto do Sopro',
  depoisDasBotas: 'por 3 segundos depois de usar as botas',
  depoisDaSuprema: 'por 5 segundos depois de usar a suprema',
  alvoQueimando: 'em quem está Queimando',
  alvoAbalado: 'em quem está Abalado',
  alvoPreso: 'em quem está Preso',
  alvoCheio: 'em quem ainda está com a vida cheia',
  alvoFraco: 'em quem tem menos de um terço da vida',
  alvoForte: 'em elites e chefes',
  alvoLonge: 'em quem está a mais de 6 metros',
  pelasCostas: 'pelas costas',
} as const;
export type Quando = keyof typeof QUANDO;

/** O que pode disparar algo: uma vez, e contando. */
export const EVENTOS = {
  derrubar: ['Ao derrubar um inimigo', 'inimigos derrubados'],
  derrubarQueimando: ['Ao derrubar quem está Queimando', 'derrubados Queimando'],
  acertar: ['Ao acertar com o ataque básico', 'acertos do ataque básico'],
  critico: ['Ao dar um crítico', 'críticos'],
  abalar: ['Ao deixar alguém Abalado', 'inimigos Abalados'],
  levarDano: ['Ao levar dano', 'golpes levados'],
  botas: ['Ao usar as botas', 'usos das botas'],
  peito: ['Ao usar a habilidade do peito', 'usos do peito'],
  elmo: ['Ao usar a habilidade do elmo', 'usos do elmo'],
  principal: ['Ao usar a principal', 'usos da principal'],
  suprema: ['Ao usar a suprema', 'usos da suprema'],
  beber: ['Ao beber uma poção', 'poções'],
} as const;
export type Evento = keyof typeof EVENTOS;
export type BotaoComRecarga = 'principal' | 'suprema' | 'botas' | 'peito' | 'elmo';
const DO_BOTAO: Record<BotaoComRecarga, string> = { principal: 'da principal', suprema: 'da suprema', botas: 'das botas', peito: 'do peito', elmo: 'do elmo' };
const DOS_ESTADOS = { queimando: 'Queimando', abalado: 'Abalados', preso: 'Presos' } as const;

export type Acontece =
  | { cura: number }
  | { sopro: number }
  | { recarga: BotaoComRecarga; menos: number }
  | { estado: keyof typeof DOS_ESTADOS; raio: number }
  /** Uma explosão em volta do alvo ou de você, com parte do dano do ataque básico. */
  | { explode: number; raio: number }
  /** Um número maior por um tempo. Com `ate`, soma de novo a cada vez. */
  | { soma: SomaDaTeia; valor: number; tempo: number; ate?: number };

export type EfeitoDaTeia =
  | { soma: SomaDaTeia; valor: number; quando?: Quando }
  | { ao: Evento; acontece: Acontece; cada?: number; espera?: number }
  | { regra: Regra }
  /** Uma regra que a luta ainda vai aprender. */
  | { nova: string; texto: string };

const pequena = (texto: string) => texto[0]!.toLowerCase() + texto.slice(1);

function textoDoQueAcontece(a: Acontece): string {
  if ('cura' in a) return `você recupera ${numero(a.cura)} de vida`;
  if ('sopro' in a) return `você recupera ${numero(a.sopro)} de Sopro`;
  if ('recarga' in a) return `a recarga ${DO_BOTAO[a.recarga]} diminui ${segundos(a.menos)}`;
  if ('estado' in a) return `os inimigos a até ${numero(a.raio)} metros ficam ${DOS_ESTADOS[a.estado]}`;
  if ('explode' in a) return `uma explosão fere a até ${numero(a.raio)} metros, com ${porcento(a.explode)} do dano do ataque básico`;
  return `${pequena(SOMAS_DA_TEIA[a.soma](a.valor))} por ${segundos(a.tempo)}${a.ate ? `, somando até ${a.ate} vezes` : ''}`;
}

export function textoDaTeia(efeito: EfeitoDaTeia): string {
  if ('regra' in efeito) return DAS_REGRAS[efeito.regra];
  if ('nova' in efeito) return efeito.texto;
  if ('soma' in efeito) return SOMAS_DA_TEIA[efeito.soma](efeito.valor) + (efeito.quando ? ` ${QUANDO[efeito.quando]}` : '');
  const [uma, contando] = EVENTOS[efeito.ao];
  const quando = efeito.cada ? `A cada ${efeito.cada} ${contando}` : uma;
  return `${quando}, ${textoDoQueAcontece(efeito.acontece)}${efeito.espera ? `, uma vez a cada ${segundos(efeito.espera)}` : ''}`;
}
