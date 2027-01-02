import { Client, type Room } from '@colyseus/sdk';
import type { ArvoreDaConta, PedidoDaArvore } from '@segundo-sopro/arvore';
import type { PedidoDosPoderes, PoderesDaConta } from '@segundo-sopro/historia';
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
  type Interacao,
  type MapaDoServidor,
  type Modo,
  type Novidade,
  type Pessoa,
  type RespostaDaInteracao,
  type Situacao,
} from '@segundo-sopro/rede';

const ESPERA_PARA_TENTAR_DE_NOVO = 1000;

export interface Ligacao {
  enviar(comandos: ComandoNumerado[]): void;
  /** O servidor só aceita de quem está sozinho, ou quando todos caíram. */
  recomecar(modo: Modo): void;
  /** Sem ligação, o pedido se perde: quem pediu manda de novo, com a mesma chave. */
  pedir(chave: string, pedido: Pedido): void;
  pedirNaArvore(chave: string, pedido: PedidoDaArvore): void;
  pedirNosPoderes(chave: string, pedido: PedidoDosPoderes): void;
  /** Falar, colher, usar e o resto que se faz com o mundo fora da luta. */
  /** Falso quando não há ligação: ninguém vai responder. */
  interagir(chave: string, interacao: Interacao): boolean;
}

/** Fala com o servidor. Se a ligação cair, tenta de novo sozinha até voltar. */
export function criarLigacao({ conta, arena }: { conta: string; arena: boolean }, ouvinte: {
  /** Entrou em uma sala nova: nada do que veio antes vale. */
  aoEntrar(): void;
  aoReceber(foto: Foto): void;
  aoCair(): void;
  /** A mesma conta abriu em outra aba, e o lugar agora é dela. */
  aoPerderOLugar(): void;
  aoMudarConta(conta: Conta): void;
  aoMudarArvore(arvore: ArvoreDaConta): void;
  aoMudarPoderes(poderes: PoderesDaConta): void;
  aoAchar(achados: readonly Achado[]): void;
  aoResponder(chave: string, resposta: Resposta): void;
  aoAvisar(texto: string): void;
  /** Chega antes da primeira foto de lá, que traz o mesmo número de partida. */
  aoMudarDeMapa(mapa: MapaDoServidor): void;
  aoFazer(chave: string, resposta: RespostaDaInteracao): void;
  aoMudarSituacao(situacao: Situacao): void;
  aoSaber(novidade: Novidade): void;
  aoMudarColetas(vazias: readonly number[]): void;
  aoMudarGente(gente: readonly Pessoa[]): void;
}): Ligacao {
  const servidor = new Client(`http://${ENDERECO}:${import.meta.env['VITE_PORTA'] ?? PORTA}`);
  let sala: Room | undefined;

  async function entrar(): Promise<void> {
    try {
      const nova: Room = await servidor.joinOrCreate(SALA, { conta, arena });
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
      nova.onMessage(MENSAGEM.arvore, (texto: string) => ouvinte.aoMudarArvore(JSON.parse(texto) as ArvoreDaConta));
      nova.onMessage(MENSAGEM.poderes, (texto: string) => ouvinte.aoMudarPoderes(JSON.parse(texto) as PoderesDaConta));
      nova.onMessage(MENSAGEM.achados, (achados: Achado[]) => ouvinte.aoAchar(achados));
      nova.onMessage(MENSAGEM.resposta, ([chave, resposta]: [string, Resposta]) => ouvinte.aoResponder(chave, resposta));
      nova.onMessage(MENSAGEM.aviso, (texto: string) => ouvinte.aoAvisar(texto));
      nova.onMessage(MENSAGEM.mapa, (mapa: MapaDoServidor) => ouvinte.aoMudarDeMapa(mapa));
      nova.onMessage(MENSAGEM.feito, ([chave, resposta]: [string, RespostaDaInteracao]) => ouvinte.aoFazer(chave, resposta));
      nova.onMessage(MENSAGEM.situacao, (texto: string) => ouvinte.aoMudarSituacao(JSON.parse(texto) as Situacao));
      nova.onMessage(MENSAGEM.novidade, (novidade: Novidade) => ouvinte.aoSaber(novidade));
      nova.onMessage(MENSAGEM.coletas, (vazias: number[]) => ouvinte.aoMudarColetas(vazias));
      nova.onMessage(MENSAGEM.gente, (texto: string) => ouvinte.aoMudarGente(JSON.parse(texto) as Pessoa[]));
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
    interagir(chave, interacao) {
      sala?.send(MENSAGEM.interacao, [chave, interacao]);
      return sala !== undefined;
    },
    pedir: (chave, pedido) => sala?.send(MENSAGEM.pedido, [chave, pedido]),
    pedirNaArvore: (chave, pedido) => sala?.send(MENSAGEM.pedidoDaArvore, [chave, pedido]),
    pedirNosPoderes: (chave, pedido) => sala?.send(MENSAGEM.pedidoDosPoderes, [chave, pedido]),
  };
}
