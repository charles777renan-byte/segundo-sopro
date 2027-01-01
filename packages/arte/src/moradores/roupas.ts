import { LADOS } from '../heroi/corpo.ts';
import { PELE } from '../heroi/materiais.ts';
import type { Material } from '../material.ts';
import { apontar, em, misV, mover, som, sub, uni, vez, type V3 } from '../vetores.ts';
import type { Gente } from './gente.ts';

// Peças de roupa comum. Cada morador junta as dele e acrescenta o que é só seu.

const VOLTA = Math.PI * 2;

export function calca({ m, c, k }: Gente, material: Material, largura = 1): void {
  const e = k.escala * largura;
  for (const [L] of LADOS) {
    const [joelho, tornozelo] = [c[`joe${L}`], c[`tor${L}`]];
    m.grupo(0.05).cone(material, c[`qua${L}`], joelho, 0.098 * e, 0.07 * e).cone(material, joelho, misV(joelho, tornozelo, 0.85), 0.07 * e, 0.055 * e);
  }
}

/** `cano` diz onde a bota começa, do joelho (0) ao tornozelo (1). */
export function botas({ m, c, k }: Gente, material: Material, cano = 0.4): void {
  const e = k.escala;
  for (const [L] of LADOS) {
    const [joelho, tornozelo, pe] = [c[`joe${L}`], c[`tor${L}`], c[`pe${L}`]];
    m.grupo(0.05)
      .cone(material, misV(joelho, tornozelo, cano), tornozelo, 0.08 * e, 0.058 * e)
      .cone(material, em(pe, [0, -0.02, -0.02]), em(pe, [0, -0.045, 0.13 * e]), 0.058 * e, 0.046 * e);
  }
}

interface Corte {
  largo?: number;
  /** Quanto a barriga aparece, em metros. */
  barriga?: number;
}

export function tronco({ m, c, k }: Gente, material: Material, { largo = 1, barriga = 0 }: Corte = {}): void {
  const e = k.escala;
  m.grupo(0.1)
    .ovo(material, mover(c.quadril, [0, 0.03 * e, 0]), [0.135 * largo * e, 0.12 * e, 0.11 * e])
    .ovo(material, mover(c.lombar, [0, 0.12 * e, barriga * 0.45]), [0.13 * largo * e + barriga * 0.6, 0.13 * e + barriga * 0.5, 0.108 * e + barriga * 0.75])
    .ovo(material, mover(c.peito, [0, 0.06 * e, 0.005]), [0.168 * largo * e, 0.185 * e, 0.118 * e]);
}

interface Manga {
  /** Até onde ela vai: 0 é o cotovelo, 1 é a mão; negativo termina antes do cotovelo. */
  ate?: number;
  /** Raio da boca da manga em relação ao normal. */
  boca?: number;
  grossa?: number;
  punho?: Material;
  pele?: Material;
}

export function mangas({ m, c, k }: Gente, material: Material, { ate = 0.8, boca = 1, grossa = 1, punho, pele = PELE }: Manga = {}): void {
  const e = k.escala;
  for (const [L] of LADOS) {
    const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
    const no = (t: number) => (t < 0 ? misV(ombro, cotovelo, 1 + t) : misV(cotovelo, mao, t));
    const larga = 0.058 * e * grossa;
    m.grupo(0.05).cone(material, ombro, no(Math.min(ate, 0)), 0.078 * e * grossa, 0.062 * e * grossa);
    if (ate > 0) m.cone(material, cotovelo, no(ate), 0.062 * e * grossa, larga * boca);
    if (punho) m.grupo(0).ovo(punho, apontar(no(ate), sub(mao, cotovelo), [1, 0, 0]), [larga * boca + 0.016, 0.022, larga * boca + 0.016]);
    // O braço que a manga não cobre, e a mão
    m.grupo(0.03);
    if (ate < 0) m.cone(pele, no(ate), cotovelo, 0.05 * e, 0.045 * e);
    m.cone(pele, no(Math.max(0, ate - 0.1)), mao, 0.043 * e, 0.038 * e).ovo(pele, { ...c.peito, o: mao }, [0.05 * e, 0.054 * e, 0.05 * e]);
  }
}

interface Saia {
  /** Altura da barra em relação ao chão. */
  barra?: number;
  /** Raio da barra. */
  roda?: number;
  pregas?: number;
  debrum?: Material;
  /** Quanto as pregas marcam, de 0 a 1. */
  marca?: number;
}

