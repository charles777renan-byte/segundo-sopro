import { describe, expect, test } from 'vitest';
import {
  atirar,
  avancar,
  comecarOndas,
  comporOnda,
  criarMundo,
  FICHAS,
  LIMITE_DE_ATIVOS,
  manterInimigos,
  surgir,
  type Mundo,
  type TipoDeInimigo,
} from '../src/index.ts';
import { CAMPO_ABERTO, contar, PARADO, passar } from './apoio.ts';

function imortal(mundo: Mundo): Mundo {
  mundo.imortal = true;
  return mundo;
}

function tiposDe({ inimigos }: Mundo): Set<TipoDeInimigo> {
  return new Set(inimigos.map((i) => i.tipo));
}

describe('bando', () => {
  test('dois inimigos no mesmo lugar se afastam', () => {
    const mundo = criarMundo(CAMPO_ABERTO);
    const [a, b] = [surgir(mundo, 'rato', 10, 10), surgir(mundo, 'rato', 10, 10)];
    passar(mundo, 0.5);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(FICHAS.rato.raio * 1.5);
  });

  test('sessenta ratos em volta do jogador não viram um ponto só', () => {
    const mundo = imortal(criarMundo(CAMPO_ABERTO));
    for (let i = 0; i < 60; i++) surgir(mundo, 'rato', -10 + (i % 10), 8 + Math.floor(i / 10));
    passar(mundo, 5);
    const { inimigos } = mundo;
    let amontoados = 0;
    for (let i = 0; i < inimigos.length; i++) {
      for (let j = i + 1; j < inimigos.length; j++) {
        const distancia = Math.hypot(inimigos[i]!.x - inimigos[j]!.x, inimigos[i]!.z - inimigos[j]!.z);
        if (distancia < FICHAS.rato.raio) amontoados++;
      }
    }
    expect(amontoados).toBeLessThan(6);
  });

  test('só alguns atacam ao mesmo tempo, por maior que seja o bando', () => {
    const mundo = imortal(criarMundo(CAMPO_ABERTO));
    for (let i = 0; i < 60; i++) surgir(mundo, 'rato', Math.cos(i) * 5, Math.sin(i) * 5);
    let maior = 0;
    for (let i = 0; i < 600; i++) {
      avancar(mundo, PARADO);
      const atacando = mundo.inimigos.filter((r) => r.estado === 'preparando' || r.estado === 'atacando').length;
      maior = Math.max(maior, atacando);
    }
    expect(maior).toBe(FICHAS.rato.simultaneos);
  });
});

describe('espantalho oco', () => {
  function preparado(): Mundo {
    const mundo = criarMundo(CAMPO_ABERTO);
    surgir(mundo, 'espantalho', 0, 4);
    for (let i = 0; i < 600 && mundo.inimigos[0]!.estado !== 'preparando'; i++) avancar(mundo, PARADO);
    expect(mundo.inimigos[0]!.estado).toBe('preparando');
    return mundo;
  }

  test('marca o chão bem antes de bater, e a marca não se move', () => {
    const mundo = preparado();
    const { alvoX, alvoZ } = mundo.inimigos[0]!;
    const eventos = passar(mundo, FICHAS.espantalho.preparo - 0.1, { moverX: 0.2 });
    expect(contar(eventos, 'impacto')).toBe(0);
    expect(mundo.inimigos[0]).toMatchObject({ alvoX, alvoZ });
    expect(FICHAS.espantalho.preparo).toBeGreaterThanOrEqual(0.8);
  });

  test('quem fica na marca leva um golpe forte', () => {
    const eventos = passar(preparado(), FICHAS.espantalho.preparo + 0.1);
    expect(eventos).toContainEqual(expect.objectContaining({ tipo: 'ferido', dano: FICHAS.espantalho.dano }));
    expect(FICHAS.espantalho.dano).toBeGreaterThan(FICHAS.rato.dano * 3);
  });

  test('quem sai da marca a tempo não leva nada', () => {
    const eventos = passar(preparado(), FICHAS.espantalho.preparo + 0.1, { moverX: 1 });
    expect(contar(eventos, 'impacto')).toBe(1);
    expect(contar(eventos, 'ferido')).toBe(0);
  });

  test('a espada não interrompe o golpe dele', () => {
    const eventos = passar(imortal(preparado()), FICHAS.espantalho.preparo + 0.1, { atacar: true });
    expect(contar(eventos, 'acerto')).toBeGreaterThan(0);
    expect(contar(eventos, 'impacto')).toBe(1);
  });

  test('anda mais rápido quando o jogador lhe dá as costas', () => {
    const andado = (miraZ: number) => {
      const mundo = criarMundo(CAMPO_ABERTO);
      const espantalho = surgir(mundo, 'espantalho', 0, 15);
      passar(mundo, 2, { miraZ });
      return 15 - espantalho.z;
    };
    expect(andado(-1000)).toBeGreaterThan(andado(1000) * 1.5);
  });
});

