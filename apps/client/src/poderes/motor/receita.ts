import { TINTAS, type Tinta } from '@segundo-sopro/arte/tintas';
import { PECAS, type NomeDePeca, type Peca } from './pecas.ts';

// A receita de um poder: dados, e mais nada. Diz a cor, a palavra e que peças tocam em cada momento.

/** Um número parado, ou um que vai de um valor ao outro enquanto a peça vive. `freia` chega depressa e pousa. */
export type Valor = number | readonly [de: number, ate: number] | readonly [de: number, ate: number, jeito: 'freia'];
type Solto<V> = V extends number ? Valor : V extends boolean ? boolean : string;
/** O que qualquer peça aceita, além do que é dela. */
export interface Comum {
  /** `aqui` é onde aconteceu; `la`, o outro lado de um salto ou o fim de um feixe. */
  em?: 'aqui' | 'la';
  /** Metros acima do chão, e à frente do golpe. */
  altura?: number;
  frente?: number;
  /** Pixels para o lado e para baixo. */
  dx?: number;
  dy?: number;
  /** Segundos de espera antes de começar. */
  quando?: number;
  /** Segundos de vida. Só nas que se desenham a cada quadro. */
  dura?: number;
  /** Radianos somados à direção do golpe. `alterna` troca o lado a cada vez. */
  vira?: number;
  alterna?: boolean;
  /** O raio passa a ser esta parte do raio do golpe, que as regras dizem. */
  vezes?: Valor;
  /** Somado a cada nível de carga, e a cada repetição da mesma luta (até 10). */
  porNivel?: Readonly<Record<string, number>>;
  porVez?: Readonly<Record<string, number>>;
  /** Só acontece se. `aCada: 7` é na 7ª, na 14ª e assim por diante. */
  se?: { nivel?: number; vez?: number; aCada?: number; par?: boolean; raioAcima?: number; raioAbaixo?: number };
  /** De 0 a 1: a chance de acontecer. */
  chance?: number;
  /** Lugar que pede ao ritmo. Com a horda inteira apanhando, quem pede pode não ser desenhado. */
  peso?: number;
  /** Em uma fase, de quantos em quantos segundos acontece. */
  aCada?: number;
  /** A mesma peça de novo: a cada tanto tempo, um passo à frente, virando e encolhendo. Sem `quantas`, vai até o fim do golpe. */
  repete?: { quantas?: number; cada?: number; passo?: number; vira?: number; espalha?: number; encolhe?: number };
}
export type PecaDaReceita = { [N in NomeDePeca]: { peca: N } & Comum & { [K in keyof (typeof PECAS)[N]['padrao'] as K extends 'dura' ? never : K]?: Solto<(typeof PECAS)[N]['padrao'][K]> } }[NomeDePeca];

export interface Receita {
  nome: string;
  cor: Tinta;
  /** O nome da onomatopeia, em `PALAVRAS`. Sem ela, o poder não fala. */
  palavra?: string;
  /** O traço que é só deste poder, com as palavras de quem o desenhou, e a peça que o faz. */
  traco: { peca: NomeDePeca; texto: string };
  /** O que acontece uma vez. */
  momentos: Readonly<Record<string, readonly PecaDaReceita[]>>;
  /** O que se vê enquanto dura. */
  fases?: Readonly<Record<string, readonly PecaDaReceita[]>>;
}

/** Deixa o TypeScript conferir a receita sem perder os nomes dos momentos. */
export const receita = <const R extends Receita>(r: R): R => r;

/** O que toda peça aceita. Uma peça nova não pode dar a um campo seu um destes nomes. */
export const COMUNS = new Set(['peca', 'em', 'altura', 'frente', 'dx', 'dy', 'quando', 'dura', 'vira', 'alterna', 'vezes', 'porNivel', 'porVez', 'se', 'chance', 'peso', 'aCada', 'repete']);
const AS_VEZES = { se: ['nivel', 'vez', 'aCada', 'par', 'raioAcima', 'raioAbaixo'], repete: ['quantas', 'cada', 'passo', 'vira', 'espalha', 'encolhe'] } as const;
const NUMEROS = ['altura', 'frente', 'dx', 'dy', 'quando', 'dura', 'vira', 'chance', 'peso', 'aCada'] as const;
const numero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const valor = (v: unknown): boolean => numero(v) || (Array.isArray(v) && (v.length === 2 || (v.length === 3 && v[2] === 'freia')) && numero(v[0]) && numero(v[1]));

