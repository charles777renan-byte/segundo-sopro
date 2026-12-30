import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Na fase 2 este pacote roda no servidor. Por isso ele só pode importar os próprios arquivos.
test('as regras do jogo não dependem de nenhum outro pacote', () => {
  const pasta = new URL('../src/', import.meta.url);
  const arquivos = readdirSync(pasta, { recursive: true, encoding: 'utf8' }).filter((a) => a.endsWith('.ts'));
  expect(arquivos.length).toBeGreaterThan(0);

  const deFora = arquivos.flatMap((arquivo) => {
    const texto = readFileSync(new URL(arquivo.replaceAll('\\', '/'), pasta), 'utf8');
    return [...texto.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)]
      .map((achado) => achado[1]!)
      .filter((origem) => !origem.startsWith('.'))
      .map((origem) => `${arquivo} importa ${origem}`);
  });
  expect(deFora).toEqual([]);
});
