import { expect, test } from 'vitest';
import { areaDaColuna, areaDoPredio, cortarColuna, predioInteiro } from '../src/cenario/colunas.ts';
import { construir } from '../src/cenario/obras/todas.ts';
import { PEDACOS, DA_MURALHA } from '../src/cenario/pedacos.ts';
import { lajeEm, manchas, noChao } from '../src/cenario/periodo.ts';
import { COLUNA, PREDIOS, type NomeDePredio } from '../src/cenario/predios.ts';
import { desenharTerreno, TERRENOS } from '../src/cenario/terrenos.ts';
import { CIMA, ESCALA, OLHO } from '../src/desenhar.ts';
import { FOLHAS_DE_CENARIO } from '../src/folhasNovas/cenario.ts';
import { montarFolha } from '../src/montagem.ts';

const NOMES = Object.keys(PREDIOS) as NomeDePredio[];
const inteiro = (nome: NomeDePredio) => predioInteiro(nome, (area) => construir(nome, area));

test('o chão dá a volta em 384 por 192 pixels: ruído e lajes', () => {
  const assentamento = { fiada: 32, menor: 32, maior: 60, semente: 5 };
  for (let i = 0; i < 400; i++) {
    const [px, py] = [(i * 37) % 384, (i * 53) % 192];
    for (const [dx, dy] of [[384, 0], [0, 192], [-384, 0], [384, -192]] as const) {
      const [aqui, la] = [noChao(px, py), noChao(px + dx, py + dy)];
      expect(manchas(la, 7, 3)).toBeCloseTo(manchas(aqui, 7, 3), 9);
      expect(lajeEm(la, assentamento)).toEqual(lajeEm(aqui, assentamento));
    }
  }
});

/** Quantos pixels mudam de cor de uma linha (ou coluna) para a seguinte. */
function mudancas(cores: Int32Array, deitada: boolean, n: number): number {
  const em = (x: number, y: number) => cores[((y + 192) % 192) * 384 + ((x + 384) % 384)];
  let quantas = 0;
  for (let k = 0; k < (deitada ? 384 : 192); k++) {
    if (deitada ? em(k, n) !== em(k, n - 1) : em(n, k) !== em(n - 1, k)) quantas++;
  }
  return quantas;
}

test.each(TERRENOS)('o terreno %s não mostra emenda na volta', (nome) => {
  const cores = desenharTerreno(nome);
  expect(cores.length).toBe(384 * 192);
  expect(cores.every((cor) => cor >= 0)).toBe(true);
  // A passagem da última linha para a primeira muda tanto quanto as de dentro
  for (const [deitada, lado] of [[true, 192], [false, 384]] as const) {
    const dentro = Array.from({ length: lado - 1 }, (_, i) => mudancas(cores, deitada, i + 1));
    expect(mudancas(cores, deitada, 0)).toBeLessThanOrEqual(Math.max(...dentro));
  }
});

test('a tabela dos prédios cobre a base e é múltipla da coluna', () => {
  for (const nome of NOMES) {
    const { largura, fundo, colunas, primeira } = PREDIOS[nome];
    expect(Math.abs(primeira % COLUNA), nome).toBe(0);
    expect(primeira, nome).toBeLessThanOrEqual(-(largura + fundo) * 12);
    expect(primeira + colunas * COLUNA, nome).toBeGreaterThanOrEqual((largura + fundo) * 12);
  }
});

test.each(NOMES)('%s: as colunas, lado a lado, são o prédio inteiro, e a altura da tabela é verdadeira', (nome) => {
  const area = areaDoPredio(nome);
  const { cores, perto } = inteiro(nome);
  const coluna = areaDaColuna(nome);
  const juntas = new Int32Array(cores.length).fill(-1);
  for (let i = 0; i < PREDIOS[nome].colunas; i++) {
    cortarColuna(nome, inteiro(nome), i).forEach((cor, o) => {
      const x = (o % coluna.largura) - coluna.ancoraX;
      if (cor >= 0) juntas[Math.floor(o / coluna.largura) * area.largura + area.ancoraX + PREDIOS[nome].primeira + i * COLUNA + x] = cor;
    });
  }
  expect(juntas).toEqual(cores);

  const quadros = Array.from({ length: PREDIOS[nome].colunas }, (_, i) => cortarColuna(nome, inteiro(nome), i));
  const { guia } = montarFolha(FOLHAS_DE_CENARIO[`predios_${nome}`]!, quadros);
  expect([guia.larguraDoQuadro, guia.ancoraX]).toEqual([COLUNA, 0]);

  let alto = 0;
  perto.forEach((longe, o) => {
    if (longe === -Infinity) return;
    const subida = (area.ancoraY - Math.floor(o / area.largura) - 0.5) / ESCALA;
    alto = Math.max(alto, subida * CIMA[1] + longe * OLHO[1]);
  });
  expect(alto).toBeLessThanOrEqual(PREDIOS[nome].alto);
  expect(alto).toBeGreaterThan(PREDIOS[nome].alto - 1);
  // Nada toca os lados: o desenho cabe nas colunas
  for (let y = 0; y < area.altura; y++) expect(Math.max(cores[y * area.largura]!, cores[(y + 1) * area.largura - 1]!)).toBe(-1);
}, 30_000);

/** Junta pedaços em fila e conta os buracos entre um e outro, dentro da faixa do muro. */
test.each(Object.entries({ ...DA_MURALHA, ...PEDACOS }).filter(([, p]) => !p.solta && p.quadros === 4))('%s: em qualquer ordem, não sobra buraco entre os pedaços', (nome, { direcao }) => {
  const folha = FOLHAS_DE_CENARIO[nome.startsWith('ao') ? 'muralha' : 'pedacos']!;
  const { largura, altura, ancoraX, ancoraY } = folha.area;
  const quadros = [0, 1, 2, 3].map((i) => folha.desenhar(nome, i, 0));
  const passo = direcao === 'x' ? 24 : -24;
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [0, 0]] as const) {
    const cheio = (x: number, y: number) => [[a, 0], [b, 1]].some(([q, k]) => quadros[q!]![(y - k! * 12) * largura + x - k! * passo]! >= 0);
    // Na altura do joelho, a fila tem de ser contínua de um meio ao outro
    for (let x = 0; x <= 24; x++) {
      const px = ancoraX + Math.sign(passo) * x;
      expect(cheio(px, ancoraY + Math.round(x / 2) + 4), `${nome} ${a}-${b} em ${x}`).toBe(true);
    }
  }
  expect(altura).toBeGreaterThan(0);
});

test('nenhuma cor do cenário é a do jogador nem a do perigo', () => {
  const proibidas = [0x2bbcb4, 0xff5a36];
  const cores = new Set(NOMES.flatMap((nome) => [...new Set(inteiro(nome).cores)]));
  TERRENOS.forEach((nome) => desenharTerreno(nome).forEach((cor) => cores.add(cor)));
  for (const cor of cores) {
    for (const proibida of proibidas) {
      const longe = [16, 8, 0].reduce((soma, d) => soma + Math.abs(((cor >> d) & 255) - ((proibida >> d) & 255)), 0);
      if (cor >= 0) expect(longe).toBeGreaterThan(60);
    }
  }
}, 60_000);
