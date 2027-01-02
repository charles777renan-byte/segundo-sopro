import { describe, expect, test } from 'vitest';
import {
  atributosBase, CONJUNTOS, custoDe, LIMITES, MOMENTOS, QUANDOS, recargaDe, SEM_BUILD, soproMaximo, surgir, vestir, vidaMaxima,
  type Acontece, type Atributos, type Build, type Maos, type Evento, type Gatilho, type Inimigo, type Momento, type Quando, type Regra, type Soma, type TipoDeInimigo,
} from '../src/index.ts';
import { ferirJogador } from '../src/dano.ts';
import { abalar, queimar } from '../src/estados.ts';
import { forcaDe } from '../src/ficha.ts';
import { CAMPO_ABERTO, contar, criarPartida, passar, trocarDeArma, type Partida } from './apoio.ts';

interface Pedido {
  regras?: Regra[];
  somas?: Partial<Record<Soma, number>>;
  hora?: readonly [Soma, number, Quando];
  ao?: readonly [Momento, Acontece, Partial<Gatilho>?];
  atributos?: Partial<Atributos>;
  conjunto?: 1 | 2 | 3;
}
const build = ({ regras = [], somas = {}, hora, ao }: Pedido): Build => ({
  ...SEM_BUILD,
  tronco: {
    regras, somas,
    daHora: hora ? [{ soma: hora[0], valor: hora[1], quando: hora[2] }] : [],
    gatilhos: ao ? [{ id: 'teste', ao: ao[0], acontece: ao[1], ...ao[2] }] : [],
  },
});
function com({ atributos = {}, conjunto = 1, ...pedido }: Pedido): Partida {
  const mundo = criarPartida({ ...CAMPO_ABERTO });
  const vestido = (i: 0 | 1 | 2) => ({ equipamento: CONJUNTOS[i], atributos: { ...atributosBase(), chanceDeCritico: 0, ...atributos } });
  // A arma pedida na mão, e outra na reserva
  const maos: Maos = [vestido((conjunto - 1) as 0 | 1 | 2), vestido(conjunto === 2 ? 0 : 1)];
  vestir(mundo, mundo.jogador.id, maos, build(pedido));
  return Object.assign(mundo, { jogador: Object.assign(mundo.jogador, { vida: vidaMaxima(mundo.jogador), sopro: soproMaximo(mundo.jogador) }) });
}
/** Parado, de frente para o jogador e com muita vida. */
function alvo(mundo: Partida, x = 0, z = 1.5, { tipo = 'rato', vida = 1000 }: { tipo?: TipoDeInimigo; vida?: number } = {}): Inimigo {
  return Object.assign(surgir(mundo, tipo, x, z), { vida, vidaMaxima: vida, atordoado: 1000, olharX: 0, olharZ: -1 });
}
const danos = (eventos: Evento[]) => eventos.flatMap((e) => (e.tipo === 'acerto' && !e.queimadura ? [e.dano] : []));
const golpe = (mundo: Partida) => danos(passar(mundo, 0.15, { atacar: true }))[0] ?? 0;
const ferir = (mundo: Partida, dano: number) => ferirJogador(mundo, mundo.jogador, dano);

