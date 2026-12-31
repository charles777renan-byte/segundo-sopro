import type { Arena } from '@segundo-sopro/sim';
import { acaso } from './arte/cores.ts';
import { paraTela, PIXELS_POR_METRO_X, PIXELS_POR_METRO_Y } from './projecao.ts';

/** Os mesmos números de `packages/arte`: quantos quadros tem uma balançada. */
export const QUADROS_DO_VENTO = 4;
const ESPACO = 0.85;
/** Metros de trigo que balançam em volta da arena. Mais longe, ele fica parado e não custa nada. */
const ATE_ONDE_BALANCA = 12.75;
/** Metade da maior vista possível, em pixels de arte, com folga para a altura das espigas. */
const VISTA = { x: 980, y: 460 };

export interface Moita {
  x: number;
  z: number;
  quadro: number;
  /** Atraso do vento: a onda atravessa o trigal. */
  onda: number;
  balanca: boolean;
}

/** Trigo em volta da arena, até onde a câmera alcança: mostra onde ela acaba sem precisar de um muro. */
export function plantarTrigo(
  { meiaLargura, meiaProfundidade }: Arena,
  variacoes: number,
  ocupados: readonly (readonly [x: number, z: number])[],
): Moita[] {
  const pontaX = (meiaLargura + meiaProfundidade) * PIXELS_POR_METRO_X;
  const pontaY = (meiaLargura + meiaProfundidade) * PIXELS_POR_METRO_Y;
  /** Existe um lugar da arena de onde a câmera mostra este ponto? */
  const aparece = (x: number, z: number): boolean => {
    const tela = paraTela(x, z);
    const [dx, dy] = [Math.max(0, Math.abs(tela.x) - VISTA.x), Math.max(0, Math.abs(tela.y) - VISTA.y)];
    return dx / pontaX + dy / pontaY <= 1;
  };

  const moitas: Moita[] = [];
  const longe = VISTA.x / PIXELS_POR_METRO_X / 2 + VISTA.y / PIXELS_POR_METRO_Y / 2;
  const [colunas, linhas] = [meiaLargura + longe, meiaProfundidade + longe].map((m) => Math.ceil(m / ESPACO)) as [number, number];
  for (let i = -colunas; i <= colunas; i++) {
    for (let j = -linhas; j <= linhas; j++) {
      const [noX, noZ] = [i * ESPACO, j * ESPACO];
      const fora = Math.max(Math.abs(noX) - meiaLargura, Math.abs(noZ) - meiaProfundidade);
      if (fora < 0.6 || !aparece(noX, noZ)) continue;
      const x = noX + (acaso(i, j, 31) - 0.5) * 0.6;
      const z = noZ + (acaso(i, j, 32) - 0.5) * 0.6;
      if (ocupados.some(([a, b]) => Math.hypot(x - a, z - b) < 0.7)) continue;
      const variacao = Math.floor(acaso(i, j, 33) * variacoes);
      const onda = Math.floor((x - z) * 0.35 + acaso(i, j, 34) * 1.2 + 1000);
      moitas.push({ x, z, quadro: variacao * QUADROS_DO_VENTO, onda, balanca: fora < ATE_ONDE_BALANCA });
    }
  }
  return moitas;
}
