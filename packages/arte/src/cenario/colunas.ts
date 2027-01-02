import type { Area, Desenho } from '../desenhar.ts';
import { COLUNA, PREDIOS, type NomeDePredio } from './predios.ts';

// Um prédio é desenhado inteiro uma vez e cortado em colunas de 24 pixels. O jogo põe cada coluna na
// profundidade do pedaço da base que está embaixo dela: quem passa atrás some, e quem passa na frente não.

const [POR_METRO_Y, POR_METRO_DE_ALTURA] = [12, 29.4];
const MARGEM = 12;

/** A área do prédio inteiro. A largura é exatamente a das colunas. */
export function areaDoPredio(nome: NomeDePredio): Area {
  const { largura, fundo, alto, colunas, primeira } = PREDIOS[nome];
  const metadeDaBase = Math.ceil(((largura + fundo) / 2 + 1) * POR_METRO_Y);
  const ancoraY = Math.ceil(alto * POR_METRO_DE_ALTURA) + metadeDaBase + MARGEM;
  return { largura: colunas * COLUNA, altura: ancoraY + metadeDaBase + MARGEM, ancoraX: -primeira, ancoraY };
}

/** A área de uma coluna, com um pixel vazio de cada lado: assim a montagem corta só o que sobra na altura. */
export function areaDaColuna(nome: NomeDePredio): Area {
  const { altura, ancoraY } = areaDoPredio(nome);
  return { largura: COLUNA + 2, altura, ancoraX: 1, ancoraY };
}

const inteiros = new Map<NomeDePredio, Desenho>();

export function predioInteiro(nome: NomeDePredio, construir: (area: Area) => Desenho): Desenho {
  let pronto = inteiros.get(nome);
  if (!pronto) inteiros.set(nome, (pronto = construir(areaDoPredio(nome))));
  return pronto;
}

/** A coluna i, da esquerda para a direita, no meio da área dela. */
export function cortarColuna(nome: NomeDePredio, { cores }: Desenho, i: number): Int32Array {
  const { largura, altura } = areaDoPredio(nome);
  const larga = COLUNA + 2;
  const saida = new Int32Array(larga * altura).fill(-1);
  for (let y = 0; y < altura; y++) {
    const de = y * largura + i * COLUNA;
    saida.set(cores.subarray(de, de + COLUNA), y * larga + 1);
  }
  return saida;
}