describe('os números novos', () => {
  test('dano, crítico, Sopro máximo e cura entram em quem luta', () => {
    const { jogador } = com({ somas: { dano: 0.2, danoCritico: 0.5, soproMaximo: 0.1, cura: 0.3 } });
    expect(jogador.atributos).toMatchObject({ dano: 1.2, danoCritico: 3, soproMaximo: 110, curaRecebida: 1.3 });
  });
  test('cada recarga encurta a sua, e a geral encurta todas', () => {
    const { jogador } = com({ somas: { recarga: -0.1, recargaDoPeito: -0.2, recargaDoElmo: -0.3 } });
    expect([recargaDe(jogador, 'carga'), recargaDe(jogador, 'muralha'), recargaDe(jogador, 'provocar')].map((n) => Math.round(n * 100) / 100)).toEqual([4.5, 7.7, 5.4]);
  });
  test('a velocidade vale na luta, mas tem limite', () => {
    const anda = (velocidade: number) => {
      const mundo = com({ somas: { velocidade } });
      mundo.jogador.emCombate = 99;
      passar(mundo, 0.5, { moverX: 1 });
      return mundo.jogador.velX;
    };
    expect(anda(0.1)).toBeCloseTo(7.7);
    expect(anda(3)).toBeCloseTo(7 * (1 + LIMITES.velocidade));
  });
  test('o Sopro volta mais depressa, e a poção cura mais', () => {
    const mundo = com({ somas: { soproPorSegundo: 5, pocoes: 0.5 } });
    Object.assign(mundo.jogador, { sopro: 0, vida: 10 });
    passar(mundo, 1);
    expect(mundo.jogador.sopro).toBeCloseTo(15);
    passar(mundo, 1 / 60, { beber: true });
    expect(mundo.jogador.vida).toBeCloseTo(10 + 45 * 1.5);
  });
  test('nem a maior defesa segura tudo', () => {
    const mundo = com({ somas: { defesa: 2 } });
    ferir(mundo, 40);
    expect(mundo.jogador.vida).toBeCloseTo(90);
  });
});

describe('os números de certa hora', () => {
  /** Como deixar cada hora verdadeira. Todas começam falsas. */
  const preparar: Partial<Record<Quando, (mundo: Partida, inimigo: Inimigo) => void>> = {
    parado: () => {},
    vidaBaixa: ({ jogador }) => void (jogador.vida = 30),
    vidaCheia: ({ jogador }) => void (jogador.vida = 100),
    semDano: ({ jogador }) => void (jogador.semDano = 4),
    soproCheio: ({ jogador }) => void (jogador.sopro = 90),
    soproBaixo: ({ jogador }) => void (jogador.sopro = 10),
    depoisDasBotas: ({ jogador }) => void (jogador.aposBotas = 2),
    depoisDaSuprema: ({ jogador }) => void (jogador.aposSuprema = 2),
    cercado: (mundo) => [1, 2, 3].forEach((n) => alvo(mundo, n - 2, -2)),
    sozinho: (mundo, inimigo) => void (mundo.inimigos = [inimigo]),
    alvoQueimando: (_, i) => void Object.assign(i, { queimando: 3, proximaQueimadura: 3 }),
    alvoAbalado: (_, i) => void (i.abalado = 3),
    alvoPreso: (_, i) => void (i.preso = 3),
    alvoCheio: (_, i) => void (i.vida = i.vidaMaxima),
    alvoFraco: (_, i) => void (i.vida = i.vidaMaxima * 0.3),
    alvoForte: (_, i) => void (i.elite = true),
    pelasCostas: (_, i) => void (i.olharZ = 1),
  };
  const bater = (quando: Quando, pronto: boolean) => {
    const mundo = com({ hora: ['dano', 1, quando] });
    const inimigo = alvo(mundo);
    alvo(mundo, 5, 0);
    Object.assign(mundo.jogador, { vida: 60, sopro: 50, semDano: 0 });
    inimigo.vida = 900;
    if (pronto) preparar[quando]!(mundo, inimigo);
    return golpe(mundo);
  };
  test.each(Object.keys(preparar) as Quando[])('%s', (quando) => {
    if (quando !== 'parado') expect(bater(quando, false)).toBe(15);
    expect(bater(quando, true)).toBe(30);
  });
  test('correndo, e de longe', () => {
    const mundo = com({ hora: ['dano', 1, 'correndo'] });
    alvo(mundo);
    expect(golpe(mundo)).toBe(15);
    expect(danos(passar(mundo, 0.5, { atacar: true, moverX: 0.01, moverZ: 0.2 }))[0]).toBe(30);
    const arqueiro = com({ hora: ['dano', 1, 'alvoLonge'], conjunto: 2 });
    alvo(arqueiro, 0, 9);
    expect(danos(passar(arqueiro, 1, { atacar: true }))[0]).toBe(20);
  });
  test('todas as horas têm um teste', () => {
    expect([...Object.keys(preparar), 'correndo', 'alvoLonge'].sort()).toEqual([...QUANDOS].sort());
  });
  test('a hora também muda o custo e a defesa', () => {
    const { jogador } = com({ hora: ['custoDaPrincipal', -0.5, 'soproBaixo'] });
    expect(custoDe(jogador, 'corteQueAvanca')).toBe(20);
    jogador.sopro = 10;
    expect([custoDe(jogador, 'corteQueAvanca'), custoDe(jogador, 'danca')]).toEqual([10, 50]);
    const mundo = com({ hora: ['defesa', 0.5, 'vidaCheia'] });
    ferir(mundo, 20);
    ferir(mundo, 20);
    // A couraça do Guardião segura mais 5% do segundo golpe
    expect(mundo.jogador.vida).toBe(71);
  });
});

