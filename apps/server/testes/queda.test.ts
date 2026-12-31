import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { abrirContas } from '../src/conta/contas.ts';
import { operar } from './operacoes.ts';

const QUEDAS = 12;
/** Quantas das últimas fazer de novo: é o que manda quem não ouviu a resposta. */
const REPETIDAS = 8;

interface Andamento {
  ultima: number;
  feitas: number[];
}

const PROGRAMA = fileURLToPath(new URL('./operacoes.ts', import.meta.url));

/** Liga o programa, deixa fazer pelo menos tantas operações e derruba sem aviso, onde quer que ele esteja. Responde o que ele contou. */
function trabalharEDerrubar(arquivo: string, { ultima, feitas }: Andamento, quantas: number): Promise<Andamento> {
  return new Promise((resolver, rejeitar) => {
    const filho = spawn(process.execPath, [PROGRAMA, arquivo, String(ultima + 1), ...feitas.map(String)], { stdio: ['ignore', 'pipe', 'inherit'] });
    let saida = '';
    let contadas = 0;
    filho.stdout.on('data', (pedaco) => {
      saida += pedaco;
      contadas += String(pedaco).split('\n').length - 1;
      if (contadas >= quantas) filho.kill('SIGKILL');
    });
    filho.on('error', rejeitar);
    filho.on('exit', () => {
      const linhas = saida.split('\n').slice(0, -1).map((linha) => linha.split(' '));
      if (linhas.length === 0) return rejeitar(new Error('o programa não chegou a trabalhar'));
      const agora = linhas.filter(([, como]) => como === 'feita').map(([i]) => Number(i));
      resolver({ ultima: Number(linhas.at(-1)![0]), feitas: agora.slice(-REPETIDAS) });
    });
  });
}

test('derrubado no meio muitas vezes, o servidor não perde nem duplica nada', { timeout: 60_000 }, async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'sopro-'));
  const arquivo = join(pasta, 'jogo.sqlite');
  try {
    let andamento: Andamento = { ultima: -1, feitas: [] };
    for (let queda = 0; queda < QUEDAS; queda++) {
      andamento = await trabalharEDerrubar(arquivo, andamento, 90 + queda * 7);
    }
    const { ultima } = andamento;
    const derrubado = abrirContas(arquivo);
    const conta = derrubado.entrar('ana');
    for (let i = ultima + 1; i <= ultima + 5; i++) operar(derrubado, conta, i);
    const seguido = abrirContas(':memory:');
    const mesma = seguido.entrar('ana');
    for (let i = 0; i <= ultima + 5; i++) operar(seguido, mesma, i);

    const [erros, tem, devia] = [derrubado.conferir(), derrubado.ver(conta), seguido.ver(mesma)];
    derrubado.fechar();
    seguido.fechar();
    expect(ultima).toBeGreaterThan(1000);
    expect(erros).toEqual([]);
    expect(tem).toEqual(devia);
  } finally {
    rmSync(pasta, { recursive: true });
  }
});
