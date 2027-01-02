import { expect, test } from 'vitest';
import { comecarOndas, CONJUNTOS, maosCom, vestir, type Comandos } from '../src/index.ts';
import { avancar, criarPartida, PARADO, type Partida } from './apoio.ts';

// Gravado em 31/12/2026, antes de as regras aceitarem mais de um jogador. Com um só, a mesma
// semente tem de repetir a mesma partida. Se uma regra mudar de propósito, grave de novo.
// Gravado de novo em 2/1/2027: a armadura passou a ter um efeito sempre ligado.
const GRAVADAS: Record<1 | 2 | 3, string> = {
  1: '1080443198 onda 3 abatidos 62 vida 76.60',
  2: '396837679 onda 2 abatidos 29 vida 0.00',
  3: '3305300456 onda 3 abatidos 40 vida 58.00',
};

/** Um piloto que não olha para o mundo: só o passo decide o que ele aperta. */
function pilotar(passo: number, conjunto: 1 | 2 | 3): Comandos {
  const giro = passo / 70;
  return {
    ...PARADO,
    moverX: Math.round(Math.sin(passo / 45) * 100) / 100,
    moverZ: Math.round(Math.cos(passo / 61) * 100) / 100,
    miraX: Math.round(Math.sin(giro) * 800) / 100,
    miraZ: Math.round(Math.cos(giro) * 800) / 100,
    atacar: passo % 90 < 60,
    principal: passo % 100 === 0,
    suprema: passo % 700 === 300,
    peito: passo % 500 === 120,
    elmo: passo % 330 === 200,
    botas: passo % 260 === 90,
    beber: passo % 400 === 399,
    trocar: passo === 1 && conjunto !== 1,
  };
}

/** Um número só para tudo o que importa: se qualquer coisa mudar, ele muda. */
function resumir({ semente, inimigos, projeteis, zonas, jogador }: Partida, soma: number): number {
  const valores = [
    semente,
    ...[jogador.x, jogador.z, jogador.vida, jogador.sopro, jogador.barreira],
    ...inimigos.flatMap((i) => [i.id, i.x, i.z, i.vida, i.queimando, i.marcado, i.provocado, i.tempo]),
    ...projeteis.flatMap((p) => [p.id, p.x, p.z]),
    ...zonas.flatMap((z) => [z.id, z.x, z.z, z.tempo]),
  ];
  for (const valor of valores) soma = Math.imul(soma ^ Math.round(valor * 1e6), 0x01000193);
  return soma >>> 0;
}

test.each([1, 2, 3] as const)('com o conjunto %i, a partida de um jogador é a mesma de antes', (conjunto) => {
  const mundo = criarPartida(undefined, 40 + conjunto);
  // Começa com a espada e troca no primeiro passo, como quem apertava a tecla do conjunto
  vestir(mundo, mundo.jogador.id, maosCom('espada', CONJUNTOS[conjunto - 1]!.arma));
  comecarOndas(mundo);
  let soma = 0x811c9dc5;
  for (let passo = 1; passo <= 60 * 90; passo++) {
    avancar(mundo, pilotar(passo, conjunto));
    if (passo % 10 === 0) soma = resumir(mundo, soma);
  }
  const { abatidos, chegada, jogador } = mundo;
  expect(`${soma} onda ${chegada.onda} abatidos ${abatidos} vida ${jogador.vida.toFixed(2)}`).toBe(GRAVADAS[conjunto]);
});
