import { acaso } from '../material.ts';
import type { Modelo } from '../modelo.ts';
import { em, mis, mover, rumo, som, uni, vez, type V3 } from '../vetores.ts';
import { CORPO, type Esqueleto } from './esqueleto.ts';
import { CABELO, COURO } from './materiais.ts';
import { peso, ventoDe } from './panos.ts';
import type { Vestir } from './peca.ts';
import type { Pose } from './poses.ts';

// Cada cabelo tem três partes. A raiz cabe embaixo de qualquer elmo; o topo some com chapéu e capuz;
// o que cai atrás some só com capuz. Assim nada fura a roupa.

export interface Cabelo {
  raiz: Vestir;
  topo?: Vestir;
  atras?: Vestir;
}

const r = CORPO.cabeca;
type Mecha = readonly [raiz: V3, ponta: V3, grossura: number, solta?: number, fina?: number];

/** Ponto da cabeça, em raios dela. */
const ponto = ({ cabeca }: Esqueleto, [x, y, z]: V3): V3 => em(cabeca, [x * r, y * r, z * r]);

function ar(pose: Pose) {
  return {
    sopro: pose.vento * 0.28 * Math.max(0, Math.cos(pose.movimento)),
    deLado: pose.vento * 0.2 * Math.sin(pose.movimento),
    tremor: 0.06 * Math.sin(Math.PI * 2 * pose.onda),
    cai: 0.4 * peso(pose, 1),
  };
}

/** Mechas em ponta, que balançam mais quanto mais soltas. */
function mechas(m: Modelo, c: Esqueleto, pose: Pose, lista: readonly Mecha[], luz = 0): void {
  const { sopro, deLado, tremor, cai } = ar(pose);
  for (const [raiz, [x, y, z], grossura, solta = 0.5, fina = 0.06] of lista) {
    const ponta = ponto(c, [x + (tremor - deLado) * solta, y + (sopro * 0.5 + tremor + cai) * solta, z - sopro * solta]);
    m.cone(CABELO, ponto(c, raiz), ponta, grossura * r, Math.min(fina, grossura) * r, luz);
  }
}

/** O couro cabeludo. Com tamanho 1, é a touca do cabelo de sempre. */
function touca(m: Modelo, { cabeca: c }: Esqueleto, tamanho = 1, maciez = 0.022): void {
  m.grupo(maciez).ovo(CABELO, mover(c, [0, r * 0.3, -r * 0.14]), [r * tamanho, r * 0.86 * tamanho, r * 0.98 * tamanho]);
}

/** Pontas de agulha, como no cabelo do herói de sempre. */
const afiar = (lista: readonly Mecha[]): Mecha[] => lista.map(([a, b, grossura, solta]) => [a, b, grossura, solta, 0.025]);

const espelhar = (lista: readonly Mecha[]): Mecha[] =>
  lista.flatMap(([a, b, ...resto]): Mecha[] => [
    [a, b, ...resto],
    [[-a[0], a[1], a[2]], [-b[0], b[1], b[2]], ...resto],
  ]);

const COSTELETAS: readonly Mecha[] = espelhar([[[0.84, 0.35, -0.08], [1.02, -0.7, 0.08], 0.24, 0.8]]);
const COSTELETAS_CURTAS: readonly Mecha[] = espelhar([[[0.84, 0.35, -0.05], [0.96, -0.28, 0.1], 0.2, 0.2]]);
const FRANJA_SOLTA: readonly Mecha[] = [
  [[-0.52, 0.86, 0.28], [-0.98, 0.2, 0.56], 0.22, 0.6],
  [[-0.24, 0.98, 0.36], [-0.68, 0.42, 0.84], 0.23, 0.6],
  [[0.08, 1, 0.38], [-0.08, 0.26, 1.08], 0.22, 0.6],
  [[0.36, 0.96, 0.34], [0.4, 0.5, 0.94], 0.23, 0.6],
  [[0.62, 0.82, 0.22], [0.96, 0.24, 0.56], 0.21, 0.6],
];
const NUCA: readonly Mecha[] = [
  [[-0.5, 0, -0.7], [-0.62, -0.62, -0.84], 0.3, 0.3],
  [[0, 0, -0.84], [0, -0.72, -0.98], 0.34, 0.3],
  [[0.5, 0, -0.7], [0.62, -0.62, -0.84], 0.3, 0.3],
];

