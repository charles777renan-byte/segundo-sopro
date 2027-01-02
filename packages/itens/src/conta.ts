import { CONSUMIVEIS, type IdDeConsumivel, type Mao, type Maos, type Vestido } from '@segundo-sopro/sim';
import { BASES, LUGARES, MATERIAIS, type Lugar } from './catalogo.ts';
import { forcaDasPecas } from './forca.ts';
import type { Item, ItemNovo, Pecas } from './item.ts';
import type { Maestrias } from './maestria.ts';

/** Lugares na bolsa. Só peças ocupam: material e consumível não. */
export const LUGARES_NA_BOLSA = 40;
export const MAXIMO_POR_COMPRA = 99;
/** Prêmio de missão entra mesmo com a bolsa cheia, então cabe um pouco mais que ela. */
const MAXIMO_DE_UMA_VEZ = 200;
/** Os Kharu andam 5% mais rápido fora de combate. */
const PASSO_DOS_KHARU = 1.05;

/** O corpo tem uma armadura e dois lugares de arma: `arma` é o primeiro e `segunda`, o outro. Qual deles está na mão é a luta que diz. */
export type LugarNoCorpo = Lugar | 'segunda';
const LUGARES_NO_CORPO: readonly LugarNoCorpo[] = [...LUGARES, 'segunda'];
export const lugarDaMao = (mao: Mao): 'arma' | 'segunda' => (mao === 1 ? 'arma' : 'segunda');
/** O número do item em cada lugar. */
export type NoCorpo = Readonly<Partial<Record<LugarNoCorpo, number>>>;

/** Tudo o que alguém tem. O servidor guarda; o navegador só mostra. */
export interface Conta {
  nome: string;
  prata: number;
  itens: Item[];
  vestidos: NoCorpo;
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
  /** `mao` só diz respeito às armas. Se a arma já está na outra mão, as duas trocam de lugar. */
  | { tipo: 'vestir'; mao: Mao; item: number }
  | { tipo: 'tirar'; lugar: LugarNoCorpo }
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
  const { tipo, mao, item, lugar, base, raridade, id, quantos, consumivel, itens, trancada } = p;
  switch (tipo) {
    case 'vestir':
      return (mao === 1 || mao === 2) && inteiro(item) ? { tipo, mao, item } : undefined;
    case 'tirar':
      return LUGARES_NO_CORPO.includes(lugar as LugarNoCorpo) ? { tipo, lugar: lugar as LugarNoCorpo } : undefined;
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

/** O que alguém veste com a arma desta mão. Sem nada na reserva, falta a arma. */
export function pecasDaMao({ itens, vestidos }: Pick<Conta, 'itens' | 'vestidos'>, mao: Mao): Pecas {
  const pecas: Pecas = {};
  for (const lugar of LUGARES) {
    const id = vestidos[lugar === 'arma' ? lugarDaMao(mao) : lugar];
    const item = id === undefined ? undefined : itens.find((i) => i.id === id);
    if (item) pecas[lugar] = item;
  }
  return pecas;
}

/** O corpo com cada arma, pronto para as regras. */
export function maosDaConta(conta: Pick<Conta, 'itens' | 'vestidos' | 'raca'>): Maos {
  const vestido = (mao: Mao): Vestido => {
    const { equipamento, atributos } = forcaDasPecas(pecasDaMao(conta, mao));
    const velocidade = atributos.velocidade * (conta.raca === 'kharu' ? PASSO_DOS_KHARU : 1);
    return { equipamento, atributos: { ...atributos, velocidade } };
  };
  return conta.vestidos.segunda === undefined ? [vestido(1)] : [vestido(1), vestido(2)];
}

/** Os itens que alguém tem no corpo, com a arma da reserva. */
export function vestidosNoCorpo({ vestidos }: Pick<Conta, 'vestidos'>): Set<number> {
  return new Set(Object.values(vestidos));
}

/** Os que ocupam lugar na bolsa: ninguém os veste. */
export function naBolsa(conta: Pick<Conta, 'itens' | 'vestidos'>): Item[] {
  const usados = vestidosNoCorpo(conta);
  return conta.itens.filter(({ id }) => !usados.has(id));
}
