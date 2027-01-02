import { describe, expect, test } from 'vitest';
import {
  ALCANCE_DA_FAGULHA, atributosBase, CONJUNTOS, ENTALHES, HABILIDADES, LIMITES, manterInimigos, REGRAS, SEM_BUILD, SOMAS, surgir, TIPOS_DA_HABILIDADE, vestir, vidaMaxima,
  custoDe, recargaDe,
  type Atributos, type Build, type Maos, type Evento, type IdDeEntalhe, type IdDeHabilidade, type Inimigo, type Regra, type Soma, type TipoDeInimigo,
} from '../src/index.ts';
import { ferirJogador } from '../src/dano.ts';
import { abalar, prender, queimar } from '../src/estados.ts';
import { forcaDe } from '../src/ficha.ts';
import { CAMPO_ABERTO, contar, criarPartida, passar, trocarDeArma, type Partida } from './apoio.ts';

interface Pedido {
  regras?: Regra[];
  somas?: Partial<Record<Soma, number>>;
  entalhes?: Partial<Record<IdDeHabilidade, IdDeEntalhe[]>>;
  atributos?: Partial<Atributos>;
  conjunto?: 1 | 2 | 3;
}

const build = ({ regras = [], somas = {}, entalhes = {} }: Pedido): Build => ({ ...SEM_BUILD, tronco: { regras, somas }, entalhes });

function com({ atributos = {}, conjunto = 1, ...pedido }: Pedido, mundo = criarPartida({ ...CAMPO_ABERTO })): Partida {
  const vestido = (i: 0 | 1 | 2) => ({ equipamento: CONJUNTOS[i], atributos: { ...atributosBase(), chanceDeCritico: 0, ...atributos } });
  // A arma pedida na mão, e outra na reserva
  const maos: Maos = [vestido((conjunto - 1) as 0 | 1 | 2), vestido(conjunto === 2 ? 0 : 1)];
  vestir(mundo, mundo.jogador.id, maos, build(pedido));
  return mundo;
}

/** Parado, com muita vida: só serve para apanhar. */
function alvo(mundo: Partida, x: number, z: number, tipo: TipoDeInimigo = 'rato', vida = 1000): Inimigo {
  return Object.assign(surgir(mundo, tipo, x, z), { vida, vidaMaxima: vida, atordoado: 1000 });
}
const perdeu = (inimigo: Inimigo) => 1000 - inimigo.vida;
/** O dano de um golpe só, sem contar o fogo. */
const danos = (eventos: Evento[]) => eventos.flatMap((e) => (e.tipo === 'acerto' && !e.queimadura ? [e.dano] : []));
const reacoes = (eventos: Evento[], qual: string) => eventos.filter((e) => e.tipo === 'reacao' && e.qual === qual).length;
const corte = (mundo: Partida) => passar(mundo, 0.2, { principal: true });

describe('a ficha', () => {
  test('o galho só vale com a arma dele na mão', () => {
    const mundo = com({});
    const galhos = { arco: { somas: { danoDoBasico: 1 }, regras: [] } };
    vestir(mundo, mundo.jogador.id, mundo.roupas[mundo.jogador.id]!, { ...SEM_BUILD, galhos });
    expect(mundo.jogador.ficha.somas.danoDoBasico).toBe(0);
    trocarDeArma(mundo);
    expect(mundo.jogador.ficha.somas.danoDoBasico).toBe(1);
  });
  test('vida e defesa entram nos atributos, e a parte da vida que resta é a mesma', () => {
    const mundo = com({});
    mundo.jogador.vida = 50;
    com({ somas: { vida: 0.1, defesa: 0.05 } }, mundo);
    expect(vidaMaxima(mundo.jogador)).toBe(110);
    expect(mundo.jogador.vida).toBeCloseTo(55);
    expect(mundo.jogador.atributos.resistencia).toBeCloseTo(0.05);
  });
  test('a recarga nunca fica abaixo da metade', () => {
    const { jogador } = com({ somas: { recargaDasBotas: -0.9 }, entalhes: { carga: ['apressar'] }, atributos: { recarga: 0.7 } });
    expect(recargaDe(jogador, 'carga')).toBe(HABILIDADES.carga.recarga * LIMITES.recarga);
  });
  test('o crítico da árvore para em 60%, mas o das peças pode passar', () => {
    const chance = (pedido: Pedido) => {
      const mundo = com(pedido);
      const inimigo = alvo(mundo, 0, 1.5);
      inimigo.vida = 1e9;
      const golpes = passar(mundo, 120, { atacar: true }).filter((e) => e.tipo === 'acerto');
      return golpes.filter((e) => e.tipo === 'acerto' && e.critico).length / golpes.length;
    };
    const comArvore = chance({ somas: { critico: 0.9 } });
    expect(comArvore).toBeGreaterThan(0.85);
    const comTudo = chance({ somas: { criticoDoBasico: 0.9 } });
    expect(comTudo).toBeGreaterThan(0.45);
    expect(comTudo).toBeLessThan(0.75);
  });
});

