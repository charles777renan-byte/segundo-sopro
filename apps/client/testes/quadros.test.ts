import { describe, expect, test } from 'vitest';
import { CONJUNTOS, DT, manterInimigos, type Comandos } from '@segundo-sopro/sim';
import { avancar, criarPartida, type Partida } from '../../../packages/sim/testes/apoio.ts';
import guia from '../src/arte/imagens/guia.json' with { type: 'json' };
import { linhaDaDirecao } from '../src/direcao.ts';
import {
  animarHeroi,
  colunaDoDesertor,
  colunaDoEspantalho,
  colunaDoRato,
  PASSADA,
  passoDe,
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
      if (i > 0) expect(dentro(quadro, 'golpe0Andando') || dentro(quadro, 'golpe1Andando'), `passo ${i}`).toBe(true);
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
  ])('logo depois de um ataque, andando %s, usa o rumo certo do passo', (_nome, moverX, moverZ, rumo) => {
    const mundo = partida();
    const animar = animarHeroi(guia);
    let quadro = 0;
    for (let i = 0, soltos = 0; soltos < 10; i++) {
      avancar(mundo, comandos({ moverX, moverZ, atacar: i < 5 }));
      quadro = animar(mundo.jogador, DT);
      soltos = mundo.jogador.acao || i < 5 ? 0 : soltos + 1;
    }
    expect(Math.floor((coluna(quadro) - em('correr')) / 12)).toBe(rumo);
    expect(Math.floor(quadro / porDirecao)).toBe(0);
  });
});

