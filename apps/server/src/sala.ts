import { CloseCode, ErrorCode, Room, ServerError, type AuthContext, type Client } from '@colyseus/core';
import { lerPedidoDaArvore } from '@segundo-sopro/arvore';
import { lerPedidoDosPoderes } from '@segundo-sopro/historia';
import { lerPedido, type Resposta } from '@segundo-sopro/itens';
import {
  CONTA_PRINCIPAL, ehChave, ehModo, ehNomeDeConta, FECHOU_POR_OUTRA_ABA, lerComandos, lerInteracao, MENSAGEM, type RespostaDaInteracao,
} from '@segundo-sopro/rede';
import type { Contas } from './conta/contas.ts';
import { criarMundoAberto } from './mundoAberto.ts';
import { ehDaqui } from './origem.ts';

const MAXIMO_DE_JOGADORES = 4;
/** Um navegador manda umas 60 por segundo. Muito mais do que isso é outra coisa, e a ligação cai. */
const MENSAGENS_POR_SEGUNDO = 200;
/** Os comandos já fazem o mundo andar. Isto só olha quem está esperando pelos outros. */
const INTERVALO_DE_CONFERIR = 8;
/** Segundos sem nenhum comando até o mundo contar como parado. */
const PARADO_DEPOIS_DE = 0.1;

let contas: Contas;
/** Quem está com cada conta aberta, em qualquer sala. */
const abertas = new Map<number, () => void>();

/** Chamar antes de a primeira sala nascer. */
export function usarContas(quais: Contas): void {
  contas = quais;
  abertas.clear();
}

/** Liga o mundo ao Colyseus, que cuida de quem entra, de quem sai e das mensagens. */
export class Arena extends Room {
  /**
   * Roda antes de a sala nascer. Esconder a resposta não bastava: o pedido de um site qualquer,
   * aberto neste computador, já teria criado a sala.
   */
  static override async onAuth(_token: string, _opcoes: unknown, { headers }: AuthContext): Promise<true> {
    if (!ehDaqui(headers.get('origin'))) throw new ServerError(ErrorCode.AUTH_FAILED, 'só páginas deste computador');
    return true;
  }

  override maxClients = MAXIMO_DE_JOGADORES;
  override maxMessagesPerSecond = MENSAGENS_POR_SEGUNDO;
  // As fotos são nossas: o sincronizador automático não tem o que mandar
  override patchRate = null;

  #ids = new Map<string, number>();
  #mundo = criarMundoAberto(contas);
  #ultimoPasso = 0;

