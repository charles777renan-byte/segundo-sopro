import { describe, expect, test } from 'vitest';
import { RAIO_DO_IMPACTO } from '@segundo-sopro/sim';
import { DESERTOR } from '../src/desertor.ts';
import { ANIMACOES_DO_ESPANTALHO, ossosDoEspantalho } from '../src/espantalho.ts';
import { FOLHAS } from '../src/folhas.ts';
import { montar } from '../src/heroi/esqueleto.ts';
import { montarFolha } from '../src/montagem.ts';

describe.each(['espantalho', 'desertor'])('%s', (nome) => {
  const folha = FOLHAS[nome]!;
  const ultimo = (animacao: string) => folha.animacoes[animacao]! - 1;

  test('três roupas: só as cores do pano mudam', () => {
    const desenhos = [folha.desenhar('parado', 0, Math.PI / 4)];
    const { imagem, guia } = montarFolha({ ...folha, animacoes: { tudo: 1 } }, desenhos);
    expect(guia.outrasPaletas).toHaveLength(2);
    for (const paleta of guia.outrasPaletas) {
      const mudou = paleta.filter((cor, i) => cor !== imagem.paleta[i]).length;
      expect(mudou).toBeGreaterThan(2);
      expect(mudou).toBeLessThan(8);
    }
  });

  test('caído, fica com menos da metade da altura', () => {
    const topo = (animacao: string, quadro: number) => {
      const cores = folha.desenhar(animacao, quadro, 0);
      return folha.area.ancoraY - Math.floor(cores.findIndex((cor) => cor >= 0) / folha.area.largura);
    };
    expect(topo('caido', ultimo('caido'))).toBeLessThan(topo('parado', 0) * 0.55);
  });
});

test('o espantalho ergue as garras no aviso e, na batida, elas caem dentro do círculo marcado', () => {
  const { preparar } = ANIMACOES_DO_ESPANTALHO;
  for (let i = 1; i < preparar; i++) {
    const { maos, cabeca } = ossosDoEspantalho('preparar', i);
    for (const mao of maos) expect(mao[1]).toBeGreaterThan(cabeca.o[1] + 0.3);
  }
  for (const [x, y, z] of ossosDoEspantalho('bater', 0).maos) {
    expect(y).toBeLessThan(0.25);
    // O centro do círculo fica 1,7 m à frente dele
    expect(Math.hypot(x, z - 1.7)).toBeLessThan(RAIO_DO_IMPACTO * 0.5);
  }
});

test('o desertor puxa a corda enquanto avisa e solta no disparo', () => {
  const { mirar, soltar } = DESERTOR;
  for (let i = 0; i < mirar.quadros; i++) expect(mirar.pose(i).puxada).toBe(1);
  for (let i = 0; i < soltar.quadros; i++) expect(soltar.pose(i).puxada).toBe(0);
  const { maoE, maoD } = montar(mirar.pose(1));
  expect(maoE[2] - maoD[2]).toBeGreaterThan(0.5);
});
