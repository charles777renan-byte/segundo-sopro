import { describe, expect, test } from 'vitest';
import { CONJUNTOS, DT, manterInimigos, type Comandos } from '@segundo-sopro/sim';
import { avancar, criarPartida, type Partida } from '../../../packages/sim/testes/apoio.ts';
import guia from '../src/arte/imagens/guia.json' with { type: 'json' };
import {
  animarHeroi,
  colunaDoDesertor,
  colunaDoEspantalho,
  colunaDoRato,
  quadroDoCaido,
  ROUPA_DA_ARMA,
} from '../src/quadros.ts';

const { animacoes, porDirecao } = guia.guardiao;
const coluna = (quadro: number) => quadro % porDirecao;
const em = (nome: keyof typeof animacoes, i = 0) => animacoes[nome][0]! + i;
const dentro = (quadro: number, nome: keyof typeof animacoes) => {
  const [inicio, quantos] = animacoes[nome] as [number, number];
  return coluna(quadro) >= inicio && coluna(quadro) < inicio + quantos;
};

function partida(conjunto: 0 | 1 | 2 = 0): Partida {
  const mundo = criarPartida(undefined, 1);
  mundo.imortal = true;
  mundo.jogador.equipamento = CONJUNTOS[conjunto];
  return mundo;
}
/** Parado e olhando para +z, a não ser pelo que o teste pedir. */
const comandos = (mudancas: Partial<Comandos>): Comandos => ({
  moverX: 0,
  moverZ: 0,
  miraX: 0,
  miraZ: 1000,
  atacar: false,
  principal: false,
  suprema: false,
  peito: false,
  elmo: false,
  botas: false,
  beber: false,
  conjunto: 0,
  ...mudancas,
});

describe('quadros do Guardião', () => {
  test.each([
    ['ataque', { atacar: true }, ['golpe0', 'golpe1']],
    ['corte que avança', { principal: true }, ['corte']],
  ] as const)('%s: o corte aparece no mesmo passo do dano, e não antes', (_nome, aperto, nomes) => {
    const mundo = partida();
    const animar = animarHeroi(guia);
    let acertos = 0;
    let acertou = false;
    for (let i = 0; i < 90; i++) {
      avancar(mundo, comandos(aperto));
      if (!mundo.jogador.acao) acertou = false;
      if (mundo.jogador.acao?.etapa === 0) acertou = false;
      const quadro = animar(mundo.jogador, DT);
      if (mundo.eventos.some((e) => e.tipo === 'golpe')) {
        acertos++;
        acertou = true;
        expect(nomes.map((n) => em(n, 2))).toContain(coluna(quadro));
      } else if (mundo.jogador.acao && !acertou) {
        expect(nomes.flatMap((n) => [em(n, 0), em(n, 1)])).toContain(coluna(quadro));
      }
    }
    expect(acertos).toBeGreaterThan(0);
  });

  test('com o ataque segurado, nenhum outro movimento aparece entre dois golpes', () => {
    const mundo = partida();
    const animar = animarHeroi(guia);
    for (let i = 0; i < 120; i++) {
      avancar(mundo, comandos({ atacar: true, moverX: 1 }));
      const quadro = animar(mundo.jogador, DT);
      if (i > 0) expect(dentro(quadro, 'golpe0') || dentro(quadro, 'golpe1'), `passo ${i}`).toBe(true);
    }
  });

  test('parado depois do golpe, recolhe a espada; andando, corre na hora', () => {
    for (const moverX of [0, 1]) {
      const mundo = partida();
      const animar = animarHeroi(guia);
      const vistos: string[] = [];
      for (let i = 0; i < 40; i++) {
        avancar(mundo, comandos({ atacar: i === 0, moverX }));
        const quadro = animar(mundo.jogador, DT);
        for (const nome of ['recolher0', 'correr', 'parado'] as const) if (dentro(quadro, nome)) vistos.push(nome);
      }
      expect(vistos.includes('recolher0')).toBe(moverX === 0);
      expect(vistos.at(-1)).toBe(moverX ? 'correr' : 'parado');
    }
  });

  // A mira aponta para +z. A esquerda de quem olha para +z é +x
  test.each([
    ['para a frente', 0, 1, 0],
    ['para a esquerda', 1, 0, 2],
    ['para trás', 0, -1, 4],
    ['para trás e à direita', -1, -1, 5],
    ['para a direita', -1, 0, 6],
  ])('andando %s, usa o rumo certo do passo', (_nome, moverX, moverZ, rumo) => {
    const mundo = partida();
    const animar = animarHeroi(guia);
    let quadro = 0;
    for (let i = 0; i < 30; i++) {
      avancar(mundo, comandos({ moverX, moverZ }));
      quadro = animar(mundo.jogador, DT);
    }
    expect(Math.floor((coluna(quadro) - em('correr')) / 8)).toBe(rumo);
    expect(Math.floor(quadro / porDirecao)).toBe(0);
  });
});