describe('ao fazer isto, acontece aquilo', () => {
  const CURA: Acontece = { cura: 10 };
  /** Faz cada momento acontecer uma vez. */
  const fazer: Record<(typeof MOMENTOS)[number], (mundo: Partida) => void> = {
    derrubar: (mundo) => void (alvo(mundo, 0, 1.5, { vida: 1 }), golpe(mundo)),
    derrubarQueimando: (mundo) => void (Object.assign(alvo(mundo, 0, 1.5, { vida: 1 }), { queimando: 3, proximaQueimadura: 3 }), golpe(mundo)),
    acertar: (mundo) => void (alvo(mundo), alvo(mundo, 0.6), golpe(mundo)),
    critico: (mundo) => void (Object.assign(mundo.jogador.atributos, { chanceDeCritico: 1 }), alvo(mundo), golpe(mundo)),
    abalar: (mundo) => abalar(mundo, mundo.jogador.id, alvo(mundo), forcaDe(mundo.jogador, 'corteQueAvanca')),
    levarDano: (mundo) => ferir(mundo, 1),
    botas: (mundo) => void passar(mundo, 1 / 60, { botas: true }),
    peito: (mundo) => void passar(mundo, 1 / 60, { peito: true }),
    elmo: (mundo) => void passar(mundo, 1 / 60, { elmo: true }),
    principal: (mundo) => void passar(mundo, 1 / 60, { principal: true }),
    suprema: (mundo) => void passar(mundo, 1 / 60, { suprema: true }),
    beber: (mundo) => void (Object.assign(mundo.jogador, { vida: 1 }), passar(mundo, 1 / 60, { beber: true })),
  };
  test.each(MOMENTOS)('%s', (momento) => {
    const mundo = com({ ao: [momento, { soma: 'dano', valor: 1, tempo: 5 }] });
    expect(mundo.jogador.gatilhos[0]).toBeUndefined();
    fazer[momento](mundo);
    expect(mundo.jogador.gatilhos[0]).toMatchObject({ vezes: 1 });
  });
  test('uma espadada em vários conta um acerto só', () => {
    const mundo = com({ ao: ['acertar', CURA, { cada: 2 }] });
    mundo.jogador.vida = 50;
    fazer.acertar(mundo);
    expect(mundo.jogador.vida).toBe(50);
    passar(mundo, 0.5, { atacar: true });
    expect(mundo.jogador.vida).toBe(60);
  });
  test('a espera segura o próximo', () => {
    const mundo = com({ ao: ['levarDano', { sopro: 10 }, { espera: 3 }] });
    mundo.jogador.sopro = 0;
    ferir(mundo, 1);
    ferir(mundo, 1);
    expect(mundo.jogador.sopro).toBe(10);
    passar(mundo, 3.1);
    const antes = mundo.jogador.sopro;
    ferir(mundo, 1);
    expect(mundo.jogador.sopro - antes).toBeCloseTo(10);
  });
  test('o número maior soma até o limite, e acaba', () => {
    const mundo = com({ ao: ['acertar', { soma: 'danoDoBasico', valor: 0.1, tempo: 2, ate: 3 }] });
    alvo(mundo, 0, 1.5, { tipo: 'espantalho' });
    const todos = danos(passar(mundo, 2.5, { atacar: true }));
    expect(todos.slice(0, 5).map((n) => Math.round(n * 10) / 10)).toEqual([15, 16.5, 18, 19.5, 19.5]);
    passar(mundo, 2.5);
    expect(golpe(mundo)).toBe(15);
  });
  test('a explosão fere em volta, e quem cai por ela não solta outra', () => {
    const mundo = com({ ao: ['derrubar', { explode: 1, raio: 2 }] });
    alvo(mundo, 0, 1.5, { vida: 1 });
    alvo(mundo, 0, 3, { vida: 10 });
    const longe = alvo(mundo, 0, 4.8);
    passar(mundo, 0.3, { atacar: true });
    expect(mundo.inimigos).toEqual([longe]);
    expect(longe.vida).toBe(1000);
  });
  test('o estado se espalha em volta de você', () => {
    const mundo = com({ ao: ['peito', { estado: 'abalado', raio: 3 }] });
    const [perto, longe] = [alvo(mundo, 0, 2), alvo(mundo, 0, 8)];
    const eventos = passar(mundo, 0.1, { peito: true });
    expect([perto.abalado > 0, longe.abalado]).toEqual([true, 0]);
    expect(eventos.some((e) => e.tipo === 'reacao' && e.qual === 'abalo')).toBe(true);
  });
  test('cortar recarga: uma horda não zera tudo de uma vez', () => {
    const mundo = com({ ao: ['critico', { recarga: 'botas', menos: 1 }], atributos: { chanceDeCritico: 1 } });
    for (let i = 0; i < 8; i++) alvo(mundo, (i - 4) * 0.2);
    passar(mundo, 1);
    passar(mundo, 1 / 60, { botas: true });
    passar(mundo, 0.5);
    Object.assign(mundo.jogador, { x: 0, z: 0 });
    const antes = mundo.jogador.usos.carga.recarga;
    passar(mundo, 0.15, { atacar: true });
    expect(antes - mundo.jogador.usos.carga.recarga).toBeLessThan(1.3);
  });
  test('trocar de arma guarda a conta do que vale com todas', () => {
    const mundo = com({ ao: ['botas', { soma: 'dano', valor: 1, tempo: 9 }] });
    passar(mundo, 1, { botas: true });
    trocarDeArma(mundo);
    expect(mundo.jogador.mao).toBe(2);
    expect(mundo.jogador.gatilhos[0]?.vezes).toBe(1);
    vestir(mundo, mundo.jogador.id, mundo.roupas[mundo.jogador.id]!, SEM_BUILD);
    expect(mundo.jogador.gatilhos).toEqual({});
  });
});

