import { ATRIBUTOS, BASES, FAMOSAS, GRAUS, RARIDADES, type IdDeAtributo, type IdDeRaridade, type Lugar } from './catalogo.ts';

export interface AtributoDoItem {
  id: IdDeAtributo;
  valor: number;
}

/** Uma peça de verdade, com dono. Só o serviço de contas do servidor cria, muda e destrói. */
export interface Item {
  id: number;
  base: string;
  raridade: IdDeRaridade;
  atributos: AtributoDoItem[];
  /** O que o artesão somou, de 0 a 0,1. */
  qualidade: number;
  durabilidade: number;
  durabilidadeMaxima: number;
  /** Relíquia ainda por restaurar: não dá para vestir. */
  quebrada: boolean;
  /** O nome próprio, nas relíquias que têm história. */
  famosa?: string | undefined;
  /** A pessoa trancou: não se desmancha por engano. */
  trancada?: true;
  /** Chegou e ainda não foi vista na bolsa. */
  nova?: true;
}
/** Um item que ainda não nasceu no banco. */
export type ItemNovo = Omit<Item, 'id' | 'trancada' | 'nova'>;
/** O que se veste em cada lugar. */
export type Pecas = Partial<Record<Lugar, Item>>;

export const DURABILIDADE = 100;
const CHANCE_DE_FAMOSA = 0.04;

export function itemNovo(base: string, raridade: IdDeRaridade, atributos: AtributoDoItem[] = []): ItemNovo {
  return { base, raridade, atributos, qualidade: 0, durabilidade: DURABILIDADE, durabilidadeMaxima: DURABILIDADE, quebrada: false };
}

export function itemComum(id: number, base: string): Item {
  return { id, ...itemNovo(base, 'comum') };
}

export function nomeDoItem({ base, atributos, famosa }: Pick<Item, 'base' | 'atributos' | 'famosa'>): string {
  if (famosa) return famosa;
  const primeiro = atributos[0] && ATRIBUTOS.find(({ id }) => id === atributos[0]!.id);
  return primeiro ? `${BASES[base]!.nome} ${primeiro.titulo}` : BASES[base]!.nome;
}

/** "Vida máxima +4,5%". */
export function escreverAtributo({ id, valor }: AtributoDoItem): string {
  const { nome, unidade } = ATRIBUTOS.find((a) => a.id === id)!;
  return `${nome} +${valor.toLocaleString('pt-BR')}${unidade === '%' ? '%' : ''}`;
}

/** Os atributos que uma peça pode ter. */
export function atributosPossiveis(base: string): IdDeAtributo[] {
  const { lugar, familia } = BASES[base]!;
  return ATRIBUTOS.filter(({ onde, soDaArma }) => onde.includes(lugar) && (lugar !== 'arma' || !soDaArma || soDaArma.includes(familia))).map(
    ({ id }) => id,
  );
}

function valorDe(sorte: () => number, id: IdDeAtributo, faixa: number): AtributoDoItem {
  const { minimo, maximo } = ATRIBUTOS.find((a) => a.id === id)!;
  return { id, valor: Math.max(0.1, Math.round((minimo + (maximo - minimo) * sorte()) * faixa * 10) / 10) };
}

/** Sorteia atributos diferentes para uma peça. */
export function sortearAtributos(sorte: () => number, base: string, quantos: number, faixa: number): AtributoDoItem[] {
  const restam = atributosPossiveis(base);
  return Array.from({ length: Math.min(quantos, restam.length) }, () => {
    const [id] = restam.splice(Math.floor(sorte() * restam.length), 1);
    return valorDe(sorte, id!, faixa);
  });
}

/** Uma relíquia quebrada qualquer. A sorte responde de 0 a 1, sem chegar a 1. */
export function sortearReliquia(sorte: () => number, grau: 1 | 2, raridade: 'incomum' | 'rara'): ItemNovo {
  const { faixa } = GRAUS[grau];
  const bases = Object.values(BASES).filter((b) => b.grau === grau);
  const famosas = FAMOSAS.filter(({ base }) => BASES[base]!.grau === grau);
  if (raridade === 'rara' && sorte() < CHANCE_DE_FAMOSA) {
    const { nome, base, atributos } = famosas[Math.floor(sorte() * famosas.length)]!;
    return { ...itemNovo(base, 'rara', atributos.map((id) => valorDe(sorte, id, faixa))), quebrada: true, famosa: nome };
  }
  const { id } = bases[Math.floor(sorte() * bases.length)]!;
  return { ...itemNovo(id, raridade, sortearAtributos(sorte, id, RARIDADES[raridade].atributos, faixa)), quebrada: true };
}