describe('desertor arqueiro', () => {
  function comArqueiro(z: number): Mundo {
    const mundo = criarMundo(CAMPO_ABERTO);
    surgir(mundo, 'arqueiro', 0, z);
    return mundo;
  }

  test('atira de longe, e a flecha fere', () => {
    const mundo = comArqueiro(8);
    const eventos = passar(mundo, 3);
    expect(contar(eventos, 'disparo')).toBeGreaterThan(0);
    expect(contar(eventos, 'ferido')).toBeGreaterThan(0);
    expect(mundo.inimigos[0]!.z).toBeGreaterThan(5);
  });

  test('recua quando o jogador chega perto', () => {
    const mundo = comArqueiro(3);
    passar(mundo, 1);
    expect(mundo.inimigos[0]!.z).toBeGreaterThan(4);
  });

  test('avisa antes de atirar', () => {
    const mundo = comArqueiro(8);
    for (let i = 0; i < 600 && mundo.inimigos[0]!.estado !== 'preparando'; i++) avancar(mundo, PARADO);
    expect(contar(passar(mundo, FICHAS.arqueiro.preparo - 0.05), 'disparo')).toBe(0);
    expect(contar(passar(mundo, 0.1), 'disparo')).toBe(1);
  });

  test('andar para o lado desvia da flecha', () => {
    const mundo = comArqueiro(8);
    const eventos = passar(mundo, 2, { moverX: 1 });
    expect(contar(eventos, 'disparo')).toBeGreaterThan(0);
    expect(contar(eventos, 'ferido')).toBe(0);
  });

  test('um muro para a flecha', () => {
    const mundo = criarMundo({
      ...CAMPO_ABERTO,
      obstaculos: [{ tipo: 'parede', x: 0, z: 3.5, meiaLargura: 3, meiaProfundidade: 0.5 }],
    });
    const arqueiro = surgir(mundo, 'arqueiro', 0, 8);
    Object.assign(arqueiro, { olharX: 0, olharZ: -1, atordoado: 1000 });
    atirar(mundo, 'flecha', arqueiro, { velocidade: 13, dano: 5 });
    expect(contar(passar(mundo, 2), 'ferido')).toBe(0);
    expect(mundo.projeteis).toHaveLength(0);
  });
});

describe('ondas', () => {
  function limpar(mundo: Mundo): void {
    mundo.inimigos.length = 0;
    mundo.chegada.fila.length = 0;
  }

  test('a primeira chega sozinha, e a seguinte só depois que ela acaba', () => {
    const mundo = imortal(criarMundo());
    comecarOndas(mundo);
    expect(contar(passar(mundo, 20), 'onda')).toBe(1);
    expect(mundo.chegada.onda).toBe(1);
    limpar(mundo);
    expect(contar(passar(mundo, 6), 'onda')).toBe(1);
    expect(mundo.chegada.onda).toBe(2);
  });

  test('o descanso é inteiro mesmo se o último inimigo cai assim que chega', () => {
    const mundo = imortal(criarMundo());
    comecarOndas(mundo);
    while (mundo.chegada.onda === 0 || mundo.chegada.fila.length > 0) avancar(mundo, PARADO);
    mundo.inimigos.length = 0;
    expect(contar(passar(mundo, 3.5), 'onda')).toBe(0);
    expect(contar(passar(mundo, 1), 'onda')).toBe(1);
  });

  test('cada onda traz mais inimigos que a anterior', () => {
    for (let onda = 1; onda < 12; onda++) {
      expect(comporOnda(onda + 1).length).toBeGreaterThan(comporOnda(onda).length);
    }
  });

  test('da terceira em diante, os três papéis aparecem juntos', () => {
    expect(new Set(comporOnda(1))).toEqual(new Set(['rato']));
    for (const onda of [3, 6, 10]) expect(new Set(comporOnda(onda)).size).toBe(3);
  });

  test('nunca há mais ativos que o limite', () => {
    const mundo = imortal(criarMundo());
    comecarOndas(mundo);
    mundo.chegada.onda = 14;
    let maior = 0;
    for (let i = 0; i < 1800; i++) {
      avancar(mundo, PARADO);
      maior = Math.max(maior, mundo.inimigos.length);
    }
    expect(comporOnda(15).length).toBeGreaterThan(LIMITE_DE_ATIVOS);
    expect(maior).toBe(LIMITE_DE_ATIVOS);
  });

  test('todos os inimigos da onda chegam', () => {
    const mundo = imortal(criarMundo());
    comecarOndas(mundo);
    passar(mundo, 20);
    expect(mundo.inimigos).toHaveLength(comporOnda(1).length);
  });
});

