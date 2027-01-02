import { describe, expect, test } from 'vitest';
import { DT, ESPADA_LONGA, type Comandos } from '@segundo-sopro/sim';
import { avancar, criarPartida } from '../../../packages/sim/testes/apoio.ts';
import {
  desenharCortes,
  desenharEstrelas,
  desenharPoeira,
  DIRECOES_DO_CORTE,
  QUADROS_DO_CORTE,
} from '../src/arte/efeitos.ts';
import type { Folha } from '../src/arte/folha.ts';
import { criarPassos } from '../src/passos.ts';
import { paraChao, PIXELS_POR_METRO_DE_ALTURA } from '../src/projecao.ts';
import { PASSADA } from '../src/quadros.ts';

const ALTURA_DO_RASTRO = 0.85 * PIXELS_POR_METRO_DE_ALTURA;

function* pintados(folha: Folha) {
  for (let i = 0; i < folha.largura * folha.altura; i++) {
    if (folha.pixels[i * 4 + 3] === 0) continue;
    const [x, y] = [i % folha.largura, Math.floor(i / folha.largura)];
    const { larguraDoQuadro: l, alturaDoQuadro: a } = folha;
    const rgb = folha.pixels.slice(i * 4, i * 4 + 3);
    yield { coluna: Math.floor(x / l), linha: Math.floor(y / a), x: x % l, y: y % a, cor: rgb.join() };
  }
}

describe.each([
  ['espadada', ESPADA_LONGA.alcance, ESPADA_LONGA.abertura],
  ['corte que avança', 2.7, (170 * Math.PI) / 180],
])('rastro da %s', (_nome, alcance, abertura) => {
  const folha = desenharCortes(alcance, abertura);
  const lista = [...pintados(folha)].map((p) => {
    const chao = paraChao(p.x + 0.5 - folha.ancoraX, p.y + 0.5 - folha.ancoraY + ALTURA_DO_RASTRO);
    const giro = Math.atan2(chao.x, chao.z) - (p.linha * Math.PI * 2) / DIRECOES_DO_CORTE;
    return { ...p, longe: Math.hypot(chao.x, chao.z), angulo: Math.atan2(Math.sin(giro), Math.cos(giro)) };
  });

  test('nunca passa do que o golpe alcança', () => {
    expect(lista.length).toBeGreaterThan(0);
    const maior = (valor: (p: (typeof lista)[number]) => number) => lista.reduce((m, p) => Math.max(m, valor(p)), 0);
    expect(maior((p) => p.longe)).toBeLessThanOrEqual(alcance);
    expect(maior((p) => Math.abs(p.angulo))).toBeLessThanOrEqual(abertura / 2 + 1e-9);
  });

  test('passa por toda a abertura, na beirada do alcance, para os dois lados', () => {
    const FATIAS = 24;
    for (const lado of [0, 1]) {
      for (let linha = 0; linha < DIRECOES_DO_CORTE; linha++) {
        const vistas = new Set(
          lista
            .filter((p) => p.linha === linha && Math.floor(p.coluna / QUADROS_DO_CORTE) === lado && p.longe > alcance - 0.25)
            .map((p) => Math.floor((p.angulo / abertura + 0.5) * FATIAS * 0.9999)),
        );
        expect(vistas.size, `direção ${linha}, lado ${lado}`).toBe(FATIAS);
      }
    }
  });

  test('tem o azul-esverdeado do Sopro', () => {
    expect(lista.some((p) => p.cor === '43,188,180')).toBe(true);
  });
});

test.each([
  ['estrela', desenharEstrelas()],
  ['poeira', desenharPoeira()],
])('todo quadro de %s tem desenho e cabe no quadro', (_nome, folha) => {
  const quadros = new Map<string, number>();
  for (const { coluna, linha, x, y } of pintados(folha)) {
    quadros.set(`${coluna} ${linha}`, (quadros.get(`${coluna} ${linha}`) ?? 0) + 1);
    const naBeira = x === 0 || y === 0 || x === folha.larguraDoQuadro - 1 || y === folha.alturaDoQuadro - 1;
    expect(naBeira).toBe(false);
  }
  expect(quadros.size).toBe(folha.colunas * folha.linhas);
});

describe('poeira dos pés', () => {
  const comandos = (mudancas: Partial<Comandos>): Comandos => ({
    moverX: 0,
    moverZ: 0,
    miraX: 1000,
    miraZ: 0,
    atacar: false,
    principal: false,
    suprema: false,
    peito: false,
    elmo: false,
    quarto: false,
    presos: 0,
    botas: false,
    beber: false,
    trocar: false,
    ...mudancas,
  });
  function contar(segundos: number, mudancas: Partial<Comandos>) {
    const mundo = criarPartida({ meiaLargura: 50, meiaProfundidade: 50, obstaculos: [] }, 1);
    const passos = criarPassos();
    const total = { passos: 0, arrasto: 0 };
    const x = mundo.jogador.x;
    for (let i = 0; i < segundos / DT; i++) {
      avancar(mundo, comandos(mudancas));
      const agora = passos(mundo.jogador, DT);
      total.passos += agora.passos;
      total.arrasto += agora.arrasto;
    }
    return { ...total, metros: mundo.jogador.x - x };
  }

  test('parado, não levanta poeira', () => {
    expect(contar(1, {})).toMatchObject({ passos: 0, arrasto: 0 });
  });

  test('correndo, uma nuvem por pé que toca o chão', () => {
    const { passos, metros, arrasto } = contar(2, { moverX: 1 });
    expect(Math.abs(passos - metros / (PASSADA / 2))).toBeLessThanOrEqual(1);
    expect(arrasto).toBe(0);
  });

  test('na Carga, um arrasto contínuo no lugar dos passos', () => {
    const { arrasto } = contar(0.3, { botas: true });
    expect(arrasto).toBeGreaterThanOrEqual(5);
  });
});