/** Empurra um ponto para fora das costas ou do peito: o cabelo cai por cima da roupa e da capa. */
function foraDoTronco(p: V3, { peito }: Esqueleto, folga: number, lado: 1 | -1): V3 {
  const d: V3 = [p[0] - peito.o[0], p[1] - peito.o[1], p[2] - peito.o[2]];
  const no = (eixo: V3) => d[0] * eixo[0] + d[1] * eixo[1] + d[2] * eixo[2];
  const [x, y, z] = [no(peito.x), no(peito.y), no(peito.z) * lado];
  if (y > 0.3 || y < -0.5 || Math.abs(x) > 0.3 || z >= folga) return p;
  return som(p, vez(peito.z, (folga - z) * lado));
}

interface Queda {
  /** Pela frente do ombro, em vez de nas costas. */
  frente?: boolean;
  abre?: number;
  fase?: number;
  /** Tamanho das ondas do fio. */
  ondas?: number;
  luz?: number;
}

/** Cabelo comprido: pende com o peso, voa na corrida e nunca entra no corpo. */
function queda(
  m: Modelo,
  c: Esqueleto,
  pose: Pose,
  comeco: V3,
  comprimento: number,
  [grosso, fino]: readonly [number, number],
  { frente = false, abre = 0, fase = 0, ondas = 0, luz = 0 }: Queda = {},
): V3[] {
  const partes = Math.max(3, Math.round(comprimento / 0.085));
  const { atras, lado } = ventoDe(pose, 0.1);
  const pontos: V3[] = [ponto(c, comeco)];
  const raio = (k: number) => mis(grosso, fino, k ** 1.4) * r * (1 + ondas * 0.9 * (k > 0 && k < 1 ? 1 : 0));
  for (let i = 0; i < partes; i++) {
    const k = (i + 1) / partes;
    const onda = Math.PI * 2 * (pose.onda - k * 0.6 + fase);
    const forca = Math.min(1, pose.vento * (0.3 + 0.6 * k)) * (frente ? 0.3 : 0.9);
    const balanco = pose.lado * 0.25 * k + 0.14 * k * Math.sin(onda) * (0.3 + forca);
    const ziguezague = ondas * (i % 2 ? 1 : -1) * 0.9;
    const direcao = uni(
      som(
        som(vez(atras, 0.06 + forca * 0.95), vez(lado, balanco)),
        som(rumo(c.peito, [abre + ziguezague, 0, 0]), [0, -(1.08 - forca * 0.72) + 0.12 * k * Math.cos(onda) * forca + peso(pose, k) * 1.3, 0]),
      ),
    );
    const anterior = pontos.at(-1)!;
    const novo = foraDoTronco(som(anterior, vez(direcao, comprimento / partes)), c, frente ? 0.17 + raio(k) * 0.8 : 0.21 + raio(k) * 0.9, frente ? 1 : -1);
    m.cone(CABELO, anterior, novo, raio(i / partes), raio(k), luz + (i % 2 ? ondas * 0.12 : 0));
    pontos.push(novo);
  }
  return pontos;
}

/** Trança: gomos que alternam de lado, com um laço antes da ponta. */
function tranca(m: Modelo, c: Esqueleto, pose: Pose, comeco: V3, comprimento: number, grossura: number, opcoes: Queda): void {
  const guia = new Array<V3>();
  const linha = { cone() {}, grupo() {} } as unknown as Modelo;
  guia.push(...queda(linha, c, pose, comeco, comprimento, [grossura, grossura], opcoes));
  const gomos = (guia.length - 1) * 2;
  const no = (t: number): V3 => {
    const u = Math.min(guia.length - 1.001, t * (guia.length - 1));
    const [a, b] = [guia[Math.floor(u)]!, guia[Math.floor(u) + 1]!];
    return [0, 1, 2].map((e) => mis(a[e]!, b[e]!, u % 1)) as unknown as V3;
  };
  m.grupo(0.006);
  for (let i = 0; i < gomos - 1; i++) {
    const p = som(no((i + 0.5) / gomos), rumo(c.peito, [(i % 2 ? 1 : -1) * grossura * r * 0.35, 0, 0]));
    const raio = grossura * r * (1 - (0.3 * i) / gomos);
    m.ovo(CABELO, { ...c.peito, o: p }, [raio, raio * 0.95, raio], i % 2 ? 0.05 : -0.05);
  }
  m.grupo(0).cone(COURO, no(1 - 1.5 / gomos), no(1 - 0.8 / gomos), grossura * r * 0.75, grossura * r * 0.75);
  m.grupo(0).cone(CABELO, no(1 - 0.8 / gomos), no(1), grossura * r * 0.72, grossura * r * 0.2);
}