/** Saia ou parte de baixo de um vestido: sino de pregas da cintura até a barra. */
export function saia({ m, c, k, p }: Gente, material: Material, { barra = 0.06, roda = 0.3, pregas = 11, debrum, marca = 1 }: Saia = {}): void {
  const e = k.escala;
  const cintura = mover(c.quadril, [0, 0.06 * e, 0]);
  const pontas: V3[] = [];
  m.grupo(0.06).cone(material, cintura.o, [cintura.o[0], barra + 0.12, cintura.o[2]], 0.13 * e, roda * 0.72);
  for (let i = 0; i < pregas; i++) {
    const a = (VOLTA * i) / pregas;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const ondula = 0.018 * Math.sin(VOLTA * (p.onda + i * 0.31));
    const fim: V3 = [x * (roda + ondula) + 0.02 * p.lado, barra + (i % 2) * 0.012, z * (roda + ondula) * 0.92];
    const quadril = em(cintura, [x * 0.13 * e, -0.16 * e, z * 0.11 * e]);
    const luz = (i % 2 ? -0.06 : 0.04) * marca;
    m.cone(material, em(cintura, [x * 0.07 * e, 0, z * 0.06 * e]), quadril, 0.065 * e, 0.07 * e, luz).cone(material, quadril, fim, 0.07 * e, 0.055 * e, luz);
    pontas.push(fim);
  }
  if (!debrum) return;
  m.grupo(0.02);
  pontas.forEach((ponta, i) => m.cone(debrum, som(ponta, [0, 0.01, 0]), som(pontas[(i + 1) % pregas]!, [0, 0.01, 0]), 0.064 * e, 0.064 * e));
}

/** Pés que aparecem embaixo de uma saia. */
export function sapatos({ m, c, k }: Gente, material: Material): void {
  for (const [L] of LADOS) {
    const pe = c[`pe${L}`];
    m.grupo(0).cone(material, em(pe, [0, -0.03, 0]), em(pe, [0, -0.045, 0.14 * k.escala]), 0.052, 0.044);
  }
}

export function cinto({ m, c, k }: Gente, material: Material, fivela?: Material, largo = 1): void {
  const e = k.escala;
  m.grupo(0).ovo(material, mover(c.lombar, [0, 0.07 * e, 0]), [0.15 * e * largo, 0.032 * e, 0.126 * e * largo]);
  if (fivela) m.grupo(0).caixa(fivela, mover(c.lombar, [0, 0.07 * e, 0.124 * e * largo]), [0.034, 0.03, 0.014], 0.01);
}

interface Avental {
  /** Sobe até o peito, com alças. */
  inteiro?: boolean;
  largura?: number;
  comprimento?: number;
  /** Quanto fica à frente do corpo. */
  folga?: number;
}

export function avental({ m, c, k, p }: Gente, material: Material, { inteiro = true, largura = 0.24, comprimento = 0.46, folga = 0.125 }: Avental = {}): void {
  const e = k.escala;
  const cintura = mover(c.lombar, [0, 0.05 * e, folga]);
  const meio = mover(cintura, [0, -comprimento * 0.5, 0.03 + 0.008 * p.lado]);
  m.grupo(0.03)
    .caixa(material, mover(cintura, [0, 0, -0.01]), [largura * 0.44, 0.05, 0.024], 0.02)
    .caixa(material, apontar(meio.o, sub(cintura.o, meio.o), c.quadril.x), [largura * 0.5, comprimento * 0.5, 0.02], 0.016);
  // Laço nas costas
  for (const s of [-1, 1]) m.grupo(0).cone(material, em(c.lombar, [0, 0.06 * e, -0.125 * e]), em(c.lombar, [s * 0.07, -0.05, -0.15 * e]), 0.024, 0.014);
  if (!inteiro) return;
  m.grupo(0.03).caixa(material, mover(c.peito, [0, -0.02 * e, folga - 0.02]), [largura * 0.38, 0.14 * e, 0.026], 0.02);
  for (const s of [-1, 1]) m.grupo(0).cone(material, em(c.peito, [s * largura * 0.3, 0.11 * e, folga - 0.01]), em(c.peito, [s * 0.1 * e, 0.24 * e, -0.02]), 0.018, 0.018);
}

/** Um cabo reto preso à mão: devolve os pontos ao longo dele, em metros a partir dela. */
export function cabo({ m }: Gente, material: Material, mao: V3, direcao: V3, [tras, frente]: readonly [number, number], grosso = 0.024): (t: number) => V3 {
  const d = uni(direcao);
  const no = (t: number) => som(mao, vez(d, t));
  m.grupo(0).cone(material, no(-tras), no(frente), grosso, grosso);
  return no;
}