describe('estados', () => {
  const pronto = () => {
    const mundo = com({});
    return { mundo, id: mundo.jogador.id, forca: forcaDe(mundo.jogador, 'corteQueAvanca') };
  };
  test('Abalado dobra o empurrão', () => {
    const longe = (abalado: number) => {
      const mundo = com({});
      const inimigo = alvo(mundo, 0, 1.5);
      inimigo.abalado = abalado;
      passar(mundo, 0.3, { atacar: true });
      return inimigo.z - 1.5;
    };
    expect(longe(3) / longe(0)).toBeCloseTo(2, 1);
  });
  test('Preso não anda, ainda ataca, e fica um tempo livre depois', () => {
    const { mundo, id, forca } = pronto();
    const rato = surgir(mundo, 'rato', 0, 6);
    prender(mundo, id, rato, forca);
    passar(mundo, 0.5);
    expect(rato.z).toBe(6);
    passar(mundo, 0.2);
    expect(rato.preso).toBe(0);
    prender(mundo, id, rato, forca);
    expect(rato.preso).toBe(0);
    passar(mundo, 0.3);
    expect(rato.z).toBeLessThan(6);
    const perto = surgir(mundo, 'rato', 0.9, 0);
    prender(mundo, id, perto, forca, { tempo: 5 });
    expect(contar(passar(mundo, 2), 'ferido')).toBeGreaterThan(0);
  });
  test('chefe não fica preso: anda mais devagar', () => {
    const { mundo, id, forca } = pronto();
    const chefe = surgir(mundo, 'carrasco', 0, 9);
    prender(mundo, id, chefe, forca);
    expect([chefe.preso, chefe.lento > 0]).toEqual([0, true]);
  });
  test('Queimando com Abalado: o fogo salta para quem está perto, e não segue saltando', () => {
    const { mundo, id, forca } = pronto();
    const [a, b, c] = [alvo(mundo, 0, 8), alvo(mundo, 2.5, 8), alvo(mundo, 5, 8)];
    for (const inimigo of [a, b, c]) abalar(mundo, id, inimigo, forca);
    queimar(mundo, id, a, forca);
    const eventos = passar(mundo, 0.1);
    expect([a.queimando > 0, b.queimando > 0, c.queimando > 0]).toEqual([true, true, false]);
    expect(reacoes(eventos, 'salto')).toBe(1);
  });
  test('Queimando com Preso: explode uma vez, e solta', () => {
    const { mundo, id, forca } = pronto();
    const [a, b] = [alvo(mundo, 0, 8), alvo(mundo, 1.5, 8)];
    prender(mundo, id, a, forca);
    queimar(mundo, id, a, forca);
    const eventos = passar(mundo, 0.1);
    expect([reacoes(eventos, 'estouro'), a.preso, perdeu(b)]).toEqual([1, 0, 10]);
    queimar(mundo, id, a, forca);
    expect(reacoes(passar(mundo, 0.1), 'estouro')).toBe(0);
  });
  test('Abalado com Preso: bater na parede atordoa', () => {
    const mundo = com({ entalhes: { corteQueAvanca: ['abalar'] }, regras: ['laco'] });
    mundo.arena.obstaculos = [{ tipo: 'cerca', x: 0, z: 4.5, meiaLargura: 5, meiaProfundidade: 0.5 }];
    const rato = alvo(mundo, 0, 3);
    rato.atordoado = 0;
    const eventos = passar(mundo, 0.35, { principal: true });
    expect(reacoes(eventos, 'parede')).toBe(1);
    expect(rato.atordoado).toBeGreaterThan(0.5);
  });
  test('o fogo mais forte vale, e guarda a força de quem o acendeu', () => {
    const { mundo, id, forca } = pronto();
    const inimigo = alvo(mundo, 0, 8);
    queimar(mundo, id, inimigo, { ...forca, atributos: { ...atributosBase(), dano: 2 } });
    queimar(mundo, id, inimigo, forca);
    com({ atributos: { dano: 10 } }, mundo);
    passar(mundo, 0.55);
    expect(perdeu(inimigo)).toBe(6);
  });
  test('dado duas vezes pela mesma habilidade, o estado dura 50% mais', () => {
    const tempo = (regras: Regra[]) => {
      const mundo = com({ regras, conjunto: 3 });
      const inimigo = alvo(mundo, 0, 4);
      while (inimigo.queimando === 0) passar(mundo, 1 / 60, { principal: true });
      return inimigo.queimando;
    };
    expect(tempo(['faisca'])).toBeCloseTo(tempo([]) * 1.5, 1);
  });
});

