import { hex } from '../material.ts';
import type { Modelo } from '../modelo.ts';
import { em, inclinar, misV, mover, rumo, uni, type V3 } from '../vetores.ts';
import { CORPO, type Esqueleto } from './esqueleto.ts';
import { CABELO, CALCA, PELE, SOPRO } from './materiais.ts';
import { fita, peso } from './panos.ts';
import type { Pose } from './poses.ts';

/** Cada lado do corpo e para onde ele fica em x. */
export const LADOS = [
  ['E', 1],
  ['D', -1],
] as const;

export function calca(m: Modelo, c: Esqueleto): void {
  for (const [L] of LADOS) {
    m.grupo(0.05)
      .cone(CALCA, c[`qua${L}`], c[`joe${L}`], 0.098, 0.066)
      .cone(CALCA, c[`joe${L}`], misV(c[`joe${L}`], c[`tor${L}`], 0.35), 0.068, 0.066);
  }
}

/** Acompanha a alma: aparece com qualquer roupa. */
export function cachecol(m: Modelo, { peito }: Esqueleto, pose: Pose): void {
  m.grupo(0.05)
    .ovo(SOPRO, inclinar(mover(peito, [0, 0.235, 0.005]), 0.15), [0.13, 0.05, 0.115])
    .ovo(SOPRO, mover(peito, [0.03, 0.185, 0.09]), [0.07, 0.045, 0.042]);
  m.grupo(0.03);
  fita(m, SOPRO, em(peito, [0.05, 0.23, -0.09]), 0.95, 8, [0.042, 0.034], pose, { luz: 0.06 });
  m.grupo(0.03);
  fita(m, SOPRO, em(peito, [-0.02, 0.23, -0.09]), 0.72, 6, [0.038, 0.028], pose, { fase: 0.28 });
}

type Mecha = readonly [raiz: V3, ponta: V3, grossura: number, solta: number];
/** Mechas: de onde saem e até onde vão, em raios da cabeça; a grossura na raiz; quanto o vento as leva. */
const MECHAS = {
  /** Alta o bastante para os olhos aparecerem. */
  franja: [
    [[-0.52, 0.86, 0.28], [-0.98, 0.2, 0.56], 0.22, 0.6],
    [[-0.24, 0.98, 0.36], [-0.68, 0.42, 0.84], 0.23, 0.6],
    [[0.08, 1, 0.38], [-0.08, 0.26, 1.08], 0.22, 0.6],
    [[0.36, 0.96, 0.34], [0.4, 0.5, 0.94], 0.23, 0.6],
    [[0.62, 0.82, 0.22], [0.96, 0.24, 0.56], 0.21, 0.6],
  ],
  costeletas: [
    [[-0.84, 0.35, -0.08], [-1.02, -0.7, 0.08], 0.24, 0.8],
    [[0.84, 0.35, -0.08], [1.02, -0.7, 0.08], 0.24, 0.8],
  ],
  topo: [
    [[0.1, 0.92, 0.1], [0.62, 1.42, 0.02], 0.4, 1.3],
    [[-0.28, 0.9, 0.05], [-0.46, 1.44, -0.3], 0.42, 1.3],
    [[0.42, 0.8, -0.2], [1.04, 1.02, -0.6], 0.4, 1.3],
    [[0, 0.84, -0.38], [0.16, 1.36, -0.98], 0.44, 1.4],
    [[-0.45, 0.74, -0.25], [-1.06, 1.08, -0.66], 0.38, 1.3],
  ],
  atras: [
    [[-0.6, 0.5, -0.55], [-1.12, 0.66, -1.16], 0.32, 1.4],
    [[0.62, 0.42, -0.6], [1.14, 0.44, -1.22], 0.32, 1.4],
    [[-0.42, 0.05, -0.8], [-0.72, -0.42, -1.36], 0.32, 1.5],
    [[0.42, 0.05, -0.8], [0.72, -0.46, -1.36], 0.32, 1.5],
    [[0, 0.2, -0.86], [0, -0.18, -1.6], 0.34, 1.5],
    [[-0.2, -0.25, -0.76], [-0.28, -0.98, -1.1], 0.3, 1.5],
    [[0.25, -0.25, -0.76], [0.34, -0.98, -1.1], 0.3, 1.5],
  ],
} satisfies Record<string, readonly Mecha[]>;
type Parte = keyof typeof MECHAS;
export const CABELO_INTEIRO: readonly Parte[] = ['franja', 'costeletas', 'topo', 'atras'];

