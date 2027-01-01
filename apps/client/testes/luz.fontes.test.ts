import { describe, expect, it } from 'vitest';
import { PREDIOS } from '@segundo-sopro/arte/predios';
import { gerarFenda } from '@segundo-sopro/mapas';
import type { FolhaAnimada } from '../src/arte/carregar.ts';
import guia from '../src/arte/imagens/guia.json' with { type: 'json' };
import { frenteDaBase } from '../src/lugar/index.ts';
import { emissaoDe } from '../src/luz/emissao.ts';
import { acharAcesos, fontesDoMapa, paredeDe } from '../src/luz/fontes.ts';
import { lanternasDoMapa, MAXIMO_DE_LANTERNAS } from '../src/luz/lanternas.ts';
import { MAPAS } from '../src/mapas.ts';
import { PIXELS_POR_METRO_Y } from '../src/projecao.ts';
import { folhaVazia } from './falsos.ts';

const VIDRO = 0xf5b84c;
const FOGO = 0xffd56c;
const PEDRA = 0x80808a;

/** Uma folha com um quadro só, pintada por retângulos: [número da cor, x, y, largura, altura]. */
function pintada(largura: number, altura: number, ...areas: [number, number, number, number, number][]) {
  const indices = new Uint8Array(largura * altura).fill(1);
  for (const [cor, x0, y0, l, a] of areas) for (let y = y0; y < y0 + a; y++) for (let x = x0; x < x0 + l; x++) indices[y * largura + x] = cor;
  return { indices, paletas: [[0, PEDRA, VIDRO, FOGO]], largura, larguraDoQuadro: largura, alturaDoQuadro: altura, colunas: 1, ancoraX: largura / 2, ancoraY: altura };
}

describe('o que tem luz própria na arte', () => {
  it('reconhece vidro, fogo, portal e Sopro pela cor, e a pedra não', () => {
    const acende = emissaoDe([0, PEDRA, VIDRO, FOGO, 0xc596ee, 0x2bbcb4]);
    expect(acende.map((a) => a?.chama)).toEqual([undefined, undefined, 'janela', 'fogo', 'fenda', 'sopro']);
  });

  it('o branco da chama só acende onde há o resto da chama: em uma luva, não', () => {
    expect(emissaoDe([0, 0xfffbe2, PEDRA])[1]).toBeUndefined();
    expect(emissaoDe([0, 0xfffbe2, FOGO])[1]?.chama).toBe('fogo');
  });

  it('a cor do perigo não é luz de nada', () => {
    expect(emissaoDe([0, 0xff5a36])[1]).toBeUndefined();
  });
});

describe('achar as luzes de um desenho', () => {
  it('uma janela de quatro vidros é uma luz só, e o lampião ao lado é outra', () => {
    const casa = pintada(80, 60, [2, 10, 10, 6, 8], [2, 17, 10, 6, 8], [2, 10, 19, 6, 8], [2, 17, 19, 6, 8], [3, 60, 30, 4, 5]);
    const acesas = acharAcesos(casa, 0);
    expect(acesas.map(({ chama, area }) => [chama, area])).toEqual([['janela', 192], ['fogo', 20]]);
    expect(acesas[0]!.x).toBeCloseTo(16.5 - 40);
    expect(acesas[0]!.y).toBeCloseTo(18.5 - 60);
  });

  it('um ponto perdido não vira luz', () => {
    expect(acharAcesos(pintada(20, 20, [2, 4, 4, 2, 2]), 0)).toEqual([]);
  });

  it('cada coluna de um prédio cai na parede certa', () => {
    const { largura, fundo } = PREDIOS.casaGrande;
    expect(paredeDe('casaGrande', -40)).toMatchObject({ z: fundo / 2, paraX: 0, paraZ: 1 });
    expect(paredeDe('casaGrande', 90)).toMatchObject({ x: largura / 2, paraX: 1, paraZ: 0 });
    for (let px = -180; px <= 180; px += 12) {
      const { x, z } = paredeDe('casaGrande', px);
      expect((x + z) * PIXELS_POR_METRO_Y).toBeCloseTo(frenteDaBase('casaGrande', px));
    }
  });
});

describe('as luzes dos mapas', () => {
  const folhaDe = (nome: string): FolhaAnimada => folhaVazia(nome as keyof typeof guia);
  const quantos = (mapa: { tipos: string[]; objetos: readonly (readonly [number, ...unknown[]])[] }, tipo: string) => mapa.objetos.filter(([qual]) => mapa.tipos[qual] === tipo).length;

  it('toda vela, fogueira, portal e Farol tem a sua, no lugar dela', () => {
    for (const mapa of Object.values(MAPAS)) {
      const fontes = fontesDoMapa(mapa, folhaDe);
      const esperadas = ['vela', 'fogueira', 'portal', 'portalZ', 'fenda', 'farol', 'farolPequeno'].reduce((soma, tipo) => soma + quantos(mapa, tipo), 0);
      expect(fontes).toHaveLength(esperadas);
      const { x, z } = mapa.pontos.find(({ tipo }) => tipo === 'farol')!;
      expect(fontes.some((f) => Math.hypot(f.x - x, f.z - z) < 8)).toBe(true);
    }
  });

  it('nenhuma luz de fogo se parece com o aviso de perigo', () => {
    const fontes = [...Object.values(MAPAS), gerarFenda(7, 2)].flatMap((mapa) => [...fontesDoMapa(mapa, folhaDe), ...lanternasDoMapa(mapa)]);
    // O aviso é (1; 0,35; 0,21): o verde dele é baixo
    for (const { cor: [r, g], raio, forca } of fontes) {
      if (r >= 0.99) expect(g).toBeGreaterThan(0.6);
      expect(raio).toBeGreaterThan(0);
      expect(forca).toBeGreaterThan(0);
    }
  });

  it('a feira de Halmere tem lanternas, e elas cabem no lote', () => {
    expect(lanternasDoMapa(MAPAS.halmere).length).toBeGreaterThanOrEqual(14);
    for (const mapa of Object.values(MAPAS)) expect(lanternasDoMapa(mapa).length).toBeLessThanOrEqual(MAXIMO_DE_LANTERNAS);
  });
});