describe('Brasa', () => {
  test('Faísca: o corte deixa Queimando', () => {
    const mundo = com({ regras: ['faisca'] });
    const inimigo = alvo(mundo, 0, 2);
    corte(mundo);
    expect(inimigo.queimando).toBeGreaterThan(0);
  });
  test('Fagulha: quem morre queimando passa o fogo ao mais perto, uma vez só', () => {
    const mundo = com({ regras: ['fagulha'] });
    const forca = forcaDe(mundo.jogador, 'corteQueAvanca');
    const [a, b, c] = [alvo(mundo, 0, 8), alvo(mundo, 2, 8), alvo(mundo, 2 + ALCANCE_DA_FAGULHA - 1, 8)];
    queimar(mundo, mundo.jogador.id, a, forca);
    a.vida = 1;
    passar(mundo, 0.6);
    expect([mundo.inimigos.includes(a), b.queimando > 0, c.queimando > 0]).toEqual([false, true, false]);
    b.vida = 1;
    passar(mundo, 0.6);
    expect([mundo.inimigos.includes(b), c.queimando > 0]).toEqual([false, false]);
  });
  test('Cinza quente devolve Sopro, até 5 por segundo', () => {
    const mundo = com({ regras: ['cinzaQuente'] });
    passar(mundo, 1);
    mundo.jogador.sopro = 0;
    const forca = forcaDe(mundo.jogador, 'corteQueAvanca');
    for (let i = 0; i < 20; i++) queimar(mundo, mundo.jogador.id, alvo(mundo, i - 10, 8, 'rato', 1), forca);
    passar(mundo, 0.55);
    expect(mundo.abatidos).toBe(20);
    expect(mundo.jogador.sopro).toBeLessThan(5.5 + 5.1 + 0.1);
    expect(mundo.jogador.sopro).toBeGreaterThan(10);
  });
  test('Pira dobra o fogo e enfraquece o golpe direto', () => {
    const mundo = com({ regras: ['pira', 'faisca'] });
    const inimigo = alvo(mundo, 0, 2);
    expect(danos(corte(mundo))).toEqual([21]);
    passar(mundo, 0.5);
    expect(perdeu(inimigo)).toBeCloseTo(21 + 6);
  });
  test('Corpo em brasa queima em volta, sem a Pira, e a poção cura metade', () => {
    const mundo = com({ regras: ['corpoEmBrasa', 'pira'] });
    const [perto, longe] = [alvo(mundo, 0, 2), alvo(mundo, 0, 5)];
    passar(mundo, 1.1);
    expect([perto.fogo, perdeu(longe)]).toEqual([3, 0]);
    expect(perdeu(perto)).toBeGreaterThan(0);
    mundo.jogador.vida = 10;
    passar(mundo, 1 / 60, { beber: true });
    expect(mundo.jogador.vida).toBeCloseTo(32.5);
  });
  test('Fornalha e Calor de perto', () => {
    const mundo = com({ somas: { area: 0.15, danoDePerto: 0.12 } });
    const inimigo = alvo(mundo, 0, 2);
    const eventos = corte(mundo);
    expect(eventos.find((e) => e.tipo === 'golpe')).toMatchObject({ alcance: 2.7 * 1.15 });
    expect(perdeu(inimigo)).toBeCloseTo(33.6);
  });
});

