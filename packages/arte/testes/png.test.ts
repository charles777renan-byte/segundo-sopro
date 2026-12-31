import { expect, test } from 'vitest';
import { escreverPng, lerPng, type Imagem } from '../src/png.ts';

const IMAGEM: Imagem = {
  largura: 3,
  altura: 2,
  indices: Uint8Array.from([0, 1, 2, 2, 1, 0]),
  paleta: [0, 0xff0000, 0x00ff80],
};

test('o que foi gravado volta igual', async () => {
  expect(await lerPng(escreverPng(IMAGEM))).toEqual(IMAGEM);
});

test('recusa um arquivo cortado', async () => {
  const bytes = escreverPng(IMAGEM);
  await expect(lerPng(bytes.subarray(0, bytes.length - 20))).rejects.toThrow(/PNG/);
  await expect(lerPng(bytes.subarray(0, 40))).rejects.toThrow(/PNG/);
});

test('recusa o que não é PNG com paleta', async () => {
  await expect(lerPng(new TextEncoder().encode('<!doctype html><p>não achei</p>'))).rejects.toThrow(/PNG/);
  const semPaleta = escreverPng(IMAGEM);
  semPaleta[25] = 6;
  await expect(lerPng(semPaleta)).rejects.toThrow(/paleta/);
});

test('recusa cores demais', () => {
  const paleta = Array.from({ length: 257 }, (_, i) => i);
  expect(() => escreverPng({ ...IMAGEM, paleta })).toThrow(/256/);
});
