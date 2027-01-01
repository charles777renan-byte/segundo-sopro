import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import listas from '../../../docs/conteudo/aparencia.json' with { type: 'json' };
import pecas from '../../../packages/itens/src/catalogo/pecas.json' with { type: 'json' };
import guia from '../src/arte/retrato/guia.json' with { type: 'json' };
import { lerCamada } from '../src/boneco/arquivo.ts';
import { distanciaDeCor, LONGE_O_BASTANTE, paletaDoRetrato, PROIBIDAS } from '../src/boneco/coresDoRetrato.ts';
import { BARBAS, CABELOS, CORES_DO_CABELO, CORES_DOS_OLHOS, MARCAS, OLHOS, ORELHAS, PELAGENS, PELES, ROSTOS } from '../src/boneco/opcoes.ts';
import { pintarRetrato } from '../src/boneco/retrato.ts';
import { APARENCIA_PADRAO, type Aparencia, type PecasDoVisual } from '../src/boneco/visual.ts';

const ARQUIVO = fileURLToPath(new URL('../src/arte/retrato/camadas.bin', import.meta.url));
const bytes = readFileSync(ARQUIVO);
const camadas = lerCamada(new Uint8Array(inflateSync(bytes)));
const retrato = (a: Partial<Aparencia> = {}, p?: Partial<PecasDoVisual>) =>
  pintarRetrato(camadas, { ...APARENCIA_PADRAO, ...a }, p && { arma: '', peito: '', elmo: '', botas: '', ...p });
const diferentes = (a: Int32Array, b: Int32Array) => a.reduce((soma, cor, i) => soma + (cor === b[i] ? 0 : 1), 0);

const QUANTOS: Partial<Record<keyof Aparencia, number>> = {
  corpo: 2,
  pele: PELES.length,
  cabelo: CABELOS.length,
  corDoCabelo: CORES_DO_CABELO.length,
  barba: BARBAS.length,
  rosto: ROSTOS.length,
  olhos: OLHOS.length,
  corDosOlhos: CORES_DOS_OLHOS.length,
  marca: MARCAS.length,
};
const DO_KHARU = { orelhas: ORELHAS.length, pelagem: PELAGENS.length };

describe('o retrato', () => {
  test('as listas são as do conteúdo do jogo', () => {
    const opcoes = (id: string) => listas.comum.find((lista) => lista.id === id)!.opcoes;
    expect([ROSTOS, OLHOS, MARCAS].map((l) => l.length)).toEqual(['rosto', 'olhos', 'marca'].map((id) => opcoes(id).length));
    expect(CORES_DOS_OLHOS.map((cor) => `#${cor.toString(16).padStart(6, '0')}`)).toEqual(opcoes('corDosOlhos'));
  });

  test('cada valor de cada opção dá um retrato diferente dos outros', () => {
    const conferir = (opcao: string, quantos: number, base: Partial<Aparencia>) => {
      const todos = Array.from({ length: quantos }, (_, i) => retrato({ ...base, [opcao]: i }));
      todos.forEach((a, i) =>
        todos.slice(i + 1).forEach((b, k) => expect(diferentes(a, b), `${opcao}: ${i} e ${i + 1 + k}`).toBeGreaterThanOrEqual(8)),
      );
    };
    for (const pele of [1, 6]) for (const [opcao, quantos] of Object.entries(QUANTOS)) conferir(opcao, quantos, opcao === 'pele' ? {} : { pele });
    for (const orelhas of [0, 1, 2, 3]) conferir('pelagem', DO_KHARU.pelagem, { raca: 'kharu', orelhas, corDoCabelo: 8 });
    conferir('orelhas', DO_KHARU.orelhas, { raca: 'kharu' });
    expect(diferentes(retrato(), retrato({ raca: 'kharu' }))).toBeGreaterThan(50);
  });

  test('cada peito, elmo e capa do catálogo muda o retrato, e a arma muda o fundo', () => {
    const nu = retrato({}, {});
    for (const { id, lugar } of pecas.bases) {
      if (lugar === 'peito' || lugar === 'elmo' || lugar === 'capa') expect(diferentes(retrato({}, { [lugar]: id }), nu), id).toBeGreaterThan(4);
    }
    expect(diferentes(retrato({}, { arma: 'arco1' }), nu)).toBeGreaterThan(200);
    expect(diferentes(retrato({}, { botas: 'guardiaoBotas1' }), nu)).toBe(0);
  });

  test('tem 58 de lado, a moldura inteira, e um valor fora das listas não quebra', () => {
    const estranho = retrato({ rosto: 99, olhos: -1, marca: 50, corDosOlhos: 77, cabelo: 40, barba: 9, pele: 20, orelhas: 8, pelagem: 9, raca: 'kharu' }, { peito: 'x', elmo: 'y', capa: 'z' });
    expect(estranho).toHaveLength(58 * 58);
    const aro = (r: Int32Array) => r.filter((_, i) => Math.hypot((i % 58) + 0.5 - 29, Math.floor(i / 58) + 0.5 - 29) > 22);
    expect(aro(estranho)).toEqual(aro(retrato()));
    expect(estranho[0]).toBe(-1);
  });

  test('nenhuma cor da pessoa chega perto da do perigo nem da do Sopro', () => {
    const daRoupa = new Set(Object.entries(guia.paleta.materiais).flatMap(([nome, [inicio, quantos]]) =>
      /^(PELE|CABELO|PELO.*|BARBA_RALA)$/.test(nome) ? [] : Array.from({ length: quantos! }, (_, i) => inicio! + i)));
    for (let i = 0; i < 14 * 10; i++) {
      const a: Aparencia = { ...APARENCIA_PADRAO, raca: 'kharu', pele: i % 8, corDoCabelo: i % 14, corDosOlhos: i % 10, pelagem: i % 6 };
      paletaDoRetrato(guia.paleta, guia.letras, a).forEach((cor, n) => {
        if (n === 0 || daRoupa.has(n)) return;
        for (const proibida of PROIBIDAS) expect(distanciaDeCor(cor, proibida), `cor ${n}: ${cor.toString(16)}`).toBeGreaterThanOrEqual(LONGE_O_BASTANTE);
      });
    }
  });

  test('pesa pouco', () => {
    expect(bytes.length + JSON.stringify(guia).length).toBeLessThan(150 * 1024);
  });
});
