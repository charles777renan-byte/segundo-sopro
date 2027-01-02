import mundo from '../textos/mundo.json' with { type: 'json' };

/** As listas de opções da criação, na ordem de `docs/conteudo/aparencia.json`. Só o tamanho importa aqui. */
export const OPCOES = {
  corpo: 2, pele: 8, cabelo: 18, corDoCabelo: 14, barba: 6, orelhas: 4, cauda: 3, pelagem: 6, rosto: 6, olhos: 4, corDosOlhos: 10, marca: 8,
} as const;
export type Opcao = keyof typeof OPCOES;
export type Raca = 'humano' | 'kharu';
export type Aparencia = { raca: Raca } & Record<Opcao, number>;
export type IdDeBencao = 'olho' | 'mao' | 'fome';

export interface PersonagemNovo {
  nome: string;
  aparencia: Aparencia;
  origem: string;
  bencao: IdDeBencao;
}
export interface Personagem extends PersonagemNovo {
  titulo?: string;
}

export const BENCAOS = mundo.bencaos as readonly { id: IdDeBencao; nome: string; texto: string }[];
export const ORIGENS: readonly { id: string; nome: string; texto: string }[] = mundo.origens;

/** De 3 a 16 letras, com acento, espaço e hífen no meio. */
export function ehNomeDePersonagem(nome: unknown): nome is string {
  return typeof nome === 'string' && nome.length >= 3 && nome.length <= 16 && /^\p{L}+(?:[ -]\p{L}+)*$/u.test(nome) && nome === nome.normalize('NFC');
}

/** Dois nomes que só mudam em maiúscula, acento, espaço ou hífen são o mesmo nome. */
export function chaveDoNome(nome: string): string {
  return nome.normalize('NFD').replace(/[^\p{L}]/gu, '').toLowerCase();
}

/** Lê o que veio da tela de criação, sem confiar em nada. */
export function lerPersonagem(valor: unknown): PersonagemNovo | undefined {
  if (typeof valor !== 'object' || valor === null) return undefined;
  const { nome, aparencia, origem, bencao } = valor as Record<string, unknown>;
  if (!ehNomeDePersonagem(nome) || typeof aparencia !== 'object' || aparencia === null) return undefined;
  const a = aparencia as Record<string, unknown>;
  if (a['raca'] !== 'humano' && a['raca'] !== 'kharu') return undefined;
  const lida: Record<string, unknown> = { raca: a['raca'] };
  for (const [opcao, quantas] of Object.entries(OPCOES)) {
    const qual = a[opcao];
    if (!Number.isInteger(qual) || (qual as number) < 0 || (qual as number) >= quantas) return undefined;
    lida[opcao] = qual;
  }
  const daOrigem = ORIGENS.find(({ id }) => id === origem);
  const daBencao = BENCAOS.find(({ id }) => id === bencao);
  return daOrigem && daBencao ? { nome, aparencia: lida as Aparencia, origem: daOrigem.id, bencao: daBencao.id } : undefined;
}
