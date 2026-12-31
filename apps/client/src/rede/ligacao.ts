import { Client, type Room } from '@colyseus/sdk';
import {
  ENDERECO,
  escreverComandos,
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
}

/** Fala com o servidor. Se a ligação cair, tenta de novo sozinha até voltar. */
export function criarLigacao(ouvinte: {
  /** Entrou em uma sala nova: nada do que veio antes vale. */
  aoEntrar(): void;
  aoReceber(foto: Foto): void;
  aoCair(): void;
}): Ligacao {
  const servidor = new Client(`http://${ENDERECO}:${PORTA}`);
  let sala: Room | undefined;

  async function entrar(): Promise<void> {
    try {
      const nova: Room = await servidor.joinOrCreate(SALA);
      // Voltar ao mesmo lugar depois de cair fica para antes de abrir o jogo a outras pessoas
      nova.reconnection.enabled = false;
      nova.onLeave(() => {
        sala = undefined;
        cair();
      });
      ouvinte.aoEntrar();
      nova.onMessage(MENSAGEM.foto, (bytes: Uint8Array) => ouvinte.aoReceber(lerFoto(bytes)));
      sala = nova;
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
  };
}
