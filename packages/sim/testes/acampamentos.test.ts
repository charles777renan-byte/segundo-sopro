import { describe, expect, test } from 'vitest';
import { avancar, criarMundo, entrar, mudarDeMundo, reviver, surgir, type Arena, type FichaDeAcampamento, type FichaDeSala, type Mundo, escolherNaSala, fendaVencida } from '../src/index.ts';
import { ferirInimigo } from '../src/dano.ts';

const CAMPO: Arena = { meiaLargura: 150, meiaProfundidade: 60, obstaculos: [] };
const TRIGAL: FichaDeAcampamento = { nome: 'Cercado', x: 0, z: 0, raio: 6, inimigos: { rato: 10, espantalho: 2 }, elites: 1 };

function regiao(x: number): Mundo {
  const mundo = criarMundo({ ...CAMPO }, 1, { acampamentos: [TRIGAL] });
  entrar(mundo, { x, z: 0 });
  return mundo;
}
function passar(mundo: Mundo, segundos: number): void {
  for (let i = 0; i < segundos * 60; i++) avancar(mundo, {});
}
function limpar(mundo: Mundo): void {
  for (const inimigo of [...mundo.inimigos]) {
    inimigo.modificadores = [];
    ferirInimigo(mundo, 1, inimigo, { dano: 99999 }, 0, 0);
  }
}

describe('acampamentos', () => {
  test('nasce com todos no lugar e um elite', () => {
    const mundo = regiao(40);
    expect(mundo.inimigos).toHaveLength(13);
    expect(mundo.inimigos.filter(({ elite }) => elite)).toHaveLength(1);
    for (const { x, z } of mundo.inimigos) expect(Math.hypot(x, z)).toBeLessThan(TRIGAL.raio + 1);
  });

  test('longe ninguém percebe nem pensa; perto, atacam', () => {
    const mundo = regiao(100);
    passar(mundo, 1);
    expect(mundo.inimigos.every(({ dormindo }) => dormindo)).toBe(true);
    mundo.jogadores[0]!.x = 25;
    passar(mundo, 3);
    expect(mundo.inimigos.every(({ dormindo, estado }) => !dormindo && estado === 'vigiando')).toBe(true);
    mundo.jogadores[0]!.x = 12;
    passar(mundo, 1);
    expect(mundo.inimigos.filter(({ estado }) => estado !== 'vigiando').length).toBeGreaterThan(5);
  });

  test('quem leva um tiro de longe acorda', () => {
    const mundo = regiao(25);
    passar(mundo, 0.5);
    ferirInimigo(mundo, 1, mundo.inimigos[0]!, { dano: 1 }, 0, 0);
    expect(mundo.inimigos[0]!.estado).toBe('perseguindo');
  });

  test('desistem de quem foge, voltam e se curam', () => {
    const mundo = regiao(10);
    mundo.imortal = true;
    passar(mundo, 1);
    const [jogador] = mundo.jogadores;
    for (let x = 10; x < 130; x += 7 / 60) {
      jogador!.x = x;
      avancar(mundo, {});
    }
    jogador!.x = 45;
    passar(mundo, 12);
    for (const { x, z, estado, vida, vidaMaxima } of mundo.inimigos) {
      expect(estado).toBe('vigiando');
      expect(Math.hypot(x, z)).toBeLessThan(TRIGAL.raio + 4);
      expect(vida).toBe(vidaMaxima);
    }
  });

  test('limpo, volta em 4 minutos, mas nunca com alguém por perto', () => {
    const mundo = regiao(10);
    limpar(mundo);
    passar(mundo, 0.2);
    expect(mundo.acampamentos[0]!.limpoEm).toBeGreaterThan(0);
    passar(mundo, 245);
    expect(mundo.inimigos).toHaveLength(0);
    mundo.jogadores[0]!.x = 40;
    passar(mundo, 0.2);
    expect(mundo.inimigos).toHaveLength(13);
  });
});

