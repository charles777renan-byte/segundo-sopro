import { Client, type Room } from '@colyseus/sdk';
import type { Achado, Conta, Pedido, Resposta } from '@segundo-sopro/itens';
import {
  ENDERECO,
  escreverComandos,
  FECHOU_POR_OUTRA_ABA,
  lerFoto,
  MENSAGEM,
  PORTA,
  SALA,
  type ComandoNumerado,
  type Foto,
  type Modo,
} from '@segundo-sopro/rede';

const ESPERA_PARA_TENTAR_DE_NOVO = 1000;

export interface Ligacao {
  enviar(comandos: ComandoNumerado[]): void;
  /** O servidor só aceita de quem está sozinho, ou quando todos caíram. */
  recomecar(modo: Modo): void;
  /** Sem ligação, o pedido se perde: quem pediu manda de novo, com a mesma chave. */
  pedir(chave: string, pedido: Pedido): void;
}

/** Fala com o servidor. Se a ligação cair, tenta de novo sozinha até voltar. */
export function criarLigacao(conta: string, ouvinte: {
  /** Entrou em uma sala nova: nada do que veio antes vale. */
  aoEntrar(): void;
  aoReceber(foto: Foto): void;
  aoCair(): void;
  /** A mesma conta abriu em outra aba, e o lugar agora é dela. */
  aoPerderOLugar(): void;
  aoMudarConta(conta: Conta): void;
  aoAchar(achados: readonly Achado[]): void;
  aoResponder(chave: string, resposta: Resposta): void;
  aoAvisar(texto: string): void;
}): Ligacao {
  const servidor = new Client(`http://${ENDERECO}:${import.meta.env['VITE_PORTA'] ?? PORTA}`);
  let sala: Room | undefined;

  async function entrar(): Promise<void> {
    try {
      const nova: Room = await servidor.joinOrCreate(SALA, { conta });
      // Voltar ao mesmo lugar depois de cair fica para antes de abrir o jogo a outras pessoas
      nova.reconnection.enabled = false;
      nova.onLeave((codigo) => {
        sala = undefined;
        // Voltar sozinha tiraria a outra aba, que voltaria e tiraria esta
        if (codigo === FECHOU_POR_OUTRA_ABA) ouvinte.aoPerderOLugar();
        else cair();
      });
      nova.onMessage(MENSAGEM.foto, (bytes: Uint8Array) => ouvinte.aoReceber(lerFoto(bytes)));
      nova.onMessage(MENSAGEM.conta, (texto: string) => ouvinte.aoMudarConta(JSON.parse(texto) as Conta));
      nova.onMessage(MENSAGEM.achados, (achados: Achado[]) => ouvinte.aoAchar(achados));
      nova.onMessage(MENSAGEM.resposta, ([chave, resposta]: [string, Resposta]) => ouvinte.aoResponder(chave, resposta));
      nova.onMessage(MENSAGEM.aviso, (texto: string) => ouvinte.aoAvisar(texto));
      sala = nova;
      ouvinte.aoEntrar();
    } catch {
      cair();
    }
  }

  function cair(): void {
    ouvinte.aoCair();
    setTimeout(() => void entrar(), ESPERA_PARA_TENTAR_DE_NOVO);
  }

  void entrar();
  return {
    enviar: (comandos) => sala?.sendBytes(MENSAGEM.comandos, escreverComandos(comandos)),
    recomecar: (modo) => sala?.send(MENSAGEM.recomecar, modo),
    pedir: (chave, pedido) => sala?.send(MENSAGEM.pedido, [chave, pedido]),
  };
}
