import { CloseCode, ErrorCode, Room, ServerError, type AuthContext, type Client } from '@colyseus/core';
import { lerPedido, type Pedido, type Resposta } from '@segundo-sopro/itens';
import { CONTA_PRINCIPAL, ehChave, ehModo, ehNomeDeConta, FECHOU_POR_OUTRA_ABA, lerComandos, MENSAGEM } from '@segundo-sopro/rede';
import { criarAventuras } from './aventuras.ts';
import type { Contas } from './conta/contas.ts';
import { ehDaqui } from './origem.ts';
import { criarPartida } from './partida.ts';

const MAXIMO_DE_JOGADORES = 4;
/** Um navegador manda umas 60 por segundo. Muito mais do que isso é outra coisa, e a ligação cai. */
const MENSAGENS_POR_SEGUNDO = 200;
/** Os comandos já fazem o mundo andar. Isto só olha quem está esperando pelos outros. */
const INTERVALO_DE_CONFERIR = 8;
/** Segundos sem nenhum passo até o mundo contar como parado. */
const PARADO_DEPOIS_DE = 0.1;

let contas: Contas;
/** Quem está com cada conta aberta, em qualquer sala. */
const abertas = new Map<number, () => void>();

/** Chamar antes de a primeira sala nascer. */
export function usarContas(quais: Contas): void {
  contas = quais;
  abertas.clear();
}

/** Liga a partida ao Colyseus, que cuida de quem entra, de quem sai e das mensagens. */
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
  #aventuras = criarAventuras(contas);
  #partida = criarPartida({
    aoPassar: (mundo) => {
      this.#ultimoPasso = performance.now() / 1000;
      this.#aventuras.passou(mundo);
    },
    aoRecomecar: this.#aventuras.recomecou,
  });
  #ultimoPasso = 0;

  override onCreate(): void {
    this.onMessageBytes(MENSAGEM.comandos, (client: Client, bytes: unknown) => {
      const id = this.#ids.get(client.sessionId);
      if (id === undefined || !(bytes instanceof Uint8Array)) return;
      this.#partida.receber(id, lerComandos(bytes));
      this.#partida.tentar(performance.now() / 1000);
    });
    this.onMessage(MENSAGEM.recomecar, (client: Client, modo: unknown) => {
      const id = this.#ids.get(client.sessionId);
      if (id !== undefined && ehModo(modo)) this.#partida.recomecar(id, modo);
    });
    this.onMessage(MENSAGEM.pedido, (client: Client, mensagem: unknown) => {
      const id = this.#ids.get(client.sessionId);
      if (id === undefined || !Array.isArray(mensagem)) return;
      const [chave, pedido] = [mensagem[0] as unknown, lerPedido(mensagem[1])];
      if (!ehChave(chave)) return;
      client.send(MENSAGEM.resposta, [chave, this.#atender(id, chave, pedido)]);
    });
    this.setTimestep(() => {
      const agora = performance.now() / 1000;
      this.#partida.tentar(agora);
      if (agora - this.#ultimoPasso > PARADO_DEPOIS_DE) this.#aventuras.descansar();
    }, INTERVALO_DE_CONFERIR);
  }

  /** Sempre responde: sem resposta, a janela do jogador ficaria esperando. Repetir com a mesma chave é seguro. */
  #atender(id: number, chave: string, pedido: Pedido | undefined): Resposta {
    if (!pedido) return { ok: false, porque: 'O servidor não entendeu o pedido.' };
    try {
      return this.#aventuras.pedir(id, chave, pedido);
    } catch (erro) {
      console.error('O pedido não foi salvo:', erro);
      return { ok: false, porque: 'Não deu para salvar. Tente de novo.' };
    }
  }

  override onJoin(client: Client, opcoes: unknown): void {
    const nome = (opcoes as { conta?: unknown } | undefined)?.conta ?? CONTA_PRINCIPAL;
    if (!ehNomeDeConta(nome)) throw new ServerError(ErrorCode.APPLICATION_ERROR, 'nome de conta estranho');
    const conta = contas.entrar(nome);
    // Um lugar por vez: a aba antiga guarda o que tinha e sai antes de esta ler a conta
    abertas.get(conta)?.();
    const id = this.#partida.entrar((foto) => client.sendBytes(MENSAGEM.foto, foto), this.#aventuras.preparar(conta));
    this.#ids.set(client.sessionId, id);
    this.#aventuras.entrar(this.#partida.mundo, id, conta, {
      aoMudar: (inteira) => client.send(MENSAGEM.conta, JSON.stringify(inteira)),
      aoAchar: (achados) => client.send(MENSAGEM.achados, achados),
      aoAvisar: (texto) => client.send(MENSAGEM.aviso, texto),
    });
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
    this.#aventuras.sair(id);
    this.#partida.sair(id);
    this.#aoTirar.get(sessionId)?.();
    this.#aoTirar.delete(sessionId);
  }

  /** Uma mensagem de tipo desconhecido não vem do nosso jogo. */
  override onUnhandledMessage(client: Client): void {
    client.leave(CloseCode.WITH_ERROR);
  }
}