describe('mudar de lugar', () => {
  test('leva a vida, o Sopro e as recargas para o outro mapa', () => {
    const [de, para] = [regiao(50), criarMundo({ ...CAMPO })];
    Object.assign(de.jogadores[0]!, { vida: 33, pocoes: 1 });
    mudarDeMundo(de, para, 1, 7, 8);
    expect(de.jogadores).toHaveLength(0);
    expect(para.jogadores[0]).toMatchObject({ id: 1, vida: 33, pocoes: 1, x: 7, z: 8, xAnterior: 7 });
    surgir(para, 'rato', 10, 10);
    passar(para, 1);
  });

  test('volta à vida inteiro', () => {
    const mundo = regiao(50);
    Object.assign(mundo.jogadores[0]!, { vida: 0, pocoes: 0 });
    reviver(mundo.jogadores[0]!, 3, 4);
    expect(mundo.jogadores[0]).toMatchObject({ vida: 100, pocoes: 3, x: 3, z: 4 });
  });
});

describe('salas da fenda', () => {
  const sala = (resto: Partial<FichaDeSala>): FichaDeSala => ({
    nome: 'x', tipo: 'luta', x: 0, z: 0, meiaLargura: 10, meiaProfundidade: 10, levas: [{ rato: 3 }, { rato: 2, lobo: 1 }], elites: 1,
    bocas: [{ x: 0, z: 7 }], portas: [0], ...resto,
  });
  function fenda(fichas: FichaDeSala[]): Mundo {
    const porta = { tipo: 'porta' as const, x: 11, z: 0, meiaLargura: 1, meiaProfundidade: 3 };
    const mundo = criarMundo({ meiaLargura: 40, meiaProfundidade: 20, obstaculos: [porta] }, 1, { salas: fichas });
    entrar(mundo, { x: -20 });
    mundo.imortal = true;
    return mundo;
  }

  test('começa quando alguém entra, chama as levas e abre a porta no fim', () => {
    const mundo = fenda([sala({})]);
    passar(mundo, 1);
    expect(mundo.inimigos).toHaveLength(0);
    mundo.jogadores[0]!.x = -5;
    passar(mundo, 0.1);
    expect(mundo.inimigos).toHaveLength(3);
    limpar(mundo);
    passar(mundo, 0.1);
    expect(mundo.inimigos.filter(({ elite }) => elite)).toHaveLength(1);
    expect(mundo.arena.abertos ?? []).toHaveLength(0);
    limpar(mundo);
    passar(mundo, 0.1);
    expect(mundo.salas[0]!.estado).toBe('limpa');
    expect(mundo.arena.abertos).toEqual([0]);
  });

  test('a fonte cura e abre; depois dela o baú não vale', () => {
    const mundo = fenda([sala({ tipo: 'escolha', levas: [{ capitao: 1 }] })]);
    Object.assign(mundo.jogadores[0]!, { x: 0, vida: 10 });
    passar(mundo, 1);
    expect(mundo.inimigos).toHaveLength(0);
    expect(escolherNaSala(mundo, 0, 'fonte')).toBe(true);
    expect(mundo.jogadores[0]!.vida).toBe(100);
    expect(mundo.salas[0]!.estado).toBe('limpa');
    expect(escolherNaSala(mundo, 0, 'bau')).toBe(false);
  });

  test('o baú chama o elite antes de abrir', () => {
    const mundo = fenda([sala({ tipo: 'escolha', levas: [{ capitao: 1 }] })]);
    mundo.jogadores[0]!.x = 0;
    expect(escolherNaSala(mundo, 0, 'bau')).toBe(true);
    passar(mundo, 0.1);
    expect(mundo.inimigos).toHaveLength(1);
    limpar(mundo);
    passar(mundo, 0.1);
    expect(mundo.salas[0]!.estado).toBe('limpa');
  });

  test('vence quando o chefe se rende', () => {
    const mundo = fenda([sala({ tipo: 'chefe', levas: [{ carrasco: 1 }], portas: [] })]);
    mundo.jogadores[0]!.x = -5;
    passar(mundo, 0.1);
    expect(fendaVencida(mundo)).toBe(false);
    limpar(mundo);
    passar(mundo, 0.1);
    expect(fendaVencida(mundo)).toBe(true);
  });
});