/** Cachos: bolinhas espalhadas em volta da cabeça, sem cobrir o rosto. */
function cachos(m: Modelo, c: Esqueleto, quantos: number, raio: number, bola: number, ate: number, maciez = 0.008): void {
  m.grupo(maciez);
  for (let i = 0; i < quantos; i++) {
    const y = 1 - ((i + 0.5) / quantos) * (1 - ate);
    const a = i * 2.39996;
    const plano = Math.sqrt(Math.max(0, 1 - y * y));
    const [x, z] = [Math.sin(a) * plano, Math.cos(a) * plano];
    // A testa e as bochechas ficam livres
    if (y < 0.42 && z > 0.25) continue;
    const solto = raio * (0.96 + 0.1 * acaso(i, 7));
    const b = bola * (0.85 + 0.35 * acaso(i, 3));
    m.ovo(CABELO, mover(c.cabeca, [x * solto * r, (0.24 + y * solto * 0.92) * r, (-0.16 + z * solto) * r]), [b * r, b * r, b * r], 0.1 * (acaso(i, 5) - 0.5));
  }
}

/** Faixa de mechas que cai por igual em volta da cabeça, de um ângulo a outro. */
function cortina(de: number, ate: number, quantas: number, altura: number, raio: number, grossura: number): Mecha[] {
  return Array.from({ length: quantas }, (_, i): Mecha => {
    const a = mis(de, ate, i / (quantas - 1));
    const [x, z] = [Math.sin(a), Math.cos(a)];
    return [[x * raio * 0.86, 0.55, z * raio * 0.84 - 0.12], [x * raio, altura, z * raio - 0.1], grossura, 0.15, grossura * 0.72];
  });
}

const elastico = (m: Modelo, c: Esqueleto, onde: V3, raio: number): void => {
  m.grupo(0).ovo(COURO, mover(c.cabeca, vez(onde, r)), [raio * r, raio * r, raio * r]);
};

const PRESO: readonly Mecha[] = [
  ...espelhar([[[0.5, 0.95, 0.35], [0.9, 0.32, 0.38], 0.2, 0.2], [[0.86, 0.3, 0.1], [0.94, -0.35, 0.3], 0.12, 0.7, 0.04]]),
  [[0.1, 1.02, 0.35], [-0.42, 0.52, 0.86], 0.2, 0.3],
];