export const CORES_DO_OLHO = {
  E: hex('#23122b'),
  B: hex('#ffffff'),
  C: hex('#1897a8'),
  L: hex('#6ff0dc'),
  R: hex('#a8574f'),
};

/** O elmo diz que partes do cabelo aparecem por fora dele. */
export function cabeca(m: Modelo, corpo: Esqueleto, pose: Pose, cabelo = CABELO_INTEIRO): void {
  const { peito, pescoco, cabeca: c } = corpo;
  const r = CORPO.cabeca;
  const h = (x: number, y: number, z: number) => em(c, [x * r, y * r, z * r]);
  m.grupo(0).cone(PELE, em(peito, [0, 0.2, 0]), pescoco, 0.05, 0.05);
  rosto(m, corpo);
  orelhasHumanas(m, corpo);

  const sopro = pose.vento * 0.28 * Math.max(0, Math.cos(pose.movimento));
  const deLado = pose.vento * 0.2 * Math.sin(pose.movimento);
  const tremor = 0.06 * Math.sin(Math.PI * 2 * pose.onda);
  const cai = 0.4 * peso(pose, 1);
  m.grupo(0.022).ovo(CABELO, mover(c, [0, r * 0.3, -r * 0.14]), [r, r * 0.86, r * 0.98]);
  for (const [raiz, [x, y, z], grossura, solta] of cabelo.flatMap((parte): readonly Mecha[] => MECHAS[parte])) {
    const ponta = h(
      x + (tremor - deLado) * solta,
      y + (sopro * 0.5 + tremor + cai) * solta,
      z - sopro * solta,
    );
    m.cone(CABELO, h(...raiz), ponta, grossura * r, 0.025 * r);
  }
}

export function orelhasHumanas(m: Modelo, { cabeca: c }: Esqueleto): void {
  const r = CORPO.cabeca;
  for (const s of [-1, 1]) m.grupo(0.02).ovo(PELE, mover(c, [s * r * 0.86, -r * 0.18, -r * 0.02]), [0.022, 0.042, 0.034]);
}

/** A cabeça sem cabelo nem orelhas, com olhos e boca. */
export function rosto(m: Modelo, { cabeca: c }: Esqueleto, _pose?: Pose): void {
  const r = CORPO.cabeca;
  const h = (x: number, y: number, z: number) => em(c, [x * r, y * r, z * r]);
  m.grupo(0.05)
    .ovo(PELE, mover(c, [0, r * 0.08, 0]), [r * 0.86, r * 0.92, r * 0.9])
    .cone(PELE, h(0, -0.28, 0.22), h(0, -0.72, 0.46), r * 0.6, r * 0.2);
  for (const s of [-1, 1]) {
    m.carimbo({
      p: h(s * 0.4, -0.2, 0.84),
      normal: uni(rumo(c, [s * 0.55, -0.05, 1])),
      folga: 0.12,
      minimo: 0.12,
      cores: CORES_DO_OLHO,
      desenho: (frente, lado) => {
        if (frente <= 0.6) return ['EE', 'EC', '.L'];
        return lado * s > 0 || Math.abs(lado) < 0.1 ? ['EEE', 'BEC', '.CL'] : ['EEE', 'CEB', 'LC.'];
      },
    });
  }
  m.carimbo({
    p: h(0.02, -0.62, 0.8),
    normal: rumo(c, [0, 0, 1]),
    folga: 0.12,
    minimo: 0.5,
    cores: CORES_DO_OLHO,
    desenho: ['RR'],
  });
}
