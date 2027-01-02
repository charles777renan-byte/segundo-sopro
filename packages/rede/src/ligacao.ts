/** Só este computador: o servidor não atende a rede. */
export const ENDERECO = '127.0.0.1';
export const PORTA = 2567;
export const SALA = 'arena';

/** Os tipos de mensagem. Números, porque vão em toda mensagem. */
export const MENSAGEM = {
  comandos: 1,
  foto: 2,
  recomecar: 3,
  /** Da bolsa e da oficina. Vão em JSON: são poucas, e o que levam muda de tamanho. */
  pedido: 4,
  resposta: 5,
  conta: 6,
  achados: 7,
  aviso: 8,
  /** O que se faz com o mundo fora da luta, e a resposta. */
  interacao: 9,
  feito: 10,
  /** Para onde o jogador foi, e como ele está na história. */
  mapa: 11,
  situacao: 12,
  novidade: 13,
  /** Os números das coletas vazias neste mapa. */
  coletas: 14,
  gente: 15,
  /** A árvore de quem joga, e o que ele pede nela. A resposta é a mesma da bolsa. */
  arvore: 16,
  pedidoDaArvore: 17,
  /** Os poderes achados e os que estão nos botões, e a troca deles. */
  poderes: 18,
  pedidoDosPoderes: 19,
} as const;

/** A sala fecha com este código quando a mesma conta abre o jogo em outro lugar. */
export const FECHOU_POR_OUTRA_ABA = 4100;

/** Sem senha: só este computador entra. Sem nome na página, é a conta principal. */
export const CONTA_PRINCIPAL = 'principal';
export function ehNomeDeConta(valor: unknown): valor is string {
  return typeof valor === 'string' && /^[a-z0-9-]{1,20}$/.test(valor);
}

/** Cada pedido leva uma chave própria. Mandar de novo com a mesma chave nunca faz duas vezes. */
export function ehChave(valor: unknown): valor is string {
  return typeof valor === 'string' && /^[\w-]{8,40}$/.test(valor);
}

/** Zero joga as ondas; os outros mantêm essa quantidade de inimigos, sem deixar ninguém morrer. */
export type Modo = 0 | 50 | 150 | 300;

export function ehModo(valor: unknown): valor is Modo {
  return valor === 0 || valor === 50 || valor === 150 || valor === 300;
}