/** Na ordem da lista de cabelos de `docs/conteudo/aparencia.json`. */
export const CABELOS: Readonly<Record<string, Cabelo>> = {
  raspado: {
    raiz: (m, { cabeca: c }) => m.grupo(0).ovo(CABELO, mover(c, [0, r * 0.24, -r * 0.17]), [r * 0.89, r * 0.84, r * 0.86], -0.05),
  },
  curtoSimples: {
    raiz(m, c, pose) {
      touca(m, c, 1);
      mechas(m, c, pose, [
        [[-0.62, 0.84, 0.22], [-0.86, 0.34, 0.6], 0.24, 0.2],
        [[-0.3, 0.98, 0.34], [-0.58, 0.42, 0.88], 0.26, 0.2],
        [[0.05, 1, 0.38], [-0.16, 0.46, 1.02], 0.26, 0.2],
        [[0.4, 0.95, 0.34], [0.34, 0.48, 0.98], 0.26, 0.2],
        [[0.66, 0.84, 0.24], [0.84, 0.38, 0.64], 0.24, 0.2],
        ...COSTELETAS_CURTAS,
        ...NUCA,
      ]);
    },
    topo(m, c, pose) {
      m.grupo(0.03);
      mechas(m, c, pose, [
        [[0.2, 0.95, 0.1], [0.5, 1.2, 0.34], 0.34, 0.5],
        [[-0.3, 0.95, -0.1], [-0.2, 1.24, 0.2], 0.36, 0.5],
        [[0, 0.8, -0.5], [0.3, 1.12, -0.5], 0.36, 0.5],
      ]);
    },
  },
  curtoEspetado: {
    raiz(m, c, pose) {
      touca(m, c);
      mechas(m, c, pose, afiar([...FRANJA_SOLTA, ...COSTELETAS]));
    },
    topo(m, c, pose) {
      m.grupo(0.022);
      mechas(m, c, pose, afiar([
        [[0.1, 0.92, 0.1], [0.62, 1.42, 0.02], 0.4, 1.3],
        [[-0.28, 0.9, 0.05], [-0.46, 1.44, -0.3], 0.42, 1.3],
        [[0.42, 0.8, -0.2], [1.04, 1.02, -0.6], 0.4, 1.3],
        [[0, 0.84, -0.38], [0.16, 1.36, -0.98], 0.44, 1.4],
        [[-0.45, 0.74, -0.25], [-1.06, 1.08, -0.66], 0.38, 1.3],
      ]));
    },
    atras(m, c, pose) {
      m.grupo(0.022);
      mechas(m, c, pose, afiar([
        [[-0.6, 0.5, -0.55], [-1.12, 0.66, -1.16], 0.32, 1.4],
        [[0.62, 0.42, -0.6], [1.14, 0.44, -1.22], 0.32, 1.4],
        [[-0.42, 0.05, -0.8], [-0.72, -0.42, -1.36], 0.32, 1.5],
        [[0.42, 0.05, -0.8], [0.72, -0.46, -1.36], 0.32, 1.5],
        [[0, 0.2, -0.86], [0, -0.18, -1.6], 0.34, 1.5],
        [[-0.2, -0.25, -0.76], [-0.28, -0.98, -1.1], 0.3, 1.5],
        [[0.25, -0.25, -0.76], [0.34, -0.98, -1.1], 0.3, 1.5],
      ]));
    },
  },
  franjaReta: {
    raiz(m, c, pose) {
      touca(m, c, 1.02);
      mechas(m, c, pose, [...cortina(-0.72, 0.72, 7, 0.3, 1.02, 0.2), ...cortina(0.95, 1.6, 4, -0.62, 1.04, 0.24), ...cortina(-0.95, -1.6, 4, -0.62, 1.04, 0.24)]);
    },
    atras(m, c, pose) {
      m.grupo(0.04);
      mechas(m, c, pose, cortina(1.7, 4.58, 9, -0.8, 1.06, 0.3));
    },
  },
  franjaDeLado: {
    raiz(m, c, pose) {
      touca(m, c, 1);
      // Repartido à direita: tudo cai para a esquerda e termina embaixo da têmpora
      mechas(m, c, pose, [
        [[-0.45, 1.02, 0.25], [0.3, 0.6, 0.96], 0.26, 0.3],
        [[-0.3, 1.05, 0.15], [0.78, 0.38, 0.78], 0.3, 0.4],
        [[-0.1, 1.04, 0], [1.06, -0.1, 0.5], 0.34, 0.6],
        [[-0.55, 0.96, 0.2], [-0.94, 0.3, 0.46], 0.22, 0.3],
        ...COSTELETAS_CURTAS,
        ...NUCA,
      ]);
    },
    topo(m, c, pose) {
      m.grupo(0.04);
      mechas(m, c, pose, [
        [[-0.35, 0.95, 0.05], [0.55, 1.18, 0.3], 0.34, 0.5, 0.2],
        [[-0.3, 0.9, -0.35], [0.7, 1.02, -0.3], 0.36, 0.5, 0.2],
      ]);
    },
  },
  tigela: {
    raiz(m, c, pose) {
      touca(m, c, 1.04);
      mechas(m, c, pose, cortina(-0.78, 0.78, 8, 0.28, 1.04, 0.2));
      mechas(m, c, pose, [...cortina(0.9, 1.7, 4, -0.06, 1.08, 0.24), ...cortina(-0.9, -1.7, 4, -0.06, 1.08, 0.24)]);
    },
    atras(m, c, pose) {
      m.grupo(0.03);
      mechas(m, c, pose, cortina(1.7, 4.58, 10, -0.14, 1.1, 0.27));
    },
  },
  onduladoCurto: {
    raiz(m, c, pose) {
      touca(m, c, 0.98);
      mechas(m, c, pose, [
        [[-0.1, 1.05, 0.3], [-0.55, 0.72, 0.8], 0.26, 0.2, 0.24],
        [[-0.55, 0.72, 0.8], [-0.86, 0.32, 0.5], 0.24, 0.3, 0.1],
        [[0, 1.05, 0.3], [0.45, 0.7, 0.86], 0.28, 0.2, 0.24],
        [[0.45, 0.7, 0.86], [0.9, 0.4, 0.56], 0.24, 0.3, 0.1],
        ...COSTELETAS_CURTAS,
      ]);
    },
    topo: (m, c) => cachos(m, c, 16, 1.06, 0.34, 0.25, 0.02),
    atras(m, c, pose) {
      m.grupo(0.015);
      mechas(m, c, pose, [
        ...espelhar([
          [[0.75, 0.2, -0.45], [1.02, -0.2, -0.66], 0.3, 0.5, 0.22],
          [[1.02, -0.2, -0.66], [0.82, -0.62, -0.78], 0.22, 0.7, 0.08],
          [[0.35, 0, -0.85], [0.5, -0.5, -1.06], 0.3, 0.5, 0.2],
          [[0.5, -0.5, -1.06], [0.26, -0.86, -1.02], 0.2, 0.7, 0.08],
        ]),
        [[0, 0.1, -0.9], [0.05, -0.62, -1.12], 0.32, 0.6, 0.12],
      ]);
    },
  },
  cacheadoCheio: {
    raiz(m, c) {
      touca(m, c, 1);
      m.grupo(0.008);
      for (const [x, y, z] of [[-0.72, 0.5, 0.56], [-0.38, 0.62, 0.84], [0.02, 0.62, 0.94], [0.42, 0.6, 0.84], [0.74, 0.48, 0.54], [0.98, 0.1, 0.1], [-0.98, 0.1, 0.1], [1, -0.28, 0], [-1, -0.28, 0]] as const) {
        m.ovo(CABELO, mover(c.cabeca, [x * r, y * r, z * r]), [0.23 * r, 0.22 * r, 0.23 * r], x > 0 ? 0.04 : -0.03);
      }
    },
    topo: (m, c) => cachos(m, c, 34, 1.2, 0.36, 0.1),
    atras(m, c) {
      m.grupo(0.008);
      for (let i = 0; i < 22; i++) {
        const a = mis(1.5, 4.78, (i % 8) / 7) + (Math.floor(i / 8) % 2) * 0.2;
        const y = 0.1 - Math.floor(i / 8) * 0.42;
        const b = 0.34 + 0.08 * acaso(i, 2);
        m.ovo(CABELO, mover(c.cabeca, [Math.sin(a) * 1.14 * r, y * r, (Math.cos(a) * 1.1 - 0.16) * r]), [b * r, b * r, b * r], 0.1 * (acaso(i, 9) - 0.5));
      }
    },
  },
  crespoRedondo: {
    raiz: (m, c) => touca(m, c, 1.03),
    topo(m, c) {
      m.grupo(0.03).ovo(CABELO, mover(c.cabeca, [0, r * 0.66, -r * 0.3]), [r * 1.42, r * 1.22, r * 1.26]);
      cachos(m, c, 60, 1.46, 0.2, 0.05, 0.02);
    },
    atras: (m, c) =>
      m.grupo(0.03).ovo(CABELO, mover(c.cabeca, [0, -r * 0.02, -r * 0.5]), [r * 1.2, r * 0.8, r * 0.82]),
  },
  trancasRente: {
    raiz(m, c) {
      m.grupo(0).ovo(CABELO, mover(c.cabeca, [0, r * 0.2, -r * 0.1]), [r * 0.91, r * 0.88, r * 0.88], -0.16);
      // Fileiras da testa até a nuca, em cima da risca escura do couro cabeludo
      for (const x of [-0.72, -0.44, -0.15, 0.15, 0.44, 0.72]) {
        m.grupo(0.006);
        const largura = Math.sqrt(1 - x * x);
        for (let i = 0; i < 9; i++) {
          const a = mis(0.72, 2.9, i / 8);
          const p: V3 = [x * r, (0.2 + Math.sin(a) * largura * 0.94) * r, (-0.1 + Math.cos(a) * largura * 0.97) * r];
          m.ovo(CABELO, mover(c.cabeca, p), [0.125 * r, 0.125 * r, 0.15 * r], i % 2 ? 0.1 : 0);
        }
      }
    },
    atras(m, c, pose) {
      for (const x of [-0.6, -0.2, 0.2, 0.6]) {
        m.grupo(0.01);
        queda(m, c, pose, [x, -0.1, -0.86 + Math.abs(x) * 0.25], 0.26, [0.16, 0.1], { fase: x * 0.2, abre: x * 0.2, luz: 0.04 });
      }
    },
  },
  raboBaixo: {
    raiz(m, c, pose) {
      touca(m, c, 0.99);
      mechas(m, c, pose, PRESO);
    },
    atras(m, c, pose) {
      m.grupo(0.03);
      mechas(m, c, pose, [[[0, 0.1, -0.8], [0, -0.28, -1.12], 0.44, 0, 0.2]]);
      m.grupo(0.02);
      queda(m, c, pose, [0, -0.32, -1.14], 0.42, [0.3, 0.07]);
      elastico(m, c, [0, -0.3, -1.12], 0.22);
    },
  },
  raboAlto: {
    raiz(m, c, pose) {
      touca(m, c, 0.99);
      mechas(m, c, pose, PRESO);
    },
    topo(m, c, pose) {
      m.grupo(0.03);
      mechas(m, c, pose, [[[0, 0.75, -0.6], [0, 0.92, -1.02], 0.5, 0, 0.24]]);
      // Sobe antes de cair: é o que o deixa diferente do rabo baixo de qualquer lado
      m.grupo(0.03);
      const { sopro } = ar(pose);
      m.cone(CABELO, ponto(c, [0, 0.92, -1.02]), ponto(c, [0, 1.1 + sopro * 0.4, -1.46]), 0.26 * r, 0.38 * r);
      queda(m, c, pose, [0, 1.1 + sopro * 0.4, -1.46], 0.52, [0.38, 0.06]);
      elastico(m, c, [0, 0.94, -1.04], 0.26);
    },
  },
  coque: {
    raiz(m, c, pose) {
      touca(m, c, 0.99);
      mechas(m, c, pose, PRESO);
    },
    topo(m, c) {
      m.grupo(0.012)
        .ovo(CABELO, mover(c.cabeca, [0, r * 1.0, -r * 0.98]), [r * 0.5, r * 0.46, r * 0.46])
        .ovo(CABELO, mover(c.cabeca, [r * 0.14, r * 1.12, -r * 1.02]), [r * 0.4, r * 0.38, r * 0.4], 0.1);
      m.grupo(0).cone(COURO, ponto(c, [-0.16, 0.72, -0.76]), ponto(c, [0.16, 0.72, -0.76]), 0.34 * r, 0.34 * r);
      m.grupo(0).cone(CABELO, ponto(c, [0.3, 1.25, -1.26]), ponto(c, [0.62, 1.42, -1.46]), 0.1 * r, 0.02 * r);
    },
  },
  duasTrancas: {
    raiz(m, c, pose) {
      touca(m, c, 1);
      mechas(m, c, pose, [...espelhar([[[0.06, 1.02, 0.35], [0.62, 0.5, 0.82], 0.24, 0.2], [[0.4, 0.95, 0.25], [0.98, 0.05, 0.38], 0.26, 0.2]])]);
    },
    atras(m, c, pose) {
      for (const s of [-1, 1]) {
        m.grupo(0.02).cone(CABELO, ponto(c, [s * 0.8, 0.1, -0.3]), ponto(c, [s * 1.0, -0.42, 0.02]), 0.34 * r, 0.24 * r);
        tranca(m, c, pose, [s * 1.0, -0.4, 0.05], 0.42, 0.23, { frente: true, abre: s * 0.12, fase: s * 0.06 });
      }
    },
  },
  longoLiso: {
    raiz(m, c, pose) {
      touca(m, c, 1.02);
      mechas(m, c, pose, [...espelhar([[[0.02, 1.04, 0.35], [0.66, 0.56, 0.8], 0.26, 0.2], [[0.4, 0.98, 0.25], [1, 0.02, 0.42], 0.28, 0.2]])]);
    },
    atras(m, c, pose) {
      m.grupo(0.05);
      for (const x of [-0.78, -0.4, 0, 0.4, 0.78]) {
        queda(m, c, pose, [x, 0.1, -0.84 + Math.abs(x) * 0.4], 0.62 - Math.abs(x) * 0.08, [0.42, 0.2], { abre: x * 0.1, fase: x * 0.05 });
      }
      for (const s of [-1, 1]) {
        m.grupo(0.02);
        queda(m, c, pose, [s * 0.94, 0.05, 0.16], 0.4, [0.2, 0.06], { frente: true, abre: s * 0.06 });
      }
    },
  },
  longoOndulado: {
    raiz(m, c, pose) {
      touca(m, c, 1.04);
      mechas(m, c, pose, [
        [[-0.3, 1.06, 0.3], [0.45, 0.72, 0.9], 0.28, 0.2, 0.22],
        [[0.45, 0.72, 0.9], [0.96, 0.2, 0.56], 0.24, 0.3, 0.16],
        [[-0.35, 1.04, 0.3], [-0.82, 0.6, 0.66], 0.26, 0.2, 0.2],
        [[-0.82, 0.6, 0.66], [-1, 0.06, 0.4], 0.22, 0.3, 0.16],
      ]);
    },
    atras(m, c, pose) {
      for (const [i, x] of [-0.92, -0.5, 0, 0.5, 0.92].entries()) {
        m.grupo(0.022);
        queda(m, c, pose, [x, 0.15, -0.8 + Math.abs(x) * 0.5], 0.6 - Math.abs(x) * 0.08, [0.4, 0.14], {
          abre: x * 0.28, fase: x * 0.08, ondas: i % 2 ? 0.34 : -0.34, luz: i % 2 ? 0.05 : -0.02,
        });
      }
      for (const s of [-1, 1]) {
        m.grupo(0.02);
        queda(m, c, pose, [s * 0.98, 0.05, 0.12], 0.42, [0.24, 0.1], { frente: true, abre: s * 0.12, ondas: s * 0.3 });
      }
    },
  },
  longoMeiaPresa: {
    raiz(m, c, pose) {
      touca(m, c, 1);
      mechas(m, c, pose, PRESO);
    },
    topo(m, c) {
      m.grupo(0.012).ovo(CABELO, mover(c.cabeca, [0, r * 1.02, -r * 0.9]), [r * 0.38, r * 0.34, r * 0.34], 0.06);
      m.grupo(0).cone(COURO, ponto(c, [-0.14, 0.78, -0.76]), ponto(c, [0.14, 0.78, -0.76]), 0.24 * r, 0.24 * r);
      // Dois cordões puxados das têmporas até o nó
      for (const s of [-1, 1]) {
        m.grupo(0.01).cone(CABELO, ponto(c, [s * 0.9, 0.5, 0.2]), ponto(c, [s * 0.72, 0.84, -0.5]), 0.16 * r, 0.16 * r, 0.08)
          .cone(CABELO, ponto(c, [s * 0.72, 0.84, -0.5]), ponto(c, [s * 0.15, 0.86, -0.96]), 0.16 * r, 0.16 * r, 0.08);
      }
    },
    atras(m, c, pose) {
      m.grupo(0.045);
      for (const x of [-0.72, -0.36, 0, 0.36, 0.72]) {
        queda(m, c, pose, [x, 0.05, -0.84 + Math.abs(x) * 0.4], 0.5 - Math.abs(x) * 0.12, [0.38, 0.12], { abre: x * 0.14, fase: x * 0.05 });
      }
    },
  },
  moicano: {
    raiz: (m, { cabeca: c }) => m.grupo(0).ovo(CABELO, mover(c, [0, r * 0.24, -r * 0.17]), [r * 0.89, r * 0.84, r * 0.86], -0.22),
    topo(m, c, pose) {
      m.grupo(0.012);
      mechas(m, c, pose, [
        [[0, 0.88, 0.5], [0.04, 1.3, 0.86], 0.36, 0.5, 0.1],
        [[0, 0.96, 0.24], [-0.05, 1.58, 0.4], 0.4, 0.6, 0.12],
        [[0, 0.96, -0.1], [0.05, 1.68, -0.14], 0.42, 0.7, 0.12],
        [[0, 0.9, -0.45], [-0.04, 1.54, -0.74], 0.4, 0.7, 0.12],
      ]);
    },
    atras(m, c, pose) {
      m.grupo(0.012);
      mechas(m, c, pose, [
        [[0, 0.65, -0.78], [0, 1.16, -1.36], 0.32, 0.8, 0.06],
        [[0, 0.25, -0.92], [0, 0.44, -1.6], 0.3, 0.8, 0.06],
        [[0, -0.15, -0.9], [0, -0.34, -1.5], 0.26, 0.8, 0.06],
      ]);
    },
  },
};

