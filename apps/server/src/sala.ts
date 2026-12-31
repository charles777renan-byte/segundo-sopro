import { CloseCode, Room, type Client } from '@colyseus/core';
import { ehModo, lerComandos, MENSAGEM } from '@segundo-sopro/rede';
import { criarPartida } from './partida.ts';

const MAXIMO_DE_JOGADORES = 4;
/** Um navegador manda umas 60 por segundo. Muito mais do que isso é outra coisa, e a ligação cai. */
const MENSAGENS_POR_SEGUNDO = 200;
/** Os comandos já fazem o mundo andar. Isto só olha quem está esperando pelos outros. */
const INTERVALO_DE_CONFERIR = 8;

/** Liga a partida ao Colyseus, que cuida de quem entra, de quem sai e das mensagens. */
export class Arena extends Room {
  override maxClients = MAXIMO_DE_JOGADORES;
  override maxMessagesPerSecond = MENSAGENS_POR_SEGUNDO;
  // As fotos são nossas: o sincronizador automático não tem o que mandar
  override patchRate = null;

  #ids = new Map<string, number>();
  #partida = criarPartida();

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
    this.setTimestep(() => this.#partida.tentar(performance.now() / 1000), INTERVALO_DE_CONFERIR);
  }

  override onJoin(client: Client): void {
    this.#ids.set(client.sessionId, this.#partida.entrar((foto) => client.sendBytes(MENSAGEM.foto, foto)));
  }

  override onLeave(client: Client): void {
    const id = this.#ids.get(client.sessionId);
    if (id === undefined) return;
    this.#ids.delete(client.sessionId);
    this.#partida.sair(id);
  }

  /** Uma mensagem de tipo desconhecido não vem do nosso jogo. */
  override onUnhandledMessage(client: Client): void {
    client.leave(CloseCode.WITH_ERROR);
  }
}
