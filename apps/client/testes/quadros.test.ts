import { describe, expect, test } from 'vitest';
import { avancar, criarMundo, DT, manterInimigos, type Comandos, type Mundo } from '@segundo-sopro/sim';
import guia from '../src/arte/imagens/guia.json' with { type: 'json' };
import { animarGuardiao, colunaDoRato, quadroDoRatoCaido } from '../src/quadros.ts';

const { animacoes, porDirecao } = guia.guardiao;
const coluna = (quadro: number) => quadro % porDirecao;
const em = (nome: keyof typeof animacoes, i = 0) => animacoes[nome][0]! + i;
const dentro = (quadro: number, nome: keyof typeof animacoes) => {
  const [inicio, quantos] = animacoes[nome] as [number, number];
  return coluna(quadro) >= inicio && coluna(quadro) < inicio + quantos;
};

function partida(): Mundo {
  const mundo = criarMundo(undefined, 1);
  mundo.imortal = true;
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
    const animar = animarGuardiao(guia.guardiao);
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
    const animar = animarGuardiao(guia.guardiao);
    for (let i = 0; i < 120; i++) {
      avancar(mundo, comandos({ atacar: true, moverX: 1 }));
      const quadro = animar(mundo.jogador, DT);
      if (i > 0) expect(dentro(quadro, 'golpe0') || dentro(quadro, 'golpe1'), `passo ${i}`).toBe(true);
    }
  });

  test('parado depois do golpe, recolhe a espada; andando, corre na hora', () => {
    for (const moverX of [0, 1]) {
      const mundo = partida();
      const animar = animarGuardiao(guia.guardiao);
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
    const animar = animarGuardiao(guia.guardiao);
    let quadro = 0;
    for (let i = 0; i < 30; i++) {
      avancar(mundo, comandos({ moverX, moverZ }));
      quadro = animar(mundo.jogador, DT);
    }
    expect(Math.floor((coluna(quadro) - em('correr')) / 8)).toBe(rumo);
    expect(Math.floor(quadro / porDirecao)).toBe(0);
  });

  test('com comandos sorteados e trocas de roupa, o quadro sempre existe', () => {
    const mundo = partida();
    manterInimigos(mundo, 60);
    const animar = animarGuardiao(guia.guardiao);
    const total = porDirecao * 8;
    let semente = 7;
    const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
    let atual = comandos({});
    for (let i = 0; i < 2000; i++) {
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
      expect(Number.isInteger(quadro) && quadro >= 0 && quadro < total, `passo ${i}: ${quadro}`).toBe(true);
    }
  });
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
  expect([0, 0.2, 0.6].map(quadroDoRatoCaido)).toEqual([inicio, inicio + 1, inicio + quantos - 1]);
});
