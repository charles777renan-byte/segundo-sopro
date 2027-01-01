import { acaso } from '../material.ts';
import { ruido } from '../ruido.ts';
import { base, em, inclinar, som, tombar, uni, virar, type V3 } from '../vetores.ts';
import type { Coisa } from './coisasDaCidade.ts';
import { aguaReta, caixa, telhado } from './construcao.ts';
import { liso, type Obra, type Pintor } from './obra.ts';
import { arcoCheio, capim, chapa, estandarte, vela } from './pecas.ts';
import { pedras, PX, PY, tabuas } from './texturas.ts';
import * as T from './tintas.ts';

// O que se acha nos mapas de caça, no cemitério e nas salas da fenda.

/** Pedra gasta: manchas e lascas, sem emendas. */
const gasta = (m = T.CANTARIA, semente = 0): Pintor => (u, v) => {
  const f = ruido(u * 5 + semente, v * 6, semente);
  return { m, luz: f > 0.7 ? 0.1 : f < 0.25 ? -0.12 : 0 };
};

export const lapide: Coisa = (o, i) => {
  const b = tombar(base([0, -0.04, 0]), [0.03, -0.1, 0.06][i]!);
  const inscricao = (fundo: Pintor): Pintor => (u, v, q) => {
    const linha = [0.72, 0.6, 0.48].find((h) => Math.abs(v - h) < PY * 0.7);
    return linha && Math.abs(u) < 0.2 - (0.72 - linha) * 0.3 ? { m: T.CANTARIA, luz: -0.26 } : fundo(u, v, q);
  };
  if (i === 0) {
    chapa(o, b, arcoCheio(0.72, 1.08), 0.2, inscricao(gasta(T.CANTARIA, 2)), gasta(T.CANTARIA, 3));
    vela(o, [0.34, 0.1, 0.3], 0.16);
  } else if (i === 1) {
    const metade: [number, number][] = [[0.12, 0], [0.12, 0.62], [0.42, 0.62], [0.42, 0.86], [0.12, 0.86], [0.12, 1.22]];
    chapa(o, b, [...metade, ...metade.toReversed().map(([x, y]): [number, number] => [-x, y])], 0.18, gasta(T.CANTARIA, 5), gasta(T.CANTARIA, 6));
  } else {
    chapa(o, b, [[-0.38, 0], [0.38, 0], [0.38, 0.5], [0.2, 0.62], [0.08, 0.52], [-0.14, 0.82], [-0.38, 0.88]], 0.2, inscricao(gasta(T.CANTARIA, 8)), gasta(T.CANTARIA, 9));
    chapa(o, inclinar(virar(base([0.34, 0.1, 0.44]), 0.5), 1.35), [[-0.24, -0.16], [0.2, -0.2], [0.26, 0.12], [-0.1, 0.2]], 0.15, gasta(T.CANTARIA, 4), gasta(T.CANTARIA, 4));
  }
  // Terra revirada na frente
  o.bola([0, 0, 0.75], [0.46, 0.2, 0.78], (u, v) => ({ m: T.VIGA, luz: (acaso(Math.floor(u * 20), Math.floor(v * 24), i) - 0.5) * 0.3 + 0.12 }));
  caixa(o, [0, 0, 0], [0.92, 0.1, 0.36], gasta(T.PEDRA_ESCURA, i));
  capim(o, [[-0.46, 0.2], [0.5, 0.1], [-0.44, 0.95], [0.4, 1.3]], i * 5);
};

/** Aberto: a tampa está fora do lugar, e ninguém a fecha. */
export const caixao: Coisa = (o) => {
  const contorno: [number, number][] = [[-0.3, -1], [0.3, -1], [0.44, 0.42], [0.28, 1], [-0.28, 1], [-0.44, 0.42]];
  const deitado = (y: number, giro: number, x = 0, z = 0) => {
    const [c, s] = [Math.cos(giro), Math.sin(giro)];
    return { o: [x, y, z] as V3, x: [c, 0, s] as V3, y: [s, 0, -c] as V3, z: [0, 1, 0] as V3 };
  };
  const madeira = tabuas(T.VIGA, { largura: 0.2, semente: 3, luz: 0.06 });
  for (const z of [-0.6, 0.6]) caixa(o, [0, 0, z], [1, 0.16, 0.14], liso(T.TABUA_VELHA));
  chapa(o, deitado(0.37, 0), contorno, 0.42, () => ({ m: T.PANO_VINHO, luz: -0.22 }), madeira);
  chapa(o, deitado(0.63, 0.26, 0.36, -0.1), contorno, 0.1, (u, v, q) => {
    const cruz = (Math.abs(u) < 0.045 && v > -0.35 && v < 0.62) || (Math.abs(v - 0.3) < 0.05 && Math.abs(u) < 0.2);
    return cruz ? { m: T.OURO } : madeira(u + 1, v + 1, q);
  }, madeira);
  vela(o, [-0.62, 0, 0.8], 0.26);
  vela(o, [0.66, 0, 0.92], 0.16);
};

