import { describe, expect, test } from 'vitest';
import { ESPADA_LONGA, FICHAS, surgir, VELOCIDADE_DO_JOGADOR } from '../src/index.ts';
import { CAMPO_ABERTO, contar, criarPartida, type Partida, passar } from './apoio.ts';

/** Um rato que não reage, para medir só o golpe do jogador. */
function comAlvo(x: number, z: number): Partida {
  const mundo = criarPartida(CAMPO_ABERTO);
  mundo.jogador.atributos.chanceDeCritico = 0;
  const alvo = surgir(mundo, 'rato', x, z);
  alvo.vida = 1000;
  alvo.atordoado = 1000;
  return mundo;
}

describe('golpe da espada', () => {
  test('acerta quem está na frente', () => {
    const mundo = comAlvo(0, 1.5);
    passar(mundo, 0.3, { atacar: true });
    expect(mundo.inimigos[0]!.vida).toBe(1000 - ESPADA_LONGA.dano);
  });

  test('não acerta quem está atrás', () => {
    const mundo = comAlvo(0, -1.5);
    passar(mundo, 0.3, { atacar: true });
    expect(mundo.inimigos[0]!.vida).toBe(1000);
  });

  test('não acerta quem está longe', () => {
    const mundo = comAlvo(0, ESPADA_LONGA.alcance + 1);
    passar(mundo, 0.3, { atacar: true });
    expect(mundo.inimigos[0]!.vida).toBe(1000);
  });

  test('acerta todos os que estão no arco', () => {
    const mundo = comAlvo(0, 1.5);
    surgir(mundo, 'rato', 1, 1).atordoado = 1000;
    surgir(mundo, 'rato', -1, 1).atordoado = 1000;
    expect(contar(passar(mundo, 0.3, { atacar: true }), 'acerto')).toBe(3);
  });

  test('segurar o botão repete o golpe no ritmo da arma', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    const golpes = contar(passar(mundo, ESPADA_LONGA.duracao * 5 - 0.05, { atacar: true }), 'golpe');
    expect(golpes).toBe(5);
  });

  test('um clique dá um golpe só', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    const eventos = [...passar(mundo, 0.05, { atacar: true }), ...passar(mundo, 2)];
    expect(contar(eventos, 'golpe')).toBe(1);
  });

  test('um clique no fim do golpe fica guardado para o próximo', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    const eventos = [
      ...passar(mundo, 0.05, { atacar: true }),
      ...passar(mundo, ESPADA_LONGA.duracao - 0.15),
      ...passar(mundo, 0.02, { atacar: true }),
      ...passar(mundo, 1),
    ];
    expect(contar(eventos, 'golpe')).toBe(2);
  });

  test('empurra o alvo para longe do jogador', () => {
    const mundo = comAlvo(0, 1.5);
    passar(mundo, 0.5, { atacar: true });
    expect(mundo.inimigos[0]!.z).toBeGreaterThan(1.9);
  });

  test('o jogador anda mais devagar enquanto golpeia', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    passar(mundo, 0.25, { atacar: true, moverX: 1 });
    expect(mundo.jogador.velX).toBeLessThan(VELOCIDADE_DO_JOGADOR * 0.7);
    expect(mundo.jogador.velX).toBeGreaterThan(0);
  });

  test('quem fica sem vida sai da arena e conta como abatido', () => {
    const mundo = comAlvo(0, 1.5);
    mundo.inimigos[0]!.vida = 1;
    const eventos = passar(mundo, 0.3, { atacar: true });
    expect(mundo.inimigos).toHaveLength(0);
    expect(contar(eventos, 'abate')).toBe(1);
    expect(mundo.abatidos).toBe(1);
  });

  test('um rato cai com dois golpes', () => {
    expect(Math.ceil(FICHAS.rato.vida / ESPADA_LONGA.dano)).toBe(2);
  });
});
