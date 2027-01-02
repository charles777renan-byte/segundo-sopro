import { acaso, type Material } from '../material.ts';
import { base, em, mover, som, type Base, type V3 } from '../vetores.ts';
import { liso, type Obra, type Pintor } from './obra.ts';
import { canteiro, chapa, lanterna } from './pecas.ts';
import { pedras, PX, PY, tabuas } from './texturas.ts';
import { CANTARIA, FERRO, FOLHA_VERDE, PETALA_AMARELA, PETALA_CREME, PETALA_LILAS, PETALA_ROSA, TABUA, VIGA } from './tintas.ts';

// O que se pendura e se encosta nas paredes. Tudo é dito em metros na parede: da esquerda para a direita
// de quem olha, e do chão para cima.

/** Base com x ao longo da parede, para a direita de quem olha, e z para fora. A origem é o canto de baixo. */
export interface Parede extends Base {
  comprimento: number;
}

/** As duas paredes que a câmera vê, de uma construção de `x0..x1` por `z0..z1`. */
export function paredes([x0, x1]: readonly [number, number], [z0, z1]: readonly [number, number], y = 0): { naX: Parede; naZ: Parede } {
  return {
    naZ: { o: [x0, y, z1], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], comprimento: x1 - x0 },
    naX: { o: [x1, y, z1], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0], comprimento: z1 - z0 },
  };
}

/** Caixa encostada na parede: meio na horizontal, altura do pé, e quanto sai. */
export function encostar(o: Obra, p: Parede, u: number, v: number, [largura, alto, sai]: V3, faces: Parameters<Obra['bloco']>[2], desde = 0): void {
  o.bloco(mover(p, [u, v + alto / 2, desde + sai / 2]), [largura / 2, alto / 2, sai / 2], faces);
}

/** Embaixo de outra pintura, um pé de pedra. */
export const comPeDePedra =
  (acima: Pintor, alto = 0.45, m: Material = CANTARIA): Pintor => {
    const pe = pedras(m, { fiada: alto / 2, menor: 0.3, maior: 0.6, semente: 8 });
    return (u, v, q) => (v < alto ? pe(u, v, q) : v < alto + PY ? { m: VIGA, luz: -0.2 } : acima(u, v, q));
  };

export const FLORES_DA_CIDADE = [PETALA_ROSA, PETALA_CREME, PETALA_LILAS, PETALA_AMARELA] as const;

export function floreira(o: Obra, p: Parede, u: number, v: number, largura: number, semente = 0): void {
  encostar(o, p, u, v - 0.24, [largura, 0.2, 0.24], tabuas(TABUA, { largura: 0.3, deitadas: true, semente }), 0.01);
  canteiro(o, { ...p, o: em(p, [u, v - 0.07, 0.13]) }, largura - 0.06, 0.16, 0.2, FLORES_DA_CIDADE, semente);
}

export function degrau(o: Obra, p: Parede, u: number, largura: number, quantos = 1): void {
  for (let i = 0; i < quantos; i++) {
    encostar(o, p, u, 0, [largura + i * 0.24, 0.15 * (quantos - i), 0.26 * (i + 1)], liso(CANTARIA, 0.05));
  }
}

/** Lampião em um braço de ferro. */
export function lampiao(o: Obra, p: Parede, u: number, v: number, tamanho = 1): void {
  const fora = 0.32;
  o.barra(em(p, [u, v, 0]), em(p, [u, v + 0.06, fora]), 0.025, liso(FERRO));
  o.barra(em(p, [u, v - 0.2, 0.01]), em(p, [u, v + 0.03, fora * 0.7]), 0.02, liso(FERRO));
  lanterna(o, em(p, [u, v - 0.3 * tamanho, fora]), tamanho);
}

/** Placa de madeira pendurada, perpendicular à parede, com um desenho dos dois lados. */
export function placaPendurada(o: Obra, p: Parede, u: number, v: number, desenho: Pintor, largura = 0.8, alto = 0.66): void {
  const fora = largura + 0.25;
  o.barra(em(p, [u, v, 0]), em(p, [u, v, fora]), 0.035, liso(FERRO, 0.05));
  for (const z of [0.3, fora - 0.16]) o.barra(em(p, [u, v, z]), em(p, [u, v - 0.16, z]), 0.016, liso(FERRO));
  const b: Base = { o: em(p, [u, v - 0.14 - alto / 2, 0.14 + largura / 2]), x: p.z, y: p.y, z: som([0, 0, 0], [-p.x[0], 0, -p.x[2]]) };
  const [l, a] = [largura / 2, alto / 2];
  // Pintada pelo lado que se vê
  const face: Pintor = (x, y, q) => {
    const borda = Math.min(l - Math.abs(x), a - Math.abs(y));
    if (borda < 0.055) return { m: VIGA, luz: 0.1 };
    return desenho(x, y, q) ?? { m: TABUA, luz: 0.06 };
  };
  chapa(o, b, [[-l, -a], [l, -a], [l, a], [-l, a]], 0.07, face, face);
}

/** Hera que sobe a parede. Cada ponto é o meio de um tufo. */
export function hera(o: Obra, p: Parede, pontos: readonly (readonly [u: number, v: number, r: number])[], semente = 0): void {
  pontos.forEach(([u, v, r], i) => {
    const folhas = Math.ceil(r * 16);
    o.junto(() => {
      for (let k = 0; k < folhas; k++) {
        const a = k * 2.4;
        const longe = r * Math.sqrt(k / folhas);
        const t = 0.1 + 0.05 * acaso(k, i, semente);
        o.bola(em(p, [u + Math.sin(a) * longe, v + Math.cos(a) * longe, 0.03]), [t, t * 0.9, t], liso(FOLHA_VERDE, (acaso(k, i, semente + 1) - 0.5) * 0.2));
      }
    });
  });
}

/** Fileira de vigas que sustenta um andar que avança. */
export function cachorros(o: Obra, p: Parede, v: number, sai: number, passo = 0.72): void {
  const quantos = Math.round(p.comprimento / passo);
  for (let i = 0; i <= quantos; i++) encostar(o, p, 0.1 + (i * (p.comprimento - 0.2)) / quantos, v - 0.2, [0.15, 0.2, sai], liso(VIGA, 0.08));
}

/** Lenha empilhada, com as pontas à mostra. */
export function lenha(o: Obra, p: Parede, u: number, largura: number, fiadas: number, v = 0): void {
  const r = 0.115;
  for (let j = 0; j < fiadas; j++) {
    const quantas = Math.floor(largura / (2 * r)) - (j % 2);
    for (let i = 0; i < quantas; i++) {
      const c = em(p, [u - largura / 2 + r * (2 * i + 1 + (j % 2)), v + r + j * r * 1.78, 0.02]);
      const sai = 0.4 + acaso(i, j) * 0.06;
      o.junto(() => {
        o.barra(c, som(c, [p.z[0] * (sai - r), 0, p.z[2] * (sai - r)]), r, liso(VIGA, 0.05));
        const fim = mover({ ...p, o: c }, [0, 0, sai]);
        o.placa(em(fim, [-r, -r, 0]), p.x, p.y, [2 * r, 2 * r], (a, b) => {
          const d = Math.hypot(a - r, b - r);
          return d > r ? undefined : { m: TABUA, luz: d > r - PX * 0.8 ? -0.2 : d < 0.035 ? -0.05 : 0.14 };
        }, { vazada: true });
      });
    }
  }
}

/** Um ponto do chão de uma construção, como base. */
export const noPiso = (x: number, z: number, y = 0): Base => base([x, y, z]);
