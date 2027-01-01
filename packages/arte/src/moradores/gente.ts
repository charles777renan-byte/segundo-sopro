import { CORPO, type Esqueleto } from '../heroi/esqueleto.ts';
import type { Pose } from '../heroi/poses.ts';
import { montarCom, type Medidas } from '../inimigos/ossos.ts';
import { Modelo } from '../modelo.ts';
import { em, type V3 } from '../vetores.ts';

/** Todo morador tem quatro quadros, sempre parado: respira e faz um gesto só dele. */
export const QUADROS_DO_MORADOR = 4;

/** O que cada peça de roupa recebe para se desenhar. */
export interface Gente {
  m: Modelo;
  c: Esqueleto;
  k: Medidas;
  p: Pose;
  /** Seno e cosseno do momento da respiração. */
  s: number;
  co: number;
}

export interface Morador {
  medidas: Medidas;
  pose(s: number, co: number): Pose;
  vestir(g: Gente): void;
}

/** O corpo do herói em outro tamanho. A cabeça muda menos: é ela que dá o traço de anime. */
export function medidas(tamanho = 1, mudancas: Partial<Medidas> = {}): Medidas {
  const { queixo, cabeca, ...comprimentos } = CORPO;
  const novos = Object.fromEntries(Object.entries(comprimentos).map(([nome, v]) => [nome, v * tamanho])) as typeof comprimentos;
  return { ...novos, escala: tamanho, cabeca, queixo, corcunda: 0.01, ...mudancas };
}

export function montarMorador({ medidas: k, pose, vestir }: Morador, quadro: number): Modelo {
  const volta = (Math.PI * 2 * quadro) / QUADROS_DO_MORADOR;
  const [s, co] = [Math.sin(volta), Math.cos(volta)];
  const p = { ...pose(s, co), onda: quadro / QUADROS_DO_MORADOR };
  const m = new Modelo();
  vestir({ m, c: montarCom(k, p), k, p, s, co });
  return m;
}

/** Onde o rosto está no primeiro quadro: é o meio do retrato. */
export const rostoDe = ({ medidas: k, pose }: Morador): V3 => montarCom(k, pose(0, 1)).cabeca.o;

/** Ponto da cabeça, medido em raios dela. */
export const naCabeca =
  ({ c, k }: Gente) =>
  (x: number, y: number, z: number): V3 =>
    em(c.cabeca, [x * k.cabeca, y * k.cabeca, z * k.cabeca]);