describe('quantidade constante, para testar desempenho', () => {
  test.each([50, 150, 300])('chega a %i inimigos com os três papéis', (quantos) => {
    const mundo = imortal(criarMundo());
    manterInimigos(mundo, quantos);
    passar(mundo, 12);
    expect(mundo.inimigos).toHaveLength(quantos);
    expect(tiposDe(mundo).size).toBe(3);
  });

  test('repõe quem caiu', () => {
    const mundo = imortal(criarMundo());
    manterInimigos(mundo, 20);
    passar(mundo, 3);
    mundo.inimigos.length = 10;
    passar(mundo, 3);
    expect(mundo.inimigos).toHaveLength(20);
  });

  test('sem pedir, ninguém aparece', () => {
    const mundo = criarMundo();
    passar(mundo, 5);
    expect(mundo.inimigos).toHaveLength(0);
  });

  test('chegam pela beirada, longe do jogador', () => {
    for (let semente = 1; semente <= 30; semente++) {
      const mundo = criarMundo(undefined, semente);
      manterInimigos(mundo, 1);
      Object.assign(mundo.jogador, { x: 18, z: -20 });
      while (mundo.inimigos.length === 0) avancar(mundo, PARADO);
      const { x, z } = mundo.inimigos[0]!;
      const { meiaLargura, meiaProfundidade } = mundo.arena;
      expect(Math.min(meiaLargura - Math.abs(x), meiaProfundidade - Math.abs(z))).toBeLessThan(1.2);
      expect(Math.hypot(x - 18, z + 20)).toBeGreaterThan(9);
    }
  });

  test('com o jogador imortal, os golpes contam mas a vida não cai', () => {
    const mundo = imortal(criarMundo(CAMPO_ABERTO));
    surgir(mundo, 'rato', 0, 3);
    expect(contar(passar(mundo, 4), 'ferido')).toBeGreaterThan(0);
    expect(mundo.jogador.vida).toBe(100);
  });
});

describe('poção', () => {
  test('recupera vida e gasta uma dose', () => {
    const mundo = criarMundo(CAMPO_ABERTO);
    mundo.jogador.vida = 30;
    const antes = mundo.jogador.pocoes;
    passar(mundo, 0.1, { beber: true });
    expect(mundo.jogador.vida).toBeGreaterThan(30);
    expect(mundo.jogador.pocoes).toBe(antes - 1);
  });

  test('não passa da vida máxima', () => {
    const mundo = criarMundo(CAMPO_ABERTO);
    mundo.jogador.vida = 95;
    passar(mundo, 0.1, { beber: true });
    expect(mundo.jogador.vida).toBe(100);
  });

  test('com a vida cheia, não é desperdiçada', () => {
    const mundo = criarMundo(CAMPO_ABERTO);
    const antes = mundo.jogador.pocoes;
    passar(mundo, 0.1, { beber: true });
    expect(mundo.jogador.pocoes).toBe(antes);
  });

  test('sem dose, não faz nada', () => {
    const mundo = criarMundo(CAMPO_ABERTO);
    Object.assign(mundo.jogador, { vida: 30, pocoes: 0 });
    passar(mundo, 0.1, { beber: true });
    expect(mundo.jogador.vida).toBe(30);
  });

  test('cada onda vencida devolve uma dose', () => {
    const mundo = imortal(criarMundo());
    comecarOndas(mundo);
    mundo.jogador.pocoes = 0;
    passar(mundo, 20);
    mundo.inimigos.length = 0;
    passar(mundo, 6);
    expect(mundo.jogador.pocoes).toBe(1);
  });
});

test('a mesma semente dá a mesma partida', () => {
  const jogar = (semente: number) => {
    const mundo = imortal(criarMundo(undefined, semente));
    comecarOndas(mundo);
    mundo.chegada.onda = 3;
    passar(mundo, 15, { atacar: true, moverX: 0.2 });
    return mundo;
  };
  const partida = jogar(7);
  expect(partida.inimigos.length).toBeGreaterThan(10);
  expect(jogar(7)).toEqual(partida);
  expect(jogar(8).inimigos).not.toEqual(partida.inimigos);
});