describe('Vendaval', () => {
  test('Rajada e Golpe de ar deixam Abalado', () => {
    const mundo = com({ regras: ['rajada'] });
    const inimigo = alvo(mundo, 0, 2);
    corte(mundo);
    expect(inimigo.abalado).toBeGreaterThan(0);
    const outro = com({ regras: ['golpeDeAr'], atributos: { chanceDeCritico: 1 } });
    const alvejado = alvo(outro, 0, 1.5);
    passar(outro, 0.2, { atacar: true });
    expect(alvejado.abalado).toBeGreaterThan(0);
  });
  test('Pé leve: depois das botas, anda mais rápido', () => {
    const mundo = com({ regras: ['peLeve'], conjunto: 2 });
    passar(mundo, 0.02, { botas: true, moverX: 1 });
    passar(mundo, 1, { moverX: 1 });
    expect(mundo.jogador.velX).toBeCloseTo(7 * 1.2);
    passar(mundo, 1.5, { moverX: -1 });
    expect(mundo.jogador.velX).toBeCloseTo(-7);
  });
  test('Sem parar: correr aumenta, parar diminui', () => {
    const golpe = (moverX: number) => {
      const mundo = com({ regras: ['semParar'] });
      passar(mundo, 2.1, { moverX });
      const { x, z } = mundo.jogador;
      alvo(mundo, x + 0.5, z + 1.5);
      return danos(passar(mundo, 0.15, { atacar: true, moverX }))[0];
    };
    expect(golpe(1)).toBeCloseTo(18);
    expect(golpe(0)).toBeCloseTo(10.5);
  });
  test('Tudo ou nada: triplo no crítico, e menos no resto', () => {
    const golpe = (chanceDeCritico: number) => {
      const mundo = com({ regras: ['tudoOuNada'], atributos: { chanceDeCritico } });
      alvo(mundo, 0, 1.5);
      return danos(passar(mundo, 0.15, { atacar: true }))[0];
    };
    expect([golpe(1), golpe(0)]).toEqual([45, 11.25]);
  });
  test('os projéteis vão mais longe e mais rápido', () => {
    const voo = (somas: Pedido['somas']) => {
      const mundo = com({ conjunto: 3, ...(somas && { somas }) });
      passar(mundo, 0.16, { atacar: true });
      const { velZ } = mundo.projeteis[0]!;
      let z = 0;
      while (mundo.projeteis.length > 0) {
        z = mundo.projeteis[0]!.z;
        passar(mundo, 1 / 60);
      }
      return { velZ, z };
    };
    const [comum, vento] = [voo({}), voo({ velocidadeDosProjeteis: 0.2, alcanceDosProjeteis: 0.2 })];
    expect(vento.velZ / comum.velZ).toBeCloseTo(1.2);
    expect(vento.z / comum.z).toBeCloseTo(1.2, 1);
  });
});

describe('Raiz', () => {
  test('Laço prende só o primeiro de cada uso', () => {
    const mundo = com({ regras: ['laco'] });
    const todos = [alvo(mundo, 0, 2), alvo(mundo, 1, 2), alvo(mundo, -1, 2)];
    corte(mundo);
    expect(todos.filter(({ preso }) => preso > 0)).toHaveLength(1);
  });
  test('Seiva cura depois de três segundos sem dano', () => {
    const mundo = com({ regras: ['seiva'] });
    mundo.jogador.vida = 50;
    passar(mundo, 2.9);
    expect(mundo.jogador.vida).toBe(50);
    passar(mundo, 1.1);
    expect(mundo.jogador.vida).toBeCloseTo(52, 0);
  });
  test('Meu chão, Plantado e Casca grossa tiram dano', () => {
    const sofre = (pedido: Pedido, comAviso = false) => {
      const mundo = com(pedido);
      passar(mundo, 1.1);
      ferirJogador(mundo, mundo.jogador, 20, undefined, comAviso);
      return 100 - mundo.jogador.vida;
    };
    expect(sofre({ regras: ['meuChao'] })).toBeCloseTo(18);
    expect(sofre({ regras: ['plantado'] })).toBeCloseTo(17);
    expect([sofre({ somas: { defesaDeAvisos: 0.15 } }), sofre({ somas: { defesaDeAvisos: 0.15 } }, true)]).toEqual([20, 17]);
  });
  test('Plantado: as botas não movem, e prendem em volta', () => {
    for (const conjunto of [1, 2, 3] as const) {
      const mundo = com({ regras: ['plantado'], conjunto });
      const [perto, longe] = [alvo(mundo, 3, 0), alvo(mundo, 5, 0)];
      const eventos = passar(mundo, 0.3, { botas: true });
      expect([mundo.jogador.x, mundo.jogador.z]).toEqual([0, 0]);
      expect([perto.preso > 1, longe.preso, reacoes(eventos, 'raizes') > 0]).toEqual([true, 0, true]);
    }
  });
  test('Última seiva: cada queda cura, até 5 por segundo, e a poção não sai', () => {
    const mundo = com({ regras: ['ultimaSeiva'] });
    passar(mundo, 1.1);
    mundo.jogador.vida = 20;
    for (let i = 0; i < 12; i++) alvo(mundo, (i - 6) * 0.2, 1.5, 'rato', 1);
    passar(mundo, 0.15, { atacar: true });
    // Os cinco da seiva, e mais cinco do elmo do Guardião, que cura a cada oito quedas
    expect(mundo.jogador.vida).toBeGreaterThan(29.9);
    expect(mundo.jogador.vida).toBeLessThan(31);
    const antes = mundo.jogador.vida;
    passar(mundo, 0.1, { beber: true });
    expect([mundo.jogador.vida, mundo.jogador.pocoes]).toEqual([antes, 3]);
  });
});