/** Os erros de uma receita que veio de fora do código. Lista vazia: pode tocar. */
export function conferirReceita(r: unknown): string[] {
  const erros: string[] = [];
  if (typeof r !== 'object' || r === null) return ['A receita precisa ser um objeto'];
  const { nome, cor, traco, momentos, fases, palavra } = r as Partial<Receita>;
  if (typeof nome !== 'string' || !nome) erros.push('Falta o nome');
  if (!TINTAS.includes(cor as Tinta)) erros.push(`A cor "${String(cor)}" não existe. Use: ${TINTAS.join(', ')}`);
  if (palavra !== undefined && typeof palavra !== 'string') erros.push('A palavra precisa ser um texto');
  if (typeof momentos !== 'object' || momentos === null) return [...erros, 'Faltam os momentos'];
  const todas = [...Object.entries(momentos), ...Object.entries(fases ?? {})];
  for (const [onde, pecas] of todas) {
    if (!Array.isArray(pecas)) erros.push(`"${onde}" precisa ser uma lista de peças`);
    else pecas.forEach((p: unknown, i) => erros.push(...conferirPeca(p).map((e) => `${onde}, peça ${i + 1}: ${e}`)));
  }
  if (!traco || typeof traco.texto !== 'string') erros.push('Falta dizer o traço que é só dele');
  else if (!todas.some(([, pecas]) => Array.isArray(pecas) && pecas.some((p) => p?.peca === traco.peca))) erros.push(`O traço dele é "${traco.peca}", mas nenhum momento usa essa peça`);
  return erros;
}

function conferirPeca(p: unknown): string[] {
  if (typeof p !== 'object' || p === null) return ['precisa ser um objeto'];
  const dela = p as Record<string, unknown>;
  const nome = dela['peca'] as NomeDePeca;
  if (!Object.hasOwn(PECAS, nome)) return [`a peça "${String(nome)}" não existe`];
  const { padrao, opcoes, jeito } = PECAS[nome] as Peca;
  const erros: string[] = [];
  for (const [campo, v] of Object.entries(dela)) {
    const normal = padrao[campo];
    if (campo !== 'dura' && normal !== undefined) {
      if (typeof normal === 'number' ? !valor(v) : typeof v !== typeof normal) erros.push(`"${campo}" não é ${typeof normal === 'number' ? 'um número' : typeof normal === 'boolean' ? 'sim ou não' : 'um texto'}`);
      else if (jeito === 'agir' && Array.isArray(v)) erros.push(`"${campo}" não pode mudar com o tempo: esta peça acontece de uma vez`);
      else if (opcoes?.[campo] && !opcoes[campo].includes(v as string)) erros.push(`"${campo}" só aceita: ${opcoes[campo].join(', ')}`);
    } else if (!COMUNS.has(campo)) erros.push(`não existe "${campo}" em ${nome}`);
  }
  for (const campo of NUMEROS) if (dela[campo] !== undefined && !numero(dela[campo])) erros.push(`"${campo}" não é um número`);
  if (dela['em'] !== undefined && dela['em'] !== 'aqui' && dela['em'] !== 'la') erros.push('"em" só aceita: aqui, la');
  if (dela['vezes'] !== undefined && !valor(dela['vezes'])) erros.push('"vezes" não é um número');
  for (const campo of ['se', 'repete'] as const) {
    const grupo = dela[campo];
    if (grupo === undefined) continue;
    if (typeof grupo !== 'object' || grupo === null) erros.push(`"${campo}" precisa ser um objeto`);
    else for (const k of Object.keys(grupo)) if (!(AS_VEZES[campo] as readonly string[]).includes(k)) erros.push(`não existe "${k}" em "${campo}"`);
  }
  for (const campo of ['porNivel', 'porVez'] as const) {
    for (const [k, v] of Object.entries((dela[campo] ?? {}) as object)) if (!numero(v) || (k !== 'dura' && typeof padrao[k] !== 'number')) erros.push(`"${campo}" não conhece "${k}"`);
  }
  return erros;
}
