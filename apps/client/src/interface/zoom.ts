import { ARO, QUADRO, RETRATO } from '@segundo-sopro/arte/interface';

/** Altura da tela, em pixels de arte, para a qual a interface foi desenhada. */
const ALTURA_DESEJADA = 540;
/** A barra e as corujas precisam disto para caber. */
const LARGURA_MINIMA = 400;
/** Abaixo disto as letras ficam pequenas demais. O 1 é o último recurso. */
const MENOR_CONFORTAVEL = 2;
/** Folga das beiradas e entre os quadros. */
const FOLGAS = 40;

/** Pixels da tela para cada pixel da interface: sempre um número inteiro, e separado do zoom do jogo. */
export function escolherZoom(largura: number, altura: number): number {
  const pelaAltura = Math.max(MENOR_CONFORTAVEL, Math.round(altura / ALTURA_DESEJADA));
  return Math.max(1, Math.min(pelaAltura, Math.floor(largura / LARGURA_MINIMA)));
}

/** Em janela estreita, o alvo desce para baixo do seu quadro, para não encostar no mapa. */
export const alvoAoLado = (largura: number, zoom: number): boolean =>
  largura >= ((RETRATO + QUADRO.largura) * 2 + ARO + FOLGAS) * zoom;