describe('galho da espada', () => {
  test('Volta inteira: o terceiro golpe acerta atrás', () => {
    const mundo = com({ regras: ['voltaInteira'] });
    const atras = alvo(mundo, 0, -1.5);
    passar(mundo, 0.65, { atacar: true });
    expect(perdeu(atras)).toBe(0);
    passar(mundo, 0.3, { atacar: true });
    expect(perdeu(atras)).toBe(15);
  });
  test('Contra-corte: acertar quem prepara devolve Sopro', () => {
    const mundo = com({ regras: ['contraCorte'] });
    passar(mundo, 1);
    const bruto = alvo(mundo, 0, 1.8, 'espantalho');
    Object.assign(bruto, { estado: 'preparando', alvo: mundo.jogador.id });
    mundo.jogador.sopro = 50;
    passar(mundo, 0.15, { atacar: true });
    expect(mundo.jogador.sopro).toBeCloseTo(54.5, 1);
  });
  test('Lâmina de Sopro: a onda vai cinco metros', () => {
    const mundo = com({ regras: ['laminaDeSopro'] });
    const [dentro, fora] = [alvo(mundo, 0, 5), alvo(mundo, 0, 8)];
    passar(mundo, 1.3, { atacar: true });
    expect([perdeu(dentro), perdeu(fora)]).toEqual([15, 0]);
  });
  test('Passo largo: um metro a mais', () => {
    const anda = (regras: Regra[]) => {
      const mundo = com({ regras });
      passar(mundo, 0.5, { principal: true });
      return mundo.jogador.z;
    };
    expect(anda(['passoLargo']) - anda([])).toBeCloseTo(1, 0);
  });
  test('Embalo: três derrubados cortam a recarga pela metade', () => {
    const recarga = (quantos: number) => {
      const mundo = com({ regras: ['embalo'] });
      for (let i = 0; i < quantos; i++) alvo(mundo, i * 0.5 - 0.5, 3, 'rato', 1);
      corte(mundo);
      return mundo.jogador.usos.corteQueAvanca.recarga;
    };
    expect(recarga(3)).toBeLessThan(recarga(2) * 0.6);
  });
  test('Ida e volta: só soltando e apertando de novo, sem custo', () => {
    const mundo = com({ regras: ['idaEVolta'] });
    passar(mundo, 0.9, { principal: true });
    const { z, sopro } = mundo.jogador;
    expect(z).toBeGreaterThan(2);
    passar(mundo, 0.05);
    const eventos = passar(mundo, 0.3, { principal: true });
    expect(contar(eventos, 'habilidade')).toBe(1);
    expect(mundo.jogador.z).toBeLessThan(0.5);
    expect(mundo.jogador.sopro).toBeGreaterThanOrEqual(sopro);
  });
  test('a Dança: pés livres, oitavo golpe e Dança sem fim', () => {
    const golpes = (regras: Regra[], quantos = 0) => {
      const mundo = com({ regras });
      for (let i = 0; i < quantos; i++) alvo(mundo, Math.sin(i) * 1.5, Math.cos(i) * 1.5, 'rato', 1);
      return contar(passar(mundo, 4, { suprema: true }), 'golpe');
    };
    expect([golpes([]), golpes(['oitavoGolpe']), golpes(['dancaSemFim'], 11), golpes(['dancaSemFim', 'oitavoGolpe'], 60)]).toEqual([7, 8, 9, 12]);
    const mundo = com({ regras: ['pesLivres'] });
    passar(mundo, 0.5, { suprema: true, moverX: 1 });
    expect(mundo.jogador.velX).toBeCloseTo(7);
  });
  test('Redemoinho puxa', () => {
    const mundo = com({ regras: ['redemoinho'] });
    const inimigo = alvo(mundo, 0, 2.6);
    passar(mundo, 1, { suprema: true });
    expect(inimigo.z).toBeLessThan(2.2);
  });
});

