// Medidas das peças da interface, em pixels de arte. O gerador e o jogo usam as mesmas.

export const RETRATO = 58;
/** Raio da parte do retrato onde o rosto aparece. */
export const MIOLO_DO_RETRATO = 22;
/** Moldura do nome e das barras. A do alvo tem uma barra só e termina antes. */
export const QUADRO = { largura: 122, altura: 38, alturaDoAlvo: 29 };
export const VAO_DA_VIDA = { x: 3, y: 15, largura: 116, altura: 11 };
export const VAO_DO_SOPRO = { x: 3, y: 27, largura: 116, altura: 8 };

/** Um botão tem 36 de lado e o ícone ocupa os 30 do meio. */
export const BOTAO = 36;
export const PLACA = { largura: 276, altura: 48 };
export const CORUJA = { largura: 64, altura: 72 };

export const RAIO_DO_MAPA = 38;
/** O aro passa do mapa em 7 pixels de cada lado, por causa das pontas. */
export const ARO = RAIO_DO_MAPA * 2 + 14;

/** Cada algarismo tem 4 de largura mais o contorno; o contorno de um encosta no do vizinho. */
export const ALGARISMO = { largura: 6, altura: 9, passo: 5 };
export const TECLA = { largura: 9, altura: 10 };
