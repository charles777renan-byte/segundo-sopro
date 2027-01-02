import { describe, expect, test } from 'vitest';
import {
  atributosBase, CONJUNTOS, conjuntosIniciais, CONSUMIVEIS, custoDe, entrar, criarMundo, HABILIDADES, surgir, VELOCIDADE_DO_JOGADOR, vestir, vidaMaxima,
  type Atributos, type Conjuntos, type Inimigo,
} from '../src/index.ts';
import { CAMPO_ABERTO, contar, criarPartida, passar, type Partida } from './apoio.ts';

function conjuntos(atributos: Partial<Atributos>, noSegundo: Partial<Atributos> = atributos): Conjuntos {
  const com = (i: 0 | 1 | 2, a: Partial<Atributos>) => ({ equipamento: CONJUNTOS[i], atributos: { ...atributosBase(), chanceDeCritico: 0, ...a } });
  return [com(0, atributos), com(1, noSegundo), com(2, atributos)];
}

function com(atributos: Partial<Atributos>, noSegundo?: Partial<Atributos>): Partida {
  const mundo = criarPartida(CAMPO_ABERTO);
  vestir(mundo, mundo.jogador.id, conjuntos(atributos, noSegundo));
  return mundo;
}

function alvo(mundo: Partida, x: number, z: number): Inimigo {
  const inimigo = surgir(mundo, 'rato', x, z);
  inimigo.vida = 1000;
  inimigo.atordoado = 1000;
  return inimigo;
}
const espadada = (mundo: Partida) => {
  const inimigo = alvo(mundo, 0, 1.5);
  passar(mundo, 0.2, { atacar: true });
  return 1000 - inimigo.vida;
};

describe('atributos das peças', () => {
  test('o dano da arma multiplica o golpe', () => {
    expect(espadada(com({}))).toBe(15);
    expect(espadada(com({ dano: 1.2 }))).toBeCloseTo(18);
  });
  test('a chance e o tamanho do crítico vêm da roupa', () => {
    expect(espadada(com({ chanceDeCritico: 1, danoCritico: 2.5 }))).toBeCloseTo(37.5);
  });
  test('o dano de Brasa só vale para o fogo', () => {
    expect(espadada(com({ danoDeBrasa: 2 }))).toBe(15);
    const mundo = com({ danoDeBrasa: 2 });
    passar(mundo, 0.1, { conjunto: 3 });
    const inimigo = alvo(mundo, 0, 3);
    passar(mundo, 0.45, { atacar: true });
    expect(1000 - inimigo.vida).toBe(22);
  });
  test('a resistência tira parte do dano', () => {
    const mordida = (resistencia: number) => {
      const mundo = com({ resistencia });
      surgir(mundo, 'rato', 0, 1);
      const ferido = passar(mundo, 2).find((e) => e.tipo === 'ferido');
      return ferido?.tipo === 'ferido' ? ferido.dano : 0;
    };
    expect(mordida(0)).toBeGreaterThan(0);
    expect(mordida(0.5)).toBe(mordida(0) / 2);
  });
  test('a recarga menor volta antes', () => {
    const mundo = com({ recarga: 0.5 });
    passar(mundo, 0.02, { peito: true });
    expect(mundo.jogador.usos.muralha.recarga).toBeCloseTo(HABILIDADES.muralha.recarga / 2, 1);
  });
  test('cada inimigo que cai devolve Sopro', () => {
    const mundo = com({ soproPorMorte: 5 });
    mundo.jogador.sopro = 10;
    surgir(mundo, 'rato', 0, 1.5).vida = 1;
    expect(contar(passar(mundo, 0.2, { atacar: true }), 'abate')).toBe(1);
    expect(mundo.jogador.sopro).toBeGreaterThan(15);
  });
  test('a velocidade extra só vale longe da luta', () => {
    const mundo = com({ velocidade: 1.5 });
    passar(mundo, 0.5, { moverX: 1 });
    expect(mundo.jogador.velX).toBeCloseTo(VELOCIDADE_DO_JOGADOR * 1.5);
    mundo.jogador.emCombate = 1;
    passar(mundo, 0.5, { moverX: 1 });
    expect(mundo.jogador.velX).toBeCloseTo(VELOCIDADE_DO_JOGADOR);
  });
  test('a área alcança mais longe', () => {
    const longe = (area: number) => {
      const mundo = com({ area });
      const inimigo = alvo(mundo, 0, -3.4);
      passar(mundo, 1.5, { suprema: true });
      return inimigo.vida < 1000;
    };
    expect([longe(1), longe(1.3)]).toEqual([false, true]);
  });
});