describe('galho do arco', () => {
  test('Corda tensa: a terceira flecha atravessa quatro', () => {
    const mundo = com({ regras: ['cordaTensa'], conjunto: 2 });
    const fila = [2, 3.2, 4.4, 5.6, 6.8].map((z) => alvo(mundo, 0, z, 'espantalho'));
    passar(mundo, 0.8, { atacar: true });
    expect(fila.filter((i) => i.vida < 1000)).toHaveLength(2);
    passar(mundo, 0.6, { atacar: true });
    expect(fila.filter((i) => i.vida < 1000)).toHaveLength(4);
  });
  test('Flecha perfeita: depois de um segundo, o dobro, e atravessa todos', () => {
    const mundo = com({ regras: ['flechaPerfeita'], conjunto: 2 });
    passar(mundo, 1.1);
    const fila = [2, 3.5, 5, 6.5, 8].map((z) => alvo(mundo, 0, z, 'espantalho'));
    passar(mundo, 0.7, { atacar: true });
    expect(perdeu(fila[4]!)).toBe(20);
    expect(perdeu(fila[0]!)).toBe(30);
  });
  test('Sete pontas, Leque fechado e Partir: quantas flechas e em que abertura', () => {
    const leque = (pedido: Pedido) => {
      const mundo = com({ ...pedido, conjunto: 2 });
      passar(mundo, 0.5, { principal: true });
      const lados = mundo.projeteis.map(({ velX, velZ }) => Math.atan2(velX, velZ));
      return { quantas: lados.length, abertura: Math.max(...lados) - Math.min(...lados), dano: mundo.projeteis[0]!.dano };
    };
    expect(leque({})).toMatchObject({ quantas: 5, dano: 14 });
    const sete = leque({ regras: ['setePontas', 'lequeFechado'] });
    expect(sete.quantas).toBe(7);
    expect(sete.dano).toBeCloseTo(11.2);
    expect(sete.abertura).toBeCloseTo(leque({}).abertura / 2);
    expect(leque({ regras: ['setePontas'], entalhes: { flechaDividida: ['partir'] } }).quantas).toBe(9);
    const junta = leque({ entalhes: { flechaDividida: ['juntar'] } });
    expect(junta).toMatchObject({ quantas: 1, dano: 49 });
  });
  test('Flechas que voltam ferem de novo, com metade do dano', () => {
    const mundo = com({ regras: ['flechasQueVoltam'], conjunto: 2 });
    const atrasada = alvo(mundo, 0, 12);
    passar(mundo, 0.02, { principal: true });
    const golpes = danos(passar(mundo, 4));
    expect(golpes).toContain(14);
    expect(golpes).toContain(7);
    expect(atrasada.vida).toBeLessThan(1000);
    expect(mundo.projeteis).toHaveLength(0);
  });
  test('Nuvem viva segue a mira; Chuva longa dura mais', () => {
    const mundo = com({ regras: ['nuvemViva'], somas: { duracaoDaSuprema: 1 }, conjunto: 2 });
    passar(mundo, 0.4, { suprema: true, miraX: 0, miraZ: 8 });
    passar(mundo, 1, { miraX: 8, miraZ: 0 });
    expect(mundo.zonas[0]!.x).toBeGreaterThan(1.5);
    expect(mundo.zonas[0]!.duracao).toBe(4);
  });
  test('Boa mira corta a recarga, até um segundo', () => {
    const recarga = (regras: Regra[]) => {
      const mundo = com({ regras, conjunto: 2, atributos: { chanceDeCritico: 1 } });
      for (let i = 0; i < 9; i++) alvo(mundo, (i - 4) * 0.9, 9);
      passar(mundo, 0.02, { principal: true });
      passar(mundo, 0.9);
      return mundo.jogador.usos.flechaDividida.recarga;
    };
    expect(recarga([]) - recarga(['boaMira'])).toBeCloseTo(1);
  });
});

describe('galho do cajado', () => {
  test('Brasa dupla, Estouro, Calor guardado e Brasa viva', () => {
    const mundo = com({ regras: ['brasaDupla'], conjunto: 3 });
    expect(contar(passar(mundo, 1.55, { atacar: true }), 'disparo')).toBe(5);
    const outro = com({ regras: ['estouro', 'calorGuardado', 'brasaViva'], conjunto: 3 });
    const [a, lado] = [alvo(outro, 0, 3), alvo(outro, 1, 3)];
    a.queimando = 3;
    passar(outro, 1);
    Object.assign(outro.jogador, { sopro: 50 });
    Object.assign(outro.jogador.usos.esfera, { cargas: 0, recarga: 2 });
    passar(outro, 0.35, { atacar: true });
    expect([perdeu(lado), outro.jogador.usos.esfera.recarga < 1.4, outro.jogador.sopro > 54]).toEqual([11, true, true]);
  });
  test('Estilhaços, Rescaldo e Esfera pesada', () => {
    const mundo = com({ regras: ['estilhacos', 'rescaldo', 'esferaPesada'], conjunto: 3 });
    const inimigo = alvo(mundo, 0, 4);
    const eventos = passar(mundo, 0.6, { principal: true });
    expect(eventos.find((e) => e.tipo === 'explosao')).toMatchObject({ raio: 2.3 * 1.25 });
    expect(mundo.zonas[0]).toMatchObject({ tipo: 'rescaldo', duracao: 2 });
    expect(inimigo.queimando).toBeGreaterThan(0);
    expect(mundo.projeteis.filter(({ tipo }) => tipo === 'brasa').length).toBeGreaterThan(0);
  });
  test('Estouro na hora: apertar de novo explode no ar, com mais dano', () => {
    const mundo = com({ regras: ['estouroNaHora'], conjunto: 3 });
    const inimigo = alvo(mundo, 2, 5);
    passar(mundo, 0.4, { principal: true });
    passar(mundo, 0.04);
    expect(contar(passar(mundo, 0.05, { principal: true }), 'explosao')).toBe(1);
    expect(perdeu(inimigo)).toBeCloseTo(24 * 1.3);
  });
  test('Duas muralhas, e a Passagem apressa', () => {
    const mundo = com({ regras: ['duasMuralhas', 'passagem'], conjunto: 3 });
    const [frente, atras] = [alvo(mundo, 0, 4, 'espantalho'), alvo(mundo, 0, -4, 'espantalho')];
    const golpes = danos(passar(mundo, 1, { suprema: true }));
    expect(golpes[0]).toBeCloseTo(7 * 0.6);
    expect([frente.vida < 1000, atras.vida < 1000]).toEqual([true, true]);
    expect(mundo.jogador.ligeiro).toBe(0);
    passar(mundo, 0.3, { botas: true });
    expect(mundo.jogador.ligeiro).toBeGreaterThan(0);
  });
  test('trocar de arma não muda as chamas que já saíram', () => {
    const mundo = com({ conjunto: 3 });
    alvo(mundo, 0, 6, 'espantalho');
    passar(mundo, 0.6, { suprema: true });
    com({ conjunto: 1, atributos: { dano: 10 } }, mundo);
    for (const dano of danos(passar(mundo, 1))) expect(dano).toBe(7);
  });
});

