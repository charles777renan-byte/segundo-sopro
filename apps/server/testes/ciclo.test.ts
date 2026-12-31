import { expect, test } from 'vitest';
import { conjuntosDaConta } from '@segundo-sopro/itens';
import type { Atributos } from '@segundo-sopro/sim';
import { criarRobo, usarAOficina } from './robo.ts';

const MEIA_HORA = 30 * 60 * 60;

test('um robô caça, restaura, veste e volta mais forte', { timeout: 60_000 }, () => {
  const robo = criarRobo(5);
  const atributos = (): Atributos => conjuntosDaConta(robo.conta)[0].atributos;
  const antes = atributos();
  let vestiu: string | undefined;
  while (!vestiu && robo.passos() < MEIA_HORA) {
    for (let i = 0; i < 600; i++) robo.cacar();
    vestiu = usarAOficina(robo);
  }
  expect(vestiu).toBeDefined();
  // Recarga menor é melhor; nos outros, maior é melhor
  const ganho = (Object.keys(antes) as (keyof Atributos)[]).map((id) => (atributos()[id] - antes[id]) * (id === 'recarga' ? -1 : 1));
  expect(Math.max(...ganho)).toBeGreaterThan(0);
  expect(Math.min(...ganho)).toBeGreaterThanOrEqual(0);
  // E é com isso que ele luta: as regras receberam a peça nova
  robo.cacar();
  expect(robo.eu.atributos).toEqual(atributos());
  expect(robo.contas.conferir()).toEqual([]);
});
