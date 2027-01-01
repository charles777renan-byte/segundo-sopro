import { PELE } from '../heroi/materiais.ts';
import { hex, type Material } from '../material.ts';
import { em, mover, rumo, uni, type V3 } from '../vetores.ts';
import { naCabeca, type Gente } from './gente.ts';

/** Cor da íris, escura e clara. O azul-esverdeado dos olhos é só de quem joga. */
export const IRIS = {
  castanha: ['#6b3a1e', '#c08850'],
  cinza: ['#4a5068', '#a4aabf'],
  mel: ['#8a5a14', '#e0b04a'],
  azul: ['#34508c', '#8fb0e0'],
  violeta: ['#553a78', '#a48cc8'],
} as const;

const CILIO = 0x23122b;

type Olhar = 'vivo' | 'cansado' | 'severo' | 'fechado';

interface Cara {
  pele?: Material;
  iris?: keyof typeof IRIS;
  olhar?: Olhar;
  /** Nariz de gente velha, que aparece de lado. */
  nariz?: number;
  sorriso?: boolean;
  cilio?: number;
}

/** Olho direito, visto de frente. O lado de fora do rosto fica à esquerda do desenho. */
const OLHOS: Record<Olhar, { perto: readonly string[]; longe: readonly string[]; perfil: readonly string[] }> = {
  vivo: { perto: ['EEE', 'BEC', '.CL'], longe: ['EEE', 'CEB', 'LC.'], perfil: ['EE', 'EC', '.L'] },
  cansado: { perto: ['...', 'EEE', 'BCE', '.R.'], longe: ['...', 'EEE', 'ECB', '.R.'], perfil: ['..', 'EE', 'CE', 'R.'] },
  severo: { perto: ['E..', 'EEE', 'BCE'], longe: ['..E', 'EEE', 'ECB'], perfil: ['E.', 'EE', 'CE'] },
  fechado: { perto: ['...', '...', 'EEE'], longe: ['...', '...', 'EEE'], perfil: ['..', '..', 'EE'] },
};

export function rosto(g: Gente, { pele = PELE, iris = 'castanha', olhar = 'vivo', nariz = 0, sorriso = false, cilio = CILIO }: Cara = {}): void {
  const { m, c, k } = g;
  const r = k.cabeca;
  const h = naCabeca(g);
  m.grupo(0).cone(pele, em(c.peito, [0, k.tronco * 0.45, 0]), c.pescoco, 0.052, 0.05);
  m.grupo(0.05)
    .ovo(pele, mover(c.cabeca, [0, r * 0.08, 0]), [r * 0.86, r * 0.92, r * 0.9])
    .cone(pele, h(0, -0.28, 0.22), h(0, -0.72, 0.46), r * 0.6, r * 0.2);
  for (const s of [-1, 1]) m.grupo(0.02).ovo(pele, mover(c.cabeca, [s * r * 0.86, -r * 0.18, -r * 0.02]), [0.022, 0.042, 0.034]);
  if (nariz) m.grupo(0.01).cone(pele, h(0, -0.12, 0.84), h(0, -0.36, 0.92 + 0.22 * nariz), r * 0.1, r * (0.1 + 0.07 * nariz), 0.06);

  const [escura, clara] = IRIS[iris];
  const cores = { E: cilio, B: 0xffffff, C: hex(escura), L: hex(clara), R: pele.tons[0]! };
  for (const s of [-1, 1]) {
    m.carimbo({
      p: h(s * 0.4, -0.2, 0.84),
      normal: uni(rumo(c.cabeca, [s * 0.55, -0.05, 1])),
      folga: 0.12,
      minimo: 0.12,
      cores,
      desenho: (frente, lado) => {
        const { perto, longe, perfil } = OLHOS[olhar];
        if (frente <= 0.6) return lado * s > 0 ? perfil : perfil.map(espelhar);
        // O branco do olho fica do lado de dentro do rosto
        return s < 0 ? longe : perto;
      },
    });
  }
  m.carimbo({
    p: h(0.02, -0.62, 0.8),
    normal: rumo(c.cabeca, [0, 0, 1]),
    folga: 0.12,
    minimo: 0.5,
    cores,
    desenho: sorriso ? ['R..R', '.RR.'] : ['RR'],
  });
}

const espelhar = (linha: string): string => [...linha].reverse().join('');

/** Risco fino na pele, de um ponto a outro da cabeça. */
export function cicatriz(g: Gente, pele: Material, de: V3, ate: V3): void {
  const h = naCabeca(g);
  g.m.grupo(0).cone({ ...pele, tons: [pele.tons[0]!], leve: 1 }, h(...de), h(...ate), 0.02, 0.016);
}