describe('entalhes', () => {
  const noCorte = (...entalhes: IdDeEntalhe[]) => com({ entalhes: { corteQueAvanca: entalhes } });
  test('Repetir: sai de novo com 35% do dano', () => {
    const mundo = noCorte('repetir');
    alvo(mundo, 0, 3, 'espantalho');
    expect(danos(passar(mundo, 1, { principal: true })).map((d) => Math.round(d * 10) / 10)).toEqual([30, 10.5]);
    expect(custoDe(mundo.jogador, 'corteQueAvanca')).toBeCloseTo(32);
  });
  test('Demorar: sai depois, mais forte', () => {
    const mundo = noCorte('demorar');
    alvo(mundo, 0, 3, 'espantalho');
    expect(danos(passar(mundo, 0.6, { principal: true }))).toEqual([]);
    expect(danos(passar(mundo, 0.2))[0]).toBeCloseTo(40.5);
  });
  test('Acender, Abalar e Prender deixam o estado', () => {
    for (const [entalhe, campo] of [['acender', 'queimando'], ['abalar', 'abalado'], ['prender', 'preso']] as const) {
      const mundo = noCorte(entalhe);
      const inimigo = alvo(mundo, 0, 2);
      corte(mundo);
      expect(inimigo[campo], entalhe).toBeGreaterThan(0);
    }
  });
  test('Alargar e Apertar mudam o alcance e o dano', () => {
    const golpe = (e: IdDeEntalhe) => {
      const mundo = noCorte(e);
      alvo(mundo, 0, 2);
      const eventos = corte(mundo);
      const dele = eventos.find((x) => x.tipo === 'golpe');
      return [dele?.tipo === 'golpe' ? dele.alcance / 2.7 : 0, danos(eventos)[0]! / 30];
    };
    expect(golpe('alargar').map((n) => Math.round(n * 100) / 100)).toEqual([1.25, 0.85]);
    expect(golpe('apertar').map((n) => Math.round(n * 100) / 100)).toEqual([0.65, 1.25]);
  });
  test('Puxar traz para o meio', () => {
    const mundo = noCorte('puxar');
    const inimigo = alvo(mundo, 1.6, 3);
    passar(mundo, 0.5, { principal: true });
    expect(Math.abs(inimigo.x)).toBeLessThan(0.9);
  });
  test('Guardar: dois usos; tirar o entalhe devolve ao normal', () => {
    const mundo = noCorte('guardar');
    passar(mundo, 0.1);
    expect(mundo.jogador.usos.corteQueAvanca.cargas).toBe(1);
    passar(mundo, 5);
    expect(mundo.jogador.usos.corteQueAvanca.cargas).toBe(2);
    com({}, mundo);
    expect(mundo.jogador.usos.corteQueAvanca.cargas).toBe(1);
  });
  test('Guardar no peito não deixa um efeito emendar no outro', () => {
    const mundo = com({ entalhes: { muralha: ['guardar'] } });
    mundo.jogador.usos.muralha.cargas = 2;
    passar(mundo, 9, { peito: true });
    expect(mundo.jogador.usos.muralha.cargas).toBeGreaterThanOrEqual(1);
    expect(mundo.jogador.muralha).toBe(0);
    expect(contar(passar(mundo, 1.2, { peito: true }), 'habilidade')).toBe(1);
  });
  test('Proteger dá um escudo, e Colher devolve Sopro', () => {
    const mundo = noCorte('proteger', 'colher');
    passar(mundo, 1);
    alvo(mundo, 0, 2, 'rato', 1);
    corte(mundo);
    expect(mundo.jogador.barreira).toBe(10);
    expect(mundo.jogador.sopro).toBeGreaterThan(100 - 24 + 2.9);
  });
  test('Reagir: não sai pela tecla, e sai sozinha com pouca vida', () => {
    const mundo = com({ entalhes: { muralha: ['reagir'] } });
    expect(contar(passar(mundo, 0.3, { peito: true }), 'habilidade')).toBe(0);
    mundo.jogador.vida = 40;
    expect(contar(passar(mundo, 0.3), 'habilidade')).toBe(1);
    expect(mundo.jogador.muralha).toBeGreaterThan(4);
  });
  test('Partir e Atravessar na Esfera: ninguém leva duas explosões do mesmo uso', () => {
    const mundo = com({ entalhes: { esfera: ['partir', 'atravessar'] }, conjunto: 3 });
    const fila = [alvo(mundo, 0, 3, 'espantalho'), alvo(mundo, 0, 7, 'espantalho')];
    const eventos = passar(mundo, 1.5, { principal: false });
    expect(eventos).toEqual([]);
    const golpes = passar(mundo, 0.02, { principal: true }).concat(passar(mundo, 1.5));
    expect(contar(golpes, 'explosao')).toBeGreaterThan(3);
    expect(danos(golpes)).toHaveLength(2);
    expect(fila.every((i) => i.queimando > 0)).toBe(true);
  });
});

