// As medidas dos prédios. O jogo e a ferramenta de mapas leem este arquivo: ele não importa nada.

/** Largura, em pixels, de cada coluna em que um prédio é cortado. */
export const COLUNA = 24;
/** Metros que telhado, pá e placa podem passar da base. */
export const BEIRAL = 0.5;

export interface Predio {
  /** Metros da base no eixo x. A base é a parede da colisão. */
  largura: number;
  /** Metros da base no eixo z. */
  fundo: number;
  /** Metros do chão até o ponto mais alto, arredondados para cima. */
  alto: number;
  /** Quantas colunas: são os quadros da folha, da esquerda para a direita. */
  colunas: number;
  /** Pixels do centro do prédio até a borda esquerda da primeira coluna. Múltiplo de 24, negativo. */
  primeira: number;
}

const POR_METRO_X = 24;

function predio(largura: number, fundo: number, alto: number): Predio {
  // De lado a lado, a base ocupa a soma dos dois eixos. O pixel a mais é do contorno
  const metade = ((largura + fundo) / 2 + 2 * BEIRAL) * POR_METRO_X + 1;
  const deCadaLado = Math.ceil(metade / COLUNA);
  return { largura, fundo, alto, colunas: 2 * deCadaLado, primeira: -deCadaLado * COLUNA };
}

export const PREDIOS = {
  casaPequena: predio(6, 5, 6),
  casaPequena2: predio(5, 6, 6),
  casaGrande: predio(9, 7, 9),
  sobrado: predio(7, 7, 9),
  celeiro: predio(9, 7, 8),
  moinho: predio(5, 5, 10),
  moinhoQuebrado: predio(5, 5, 8),
  farol: predio(6, 6, 14),
  farolPequeno: predio(2, 2, 5),
  oficina: predio(8, 6, 7),
  salao: predio(10, 8, 9),
  banco: predio(7, 6, 7),
  portaoDaRainha: predio(12, 4, 10),
  casaDoAntigo: predio(6, 5, 5),
  capela: predio(6, 8, 6),
  torre: predio(4, 4, 8),
  tendaGrande: predio(5, 4, 4),
} satisfies Record<string, Predio>;

export type NomeDePredio = keyof typeof PREDIOS;