  override onCreate(): void {
    this.onMessageBytes(MENSAGEM.comandos, (client: Client, bytes: unknown) => {
      const id = this.#ids.get(client.sessionId);
      if (id === undefined || !(bytes instanceof Uint8Array)) return;
      const agora = performance.now() / 1000;
      this.#ultimoPasso = agora;
      this.#seguro(() => this.#mundo.receber(id, lerComandos(bytes), agora));
    });
    this.onMessage(MENSAGEM.recomecar, (client: Client, modo: unknown) => {
      const id = this.#ids.get(client.sessionId);
      if (id !== undefined && ehModo(modo)) this.#mundo.recomecar(id, modo);
    });
    this.#aoPedir(MENSAGEM.pedido, MENSAGEM.resposta, lerPedido, (id, pedido, chave) => this.#mundo.pedir(id, chave, pedido));
    this.#aoPedir(MENSAGEM.pedidoDaArvore, MENSAGEM.resposta, lerPedidoDaArvore, (id, pedido, chave) => this.#mundo.pedirNaArvore(id, chave, pedido));
    this.#aoPedir(MENSAGEM.pedidoDosPoderes, MENSAGEM.resposta, lerPedidoDosPoderes, (id, pedido, chave) => this.#mundo.pedirNosPoderes(id, chave, pedido));
    this.#aoPedir(MENSAGEM.interacao, MENSAGEM.feito, lerInteracao, (id, pedido) => this.#mundo.interagir(id, pedido));
    this.setTimestep(() => {
      const agora = performance.now() / 1000;
      this.#seguro(() => {
        this.#mundo.tentar(agora);
        if (agora - this.#ultimoPasso > PARADO_DEPOIS_DE) this.#mundo.descansar();
      });
    }, INTERVALO_DE_CONFERIR);
  }

  /** Um erro solto desligaria o servidor inteiro, com todo mundo dentro. */
  #seguro(fazer: () => void): void {
    try {
      fazer();
    } catch (erro) {
      console.error('Um passo do mundo falhou:', erro);
    }
  }

  /** Sempre responde: sem resposta, a janela do jogador ficaria esperando. Repetir com a mesma chave é seguro. */
  #aoPedir<P>(
    pergunta: number, resposta: number, ler: (valor: unknown) => P | undefined,
    atender: (id: number, pedido: P, chave: string) => Resposta | RespostaDaInteracao,
  ): void {
    this.onMessage(pergunta, (client: Client, mensagem: unknown) => {
      const id = this.#ids.get(client.sessionId);
      if (id === undefined || !Array.isArray(mensagem) || !ehChave(mensagem[0])) return;
      const chave: string = mensagem[0];
      const pedido = ler(mensagem[1]);
      let volta: Resposta | RespostaDaInteracao = { ok: false, porque: 'O servidor não entendeu o pedido.' };
      try {
        if (pedido) volta = atender(id, pedido, chave);
      } catch (erro) {
        console.error('O pedido não foi salvo:', erro);
        volta = { ok: false, porque: 'Não deu para salvar. Tente de novo.' };
      }
      client.send(resposta, [chave, volta]);
    });
  }

  override onJoin(client: Client, opcoes: unknown): void {
    const { conta: pedida, arena } = (opcoes ?? {}) as { conta?: unknown; arena?: unknown };
    const nome = pedida ?? CONTA_PRINCIPAL;
    if (!ehNomeDeConta(nome)) throw new ServerError(ErrorCode.APPLICATION_ERROR, 'nome de conta estranho');
    const conta = contas.entrar(nome);
    // Um lugar por vez: a aba antiga guarda o que tinha e sai antes de esta ler a conta
    abertas.get(conta)?.();
    const id = this.#mundo.entrar(conta, {
      foto: (bytes) => client.sendBytes(MENSAGEM.foto, bytes),
      mapa: (mapa) => client.send(MENSAGEM.mapa, mapa),
      situacao: (situacao) => client.send(MENSAGEM.situacao, JSON.stringify(situacao)),
      novidade: (novidade) => client.send(MENSAGEM.novidade, novidade),
      coletas: (vazias) => client.send(MENSAGEM.coletas, vazias),
      gente: (pessoas) => client.send(MENSAGEM.gente, JSON.stringify(pessoas)),
      conta: (inteira) => client.send(MENSAGEM.conta, JSON.stringify(inteira)),
      arvore: (arvore) => client.send(MENSAGEM.arvore, JSON.stringify(arvore)),
      poderes: (poderes) => client.send(MENSAGEM.poderes, JSON.stringify(poderes)),
      achados: (achados) => client.send(MENSAGEM.achados, achados),
      aviso: (texto) => client.send(MENSAGEM.aviso, texto),
    }, { arena: arena === true });
    this.#ids.set(client.sessionId, id);
    const fechar = () => {
      this.#tirar(client);
      client.leave(FECHOU_POR_OUTRA_ABA);
    };
    abertas.set(conta, fechar);
    this.#aoTirar.set(client.sessionId, () => {
      if (abertas.get(conta) === fechar) abertas.delete(conta);
    });
  }

  override onLeave(client: Client): void {
    this.#tirar(client);
  }

  #aoTirar = new Map<string, () => void>();

  #tirar({ sessionId }: Client): void {
    const id = this.#ids.get(sessionId);
    if (id === undefined) return;
    this.#ids.delete(sessionId);
    this.#mundo.sair(id);
    this.#aoTirar.get(sessionId)?.();
    this.#aoTirar.delete(sessionId);
  }

  /** Uma mensagem de tipo desconhecido não vem do nosso jogo. */
  override onUnhandledMessage(client: Client): void {
    client.leave(CloseCode.WITH_ERROR);
  }
}
