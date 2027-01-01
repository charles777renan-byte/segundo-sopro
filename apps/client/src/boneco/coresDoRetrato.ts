import { contrastesDe, deOklab, misturar, paletaDe, paraOklab, type PaletaDoBoneco } from './cores.ts';
import { CORES_DO_CABELO, CORES_DOS_OLHOS, daLista } from './opcoes.ts';
import type { Aparencia } from './visual.ts';

// As cores do que é desenhado à mão no retrato: saem da pele, do cabelo e dos olhos escolhidos, para uma
// cicatriz não parecer colada e uma sarda aparecer em qualquer pele.

const VINHO = 0x6a2340;
const ROSADO = 0xd06a88;
/** A cor do perigo, e a do Sopro: nada no rosto pode chegar perto delas. */
export const PROIBIDAS = [0xff5a36, 0x2bbcb4] as const;
/** Distância em OKLab: menos do que isto, parece a mesma cor no meio da luta. */
export const LONGE_O_BASTANTE = 0.07;

export function distanciaDeCor(x: number, y: number): number {
  const [p, q] = [paraOklab(x), paraOklab(y)];
  return Math.hypot(p.claridade - q.claridade, p.a - q.a, p.b - q.b);
}

/** Clareia ou escurece, e perde cor na mesma medida perto do preto e do branco. */
function comClaridade(cor: number, claridade: number, croma = 1): number {
  const { a, b } = paraOklab(cor);
  return deOklab({ claridade, a: a * croma, b: b * croma });
}

export function paletaDoRetrato(paleta: PaletaDoBoneco, letras: Readonly<Record<string, number>>, aparencia: Aparencia): number[] {
  const nova = paletaDe(paleta, aparencia);
  const tons = (material: string) => nova.slice(paleta.materiais[material]![0], paleta.materiais[material]![0]! + paleta.materiais[material]![1]!);
  const [linha, sombra, meio, clara, luz] = tons('PELE') as [number, number, number, number, number];
  const pelo = daLista(CORES_DO_CABELO, aparencia.corDoCabelo);
  const { escuro, claro } = contrastesDe(pelo);
  const iris = daLista(CORES_DOS_OLHOS, aparencia.corDosOlhos);
  const daIris = paraOklab(iris).claridade;
  const peleEscura = paraOklab(clara).claridade < 0.5;

  const daPessoa: Record<string, number> = {
    1: comClaridade(iris, daIris * 0.68, 0.9),
    2: iris,
    3: comClaridade(iris, Math.min(0.9, daIris + 0.17), 1.1),
    S: tons('CABELO')[1]!,
    P: sombra,
    Q: meio,
    L: luz,
    R: misturar(sombra, peleEscura ? ROSADO : VINHO, 0.35),
    r: misturar(peleEscura ? meio : clara, ROSADO, 0.35),
    K: misturar(luz, 0xffe6ea, 0.6),
    k: misturar(sombra, VINHO, 0.45),
    F: misturar(sombra, linha, peleEscura ? 0.5 : 0.1),
    Z: misturar(meio, VINHO, 0.42),
    z: misturar(sombra, VINHO, 0.6),
    T: peleEscura ? 0x9aa0d4 : 0x3b3f74,
    H: pelo,
    G: escuro,
    g: claro,
  };
  for (const [letra, cor] of Object.entries(daPessoa)) nova[letras[letra]!] = cor;
  return nova;
}