/** Em que movimento está um quadro da folha de uma roupa, e qual quadro dele é. */
function onde(roupa: 'cacador' | 'arcanista', quadro: number): [nome: string, i: number] {
  const c = quadro % guia[roupa].porDirecao;
  const achado = Object.entries(guia[roupa].animacoes).find(([, [inicio, n]]) => c >= inicio! && c < inicio! + n!)!;
  return [achado[0], c - achado[1][0]!];
}

describe('quadros do Caçador e do Arcanista', () => {
  test.each([
    ['flechada', 1, 'cacador', { atacar: true }, 'tiro'],
    ['Flecha dividida', 1, 'cacador', { principal: true }, 'tiro'],
    ['Temporal', 1, 'cacador', { suprema: true }, 'temporal'],
    ['brasa', 2, 'arcanista', { atacar: true }, 'magia'],
    ['Esfera', 2, 'arcanista', { principal: true }, 'magia'],
    ['Muralha de chamas', 2, 'arcanista', { suprema: true }, 'chamas'],
  ] as const)('%s: o corpo solta no mesmo passo em que as regras soltam', (_nome, conjunto, roupa, aperto, movimento) => {
    const mundo = partida(conjunto);
    const animar = animarHeroi(guia);
    let etapas = 0;
    for (let i = 0; i < 90; i++) {
      avancar(mundo, comandos(aperto));
      const quadro = animar(mundo.jogador, DT);
      const { acao } = mundo.jogador;
      if (!acao) continue;
      const [nome, q] = onde(roupa, quadro);
      expect(nome).toBe(movimento);
      if (acao.etapa === 0) expect(q).toBeLessThan(2);
      else expect(q).toBeGreaterThanOrEqual(2);
      etapas += acao.etapa;
    }
    expect(etapas).toBeGreaterThan(0);
  });

  test.each([
    [1, 'cacador', 'tiroAndando'],
    [2, 'arcanista', 'magiaAndando'],
  ] as const)('conjunto %i: atacando e andando, as pernas andam', (conjunto, roupa, movimento) => {
    const mundo = partida(conjunto);
    const animar = animarHeroi(guia);
    const passos = new Set<number>();
    const momentos = new Set<number>();
    for (let i = 0; i < 90; i++) {
      avancar(mundo, comandos({ atacar: true, moverX: 1 }));
      const [nome, q] = onde(roupa, animar(mundo.jogador, DT));
      if (i < 5) continue;
      expect(nome).toBe(movimento);
      // Andar para +x com a mira em +z é ir para a esquerda: rumo 2
      expect(Math.floor(q / 24)).toBe(2);
      passos.add(Math.floor(q / 3) % 8);
      momentos.add(q % 3);
    }
    expect(passos.size).toBe(8);
    expect(momentos.size).toBe(3);
  });

  test('o rolamento passa pelos seis quadros na ordem, para onde o corpo vai', () => {
    const mundo = partida(1);
    const animar = animarHeroi(guia);
    const vistos: number[] = [];
    for (let i = 0; i < 40; i++) {
      avancar(mundo, comandos({ botas: i === 0, moverX: 1 }));
      const quadro = animar(mundo.jogador, DT);
      const [nome, q] = onde('cacador', quadro);
      expect(nome === 'rolamento').toBe(mundo.jogador.impulso !== undefined);
      if (nome !== 'rolamento') continue;
      expect(Math.floor(quadro / guia.cacador.porDirecao)).toBe(2);
      if (vistos.at(-1) !== q) vistos.push(q);
    }
    expect(vistos).toEqual([0, 1, 2, 3, 4, 5]);
  });

  test.each(['trocar de roupa', 'recomeçar a partida'])('%s no fim de um golpe não mostra o resto dele', (jeito) => {
    const mundo = partida(0);
    const animar = animarHeroi(guia);
    avancar(mundo, comandos({ atacar: true }));
    animar(mundo.jogador, DT);
    let jogador = mundo.jogador;
    if (jeito === 'trocar de roupa') {
      jogador.acao = undefined;
      jogador.equipamento = CONJUNTOS[2];
      expect(onde('arcanista', animar(jogador, DT))[0]).toBe('parado');
      jogador.equipamento = CONJUNTOS[0];
    } else jogador = partida(0).jogador;
    expect(dentro(animar(jogador, DT), 'parado')).toBe(true);
  });
});

