import { fileURLToPath } from 'node:url';
import { matchMaker, Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ENDERECO, PORTA, SALA } from '@segundo-sopro/rede';
import { abrirContas } from './conta/contas.ts';
import { ehDaqui } from './origem.ts';
import { Arena, usarContas } from './sala.ts';

/** Onde fica o progresso de verdade. Copiar este arquivo, com o jogo fechado, é fazer uma cópia do progresso. */
export const PROGRESSO = fileURLToPath(new URL('../../../dados/jogo.sqlite', import.meta.url));

/** Sem dizer onde guardar, nada fica salvo: assim nenhum teste mexe no progresso de verdade. */
export async function ligar(porta = PORTA, progresso = ':memory:'): Promise<Server> {
  matchMaker.controller.getCorsHeaders = (headers: Headers) => {
    const origem = headers.get('origin');
    return { 'Access-Control-Allow-Origin': origem && ehDaqui(origem) ? origem : `http://${ENDERECO}` };
  };
  const servidor = new Server({
    greet: false,
    transport: new WebSocketTransport({
      maxPayload: 4096,
      beforeUpgrade: (pedido) => (ehDaqui(pedido.headers.get('origin')) ? undefined : new Response(null, { status: 403 })),
    }),
  });
  const contas = abrirContas(progresso);
  usarContas(contas);
  // As salas fecham antes, e cada uma grava o que faltava
  servidor.onShutdown(() => contas.fechar());
  servidor.define(SALA, Arena);
  try {
    await servidor.listen(porta, ENDERECO);
  } catch (erro) {
    contas.fechar();
    throw erro;
  }
  return servidor;
}
