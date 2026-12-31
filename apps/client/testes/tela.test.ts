import { expect, test } from 'vitest';
import { escolherEscala } from '../src/escala.ts';

test.each([
  [1080, 2],
  [950, 2],
  [1440, 3],
  [2160, 4],
  [768, 1],
  [400, 1],
  [0, 1],
])('com %i pixels de altura, o zoom é %i', (altura, zoom) => {
  expect(escolherEscala(altura)).toBe(zoom);
});