export const velas: Coisa = (o, i) => {
  const postas: [x: number, z: number, alto: number][] = i
    ? [[0, 0, 0.42], [0.22, 0.12, 0.24], [-0.24, 0.1, 0.3], [0.08, 0.3, 0.14], [-0.12, -0.24, 0.5], [0.32, -0.16, 0.34], [-0.36, -0.12, 0.16]]
    : [[0, 0, 0.3], [0.2, 0.14, 0.18], [-0.18, 0.16, 0.12]];
  for (const [x, z, alto] of postas) vela(o, [x, 0, z], alto, 0.06);
};

export const barricada: Coisa = (o) => {
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const x = (k - 1) * 0.66 + s * 0.08;
      o.barra([x - 0.08, 0, s * 0.42], [x + 0.08, 1.18 + acaso(k, s + 2) * 0.16, -s * 0.34], 0.068, (u) => (u > 1.18 ? { m: T.TABUA, luz: 0.2 } : { m: T.VIGA, luz: 0.04 }));
    }
  }
  o.barra([-0.98, 0.58, 0.02], [0.98, 0.64, 0.02], 0.075, liso(T.VIGA, 0.08));
  o.bloco(tombar(base([0, 0.44, 0.34]), -0.06), [1, 0.11, 0.035], tabuas(T.TABUA_VELHA, { largura: 0.24, deitadas: true, semente: 2, luz: 0.04 }));
  o.bloco(tombar(base([0.05, 0.8, 0.12]), 0.1), [0.85, 0.09, 0.035], tabuas(T.TABUA, { largura: 0.2, deitadas: true, semente: 7 }));
  capim(o, [[-0.8, 0.5], [0.85, 0.46], [0.1, 0.5]], 6);
};

export const tenda: Coisa = (o) => {
  const lona: Pintor = (u, v) => ({
    m: Math.floor(u / 0.46) % 2 ? T.PANO_CRU : T.PANO_AZUL,
    luz: (u % 0.46 < PX ? -0.14 : 0) + (ruido(u * 3, v * 2, 4) - 0.5) * 0.12 - (v > 2.3 ? 0.12 : 0),
  });
  telhado(o, { centro: [0, -0.1], eixo: 'z', comprimento: 2.5, perfil: aguaReta(1.42, 2.15), y: 0.04, pintar: () => lona, beira: T.PANO_CRU, grossura: 0.05 });
  // A frente, com as abas abertas
  o.placa([-1.34, 0, 1.06], [1, 0, 0], [0, 1, 0], [[0, 0], [2.68, 0], [1.34, 2.05]], (u, v) => {
    const meio = Math.abs(u - 1.34);
    const aberta = 0.5 * (1 - v / 1.75);
    if (meio < aberta) return { m: T.BREU, luz: v < 0.3 ? 0.1 : 0 };
    return { m: T.PANO_CRU, luz: meio < aberta + 0.1 ? 0.12 : Math.sin(u * 11) * 0.05 - 0.02 };
  });
  for (const z of [-1.36, 1.2]) for (const s of [-1, 1]) {
    o.barra([s * 0.1, 1.98, z + s * 0.025], [-s * 0.12, 2.49, z + s * 0.025], 0.045, liso(T.VIGA, 0.08));
  }
  for (const z of [1.1, -1.2]) o.barra([1.08, 0.66, z], [1.48, 0.02, z + 0.1], 0.016, liso(T.PANO_CRU, -0.1));
  // Cobertor enrolado na porta
  o.barra([0.66, 0.15, 1.28], [1.16, 0.15, 1.2], 0.15, (u) => ({ m: T.PANO_VINHO, luz: Math.abs(u - 0.12) < 0.03 || Math.abs(u - 0.4) < 0.03 ? -0.2 : 0.06 }));
  capim(o, [[-1.3, 1.16], [1.2, 1.2], [1.45, 0]], 9);
};

