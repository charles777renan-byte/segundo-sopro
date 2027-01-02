import { expect, test } from 'vitest';
import { Passadas } from '../src/passadas.ts';

const S = 1 / 60;
const correndo = (id: number) => ({ id, estado: 'perseguindo', velX: 0, velZ: 5, olharX: 0, olharZ: 1 });

test('as pernas andam o que o corpo andou', () => {
  const passadas = new Passadas();
  let andou = 0;
  for (let i = 0; i <= 60; i++) ({ andou } = passadas.seguir(correndo(1), 0, i * 5 * S, 8, S));
  expect(andou).toBeCloseTo(5 + 5 * S * 0.35, 1);
});

test('preso no bando, ele marca passo; parado, as pernas param; posto em outro lugar, não dispara', () => {
  const passadas = new Passadas();
  const andar = (quem: ReturnType<typeof correndo>, z: number) => passadas.seguir(quem, 0, z, 8, S).andou;
  const comeco = andar(correndo(1), 0);
  const preso = andar(correndo(1), 0);
  expect(preso - comeco).toBeCloseTo(5 * S * 0.35);
  expect(andar({ ...correndo(1), velZ: 0 }, 0.05)).toBe(preso);
  expect(andar(correndo(1), 30)).toBe(preso);
});

test('esquece quem não aparece mais', () => {
  const passadas = new Passadas();
  for (let id = 0; id < 500; id++) passadas.seguir(correndo(id), 0, 0, 8, S);
  passadas.esquecerQuemSaiu(500);
  expect(passadas.lembrados).toBe(500);
  passadas.seguir(correndo(7), 0, 0, 8, S);
  passadas.esquecerQuemSaiu(1);
  expect(passadas.lembrados).toBe(1);
});

test('vira pelas direções vizinhas, mas o bote já sai virado', () => {
  const passadas = new Passadas();
  passadas.seguir(correndo(1), 0, 0, 8, S);
  const deCostas = { ...correndo(1), olharX: 0.01, olharZ: -1 };
  expect(passadas.seguir(deCostas, 0, 0, 8, S).linha).toBe(1);
  expect(passadas.seguir({ ...deCostas, estado: 'atacando' }, 0, 0, 8, S).linha).toBe(4);
});
