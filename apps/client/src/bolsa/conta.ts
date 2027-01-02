import type { Achado, Conta, Pedido, Resposta } from '@segundo-sopro/itens';

/** Pedidos em andamento. Se a ligação cair no meio, o pedido é repetido sozinho, com a mesma chave. */
export interface Envio<P> {
  pedir(pedido: P): Promise<Resposta>;
  /** Uma chave que não é daqui não faz nada. */
  responder(chave: string, resposta: Resposta): void;
  /** A ligação voltou: manda de novo o que ficou sem resposta. Se o servidor já tinha feito, ele só repete a resposta. */
  voltou(): void;
}
export function criarEnvio<P>(enviar: (chave: string, pedido: P) => void): Envio<P> {
  const esperando = new Map<string, { pedido: P; pronto: (resposta: Resposta) => void }>();
  return {
    pedir(pedido) {
      const chave = crypto.randomUUID();
      return new Promise((pronto) => {
        esperando.set(chave, { pedido, pronto });
        enviar(chave, pedido);
      });
    },
    responder(chave, resposta) {
      esperando.get(chave)?.pronto(resposta);
      esperando.delete(chave);
    },
    voltou() {
      for (const [chave, { pedido }] of esperando) enviar(chave, pedido);
    },
  };
}

export interface ContaRemota extends Envio<Pedido> {
  /** Vazia até o servidor contar. */
  readonly conta: Conta | undefined;
  /** As relíquias no chão, à espera de quem as derrubou. */
  readonly achados: readonly Achado[];
  receber(conta: Conta): void;
  receberAchados(achados: readonly Achado[]): void;
  aoMudar(ouvir: (agora: Conta, antes: Conta | undefined) => void): void;
}

/** O que o servidor contou sobre a conta, e os pedidos em andamento. */
export function criarContaRemota(enviar: (chave: string, pedido: Pedido) => void): ContaRemota {
  let conta: Conta | undefined;
  let achados: readonly Achado[] = [];
  const ouvintes: ((agora: Conta, antes: Conta | undefined) => void)[] = [];

  return {
    get conta() {
      return conta;
    },
    get achados() {
      return achados;
    },
    ...criarEnvio(enviar),
    receber(nova) {
      const antes = conta;
      conta = nova;
      for (const ouvir of ouvintes) ouvir(nova, antes);
    },
    receberAchados: (novos) => void (achados = novos),
    aoMudar: (ouvir) => void ouvintes.push(ouvir),
  };
}