describe('trocar de roupa', () => {
  test('quem entra vestido começa com a vida cheia da roupa', () => {
    const mundo = criarMundo(CAMPO_ABERTO);
    expect(entrar(mundo, { conjuntos: conjuntos({ vidaMaxima: 130 }) }).vida).toBe(130);
  });
  test('trocar de conjunto troca os atributos e guarda a parte da vida que resta', () => {
    const mundo = com({ vidaMaxima: 100 }, { vidaMaxima: 200, dano: 3 });
    mundo.jogador.vida = 50;
    passar(mundo, 0.1, { conjunto: 2 });
    expect(mundo.jogador).toMatchObject({ vida: 100, conjunto: 2, atributos: { dano: 3 }, equipamento: CONJUNTOS[1] });
    passar(mundo, 0.6, { conjunto: 1 });
    expect(mundo.jogador.vida).toBe(50);
  });
  test('vestir no meio da partida vale na hora', () => {
    const mundo = com({});
    vestir(mundo, mundo.jogador.id, conjuntos({ dano: 2 }));
    expect(espadada(mundo)).toBe(30);
  });
  test('vestir não levanta quem caiu', () => {
    const mundo = com({});
    mundo.jogador.vida = 0;
    vestir(mundo, mundo.jogador.id, conjuntos({ vidaMaxima: 200 }));
    expect(mundo.jogador.vida).toBe(0);
  });
});

describe('consumíveis na tecla F', () => {
  const com1 = (consumivel: keyof typeof CONSUMIVEIS) => {
    const mundo = com({});
    Object.assign(mundo.jogador, { consumivel, guardados: 1 });
    return mundo;
  };
  test('gasta o da bolsa uma vez e depois volta à poção do Farol', () => {
    const mundo = com1('pocaoVermelha');
    mundo.jogador.vida = 10;
    expect(contar(passar(mundo, 0.5, { beber: true }), 'consumo')).toBe(1);
    expect(mundo.jogador).toMatchObject({ vida: 70, guardados: 0, pocoes: 3 });
    mundo.jogador.recargaDaPocao = 0;
    passar(mundo, 0.02, { beber: true });
    expect(mundo.jogador.pocoes).toBe(2);
  });
  test('com a vida cheia nenhuma poção é gasta, nem depois de trocar de conjunto e voltar', () => {
    for (let vida = 101; vida <= 160; vida++) {
      const mundo = com({ vidaMaxima: vida });
      mundo.roupas[mundo.jogador.id] = [conjuntos({ vidaMaxima: vida })[0], conjuntosIniciais()[1], conjuntosIniciais()[2]];
      passar(mundo, 0.6, { conjunto: 2 });
      passar(mundo, 0.6, { conjunto: 1 });
      Object.assign(mundo.jogador, { consumivel: 'pocaoVermelha', guardados: 1 });
      expect(contar(passar(mundo, 0.1, { beber: true }), 'consumo'), `vida ${vida}`).toBe(0);
    }
  });
  test.each(['oleoDeBrasa', 'ensopadoDeHalmere', 'paoDeSal'] as const)('%s não é gasto enquanto o anterior ainda faz efeito', (id) => {
    const mundo = com1(id);
    mundo.jogador.guardados = 2;
    passar(mundo, 0.1, { beber: true });
    mundo.jogador.recargaDaPocao = 0;
    passar(mundo, 0.1, { beber: true });
    expect(mundo.jogador.guardados).toBe(1);
  });
  test('a poção de Sopro não é gasta com o Sopro cheio', () => {
    const mundo = com1('pocaoDeSopro');
    expect(contar(passar(mundo, 0.1, { beber: true }), 'consumo')).toBe(0);
    mundo.jogador.sopro = 10;
    passar(mundo, 0.02, { beber: true });
    expect(mundo.jogador.sopro).toBeGreaterThan(69);
  });
  test('o óleo faz a espada deixar queimando', () => {
    const mundo = com1('oleoDeBrasa');
    passar(mundo, 0.1, { beber: true });
    const inimigo = alvo(mundo, 0, 1.5);
    passar(mundo, 0.2, { atacar: true });
    expect(inimigo.queimando).toBeGreaterThan(0);
  });
  test('a bomba de resina prende quem está perto da mira', () => {
    const mundo = com1('bombaDeResina');
    const [perto, longe] = [surgir(mundo, 'espantalho', 0, 6), surgir(mundo, 'espantalho', 15, 6)];
    passar(mundo, 0.02, { beber: true, miraZ: 6 });
    expect(perto.atordoado).toBeGreaterThan(2.9);
    expect(longe.atordoado).toBe(0);
  });
  test('o ensopado aumenta a vida máxima e o pão barateia as habilidades', () => {
    const mundo = com1('ensopadoDeHalmere');
    passar(mundo, 0.1, { beber: true });
    expect(vidaMaxima(mundo.jogador)).toBe(115);
    const outro = com1('paoDeSal');
    passar(outro, 0.1, { beber: true });
    expect(custoDe(outro.jogador, 'danca')).toBe(40);
  });
  test('quando o ensopado acaba, a vida não passa do máximo', () => {
    const mundo = com1('ensopadoDeHalmere');
    passar(mundo, 0.02, { beber: true });
    mundo.jogador.vida = 115;
    mundo.jogador.ensopado = 0.01;
    passar(mundo, 0.1);
    expect(mundo.jogador.vida).toBe(100);
  });
});