describe('o corpo em movimento', () => {
  /** O que aparece em cada passo das regras: o nome do movimento, o quadro dele e a direção do corpo. */
  function assistir(...trechos: [passos: number, comandos: Partial<Comandos>][]) {
    const mundo = partida();
    const animar = animarHeroi(guia);
    return trechos.flatMap(([passos, mudancas]) =>
      Array.from({ length: passos }, () => {
        avancar(mundo, comandos(mudancas));
        const quadro = animar(mundo.jogador, DT);
        const [nome, [inicio]] = Object.entries(animacoes).find(([, [i0, n]]) => coluna(quadro) >= i0! && coluna(quadro) < i0! + n!)!;
        return { nome, i: coluna(quadro) - inicio!, linha: Math.floor(quadro / porDirecao), x: mundo.jogador.x, z: mundo.jogador.z };
      }),
    );
  }
  /** Os nomes na ordem, sem repetir. */
  const resumo = (vistos: { nome: string }[]) => vistos.map((v) => v.nome).filter((nome, i, todos) => nome !== todos[i - 1]);

  test('sai do lugar com um arranque e para com uma freada', () => {
    const vistos = assistir([5, {}], [40, { moverZ: 1 }], [30, {}]);
    expect(resumo(vistos)).toEqual(['parado', 'arranque', 'correr', 'freada', 'parado']);
    const quadros = (nome: string) => [...new Set(vistos.filter((v) => v.nome === nome).map((v) => v.i))];
    expect(quadros('arranque')).toEqual([0, 1]);
    expect(quadros('freada')).toEqual([0, 1, 2]);
  });

  test('parar responde na hora, e quem volta a andar não espera a freada acabar', () => {
    const vistos = assistir([40, { moverZ: 1 }], [3, {}], [12, { moverZ: 1 }]);
    expect(vistos[40]!.nome).toBe('freada');
    expect(vistos[44]!.nome).not.toBe('freada');
    expect(vistos.at(-1)!.nome).toBe('correr');
  });

  test.each([['carga', 0], ['rolamento', 1]] as const)('depois da %s, quem segue andando segue correndo', (_nome, conjunto) => {
    const mundo = partida(conjunto);
    const animar = animarHeroi(guia);
    const { animacoes: dele, porDirecao: colunas } = guia[ROUPA_DA_ARMA[CONJUNTOS[conjunto].arma]];
    const nomes: string[] = [];
    for (let i = 0; i < 90; i++) {
      avancar(mundo, comandos({ moverZ: 1, botas: i === 40 }));
      const c = animar(mundo.jogador, DT) % colunas;
      const nome = Object.entries(dele).find(([, [inicio, quantos]]) => c >= inicio! && c < inicio! + quantos!)![0];
      if (nome !== nomes.at(-1)) nomes.push(nome);
    }
    expect(nomes).toEqual(['arranque', 'correr', _nome, 'correr']);
  });

  test('depois de um golpe andando, as pernas nunca vão para o rumo errado', () => {
    const mundo = partida();
    const animar = animarHeroi(guia);
    let vistos = 0;
    // Corre para os oito lados, golpeia para todos eles e gira a mira enquanto isso
    for (let i = 0; i < 6000; i++) {
      const [rumo, mira] = [(Math.floor(i / 97) * Math.PI) / 4, i * 0.11];
      avancar(mundo, comandos({ moverX: Math.sin(rumo), moverZ: Math.cos(rumo), atacar: i % 53 < 31, miraX: mundo.jogador.x + Math.sin(mira) * 9, miraZ: mundo.jogador.z + Math.cos(mira) * 9 }));
      const quadro = animar(mundo.jogador, DT);
      if (mundo.jogador.acao || !dentro(quadro, 'correr')) continue;
      vistos++;
      const pernas = Math.floor((coluna(quadro) - animacoes.correr[0]!) / (animacoes.correr[1]! / 8));
      expect((Math.floor(quadro / porDirecao) + pernas) % 8).toBe(linhaDaDirecao(mundo.jogador.velX, mundo.jogador.velZ, 8));
    }
    expect(vistos).toBeGreaterThan(500);
  });

  test('quem caiu correndo se levanta parado, e não freando', () => {
    const mundo = partida();
    const animar = animarHeroi(guia);
    for (let i = 0; i < 40; i++) {
      avancar(mundo, comandos({ moverZ: 1 }));
      animar(mundo.jogador, DT);
    }
    mundo.jogador.vida = 0;
    animar(mundo.jogador, DT);
    Object.assign(mundo.jogador, { vida: 100, velX: 0, velZ: 0 });
    expect(dentro(animar(mundo.jogador, DT), 'parado')).toBe(true);
  });

  test('um passinho de nada não vira uma freada', () => {
    expect(resumo(assistir([5, {}], [2, { moverZ: 1 }], [10, {}]))).toEqual(['parado', 'arranque', 'parado']);
  });

  test('uma curva não é uma freada; dar meia-volta é, e termina em um arranque', () => {
    expect(resumo(assistir([40, { moverZ: 1 }], [20, { moverX: 1 }], [20, { moverX: 1, moverZ: -1 }]))).toEqual(['arranque', 'correr']);
    expect(resumo(assistir([40, { moverZ: 1 }], [30, { moverZ: -1 }]))).toEqual(['arranque', 'correr', 'freada', 'arranque', 'correr']);
  });

  test('a passada segue a distância: o mesmo pé pousa a cada ciclo', () => {
    // Recua primeiro, para não chegar ao muro
    const vistos = assistir([60, { moverZ: -1 }], [170, { moverZ: 1 }]).slice(100);
    const pousos = vistos.filter((v, i) => i > 0 && v.i < 6 && vistos[i - 1]!.i >= 6);
    expect(pousos.length).toBeGreaterThan(2);
    for (let i = 1; i < pousos.length; i++) expect(Math.abs(pousos[i]!.z - pousos[i - 1]!.z - PASSADA)).toBeLessThan(0.13);
  });

  test('ao mudar de caminho, o corpo passa pelas direções vizinhas, bem depressa', () => {
    const vistos = assistir([20, { moverZ: 1 }], [20, { moverX: 1 }]).map((v) => v.linha);
    expect(vistos.filter((linha, i) => linha !== vistos[i - 1])).toEqual([0, 1, 2]);
    expect(vistos.slice(20).indexOf(2)).toBeLessThan(10);
  });

  test('correndo, o corpo olha para onde vai, e não para o mouse', () => {
    // O mouse fica parado em +z enquanto a pessoa corre para os quatro lados
    const vistos = assistir([30, { moverZ: -1 }], [30, { moverX: 1 }], [30, { moverZ: 1 }], [30, { moverX: -1 }]);
    expect([29, 59, 89, 119].map((i) => vistos[i]!.linha)).toEqual([4, 2, 0, 6]);
    // Terminada a curva, as pernas vão sempre de frente
    for (const fim of [30, 60, 90, 120]) {
      for (const { nome, i } of vistos.slice(fim - 8, fim)) {
        expect(nome).toBe('correr');
        expect(i).toBeLessThan(animacoes.correr[1]! / 8);
      }
    }
  });

  test('quem para continua olhando para onde ia, mesmo com o mouse do outro lado', () => {
    const vistos = assistir([30, { moverZ: -1 }], [60, {}]);
    expect(new Set(vistos.slice(20).map((v) => v.linha))).toEqual(new Set([4]));
    expect(vistos.at(-1)!.nome).toBe('parado');
  });

  test('atacando e correndo para longe, olha para a mira; depois da luta, volta a olhar o caminho', () => {
    const vistos = assistir([30, { moverZ: -1 }], [40, { moverZ: -1, atacar: true }], [90, { moverZ: -1 }]);
    expect(new Set(vistos.slice(31, 70).map((v) => v.linha))).toEqual(new Set([0]));
    // Entre um clique e outro, o corpo não fica girando
    const solto = vistos.findIndex((v, i) => i > 70 && v.nome === 'correr');
    expect(new Set(vistos.slice(solto, solto + 20).map((v) => v.linha))).toEqual(new Set([0]));
    expect(vistos.at(-1)).toMatchObject({ nome: 'correr', linha: 4 });
  });

  test('o golpe sai virado para a mira no mesmo passo', () => {
    const vistos = assistir([5, {}], [1, { miraZ: -1000, atacar: true }]);
    expect(vistos.at(-1)).toMatchObject({ nome: 'golpe0', linha: 4 });
  });

  test('com a mira na divisa entre duas direções, o corpo não treme', () => {
    const mundo = partida();
    const animar = animarHeroi(guia);
    const linhas = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const angulo = Math.PI / 8 + (i % 2 ? 0.03 : -0.03);
      avancar(mundo, comandos({ miraX: Math.sin(angulo) * 1000, miraZ: Math.cos(angulo) * 1000 }));
      linhas.add(Math.floor(animar(mundo.jogador, DT) / porDirecao));
    }
    expect(linhas.size).toBe(1);
  });

  test('ao virar a mira correndo, as pernas continuam indo para onde ele vai', () => {
    const vistos = assistir([40, { moverZ: 1 }], [20, { moverZ: 1, miraZ: -1000, miraX: 1 }]).slice(40);
    for (const { nome, i, linha } of vistos) {
      expect(nome).toBe('correr');
      expect((Math.floor(i / 12) + linha) % 8).toBe(0);
    }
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

test('a passada do inimigo segue os metros, e o id desencontra o bando', () => {
  expect(passoDe('rato', 12, 1.8, 0)).toBeCloseTo(12);
  expect(passoDe('lobo', 12, 3.1 / 2, 0)).toBeCloseTo(6);
  expect(new Set([1, 2, 3, 4, 5].map((id) => Math.floor(passoDe('rato', 12, 0, id)))).size).toBe(5);
});

test('o rato sempre tem um quadro para o que está fazendo', () => {
  const mundo = partida();
  manterInimigos(mundo, 40);
  const vistos = new Set<string>();
  for (let i = 0; i < 900; i++) {
    avancar(mundo, comandos({}));
    for (const rato of mundo.inimigos) {
      if (rato.tipo !== 'rato') continue;
      const c = colunaDoRato(rato, i * DT, i * 0.07);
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
      const coluna = (folha === 'desertor' ? colunaDoDesertor : colunaDoEspantalho)(inimigo, i * DT, i * 0.05);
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
    expect(movimento('espantalho', colunaDoEspantalho(inimigo, 0, 0))[0]).toBe('ferido');
    expect(movimento('desertor', colunaDoDesertor(inimigo, 0, 0))[0]).toBe('ferido');
  });

  test.each(['espantalho', 'desertor'] as const)('%s: a queda passa pelos três quadros', (folha) => {
    const cair = quadroDoCaido(folha);
    expect([0, 0.2, 0.6].map((t) => movimento(folha, cair(t)))).toEqual([['caido', 0], ['caido', 1], ['caido', 2]]);
  });
});
