import type { Folha } from '../folhas.ts';
import { AREA_DO_TERRENO } from '../cenario/periodo.ts';
import { desenharTerreno, TERRENOS, type Terreno } from '../cenario/terrenos.ts';

const umDeCada = (nomes: readonly string[]) => Object.fromEntries(nomes.map((nome) => [nome, 1]));

/** Os terrenos, prédios e objetos dos mapas. */
export const FOLHAS_DE_CENARIO: Readonly<Record<string, Folha>> = {
  terrenos: {
    area: AREA_DO_TERRENO,
    animacoes: umDeCada(TERRENOS),
    direcoes: 1,
    inteira: true,
    desenhar: (nome) => desenharTerreno(nome as Terreno),
  },
};
