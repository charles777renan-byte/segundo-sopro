import type { Folha } from '../folhas.ts';
import { AREA_DAS_COISAS, desenharCoisa, QUADROS_DAS_COISAS, type NomeDeCoisa } from '../cenario/coisas.ts';
import { areaDaColuna, cortarColuna, predioInteiro } from '../cenario/colunas.ts';
import { AREA_DAS_COLETAS, desenharColeta, QUADROS_DAS_COLETAS, type Coleta } from '../cenario/coletas.ts';
import { construir } from '../cenario/obras/todas.ts';
import { AREA_DOS_PEDACOS, DA_MURALHA, desenharPedaco, PEDACOS, quadrosDe } from '../cenario/pedacos.ts';
import { AREA_DO_TERRENO } from '../cenario/periodo.ts';
import { AREA_DOS_PORTAIS, desenharPortal, QUADROS_DOS_PORTAIS } from '../cenario/portais.ts';
import { PREDIOS, type NomeDePredio } from '../cenario/predios.ts';
import { desenharTerreno, TERRENOS, type Terreno } from '../cenario/terrenos.ts';
import { AREA_DAS_ARVORES, desenharPlanta, QUADROS_DAS_PLANTAS, type Planta } from '../cenario/vegetacao.ts';

const umDeCada = (nomes: readonly string[]) => Object.fromEntries(nomes.map((nome) => [nome, 1]));

/** Cada prédio é uma folha, `predios_<nome>`, e cada quadro dela é uma coluna. */
const FOLHAS_DOS_PREDIOS = Object.fromEntries(
  (Object.keys(PREDIOS) as NomeDePredio[]).map((nome): [string, Folha] => [
    `predios_${nome}`,
    {
      area: areaDaColuna(nome),
      animacoes: { fatias: PREDIOS[nome].colunas },
      direcoes: 1,
      desenhar: (_, i) => cortarColuna(nome, predioInteiro(nome, (area) => construir(nome, area)), i),
    },
  ]),
);

/** Os terrenos, prédios e objetos dos mapas. */
export const FOLHAS_DE_CENARIO: Readonly<Record<string, Folha>> = {
  ...FOLHAS_DOS_PREDIOS,
  terrenos: {
    area: AREA_DO_TERRENO,
    animacoes: umDeCada(TERRENOS),
    direcoes: 1,
    inteira: true,
    desenhar: (nome) => desenharTerreno(nome as Terreno),
  },
  coisas: {
    area: AREA_DAS_COISAS,
    animacoes: QUADROS_DAS_COISAS,
    direcoes: 1,
    desenhar: (nome, i) => desenharCoisa(nome as NomeDeCoisa, i),
  },
  coletas: {
    area: AREA_DAS_COLETAS,
    animacoes: QUADROS_DAS_COLETAS,
    direcoes: 1,
    desenhar: (nome, i) => desenharColeta(nome as Coleta, i),
  },
  portais: {
    area: AREA_DOS_PORTAIS,
    animacoes: QUADROS_DOS_PORTAIS,
    direcoes: 1,
    desenhar: desenharPortal,
  },
  arvoresNovas: {
    area: AREA_DAS_ARVORES,
    animacoes: QUADROS_DAS_PLANTAS,
    direcoes: 1,
    desenhar: (nome, i) => desenharPlanta(nome as Planta, i),
  },
  muralha: {
    area: AREA_DOS_PEDACOS,
    animacoes: quadrosDe(DA_MURALHA),
    direcoes: 1,
    desenhar: (nome, i) => desenharPedaco(DA_MURALHA[nome]!, i),
  },
  pedacos: {
    area: AREA_DOS_PEDACOS,
    animacoes: quadrosDe(PEDACOS),
    direcoes: 1,
    desenhar: (nome, i) => desenharPedaco(PEDACOS[nome]!, i),
  },
};
