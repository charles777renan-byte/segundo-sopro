import { matchMaker, Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ENDERECO, PORTA, SALA } from '@segundo-sopro/rede';
import { ehDaqui } from './origem.ts';
import { Arena } from './sala.ts';

export async function ligar(porta = PORTA): Promise<Server> {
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
  servidor.define(SALA, Arena);
  await servidor.listen(porta, ENDERECO);
  return servidor;
}