describe('limites', () => {
  test('Provocar, Carga e Chamas param em 25 alvos', () => {
    const provoca = com({});
    for (let i = 0; i < 60; i++) alvo(provoca, (i % 10) - 5, 3 + Math.floor(i / 10));
    passar(provoca, 0.05, { elmo: true });
    expect(provoca.inimigos.filter((i) => i.provocado > 0)).toHaveLength(25);
    const queima = com({ conjunto: 3 });
    for (let i = 0; i < 60; i++) alvo(queima, (i % 12) * 0.5 - 3, 1.5 + Math.floor(i / 12) * 0.2, 'sussurro');
    let maximo = 0;
    for (let i = 0; i < 60; i++) maximo = Math.max(maximo, danos(passar(queima, 1 / 60, { suprema: i === 0 })).length);
    expect(maximo).toBe(25);
  });

  /** Cada build tem um número, para repetir a que falhar. */
  test.each(Array.from({ length: 24 }, (_, i) => i))('a build sorteada %i roda no meio de 150 inimigos', (semente) => {
    let n = semente * 7919 + 13;
    const sorte = () => ((n = (Math.imul(n, 1103515245) + 12345) >>> 0) >>> 8) / 2 ** 24;
    const conjunto = ((semente % 3) + 1) as 1 | 2 | 3;
    const regras = REGRAS.filter(() => sorte() < 0.45);
    const somas = Object.fromEntries(SOMAS.filter(() => sorte() < 0.4).map((s) => [s, s.startsWith('recarga') || s.startsWith('custo') ? -0.2 : 0.2]));
    const entalhes = Object.fromEntries(
      (Object.keys(HABILIDADES) as IdDeHabilidade[]).map((id) => [id, ENTALHES.filter((e) => e !== 'reagir' && (e !== 'juntar' || id === 'flechaDividida') && TIPOS_DA_HABILIDADE[id].length > 0 && sorte() < 0.2)]),
    );
    const mundo = com({ regras, somas, entalhes, conjunto, atributos: { chanceDeCritico: 0.2, recarga: 0.6 } }, criarPartida(undefined, semente + 1));
    manterInimigos(mundo, 150);
    mundo.imortal = true;
    for (let i = 0; i < 60 * 12; i++) {
      const aperto = { atacar: i % 90 < 60, principal: i % 40 < 20, suprema: i % 200 === 50, peito: i % 150 === 0, elmo: i % 120 === 0, botas: i % 70 === 0 };
      const eventos = passar(mundo, 1 / 60, { ...aperto, moverX: Math.sin(i / 60), moverZ: Math.cos(i / 50), miraX: Math.sin(i / 30) * 6, miraZ: Math.cos(i / 30) * 6 });
      for (const e of eventos) if (e.tipo === 'acerto') expect(Number.isFinite(e.dano) && e.dano > 0).toBe(true);
      expect(mundo.projeteis.length).toBeLessThan(200);
      expect(mundo.zonas.length).toBeLessThan(30);
      expect(mundo.jogador.ecos.length).toBeLessThan(20);
    }
    const { jogador } = mundo;
    expect(jogador.sopro).toBeGreaterThanOrEqual(0);
    for (const inimigo of mundo.inimigos) expect(Number.isFinite(inimigo.x + inimigo.z + inimigo.vida)).toBe(true);
  });
});
