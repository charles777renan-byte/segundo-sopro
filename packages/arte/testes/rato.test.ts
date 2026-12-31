import { describe, expect, test } from 'vitest';
import { FOLHAS } from '../src/folhas.ts';
import { montarFolha } from '../src/montagem.ts';
import { ANIMACOES_DO_RATO, PELOS } from '../src/rato.ts';

describe('rato', () => {
  const folha = FOLHAS['rato']!;
  const desenhos = Object.keys(ANIMACOES_DO_RATO).map((nome) => folha.desenhar(nome, 0, Math.PI / 4).cores);
  const { imagem, guia } = montarFolha({ ...folha, animacoes: { tudo: desenhos.length } }, desenhos);

  test('três pelos: só as cores do pelo mudam', () => {
    expect(guia.outrasPaletas).toHaveLength(2);
    const doPelo = new Set([PELOS[0]!.linha, ...PELOS[0]!.tons]);
    for (const paleta of guia.outrasPaletas) {
      expect(paleta).toHaveLength(imagem.paleta.length);
      imagem.paleta.forEach((cor, i) => {
        if (i > 0 && doPelo.has(cor)) expect(paleta[i]).not.toBe(cor);
        else expect(paleta[i]).toBe(cor);
      });
    }
  });

  test('caído, ele fica mais baixo do que em pé', () => {
    const topo = (animacao: string, quadro: number) => {
      const { cores } = folha.desenhar(animacao, quadro, 0);
      return folha.area.ancoraY - Math.floor(cores.findIndex((cor) => cor >= 0) / folha.area.largura);
    };
    expect(topo('caido', 2)).toBeLessThan(topo('parado', 0));
  });
});