test('com comandos sorteados e trocas de roupa, o quadro sempre existe', () => {
  const mundo = partida();
  manterInimigos(mundo, 60);
  const animar = animarHeroi(guia);
  let semente = 7;
  const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  let atual = comandos({});
  const armas = new Set<string>();
  for (let i = 0; i < 4000; i++) {
    if (i % 7 === 0) {
      atual = comandos({
        moverX: Math.round(sorte() * 2 - 1),
        moverZ: Math.round(sorte() * 2 - 1),
        miraX: sorte() * 20 - 10,
        miraZ: sorte() * 20 - 10,
        atacar: sorte() < 0.6,
        principal: sorte() < 0.3,
        suprema: sorte() < 0.2,
        botas: sorte() < 0.3,
        conjunto: sorte() < 0.1 ? ((1 + Math.floor(sorte() * 3)) as 1 | 2 | 3) : 0,
      });
    }
    avancar(mundo, atual);
    const quadro = animar(mundo.jogador, DT);
    const { arma } = mundo.jogador.equipamento;
    armas.add(arma);
    const total = guia[ROUPA_DA_ARMA[arma]].porDirecao * 8;
    expect(Number.isInteger(quadro) && quadro >= 0 && quadro < total, `passo ${i}: ${quadro}`).toBe(true);
  }
  expect(armas.size).toBe(3);
});

test('o rato sempre tem um quadro para o que está fazendo', () => {
  const mundo = partida();
  manterInimigos(mundo, 40);
  const vistos = new Set<string>();
  for (let i = 0; i < 900; i++) {
    avancar(mundo, comandos({}));
    for (const rato of mundo.inimigos) {
      if (rato.tipo !== 'rato') continue;
      const c = colunaDoRato(rato, i * DT);
      const nome = Object.entries(guia.rato.animacoes).find(([, [inicio, n]]) => c >= inicio! && c < inicio! + n!)?.[0];
      expect(nome).toBeDefined();
      vistos.add(nome!);
    }
  }
  expect([...vistos].sort()).toEqual(['bote', 'correr', 'parado', 'preparar']);
  const [inicio, quantos] = guia.rato.animacoes.caido as [number, number];
  expect([0, 0.2, 0.6].map(quadroDoCaido('rato'))).toEqual([inicio, inicio + 1, inicio + quantos - 1]);
});

describe('espantalho e desertor', () => {
  const movimento = (folha: 'espantalho' | 'desertor', c: number): [string, number] => {
    const achado = Object.entries(guia[folha].animacoes).find(([, [inicio, n]]) => c >= inicio! && c < inicio! + n!)!;
    return [achado[0], c - achado[1][0]!];
  };
  /** O que cada um mostrou, passo a passo, em uma partida em que o jogador fica parado. */
  const mundo = partida();
  manterInimigos(mundo, 60);
  const vistos = { espantalho: new Set<string>(), desertor: new Set<string>() };
  const erros: string[] = [];
  for (let i = 0; i < 2400; i++) {
    avancar(mundo, comandos({}));
    for (const inimigo of mundo.inimigos) {
      if (inimigo.tipo === 'rato') continue;
      const folha = inimigo.tipo === 'arqueiro' ? 'desertor' : 'espantalho';
      const coluna = (folha === 'desertor' ? colunaDoDesertor : colunaDoEspantalho)(inimigo, i * DT);
      const [nome, q] = movimento(folha, coluna);
      vistos[folha].add(nome);
      const golpe = folha === 'desertor' ? 'soltar' : 'bater';
      const aviso = folha === 'desertor' ? 'mirar' : 'preparar';
      if ((inimigo.estado === 'preparando') !== (nome === aviso)) erros.push(`${folha} ${inimigo.estado}: ${nome}`);
      // No passo do dano ou do disparo, o corpo já está no quadro do golpe
      if (inimigo.estado === 'recuperando' && inimigo.tempo === 0 && (nome !== golpe || q !== 0)) erros.push(`${folha} ${nome} ${q}`);
    }
  }

  test('o corpo avisa enquanto o chão avisa, e golpeia no mesmo passo das regras', () => {
    expect(erros.slice(0, 5)).toEqual([]);
    expect([...vistos.espantalho]).toEqual(expect.arrayContaining(['andar', 'preparar', 'bater']));
    expect([...vistos.desertor]).toEqual(expect.arrayContaining(['correr', 'mirar', 'soltar']));
  });

  test('atordoados, cambaleiam', () => {
    const inimigo = { ...mundo.inimigos[0]!, estado: 'perseguindo' as const, atordoado: 0.2 };
    expect(movimento('espantalho', colunaDoEspantalho(inimigo, 0))[0]).toBe('ferido');
    expect(movimento('desertor', colunaDoDesertor(inimigo, 0))[0]).toBe('ferido');
  });

  test.each(['espantalho', 'desertor'] as const)('%s: a queda passa pelos três quadros', (folha) => {
    const cair = quadroDoCaido(folha);
    expect([0, 0.2, 0.6].map((t) => movimento(folha, cair(t)))).toEqual([['caido', 0], ['caido', 1], ['caido', 2]]);
  });
});
