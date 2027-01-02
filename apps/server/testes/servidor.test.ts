import { matchMaker, type Server } from '@colyseus/core';
import { Client, type Room } from '@colyseus/sdk';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { ENDERECO, escreverComandos, lerFoto, MENSAGEM, SALA, type Foto } from '@segundo-sopro/rede';
import { PARADO } from '../../../packages/sim/testes/apoio.ts';
import { ehDaqui } from '../src/origem.ts';
import { ligar } from '../src/servidor.ts';

const PORTA_DE_TESTE = 25670;
let servidor: Server;
beforeAll(async () => (servidor = await ligar(PORTA_DE_TESTE)));
afterAll(() => servidor.gracefullyShutdown(false));

let quantas = 0;
async function entrar(conta = `pessoa-${++quantas}`): Promise<{ sala: Room; fotos: Foto[]; ate: (achar: (foto: Foto) => boolean) => Promise<Foto> }> {
  const sala = await new Client(`http://${ENDERECO}:${PORTA_DE_TESTE}`).joinOrCreate(SALA, { conta, arena: true });
  const fotos: Foto[] = [];
  sala.onMessage(MENSAGEM.foto, (bytes: Uint8Array) => fotos.push(lerFoto(bytes)));
  const ate = async (achar: (foto: Foto) => boolean) => {
    for (let i = 0; i < 200; i++) {
      const foto = fotos.find(achar);
      if (foto) return foto;
      await new Promise((pronto) => setTimeout(pronto, 10));
    }
    throw new Error('a foto esperada não chegou');
  };
  return { sala, fotos, ate };
}

describe('servidor de verdade, com ligação de verdade', () => {
  test('entrar, mandar um comando e receber o resultado', async () => {
    const { sala, ate } = await entrar();
    const primeira = await ate(() => true);
    expect(primeira.passo).toBe(0);
    sala.sendBytes(MENSAGEM.comandos, escreverComandos([{ numero: 1, comandos: { ...PARADO, moverX: 1 } }]));
    const depois = await ate((foto) => foto.ultimoComando === 1);
    expect(depois.eu.velX).toBeGreaterThan(0);
    await sala.leave();
  });

  test('dois na mesma sala se veem', async () => {
    const [a, b] = [await entrar(), await entrar()];
    const juntos = await a.ate((foto) => foto.jogadores.length === 2);
    const deB = await b.ate(() => true);
    expect(juntos.jogadores.map(({ id }) => id)).toContain(deB.eu.id);
    await Promise.all([a.sala.leave(), b.sala.leave()]);
  });

  test('mensagem estragada é ignorada, e a sala continua', async () => {
    const { sala, ate } = await entrar();
    await ate(() => true);
    sala.sendBytes(MENSAGEM.comandos, new Uint8Array([1, 2, 3]));
    sala.send(MENSAGEM.recomecar, 7000);
    sala.sendBytes(MENSAGEM.comandos, escreverComandos([{ numero: 1, comandos: PARADO }]));
    expect((await ate((foto) => foto.ultimoComando === 1)).partida).toBe(0);
    await sala.leave();
  });

  test('quem manda o que o jogo não manda cai, e o outro continua', async () => {
    const [boa, ruim] = [await entrar(), await entrar()];
    ruim.sala.reconnection.enabled = false;
    await boa.ate((foto) => foto.jogadores.length === 2);
    const caiu = new Promise((pronto) => ruim.sala.onLeave(pronto));
    ruim.sala.send('tipo que não existe', { moverX: 'muito' });
    await caiu;
    boa.sala.sendBytes(MENSAGEM.comandos, escreverComandos([{ numero: 1, comandos: PARADO }]));
    expect((await boa.ate((foto) => foto.ultimoComando === 1)).jogadores).toHaveLength(1);
    await boa.sala.leave();
  });

  test('só páginas deste computador entram', async () => {
    expect([undefined, 'http://localhost:5173', 'http://127.0.0.1:5173'].map(ehDaqui)).toEqual([true, true, true]);
    expect(['https://exemplo.com', 'http://localhost.exemplo.com', 'null', 'lixo'].map(ehDaqui)).toEqual([false, false, false, false]);
    const resposta = await fetch(`http://${ENDERECO}:${PORTA_DE_TESTE}/matchmake/joinOrCreate/${SALA}`, {
      method: 'POST',
      headers: { origin: 'https://exemplo.com', 'content-type': 'application/json' },
      body: '{}',
    });
    expect(resposta.headers.get('access-control-allow-origin')).not.toBe('https://exemplo.com');
    expect(await resposta.text()).not.toContain('sessionId');
    expect(await matchMaker.query({})).toHaveLength(0);
  });
});
