import { describe, expect, test } from 'vitest';
import { avancar, criarMundo, entrar, sair, surgir, type Comandos, type Jogador, type Mundo } from '../src/index.ts';
import { CAMPO_ABERTO, PARADO } from './apoio.ts';

function dupla(): { mundo: Mundo; ana: Jogador; beto: Jogador } {
  const mundo = criarMundo(CAMPO_ABERTO);
  const ana = entrar(mundo);
  const beto = entrar(mundo);
  ana.x = -8;
  beto.x = 8;
  return { mundo, ana, beto };
}

function passar(mundo: Mundo, segundos: number, comandos: Record<number, Partial<Comandos>> = {}) {
  const todos = Object.fromEntries(mundo.jogadores.map(({ id }) => [id, { ...PARADO, ...comandos[id] }]));
  const eventos = [];
  for (let i = 0; i < Math.round(segundos * 60); i++) {
    avancar(mundo, todos);
    eventos.push(...mundo.eventos);
  }
  return eventos;
}

describe('mais de um jogador', () => {
  test('cada um tem o próprio id e obedece só aos próprios comandos', () => {
    const { mundo, ana, beto } = dupla();
    expect(ana.id).not.toBe(beto.id);
    passar(mundo, 0.5, { [ana.id]: { moverZ: 1 } });
    expect(ana.z).toBeGreaterThan(2);
    expect(beto.z).toBe(0);
  });

  test('quem não mandou comando neste passo não anda nem ataca', () => {
    const { mundo, ana, beto } = dupla();
    avancar(mundo, { [ana.id]: { ...PARADO, moverX: 1 } });
    expect(ana.velX).toBeGreaterThan(0);
    expect(beto.velX).toBe(0);
    expect(beto.acao).toBeUndefined();
  });

  test('quem sai some, e os inimigos procuram quem ficou', () => {
    const { mundo, ana, beto } = dupla();
    const rato = surgir(mundo, 'rato', -4, 0);
    passar(mundo, 0.1);
    expect(rato.alvo).toBe(ana.id);
    sair(mundo, ana.id);
    expect(mundo.jogadores).toEqual([beto]);
    passar(mundo, 1);
    expect(rato.alvo).toBe(beto.id);
    expect(rato.x).toBeGreaterThan(-4);
  });

  test('cada inimigo persegue quem está mais perto', () => {
    const { mundo, ana, beto } = dupla();
    const [esquerda, direita] = [surgir(mundo, 'rato', -3, 0), surgir(mundo, 'rato', 3, 0)];
    passar(mundo, 0.2);
    expect(esquerda.alvo).toBe(ana.id);
    expect(direita.alvo).toBe(beto.id);
    expect(esquerda.x).toBeLessThan(-3);
    expect(direita.x).toBeGreaterThan(3);
  });

  test('ele não fica trocando de alvo por diferença pequena', () => {
    const { mundo, ana, beto } = dupla();
    const rato = surgir(mundo, 'espantalho', -0.5, 0);
    passar(mundo, 0.05);
    expect(rato.alvo).toBe(ana.id);
    beto.x = 6.5;
    passar(mundo, 0.05);
    expect(rato.alvo).toBe(ana.id);
    beto.x = 2;
    passar(mundo, 0.05);
    expect(rato.alvo).toBe(beto.id);
  });

  test('provocado, persegue quem o provocou, mesmo mais longe', () => {
    const { mundo, ana, beto } = dupla();
    ana.x = -5;
    beto.x = 3;
    const rato = surgir(mundo, 'rato', 0, 0);
    passar(mundo, 1 / 60, { [ana.id]: { elmo: true } });
    passar(mundo, 1 / 60);
    expect(rato.alvo).toBe(ana.id);
    expect(rato.provocadoPor).toBe(ana.id);
  });

  test('quem caiu deixa de ser alvo e não é ferido de novo', () => {
    const { mundo, ana, beto } = dupla();
    ana.vida = 0;
    const rato = surgir(mundo, 'rato', -7, 0);
    passar(mundo, 0.1);
    expect(rato.alvo).toBe(beto.id);
  });

  test('a mordida fere só o alvo', () => {
    const { mundo, ana, beto } = dupla();
    surgir(mundo, 'rato', -7, 0);
    const eventos = passar(mundo, 1.2);
    expect(ana.vida).toBeLessThan(100);
    expect(beto.vida).toBe(100);
    expect(eventos.find((e) => e.tipo === 'ferido')).toMatchObject({ jogador: ana.id });
  });

  test('o impacto do espantalho fere todos os que estão no círculo', () => {
    const { mundo, ana, beto } = dupla();
    ana.x = 0;
    beto.x = 0.5;
    surgir(mundo, 'espantalho', 0, 2);
    passar(mundo, 1.2);
    expect(ana.vida).toBeLessThan(100);
    expect(beto.vida).toBeLessThan(100);
  });

  test('o limite de ataques ao mesmo tempo vale para cada jogador', () => {
    const { mundo, ana, beto } = dupla();
    mundo.imortal = true;
    for (let i = 0; i < 12; i++) {
      surgir(mundo, 'rato', ana.x + Math.cos(i) * 1.6, Math.sin(i) * 1.6);
      surgir(mundo, 'rato', beto.x + Math.cos(i) * 1.6, Math.sin(i) * 1.6);
    }
    const maximo = { [ana.id]: 0, [beto.id]: 0 };
    for (let i = 0; i < 120; i++) {
      passar(mundo, 1 / 60);
      for (const { id } of [ana, beto]) {
        const atacando = mundo.inimigos.filter((r) => r.alvo === id && /preparando|atacando/.test(r.estado));
        maximo[id] = Math.max(maximo[id]!, atacando.length);
      }
    }
    expect(maximo).toEqual({ [ana.id]: 4, [beto.id]: 4 });
  });

  test('derrubar a presa devolve Sopro a quem marcou, não a quem derrubou', () => {
    const { mundo, ana, beto } = dupla();
    const rato = surgir(mundo, 'rato', 8, 1.2);
    Object.assign(rato, { marcado: 5, marcadoPor: ana.id, vida: 1 });
    ana.sopro = beto.sopro = 10;
    passar(mundo, 0.2, { [beto.id]: { atacar: true } });
    expect(mundo.inimigos).toHaveLength(0);
    expect(ana.sopro).toBeGreaterThan(38);
    expect(beto.sopro).toBeLessThan(15);
  });

  test('marcar uma presa não apaga a marca do outro', () => {
    const { mundo, ana, beto } = dupla();
    ana.equipamento.elmo = beto.equipamento.elmo = 'cacador';
    const [a, b] = [surgir(mundo, 'espantalho', -8, 9), surgir(mundo, 'espantalho', 8, 9)];
    passar(mundo, 1 / 60, { [ana.id]: { elmo: true, miraX: a.x, miraZ: a.z } });
    passar(mundo, 1 / 60, { [beto.id]: { elmo: true, miraX: b.x, miraZ: b.z } });
    expect([a.marcadoPor, b.marcadoPor]).toEqual([ana.id, beto.id]);
    expect(a.marcado).toBeGreaterThan(7);
    expect(b.marcado).toBeGreaterThan(7);
  });

  test('flecha e chamas de um jogador não ferem o outro', () => {
    const { mundo, ana, beto } = dupla();
    Object.assign(ana, { x: 0, z: 0 });
    Object.assign(beto, { x: 0, z: 3 });
    ana.equipamento = { arma: 'cajado', peito: 'arcanista', elmo: 'arcanista', botas: 'arcanista' };
    passar(mundo, 3, { [ana.id]: { atacar: true, principal: true, suprema: true } });
    expect(beto.vida).toBe(100);
  });

  test('a onda só para quando todos caem, e vencê-la dá poção a quem está de pé', () => {
    const { mundo, ana, beto } = dupla();
    mundo.chegada = { ...mundo.chegada, modo: 'ondas', onda: 1, espera: 0.05 };
    ana.vida = 0;
    ana.pocoes = beto.pocoes = 0;
    passar(mundo, 0.1);
    expect(mundo.chegada.onda).toBe(2);
    expect([ana.pocoes, beto.pocoes]).toEqual([0, 1]);
    beto.vida = 0;
    const antes = mundo.chegada.fila.length;
    passar(mundo, 2);
    expect(mundo.chegada.fila.length).toBe(antes);
  });

  test('os inimigos chegam longe de todos', () => {
    const { mundo, ana, beto } = dupla();
    mundo.chegada = { ...mundo.chegada, modo: 'constante', quantos: 60 };
    mundo.imortal = true;
    const vistos = new Set<number>();
    for (let i = 0; i < 120; i++) {
      passar(mundo, 1 / 60);
      for (const inimigo of mundo.inimigos) {
        if (vistos.has(inimigo.id)) continue;
        vistos.add(inimigo.id);
        for (const { x, z } of [ana, beto]) expect(Math.hypot(inimigo.x - x, inimigo.z - z)).toBeGreaterThan(8);
      }
    }
    expect(vistos.size).toBeGreaterThan(20);
  });

  test('quando alguém sai, os ataques que iam nele param, e o outro não é cercado além do limite', () => {
    const { mundo, ana, beto } = dupla();
    mundo.imortal = true;
    Object.assign(ana, { x: -8, z: 0 });
    Object.assign(beto, { x: 8, z: 0 });
    for (let i = 0; i < 24; i++) surgir(mundo, 'rato', (i % 2 ? 8 : -8) + Math.sin(i) * 2, Math.cos(i) * 2);
    const atacando = () => mundo.inimigos.filter(({ estado }) => estado === 'preparando' || estado === 'atacando');
    for (let i = 0; i < 600 && atacando().filter(({ alvo }) => alvo === beto.id).length < 3; i++) passar(mundo, 1 / 60);
    expect(atacando().filter(({ alvo }) => alvo === beto.id).length).toBeGreaterThanOrEqual(3);
    sair(mundo, beto.id);
    for (let i = 0; i < 60; i++) {
      passar(mundo, 1 / 60);
      expect(atacando().length).toBeLessThanOrEqual(4);
    }
  });

  test('um mundo sem ninguém não quebra', () => {
    const mundo = criarMundo(CAMPO_ABERTO);
    surgir(mundo, 'rato', 0, 0);
    surgir(mundo, 'espantalho', 3, 0);
    surgir(mundo, 'arqueiro', 6, 0);
    mundo.chegada = { ...mundo.chegada, modo: 'constante', quantos: 60 };
    expect(() => passar(mundo, 2)).not.toThrow();
    expect(mundo.inimigos).toHaveLength(3);
  });
});