/** Pá de moinho caída: a viga, a grade e o que sobrou do pano. */
export const paMoinho: Coisa = (o) => {
  const b = inclinar(virar(base([0, 0.16, 0]), 0.5), 1.42);
  const grade = (escuro: number): Pintor => (u, v) => {
    if (Math.abs(u - 0.2) < 0.075) return { m: T.VIGA, luz: (u < 0.17 ? 0.12 : 0) - escuro };
    if (v < 0.6) return undefined;
    const [du, dv] = [Math.abs((((u + 0.3) / 0.5) % 1) - 0.5), Math.abs((((v - 0.6) / 0.46) % 1) - 0.5)];
    if (du > 0.43 || dv > 0.42) return { m: T.TABUA_VELHA, luz: 0.06 - escuro };
    const rasgo = ruido(u * 2.4, v * 1.5, 9);
    return rasgo > 0.4 ? { m: T.PANO_CRU, luz: (rasgo > 0.72 ? 0.06 : -0.06) - escuro } : undefined;
  };
  o.placa(em(b, [-0.5, -1.45, 0]), b.x, b.y, [1.2, 2.9], grade(0), { vazada: true });
  o.barra(em(b, [-0.3, -1.5, 0]), em(b, [-0.3, 1.5, 0]), 0.085, liso(T.VIGA, 0.1));
  capim(o, [[-0.7, 0.9], [0.9, 0.5], [0.2, 1.1], [-0.3, -0.9]], 12);
};

/** Marca talhada no meio do fuste. */
const fuste = (semente: number): Pintor => {
  const blocos = pedras(T.CANTARIA, { fiada: 0.62, menor: 0.7, maior: 1.2, semente, variacao: 0.1 });
  return (u, v, q) => {
    const [a, b] = [Math.abs(u - 0.58), Math.abs(v - 0.98)];
    const risco = (Math.abs(a - 0.2 + b * 0.35) < 0.03 && b < 0.42) || (a < 0.03 && b < 0.34);
    return risco ? { m: T.PEDRA_ESCURA, luz: -0.16 } : blocos(u, v, q);
  };
};

const peDoPilar = (o: Obra) => caixa(o, [0, 0, 0], [1.6, 0.26, 1.6], pedras(T.CANTARIA, { fiada: 0.26, menor: 0.6, maior: 0.9, semente: 2 }));

export const pilar: Coisa = (o) => {
  peDoPilar(o);
  caixa(o, [0, 0.26, 0], [1.38, 0.14, 1.38], gasta());
  caixa(o, [0, 0.4, 0], [1.16, 2.1, 1.16], fuste(4));
  caixa(o, [0, 2.5, 0], [1.34, 0.14, 1.34], gasta());
  const friso: Pintor = (u, v, q) => (v > 0.1 && v < 0.24 && (u / 0.22) % 1 < 0.5 ? { m: T.CANTARIA, luz: -0.18 } : gasta(T.CANTARIA, 7)(u, v, q));
  caixa(o, [0, 2.64, 0], [1.54, 0.36, 1.54], { x: friso, z: friso, topo: gasta(T.CANTARIA, 8) });
};

export const pilarQuebrado: Coisa = (o) => {
  peDoPilar(o);
  // Toco lascado: a altura muda ao longo da face
  const quebra = (u: number) => 0.5 + ruido(u * 3 + 1, 1, 6) * 0.5;
  const face = (desde: number): Pintor => (u, v, q) => {
    const ate = quebra(u + desde);
    return v > ate ? undefined : v > ate - 0.07 ? { m: T.CANTARIA, luz: 0.14 } : fuste(4)(u, v, q);
  };
  o.junto(() => {
    o.placa([-0.58, 0.26, 0.58], [1, 0, 0], [0, 1, 0], [1.16, 1.1], face(0), { vazada: true });
    o.placa([0.58, 0.26, 0.58], [0, 0, -1], [0, 1, 0], [1.16, 1.1], face(1.16), { vazada: true });
    o.placa([-0.58, 0.78, -0.58], [1, 0, 0], [0, 0, 1], [1.16, 1.16], gasta(T.CANTARIA, 3));
  });
  const caido = (x: number, z: number, giro: number, tomba: number, meia: V3, s: number) => o.bloco(tombar(virar(base([x, meia[1] * 0.92, z]), giro), tomba), meia, gasta(T.CANTARIA, s));
  caido(1.02, 0.75, 0.5, 0.14, [0.5, 0.42, 0.46], 5);
  caido(-0.35, 1.18, -0.3, -0.12, [0.52, 0.34, 0.4], 6);
  caido(0.72, 1.3, 1, 0.3, [0.2, 0.17, 0.18], 7);
  caido(1.3, 0.02, 0.2, 0.2, [0.19, 0.14, 0.2], 8);
};

