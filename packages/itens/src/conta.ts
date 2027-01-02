import { CONSUMIVEIS, type Conjuntos, type IdDeConsumivel, type Vestido } from '@segundo-sopro/sim';
import { BASES, LUGARES, MATERIAIS, type Lugar } from './catalogo.ts';
import { forcaDoConjunto } from './forca.ts';
import type { Item, ItemNovo, Pecas } from './item.ts';
import type { Maestrias } from './maestria.ts';

/** Lugares na bolsa. Só peças ocupam: material e consumível não. */
export const LUGARES_NA_BOLSA = 40;
export const MAXIMO_POR_COMPRA = 99;
/** Prêmio de missão entra mesmo com a bolsa cheia, então cabe um pouco mais que ela. */
const MAXIMO_DE_UMA_VEZ = 200;
/** Os Kharu andam 5% mais rápido fora de combate. */
const PASSO_DOS_KHARU = 1.05;

export type NumeroDoConjunto = 1 | 2 | 3;
/** O número do item em cada lugar. */
export type ConjuntoVestido = Partial<Record<Lugar, number>>;

/** Tudo o que alguém tem. O servidor guarda; o navegador só mostra. */
export interface Conta {
  nome: string;
  prata: number;
  itens: Item[];
  vestidos: Record<NumeroDoConjunto, ConjuntoVestido>;
  /** Materiais e consumíveis, pelo id. */
  pilhas: Record<string, number>;
  maestrias: Maestrias;
  /** O povo do personagem: cada um tem um bônus pequeno. */
  raca?: string;
  bencao?: string;
  /** O escolhido para a tecla F. */
  consumivel: IdDeConsumivel | undefined;
}

/** O que o jogador pode pedir. Quem decide é o servidor. */
export type Pedido =
  | { tipo: 'vestir'; conjunto: NumeroDoConjunto; item: number }
  | { tipo: 'tirar'; conjunto: NumeroDoConjunto; lugar: Lugar }
  | { tipo: 'restaurar' | 'consertar' | 'desmanchar'; item: number }
  | { tipo: 'consertarTudo' }
  | { tipo: 'desmancharVarias'; itens: number[] }
  | { tipo: 'trancar'; item: number; trancada: boolean }
  /** A pessoa olhou a bolsa: nada mais é novidade. */
  | { tipo: 'vistas' }
  | { tipo: 'criar'; base: string; raridade: 'comum' | 'incomum' }
  | { tipo: 'comprar'; id: string; quantos: number }
  | { tipo: 'escolher'; consumivel: IdDeConsumivel | undefined };

export type Resposta = { ok: true; item?: number } | { ok: false; porque: string };

/** Uma relíquia no chão, à espera do dono. */
export interface Achado {
  id: number;
  x: number;
  z: number;
  item: ItemNovo;
}

export function ehConsumivel(id: unknown): id is IdDeConsumivel {
  return typeof id === 'string' && Object.hasOwn(CONSUMIVEIS, id);
}

/** Lê um pedido sem confiar em nada. O que não faz sentido vira `undefined`. */
export function lerPedido(valor: unknown): Pedido | undefined {
  if (typeof valor !== 'object' || valor === null) return undefined;
  const p = valor as Record<string, unknown>;
  const inteiro = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) > 0;
  const { tipo, conjunto, item, lugar, base, raridade, id, quantos, consumivel, itens, trancada } = p;
  const conjuntoCerto = conjunto === 1 || conjunto === 2 || conjunto === 3;
  switch (tipo) {
    case 'vestir':
      return conjuntoCerto && inteiro(item) ? { tipo, conjunto, item } : undefined;
    case 'tirar':
      return conjuntoCerto && LUGARES.includes(lugar as Lugar) ? { tipo, conjunto, lugar: lugar as Lugar } : undefined;
    case 'restaurar':
    case 'consertar':
    case 'desmanchar':
      return inteiro(item) ? { tipo, item } : undefined;
    case 'desmancharVarias':
      if (!Array.isArray(itens) || itens.length === 0 || itens.length > MAXIMO_DE_UMA_VEZ || !itens.every(inteiro)) return undefined;
      return new Set(itens).size === itens.length ? { tipo, itens: [...itens] as number[] } : undefined;
    case 'trancar':
      return inteiro(item) && typeof trancada === 'boolean' ? { tipo, item, trancada } : undefined;
    case 'vistas':
    case 'consertarTudo':
      return { tipo };
    case 'criar':
      if (typeof base !== 'string' || !Object.hasOwn(BASES, base)) return undefined;
      return raridade === 'comum' || raridade === 'incomum' ? { tipo, base, raridade } : undefined;
    case 'comprar':
      if (typeof id !== 'string' || !(ehConsumivel(id) || Object.hasOwn(MATERIAIS, id))) return undefined;
      return inteiro(quantos) && quantos <= MAXIMO_POR_COMPRA ? { tipo, id, quantos } : undefined;
    case 'escolher':
      if (consumivel === undefined || consumivel === null) return { tipo, consumivel: undefined };
      return ehConsumivel(consumivel) ? { tipo, consumivel } : undefined;
    default:
      return undefined;
  }
}

export function pecasDoConjunto({ itens, vestidos }: Pick<Conta, 'itens' | 'vestidos'>, conjunto: NumeroDoConjunto): Pecas {
  const pecas: Pecas = {};
  for (const [lugar, id] of Object.entries(vestidos[conjunto]) as [Lugar, number][]) {
    const item = itens.find((i) => i.id === id);
    if (item) pecas[lugar] = item;
  }
  return pecas;
}

/** Os três conjuntos, prontos para as regras. */
export function conjuntosDaConta(conta: Pick<Conta, 'itens' | 'vestidos' | 'raca'>): Conjuntos {
  const vestido = (n: NumeroDoConjunto): Vestido => {
    const { equipamento, atributos } = forcaDoConjunto(pecasDoConjunto(conta, n));
    const velocidade = atributos.velocidade * (conta.raca === 'kharu' ? PASSO_DOS_KHARU : 1);
    return { equipamento, atributos: { ...atributos, velocidade } };
  };
  return [vestido(1), vestido(2), vestido(3)];
}

/** Os itens que alguém veste em algum conjunto. */
export function vestidosEmAlgum({ vestidos }: Pick<Conta, 'vestidos'>): Set<number> {
  return new Set(Object.values(vestidos).flatMap((conjunto) => Object.values(conjunto)));
}

/** Os que ocupam lugar na bolsa: ninguém os veste. */
export function naBolsa(conta: Pick<Conta, 'itens' | 'vestidos'>): Item[] {
  const usados = vestidosEmAlgum(conta);
  return conta.itens.filter(({ id }) => !usados.has(id));
}
