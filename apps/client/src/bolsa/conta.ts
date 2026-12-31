import type { Achado, Conta, Pedido, Resposta } from '@segundo-sopro/itens';

export interface ContaRemota {
  /** Vazia até o servidor contar. */
  readonly conta: Conta | undefined;
  /** As relíquias no chão, à espera de quem as derrubou. */
  readonly achados: readonly Achado[];
  /** Responde quando o servidor responder. Se a ligação cair no meio, o pedido é repetido sozinho. */
  pedir(pedido: Pedido): Promise<Resposta>;
  receber(conta: Conta): void;
  receberAchados(achados: readonly Achado[]): void;
  responder(chave: string, resposta: Resposta): void;
  /** A ligação voltou: manda de novo o que ficou sem resposta. */
  voltou(): void;
  aoMudar(ouvir: (agora: Conta, antes: Conta | undefined) => void): void;
}

/** O que o servidor contou sobre a conta, e os pedidos em andamento. */
export function criarContaRemota(enviar: (chave: string, pedido: Pedido) => void): ContaRemota {
  let conta: Conta | undefined;
  let achados: readonly Achado[] = [];
  const esperando = new Map<string, { pedido: Pedido; pronto: (resposta: Resposta) => void }>();
  const ouvintes: ((agora: Conta, antes: Conta | undefined) => void)[] = [];

  return {
    get conta() {
      return conta;
    },
    get achados() {
      return achados;
    },
    pedir(pedido) {
      const chave = crypto.randomUUID();
      return new Promise((pronto) => {
        esperando.set(chave, { pedido, pronto });
        enviar(chave, pedido);
      });
    },
    receber(nova) {
      const antes = conta;
      conta = nova;
      for (const ouvir of ouvintes) ouvir(nova, antes);
    },
    receberAchados: (novos) => void (achados = novos),
    responder(chave, resposta) {
      esperando.get(chave)?.pronto(resposta);
      esperando.delete(chave);
    },
    voltou() {
      // A mesma chave: se o servidor já tinha feito, ele só repete a resposta
      for (const [chave, { pedido }] of esperando) enviar(chave, pedido);
    },
    aoMudar: (ouvir) => void ouvintes.push(ouvir),
  };
}
