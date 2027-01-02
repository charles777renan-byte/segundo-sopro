import { Group } from 'three';
import { RARIDADES, type Achado } from '@segundo-sopro/itens';
import type { Arte } from './arte/carregar.ts';
import { cor } from './arte/cores.ts';
import { quadroDe } from './arte/folha.ts';
import { desenhoDaPeca } from './bolsa/textos.ts';
import type { Marcas } from './marcas.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from './projecao.ts';
import { LoteDeSprites } from './sprites.ts';

const CORES = Object.fromEntries(Object.values(RARIDADES).map(({ id, cor: tom }) => [id, cor(tom)]));
const ALTURA = 0.9;
const BALANCO = 0.12;
const RAIO = 0.75;

export interface DesenhoDosAchados {
  grupo: Group;
  atualizar(achados: readonly Achado[], segundos: number, marcas: Marcas): void;
}

/** As relíquias no chão: a peça flutua em cima de um anel na cor da raridade. */
export function criarAchados(arte: Pick<Arte, 'icones'>): DesenhoDosAchados {
  const lote = new LoteDeSprites(arte.icones, 24, { porCima: 5 });
  lote.malha.name = 'achados';
  const grupo = new Group();
  grupo.add(lote.malha);
  let relogio = 0;
  return {
    grupo,
    atualizar(achados, segundos, marcas) {
      relogio += segundos;
      lote.limpar();
      for (const { id, x, z, item } of achados) {
        const onda = Math.sin(relogio * 2.6 + id);
        const tela = paraTela(x, z);
        const altura = Math.round((ALTURA + onda * BALANCO) * PIXELS_POR_METRO_DE_ALTURA);
        lote.por(tela.x, tela.y - altura, quadroDe(arte.icones, desenhoDaPeca(item.base)), tela.y);
        marcas.anel(x, z, RAIO, 0.09, 0.9, CORES[item.raridade]!);
        marcas.anel(x, z, RAIO * (0.55 + 0.1 * onda), 0.05, 0.6, CORES[item.raridade]!);
      }
      lote.enviar();
    },
  };
}