describe('os Juramentos das correntes', () => {
  test('Fogo de palha: o mesmo dano em um terço do tempo, e não passa a ninguém', () => {
    const queimado = (regras: Regra[]) => {
      const mundo = com({ regras });
      const inimigo = alvo(mundo);
      queimar(mundo, mundo.jogador.id, inimigo, forcaDe(mundo.jogador, 'corteQueAvanca'));
      const em1 = (passar(mundo, 1.05), 1000 - inimigo.vida);
      return [em1, (passar(mundo, 3), 1000 - inimigo.vida)];
    };
    expect(queimado([])).toEqual([6, 18]);
    expect(queimado(['fogoDePalha'])).toEqual([18, 18]);
    const mundo = com({ regras: ['fogoDePalha', 'fagulha'] });
    const primeiro = alvo(mundo, 0, 1.5, { vida: 2 });
    const outro = alvo(mundo, 0, 3.5);
    queimar(mundo, mundo.jogador.id, primeiro, forcaDe(mundo.jogador, 'corteQueAvanca'));
    abalar(mundo, mundo.jogador.id, primeiro, forcaDe(mundo.jogador, 'corteQueAvanca'));
    passar(mundo, 1);
    expect(mundo.inimigos).toEqual([outro]);
    expect(outro.queimando).toBe(0);
  });
  test('Mar sem fundo: o dobro, e não volta sozinho', () => {
    const mundo = com({ regras: ['marSemFundo'], somas: { soproPorSegundo: 1 } });
    expect(soproMaximo(mundo.jogador)).toBe(200);
    mundo.jogador.sopro = 0;
    passar(mundo, 2);
    expect(mundo.jogador.sopro).toBeCloseTo(2);
  });
  test('Água salgada: a vida paga o que falta, mas nunca a última gota', () => {
    const mundo = com({ regras: ['aguaSalgada'] });
    mundo.jogador.sopro = 0;
    passar(mundo, 1);
    expect(mundo.jogador.sopro).toBeCloseTo(5);
    mundo.jogador.sopro = 0;
    expect(contar(passar(mundo, 1 / 60, { principal: true }), 'habilidade')).toBe(1);
    expect(mundo.jogador.vida).toBeCloseTo(80, 0);
    Object.assign(mundo.jogador, { vida: 15, sopro: 0 });
    passar(mundo, 5);
    mundo.jogador.sopro = 0;
    expect(contar(passar(mundo, 0.1, { principal: true }), 'habilidade')).toBe(0);
  });
  test('Luz emprestada: a cura que sobra vira escudo até 40, e não há críticos', () => {
    const mundo = com({ regras: ['luzEmprestada'], atributos: { chanceDeCritico: 1 } });
    mundo.jogador.vida = 90;
    passar(mundo, 1 / 60, { beber: true });
    expect([mundo.jogador.vida, mundo.jogador.barreira]).toEqual([100, 35]);
    passar(mundo, 1);
    passar(mundo, 1 / 60, { beber: true });
    expect(mundo.jogador.barreira).toBe(40);
    alvo(mundo);
    expect(golpe(mundo)).toBe(15);
  });
  test('Ainda não: salva uma vez a cada 60 segundos', () => {
    const mundo = com({ regras: ['aindaNao'] });
    expect(vidaMaxima(mundo.jogador)).toBe(80);
    ferir(mundo, 500);
    expect(mundo.jogador.vida).toBe(1);
    ferir(mundo, 500);
    expect(mundo.jogador.vida).toBe(1);
    passar(mundo, 1);
    ferir(mundo, 500);
    expect(mundo.jogador.vida).toBe(0);
  });
  test('Um só nome: mais de um por perto, menos dano', () => {
    const mundo = com({ regras: ['umSoNome'] });
    alvo(mundo);
    expect(golpe(mundo)).toBe(15);
    alvo(mundo, 4, 0);
    passar(mundo, 0.5);
    expect(golpe(mundo)).toBeCloseTo(12.75);
  });
  test('Sem rosto: o primeiro golpe causa o triplo, em todos que ele pega', () => {
    const mundo = com({ regras: ['semRosto'], atributos: { chanceDeCritico: 1 } });
    alvo(mundo, 0, 1.5, { tipo: 'espantalho' });
    alvo(mundo, 0.6, 1.5, { tipo: 'espantalho' });
    passar(mundo, 3.1);
    expect(danos(passar(mundo, 0.15, { atacar: true }))).toEqual([90, 90]);
    passar(mundo, 0.5);
    expect(danos(passar(mundo, 0.15, { atacar: true }))).toEqual([30, 30]);
    ferir(mundo, 1);
    passar(mundo, 0.3);
    expect(danos(passar(mundo, 0.15, { atacar: true }))).toEqual([15, 15]);
  });
});
