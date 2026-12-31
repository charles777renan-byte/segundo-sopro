import { matchMaker, Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ENDERECO, PORTA, SALA } from '@segundo-sopro/rede';
import { Arena } from './sala.ts';

/** Só páginas abertas deste computador. Sem isto, qualquer site poderia falar com o servidor. */
export function ehDaqui(origem: string | null | undefined): boolean {
  // Programas, como os testes, não dizem a origem; navegadores sempre dizem
  if (!origem) return true;
  try {
    return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(origem).hostname);
  } catch {
    return false;
  }
}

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
