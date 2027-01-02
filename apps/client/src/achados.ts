import { Group } from 'three';
import { CORES_DA_CORRENTE } from '@segundo-sopro/arte/correntes';
import type { Luz } from '@segundo-sopro/historia';
import { RARIDADES, type Achado } from '@segundo-sopro/itens';
import type { Arte } from './arte/carregar.ts';
import { cor } from './arte/cores.ts';
import { quadroDe } from './arte/folha.ts';
import { desenhoDaPeca } from './bolsa/textos.ts';
import type { Marcas } from './marcas.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from './projecao.ts';
import { fichaDoPoder, ehPoder } from '@segundo-sopro/sim';
import { LoteDeSprites } from './sprites.ts';

const CORES = Object.fromEntries(Object.values(RARIDADES).map(({ id, cor: tom }) => [id, cor(tom)]));
const ALTURA = 0.9;
const ALTURA_DA_LUZ = 1.5;
const BALANCO = 0.12;
const RAIO = 0.75;

export interface DesenhoDosAchados {
  grupo: Group;
  atualizar(achados: readonly Achado[], luzes: readonly Luz[], segundos: number, marcas: Marcas): void;
}

/** As relíquias no chão, em cima de um anel na cor da raridade, e as luzes que guardam um poder. */
export function criarAchados(arte: Pick<Arte, 'icones' | 'iconesDePoderes'>): DesenhoDosAchados {
  const lote = new LoteDeSprites(arte.icones, 24, { porCima: 5 });
  lote.malha.name = 'achados';
  const grupo = new Group();
  const dosPoderes = new LoteDeSprites(arte.iconesDePoderes, 8, { porCima: 5, luz: 'propria' });
  dosPoderes.malha.name = 'luzes';
  grupo.add(lote.malha, dosPoderes.malha);
  let relogio = 0;
  return {
    grupo,
    atualizar(achados, luzes, segundos, marcas) {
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
      dosPoderes.limpar();
      for (const { poder, x, z } of luzes) {
        if (!ehPoder(poder)) continue;
        const tom = cor(CORES_DA_CORRENTE[fichaDoPoder(poder).corrente][3]);
        const tela = paraTela(x, z);
        const altura = Math.round((ALTURA_DA_LUZ + Math.sin(relogio * 1.8) * BALANCO) * PIXELS_POR_METRO_DE_ALTURA);
        dosPoderes.por(tela.x, tela.y - altura, quadroDe(arte.iconesDePoderes, poder), tela.y);
        // Anéis que sobem do chão para fora, um atrás do outro
        marcas.anel(x, z, 1.1, 0.1, 0.95, tom);
        for (const atraso of [0, 0.5]) {
          const fase = (relogio * 0.45 + atraso) % 1;
          marcas.anel(x, z, 1.1 + fase * 1.5, 0.07, 0.7 * (1 - fase), tom);
        }
      }
      dosPoderes.enviar();
    },
  };
}
