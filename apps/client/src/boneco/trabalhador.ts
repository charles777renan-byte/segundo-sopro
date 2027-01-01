import { carregarEJuntar, type PedidoDeJuncao } from './carregar.ts';
import type { FolhaJunta } from './juntar.ts';

export interface PerguntaAoTrabalhador extends PedidoDeJuncao {
  id: number;
}
export type RespostaDoTrabalhador = { id: number; folha: FolhaJunta } | { id: number; erro: string };

// No Worker, `self` não é uma janela: só o que se usa aqui
const aqui = self as unknown as {
  onmessage: (evento: MessageEvent<PerguntaAoTrabalhador>) => void;
  postMessage(resposta: RespostaDoTrabalhador, transferir?: Transferable[]): void;
};

aqui.onmessage = ({ data: { id, ...pedido } }) => {
  carregarEJuntar(pedido).then(
    (folha) => aqui.postMessage({ id, folha }, [folha.indices.buffer]),
    (erro: unknown) => aqui.postMessage({ id, erro: erro instanceof Error ? erro.message : String(erro) }),
  );
};
