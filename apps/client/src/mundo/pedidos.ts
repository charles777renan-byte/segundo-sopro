import type { Interacao, RespostaDaInteracao } from '@segundo-sopro/rede';

export interface Pedidos {
  pedir(interacao: Interacao): Promise<RespostaDaInteracao>;
  responder(chave: string, resposta: RespostaDaInteracao): void;
  /** A ligação caiu: o que estava sem resposta acaba aqui. Repetir uma conversa velha não faria sentido. */
  desistir(): void;
}

const CAIU: RespostaDaInteracao = { ok: false, porque: 'A ligação caiu. Tente de novo.' };

/** Liga cada resposta do servidor a quem perguntou. */
export function criarPedidos(enviar: (chave: string, interacao: Interacao) => boolean): Pedidos {
  const esperando = new Map<string, (resposta: RespostaDaInteracao) => void>();
  return {
    pedir(interacao) {
      const chave = crypto.randomUUID();
      return new Promise((pronto) => {
        esperando.set(chave, pronto);
        if (enviar(chave, interacao)) return;
        esperando.delete(chave);
        pronto(CAIU);
      });
    },
    responder(chave, resposta) {
      esperando.get(chave)?.(resposta);
      esperando.delete(chave);
    },
    desistir() {
      const todos = [...esperando.values()];
      esperando.clear();
      for (const pronto of todos) pronto(CAIU);
    },
  };
}
