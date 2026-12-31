/** Só este computador: o servidor não atende a rede. */
export const ENDERECO = '127.0.0.1';
export const PORTA = 2567;
export const SALA = 'arena';

/** Os tipos de mensagem. Números, porque vão em toda mensagem. */
export const MENSAGEM = { comandos: 1, foto: 2, recomecar: 3 } as const;

/** Zero joga as ondas; os outros mantêm essa quantidade de inimigos, sem deixar ninguém morrer. */
export type Modo = 0 | 50 | 150 | 300;

export function ehModo(valor: unknown): valor is Modo {
  return valor === 0 || valor === 50 || valor === 150 || valor === 300;
}
