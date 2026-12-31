import { desenhar, type Area, type Desenho } from './desenhar.ts';
import { ANIMACOES, poseDo } from './heroi/poses.ts';
import { heroiDoGuardiao } from './heroi/roupa.ts';

export const DIRECOES = 8;

/** Uma imagem com os movimentos de um personagem, em oito direções. */
export interface Folha {
  /** Espaço de sobra para desenhar; o que não for usado em nenhum quadro é cortado no fim. */
  area: Area;
  animacoes: Readonly<Record<string, number>>;
  desenhar(animacao: string, quadro: number, giro: number): Desenho;
  /** Outras versões do mesmo desenho, trocando cores: de uma cor para outra. */
  variacoes?: readonly ReadonlyMap<number, number>[];
}

const HEROI: Area = { largura: 160, altura: 130, ancoraX: 80, ancoraY: 92 };

export const FOLHAS: Readonly<Record<string, Folha>> = {
  guardiao: {
    area: HEROI,
    animacoes: ANIMACOES,
    desenhar: (animacao, quadro, giro) =>
      desenhar(heroiDoGuardiao(poseDo(animacao as keyof typeof ANIMACOES, quadro)), giro, HEROI),
  },
};
