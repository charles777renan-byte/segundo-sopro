import { pontoDoPixel, type Area, type Desenho } from '../desenhar.ts';
import type { V3 } from '../vetores.ts';

/**
 * Deixa só os pontos que servem. O contorno fica com o pixel em que encosta; `linha` refaz o contorno
 * onde o corte abriu um lado, e sem ela a borda cortada fica pronta para encostar em outra peça.
 */
export function aparar({ cores, perto }: Desenho, area: Area, serve: (p: V3) => boolean, linha?: number): Int32Array {
  const { largura } = area;
  const fica = (o: number) => {
    const longe = perto[o];
    return longe !== undefined && longe !== -Infinity && serve(pontoDoPixel(o % largura, Math.floor(o / largura), longe, area));
  };
  const vizinhos = (o: number) => [o - 1, o + 1, o - largura, o + largura];
  const saida = cores.map((cor, o) => (cor >= 0 && (perto[o] !== -Infinity ? fica(o) : vizinhos(o).some(fica)) ? cor : -1));
  if (linha === undefined) return saida;
  return saida.map((cor, o) => (cor >= 0 && perto[o] !== -Infinity && vizinhos(o).some((q) => saida[q] === -1) ? linha : cor));
}

/** Corta o que ficou enterrado. */
export const noNivelDoChao = (desenho: Desenho, area: Area, linha: number): Int32Array => aparar(desenho, area, (p) => p[1] > -0.03, linha);
