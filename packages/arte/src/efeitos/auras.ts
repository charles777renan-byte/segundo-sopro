import type { Area } from '../desenhar.ts';
import { ACO, CASACO, LATAO, SOPRO as DO_SOPRO } from '../heroi/materiais.ts';
import { hex } from '../material.ts';
import { Modelo } from '../modelo.ts';
import { base, em, mover, tombar } from '../vetores.ts';
import { Quadro } from './quadro.ts';

export const DIRECOES_DO_ESCUDO = 16;
export const AREA_DO_ESCUDO: Area = { largura: 60, altura: 70, ancoraX: 30, ancoraY: 52 };
export const QUADROS_DA_BARREIRA = 12;
export const AREA_DA_BARREIRA: Area = { largura: 84, altura: 96, ancoraX: 42, ancoraY: 82 };

/** Um dos escudos que giram em volta de quem usa a Muralha: borda de aço, campo azul e uma pedra de Sopro. */
export function escudo(): Modelo {
  const m = new Modelo();
  const meio = base([0, 0.6, 0]);
  const [bico, quina] = [tombar(mover(meio, [0, -0.13, 0]), Math.PI / 4), 0.02];
  m.grupo(0).caixa(ACO, mover(meio, [0, 0.06, 0]), [0.24, 0.2, 0.035], quina).caixa(ACO, bico, [0.17, 0.17, 0.035], quina);
  m.grupo(0)
    .caixa(CASACO, mover(meio, [0, 0.055, 0.03]), [0.185, 0.145, 0.025], quina)
    .caixa(CASACO, mover(bico, [0, 0, 0.03]), [0.125, 0.125, 0.025], quina);
  m.grupo(0)
    .cone(LATAO, em(meio, [0, 0.18, 0.06]), em(meio, [0, -0.27, 0.05]), 0.022, 0.014)
    .cone(LATAO, em(meio, [-0.17, 0.05, 0.055]), em(meio, [0.17, 0.05, 0.055]), 0.02, 0.02);
  m.grupo(0).ovo(LATAO, mover(meio, [0, 0.05, 0.06]), [0.085, 0.085, 0.03]);
  m.grupo(0).ovo(DO_SOPRO, mover(meio, [0, 0.05, 0.085]), [0.052, 0.052, 0.035]);
  return m;
}

const [FUNDO, SOPRO, CLARO, BRILHO] = ['#157c88', '#2bbcb4', '#7ef0d6', '#e4fff6'].map(hex);

/** Quanto falta para a linha mais próxima de uma colmeia, em pixels. */
export function ateAColmeia(x: number, y: number, lado: number): number {
  const passo = lado * Math.sqrt(3);
  const meio = ([a, b]: readonly [number, number]) =>
    [a - passo * Math.round(a / passo), b - lado * 3 * Math.round(b / (lado * 3))] as const;
  const [p, q] = [meio([x, y]), meio([x - passo / 2, y - lado * 1.5])];
  const [a, b] = Math.hypot(...p) < Math.hypot(...q) ? p : q;
  const parede = Math.max(Math.abs(a), Math.abs(a) * 0.5 + Math.abs(b) * (Math.sqrt(3) / 2));
  return passo / 2 - parede;
}

/** A Barreira de Sopro: só a casca é pintada, para o herói continuar à vista. Uma onda acende a colmeia. */
export function desenharBarreira(i: number): Int32Array {
  const [rx, ry] = [32, 37];
  const fase = i / QUADROS_DA_BARREIRA;
  return new Quadro(AREA_DA_BARREIRA).pintar((x, y0) => {
    const y = y0 + ry - 5;
    const longe = Math.hypot(x / rx, y / ry);
    if (longe > 1) return undefined;
    const angulo = Math.atan2(y, x);
    const daBorda = (1 - longe) * ((rx + ry) / 2);
    // Dois brilhos opostos correm pela borda
    const brilho = Math.cos((angulo - fase * Math.PI) * 2);
    if (daBorda < 1) return brilho > 0.9 ? BRILHO : FUNDO;
    if (daBorda < 2.6) return brilho > 0.72 ? BRILHO : brilho > 0.3 ? CLARO : SOPRO;
    // Reflexo do sol, no alto à esquerda
    const doSol = Math.abs(Math.atan2(Math.sin(angulo + 2.35), Math.cos(angulo + 2.35)));
    if (longe > 0.78 && longe < 0.84 && doSol < 0.42) return BRILHO;
    // A onda sobe da base ao topo, e só ela mostra a colmeia
    const onda = Math.abs(((y / ry + 1) / 2 + fase + 0.5) % 1 - 0.5);
    const curva = 1 + 0.35 * longe ** 3;
    if (onda < 0.11 && longe > 0.45 && ateAColmeia(x * curva, y * curva, 7) < 0.6) return onda < 0.05 ? CLARO : SOPRO;
    return undefined;
  }).cores;
}
