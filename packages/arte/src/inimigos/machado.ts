import { material } from '../material.ts';
import type { Modelo } from '../modelo.ts';
import { em, inclinar, mover, type Base } from '../vetores.ts';

/** Machado de execução. O eixo y da base corre pelo cabo até a lâmina, e o z aponta para o gume. */
export const COMPRIMENTO_DO_MACHADO = 2.15;

const CABO = material('#1f120d', '#3b2419 #62402a #8f6541 #bd9262');
const LAMINA = material('#191b26', '#323745 #535c6e #7d8896 #adb7be', { metal: 0.3 });
const FIO = material('#2b3040', '#8f9aa8 #ccd4da #ffffff', { metal: 0.3 });
const TIRA = material('#1a1014', '#33222a #574049 #7c636a');

/** Meia-lua larga: um gomo para cada pedaço da curva, e o fio por cima. */
export function machado(m: Modelo, mao: Base, tras: number): void {
  const pe = mover(mao, [0, -tras, 0]);
  const y = (v: number) => em(pe, [0, v, 0]);
  m.grupo(0).cone(CABO, y(0), y(COMPRIMENTO_DO_MACHADO), 0.05, 0.046);
  m.grupo(0).cone(LAMINA, y(-0.02), y(0.07), 0.07, 0.06);
  for (const v of [0.35, 0.5, 1.15, 1.3]) m.grupo(0).cone(TIRA, y(v), y(v + 0.07), 0.064, 0.064);

  const cabeca = mover(pe, [0, COMPRIMENTO_DO_MACHADO - 0.24, 0]);
  m.grupo(0).cone(TIRA, em(cabeca, [0, -0.24, 0]), em(cabeca, [0, -0.17, 0]), 0.075, 0.075);
  m.grupo(0.02)
    .caixa(LAMINA, mover(cabeca, [0, 0, 0.02]), [0.07, 0.15, 0.1], 0.03)
    // Bico de trás
    .cone(LAMINA, em(cabeca, [0, 0, -0.05]), em(cabeca, [0, -0.06, -0.33]), 0.075, 0.012);
  const gomos = 7;
  const ponto = (k: number): readonly [number, number] => {
    const a = (k / (gomos - 1) - 0.5) * 2.5;
    return [0.52 * Math.sin(a), 0.14 + 0.38 * Math.cos(a)];
  };
  m.grupo(0);
  for (let k = 0; k < gomos; k++) {
    const [alto, longe] = ponto(k);
    const meio = inclinar(mover(cabeca, [0, alto * 0.56, 0.08 + (longe - 0.08) * 0.52]), -Math.atan2(alto * 0.8, longe));
    m.caixa(LAMINA, meio, [0.026, 0.15, Math.hypot(alto * 0.8, longe - 0.05) * 0.5], 0.008);
  }
  m.grupo(0.01);
  for (let k = 0; k < gomos - 1; k++) {
    const [a, b] = [ponto(k), ponto(k + 1)];
    const ponta = (i: number) => (i === 0 || i === gomos - 1 ? 0.012 : 0.034);
    m.cone(FIO, em(cabeca, [0, ...a]), em(cabeca, [0, ...b]), ponta(k), ponta(k + 1));
  }
}