export const altar: Coisa = (o) => {
  caixa(o, [0, 0, 0], [2, 0.14, 1], gasta(T.PEDRA_ESCURA, 2));
  caixa(o, [0, 0.14, 0], [1.7, 0.66, 0.74], pedras(T.PEDRA_PRIMEVA, { fiada: 0.33, menor: 0.5, maior: 0.8, semente: 3, luz: -0.06 }));
  caixa(o, [0, 0.8, 0], [1.96, 0.13, 0.96], gasta(T.PEDRA_PRIMEVA, 4));
  o.placa([-0.36, 0.32, 0.5], [1, 0, 0], [0, 1, 0], [0.72, 0.62], estandarte(0.72, 0.62, T.PANO_AZUL, 0.66), { vazada: true });
  o.placa([-0.36, 0.936, -0.48], [1, 0, 0], [0, 0, 1], [0.72, 0.98], (u) => ({ m: u < 0.06 || u > 0.66 ? T.OURO : T.PANO_AZUL, luz: 0.04 }));
  for (const [x, alto] of [[-0.78, 0.34], [-0.6, 0.2], [0.78, 0.28], [0.6, 0.38]] as const) vela(o, [x, 0.93, x < 0 ? 0.05 : -0.1], alto);
  o.junto(() => {
    o.tronco([0, 0.94, 0], 0.16, 0.09, 0.03, liso(T.OURO));
    o.tronco([0, 1.1, 0], 0.16, 0.07, 0.15, liso(T.OURO, 0.05));
    o.disco([0, 1.25, 0], 0.14, liso(T.VIDRO, 0.2));
  });
};

/** Caveira, costelas e ossos compridos espalhados. */
export const ossos: Coisa = (o) => {
  const osso = (a: V3, b: V3, r = 0.036) => o.junto(() => {
    o.barra(a, b, r, liso(T.OSSO, 0.02));
    for (const p of [a, b]) for (const s of [-1, 1]) o.bola(som(p, [s * r * 0.9, r * 0.3, -s * r * 0.6]), [r * 1.35, r * 1.3, r * 1.35], liso(T.OSSO, 0.06));
  });
  osso([-0.62, 0.06, 0.3], [-0.14, 0.06, 0.52]);
  osso([0.3, 0.06, 0.44], [0.66, 0.08, 0.06]);
  osso([-0.34, 0.06, -0.36], [0.2, 0.08, -0.48]);
  o.barra([-0.38, 0.07, -0.06], [0.36, 0.09, 0.02], 0.045, (u) => ({ m: T.OSSO, luz: (u * 11) % 1 < 0.3 ? -0.22 : 0 }));
  for (let i = 0; i < 4; i++) {
    const x = -0.24 + i * 0.15;
    for (const s of [-1, 1]) {
      const arco: V3[] = [[x, 0.1, 0], [x + 0.03, 0.27, s * 0.13], [x + 0.05, 0.22, s * 0.25], [x + 0.06, 0.06, s * 0.28]];
      o.junto(() => arco.slice(1).forEach((p, k) => o.barra(arco[k]!, p, 0.026, liso(T.OSSO, s > 0 ? 0.04 : -0.1))));
    }
  }
  const c: V3 = [0.52, 0.2, 0.36];
  const frente = uni([0.5, 0.05, 1]);
  const noRosto = (p: V3) => {
    const [x, y] = [(p[0] - c[0]) * frente[2] - (p[2] - c[2]) * frente[0], p[1] - c[1]];
    return Math.hypot(Math.abs(x) - 0.075, y + 0.005) < 0.048 || (Math.abs(x) < 0.02 && Math.abs(y + 0.07) < 0.025);
  };
  o.junto(() => {
    o.bola(c, [0.19, 0.18, 0.19], (_u, _v, { p }) => (noRosto(p) ? { m: T.BREU } : { m: T.OSSO, luz: 0.05 }));
    o.bloco(virar(base(som(c, [0.05, -0.14, 0.09])), 0.46), [0.085, 0.055, 0.08], (u) => ({ m: T.OSSO, luz: Math.floor(u / PX) % 2 ? 0 : -0.2 }));
  });
  capim(o, [[-0.6, -0.1], [0.1, 0.66]], 7);
};
