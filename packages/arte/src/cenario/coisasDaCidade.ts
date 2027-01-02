import { DIREITA, OLHO } from '../desenhar.ts';
import { acaso, type Material } from '../material.ts';
import { ruido } from '../ruido.ts';
import { base, em, inclinar, mover, som, sub, tam, tombar, uni, vez, virar, type V3 } from '../vetores.ts';
import { aguaReta, caixa, telhado } from './construcao.ts';
import { liso, type Obra, type Pintor } from './obra.ts';
import { aguaParada, barril, brasao, caixote, canteiro, capim, chapa, labareda, lanterna, roda, saco } from './pecas.ts';
import { colmo, pedras, PX, PY, tabuas, telhas } from './texturas.ts';
import * as T from './tintas.ts';

// O que enche as ruas, o mercado e o pátio de treino. A origem é o meio da peça, no chão.

export type Coisa = (o: Obra, variacao: number) => void;

const noChao = (x = 0, z = 0, giro = 0) => virar(base([x, 0, z]), giro);

export const barris: Coisa = (o, i) => {
  if (!i) return barril(o, [0, 0, 0], 0.4, 1.02);
  barril(o, [-0.3, 0, -0.24], 0.38, 1, T.TABUA, 1);
  barril(o, [0.42, 0, -0.1], 0.34, 0.86, T.TABUA_VELHA, 2);
  barril(o, [0.02, 0, 0.5], 0.27, 0.62, T.TABUA, 3);
};

export const caixotes: Coisa = (o, i) => {
  if (!i) return caixote(o, mover(noChao(), [0, 0.45, 0]), [0.45, 0.45, 0.45]);
  caixote(o, mover(noChao(-0.32, -0.3, 0.06), [0, 0.42, 0]), [0.44, 0.42, 0.44], T.TABUA, 3);
  caixote(o, mover(noChao(0.5, 0.18, -0.12), [0, 0.32, 0]), [0.34, 0.32, 0.34], T.TABUA_VELHA, 5);
  caixote(o, mover(noChao(-0.3, -0.26, 0.5), [0, 1.13, 0]), [0.3, 0.28, 0.3], T.TABUA, 8);
  saco(o, [-0.28, 0, 0.55], T.PANO_CRU, 0.8);
};

/** Carroça ao longo de z. Inteira, leva sacos e feno; quebrada, tomba para o lado da roda que falta. */
export const carroca = (quebrada: boolean): Coisa => (o) => {
  const m = quebrada ? T.TABUA_VELHA : T.TABUA;
  const b = quebrada ? tombar(mover(base(), [0, 0.52, 0]), 0.2) : mover(base(), [0, 0.72, 0]);
  const lado = tabuas(m, { largura: 0.19, deitadas: true, semente: 4 });
  o.bloco(b, [0.72, 0.05, 1.3], { topo: tabuas(m, { largura: 0.24, semente: 2, luz: -0.08 }), x: lado, z: lado });
  const paredes: [V3, V3][] = [[[-0.72, 0.24, 0], [0.035, 0.2, 1.3]], [[0, 0.24, -1.28], [0.72, 0.2, 0.035]], [[0, 0.24, 1.28], [0.72, 0.2, 0.035]]];
  if (!quebrada) paredes.push([[0.72, 0.24, 0], [0.035, 0.2, 1.3]]);
  for (const [onde, meia] of paredes) o.bloco(mover(b, onde), meia, lado);
  for (const x of [-0.74, 0.74]) for (const z of [-1.28, 0, 1.28]) o.bloco(mover(b, [x, 0.2, z]), [0.045, 0.3, 0.045], liso(T.VIGA, 0.06));
  for (const s of [-1, 1]) {
    o.barra(em(b, [s * 0.4, 0, 1.3]), quebrada ? [s * 0.4, 0.06, 2.05] : [s * 0.4, 0.5, 2.1], 0.045, liso(T.VIGA, 0.05));
  }
  for (const z of quebrada ? [-0.72] : [-0.72, 0.72]) {
    const meio = em(b, [0.9, 0, z]);
    roda(o, { o: [meio[0], 0.5, meio[2]], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }, 0.5);
  }
  if (quebrada) {
    roda(o, inclinar(virar(base([0.98, 0.1, 1.15]), 0.3), 1.35), 0.5);
    caixote(o, mover(noChao(-0.05, 0.3, 0.3), [0, 0.86, 0]), [0.26, 0.24, 0.26], T.TABUA_VELHA, 4);
    for (const i of [0, 1, 2]) o.barra([0.95 - i * 0.16, 0.05, 0.1 - i * 0.24], [1.3 - i * 0.1, 0.05, 0.34 - i * 0.3], 0.04, liso(T.VIGA, 0.1));
    return capim(o, [[-0.5, 1.5], [0.95, -0.9], [0.3, 1.5]], 3);
  }
  saco(o, em(b, [-0.3, 0.05, -0.8]), T.PANO_CRU);
  saco(o, em(b, [0.32, 0.05, -0.72]), T.PANO_CRU, 0.92);
  saco(o, em(b, [0.05, 0.05, -0.2]), T.PANO_OCRE, 0.9);
  for (let i = 0; i < 9; i++) {
    o.bola(em(b, [(acaso(i, 1) - 0.5) * 0.9, 0.2 + acaso(i, 2) * 0.16, 0.45 + acaso(i, 3) * 0.65]), [0.24, 0.17, 0.24], colmo(T.COLMO, { semente: i }));
  }
};

/** Anel plano de pedras, como a boca de um poço. */
function anel(o: Obra, y: number, fora: number, dentro: number, gomos: number, m: Material): void {
  o.placa([-fora, y, -fora], [1, 0, 0], [0, 0, 1], [2 * fora, 2 * fora], (u, v) => {
    const d = Math.hypot(u - fora, v - fora);
    if (d > fora || d < dentro) return undefined;
    const gomo = ((Math.atan2(u - fora, v - fora) / (2 * Math.PI)) * gomos + gomos) % 1;
    return { m, luz: gomo < 0.09 ? -0.22 : d > fora - 0.05 ? 0.1 : 0.03 };
  }, { vazada: true });
}

export const poco: Coisa = (o) => {
  const muro = pedras(T.CANTARIA, { fiada: 0.21, menor: 0.24, maior: 0.44, semente: 3, musgo: T.FOLHA_VERDE });
  o.tronco([0, 0, 0], 0.72, 0.8, 0.76, muro);
  o.tronco([0, 0.2, 0], 0.52, 0.57, 0.57, (u, v, q) => ({ m: T.PEDRA_ESCURA, luz: (muro(u, v, q)!.luz ?? 0) - 0.16 }));
  anel(o, 0.72, 0.84, 0.56, 12, T.CANTARIA);
  o.disco([0, 0.3, 0], 0.57, aguaParada(2));
  for (const x of [-0.78, 0.78]) o.bloco(base([x, 1.15, 0]), [0.07, 1.15, 0.07], tabuas(T.VIGA, { largura: 0.3 }));
  o.barra([-0.9, 1.68, 0], [0.9, 1.68, 0], 0.07, (u) => ({ m: T.TABUA, luz: u > 0.65 && u < 1.15 ? 0.2 : 0 }));
  o.barra([0.05, 1.62, 0.02], [0.05, 1.05, 0.02], 0.02, liso(T.PANO_CRU, -0.1));
  o.junto(() => {
    o.tronco([0.05, 0.78, 0.02], 0.27, 0.13, 0.17, (_, v) => ({ m: Math.abs(v - 0.2) < 0.03 ? T.FERRO : T.TABUA }));
    o.disco([0.05, 1.03, 0.02], 0.15, liso(T.BREU));
  });
  telhado(o, { centro: [0, 0], eixo: 'x', comprimento: 2.1, perfil: aguaReta(0.85, 0.82), y: 2.05, pintar: () => telhas(T.TELHA_AZUL, { fiada: 0.22, largura: 0.22 }), cumeeira: T.TELHA_AZUL, grossura: 0.09, solto: true });
  capim(o, [[0.3, 0.84], [0.82, 0.2], [-0.5, 0.7], [0.7, -0.5]], 4);
};

const CORES_DA_BANCA = [T.PANO_AZUL, T.PANO_VINHO, T.PANO_OCRE] as const;

export const banca: Coisa = (o, i) => {
  const cor = CORES_DA_BANCA[i]!;
  for (const x of [-1.38, 1.38]) for (const z of [-0.85, 0.85]) {
    const meia = z < 0 ? 1.28 : 1.04;
    o.bloco(base([x, meia, z]), [0.05, meia, 0.05], liso(T.VIGA, 0.05));
  }
  caixa(o, [0, 0, 0.35], [2.9, 0.86, 0.9], { z: tabuas(T.TABUA, { largura: 0.24, semente: i }), x: tabuas(T.TABUA, { largura: 0.24, semente: i + 4 }), topo: liso(T.TABUA, 0.05) });
  // Pano da bancada, da cor do toldo
  o.placa([-1.2, 0.32, 0.82], [1, 0, 0], [0, 1, 0], [2.4, 0.56], (u, v) => {
    const bico = 0.13 * Math.abs(((u / 0.4) % 1) - 0.5) * 2;
    return v < bico ? undefined : { m: cor, luz: v < bico + 0.05 ? 0.16 : Math.sin(u * 13) * 0.06 };
  }, { vazada: true });
  caixa(o, [0, 0.86, 0.35], [3, 0.05, 1], liso(T.TABUA, 0.12));
  mercadoria(o, i);
  toldo(o, cor);
  if (i === 1) barril(o, [-1.12, 0, -0.45], 0.28, 0.8);
  if (i === 2) saco(o, [1, 0, -0.45], T.PANO_CRU);
};

const LISTRA = 3.1 / 8;

function toldo(o: Obra, cor: Material): void {
  const [de, ate]: [V3, V3] = [[-1.55, 2.66, -0.95], [-1.55, 2.1, 1.05]];
  const faixa = (u: number): Material => (Math.floor(u / LISTRA) % 2 ? T.PANO_CREME : cor);
  const onda = (u: number) => Math.sin(((u / LISTRA) % 1) * Math.PI) * 0.06;
  o.junto(() => {
    o.placa(de, [1, 0, 0], uni(sub(ate, de)), [3.1, tam(sub(ate, de))], (u, v) => ({ m: faixa(u), luz: onda(u) - 0.02 - (u % LISTRA < PX ? 0.14 : 0) - (v < PY ? 0.1 : 0) }));
    o.placa([-1.55, 1.86, 1.05], [1, 0, 0], [0, 1, 0], [3.1, 0.25], (u, v) => {
      const meio = ((u / LISTRA) % 1) - 0.5;
      return v < 0.42 * meio * meio ? undefined : { m: faixa(u), luz: -0.03 + onda(u) };
    }, { vazada: true });
    o.placa([1.55, 2.1, 1.05], [0, 0, -1], [0, 1, 0], [[0, 0], [0, -0.14], [2, 0.42], [2, 0.56]], liso(cor, 0.05));
  });
}

const pao: Pintor = (u) => ({ m: T.COLMO, luz: Math.abs((u * 14) % 1) < 0.24 ? 0.18 : -0.06 });

function mercadoria(o: Obra, i: number): void {
  const y = 0.91;
  if (i === 0) {
    [T.PANO_VINHO, T.PETALA_AMARELA, T.PANO_VERDE].forEach((m, k) => {
      const x = (k - 1) * 0.95;
      caixa(o, [x, y, 0.4], [0.8, 0.14, 0.72], liso(T.TABUA_VELHA, 0.05));
      for (let n = 0; n < 16; n++) {
        o.bola([x - 0.27 + (n % 4) * 0.18, y + 0.19 + (n % 3) * 0.03, 0.14 + Math.floor(n / 4) * 0.17], [0.105, 0.1, 0.105], liso(m, 0.12 + (acaso(n, k) - 0.5) * 0.12));
      }
    });
  } else if (i === 1) {
    for (let n = 0; n < 7; n++) o.bola([-1.05 + (n % 4) * 0.3, y + 0.1 + (n > 3 ? 0.13 : 0), 0.2 + (n > 3 ? 0.14 : (n % 2) * 0.3)], [0.17, 0.11, 0.12], pao);
    for (const [x, z, r] of [[0.42, 0.3, 0.26], [0.95, 0.5, 0.24], [0.95, 0.1, 0.2]] as const) {
      o.junto(() => {
        o.tronco([x, y, z], 0.2, r, r, liso(T.PANO_OCRE, 0.05));
        o.disco([x, y + 0.2, z], r, liso(T.PETALA_AMARELA, 0.12));
      });
    }
  } else {
    for (const [x, z, m] of [[-1.1, 0.25, T.TELHA_VINHO], [-0.72, 0.52, T.PANO_AZUL], [-0.42, 0.2, T.CANTARIA]] as const) {
      o.junto(() => {
        o.bola([x, y + 0.16, z], [0.17, 0.17, 0.17], (_, v) => ({ m, luz: Math.abs(v) < 0.03 ? 0.22 : 0.04 }));
        o.tronco([x, y + 0.28, z], 0.09, 0.08, 0.11, liso(m, 0.1));
      });
    }
    [T.PANO_VINHO, T.PANO_CREME, T.PANO_AZUL, T.PANO_VERDE].forEach((m, k) => {
      o.barra([0.25 + k * 0.28, y + 0.1, 0.05], [0.25 + k * 0.28, y + 0.1, 0.68], 0.115, liso(m, 0.06));
    });
  }
}

export const cepo: Coisa = (o) => {
  o.junto(() => {
    o.tronco([0, 0, 0], 0.52, 0.42, 0.36, (u) => ({ m: T.VIGA, luz: acaso(Math.floor(u * 15), 3) * 0.2 - 0.1 }));
    o.disco([0, 0.52, 0], 0.36, (u, v) => ({ m: T.TABUA, luz: 0.14 - (Math.floor(Math.hypot(u, v) * 16) % 2) * 0.14 }));
  });
  const cabo = (k: number): V3 => [-0.02 + k * 0.62, 0.64 + k * 0.5, 0.05 + k * 0.1];
  o.barra(cabo(-0.12), cabo(1), 0.035, liso(T.TABUA, 0.14));
  const lamina = { o: cabo(-0.05), x: uni([0.5, -0.62, 0.05]), y: uni([0.62, 0.5, 0.1]), z: [0, 0, 1] as V3 };
  chapa(o, lamina, [[-0.1, -0.09], [0.05, -0.1], [0.24, -0.18], [0.25, 0.17], [0.05, 0.08], [-0.1, 0.08]], 0.06, (u) => ({ m: T.FERRO, luz: u > 0.18 ? 0.4 : 0.1 }), liso(T.FERRO, 0.2));
  for (const [x, z, g] of [[0.66, 0.35, 0.4], [0.5, 0.62, 1.2], [-0.45, 0.6, -0.3]] as const) {
    const b = noChao(x, z, g);
    o.barra(em(b, [-0.2, 0.08, 0]), em(b, [0.2, 0.08, 0]), 0.085, (u) => (u < 0.02 || u > 0.38 ? { m: T.TABUA, luz: 0.2 } : { m: T.VIGA, luz: 0.05 }));
  }
  capim(o, [[-0.34, 0.3], [0.38, -0.2]], 8);
};

export const fogueira: Coisa = (o, quadro) => {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    o.bola([Math.sin(a) * 0.58, 0.07, Math.cos(a) * 0.58], [0.17, 0.13 + acaso(i, 2) * 0.04, 0.16], liso(T.CANTARIA, (acaso(i, 1) - 0.5) * 0.2));
  }
  o.disco([0, 0.02, 0], 0.5, liso(T.BREU, 0.1));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    o.barra([Math.sin(a) * 0.42, 0.07, Math.cos(a) * 0.42], [-Math.sin(a) * 0.05, 0.38, -Math.cos(a) * 0.05], 0.065, (u) => (u > 0.36 ? { m: T.FOGO, aceso: true, luz: 0.3 } : { m: T.VIGA, luz: 0.05 }));
  }
  const fase = quadro / 4;
  labareda(o, [0.02, 0.14, 0.06], 0.66, 0.98 + 0.08 * Math.sin(fase * Math.PI * 2), fase);
  labareda(o, [-0.17, 0.12, 0.18], 0.32, 0.52, (fase + 0.4) % 1);
  labareda(o, [0.22, 0.12, 0.04], 0.3, 0.46, (fase + 0.7) % 1);
  // Faíscas que sobem
  for (let i = 0; i < 3; i++) {
    const sobe = (fase + i / 3) % 1;
    o.bola([Math.sin(i * 2 + sobe * 3) * 0.16, 1 + sobe * 0.65, 0.1], [0.03, 0.03, 0.03], () => ({ m: T.FOGO, aceso: true, luz: 0.9 - sobe * 0.6 }));
  }
};

export const placa: Coisa = (o) => {
  o.bloco(tombar(base([0, 1, 0]), -0.03), [0.07, 1, 0.07], tabuas(T.VIGA, { largura: 0.3 }));
  const seta = (y: number, s: number, m: Material, comprimento: number) => {
    const b = { o: [0, y, 0.1] as V3, x: uni([s, 0.05 * s, 0]), y: [0, 1, 0] as V3, z: [0, 0, 1] as V3 };
    const pinta = tabuas(m, { largura: 0.17, deitadas: true, semente: 3 });
    chapa(o, b, [[-0.3, -0.16], [comprimento - 0.16, -0.16], [comprimento, 0], [comprimento - 0.16, 0.16], [-0.3, 0.16]], 0.07, (u, v, q) => {
      // Letras que ninguém precisa ler
      const naLinha = Math.abs(v) < 0.075 && u > -0.18 && u < comprimento - 0.24 && Math.floor((u + 1) / PX) % 6 !== 0;
      return naLinha && acaso(Math.floor(u / PX / 2), Math.floor(v / PY / 1.5), 5) > 0.45 ? { m: T.VIGA, luz: -0.25 } : pinta(u + 1, v + 0.33, q);
    }, liso(m, -0.06));
  };
  seta(1.66, 1, T.TABUA, 0.8);
  seta(1.24, -1, T.TABUA_VELHA, 0.74);
  for (const [x, z] of [[-0.12, 0.1], [0.14, 0.06], [0.03, 0.17]] as const) o.bola([x, 0.06, z], [0.13, 0.1, 0.11], liso(T.CANTARIA));
  capim(o, [[0.24, 0.16], [-0.24, 0.18]], 2);
};

export const sacos: Coisa = (o, i) => {
  if (!i) return saco(o, [0, 0, 0], T.PANO_CRU, 1.05);
  saco(o, [-0.34, 0, -0.18], T.PANO_CRU, 1.05);
  saco(o, [0.36, 0, -0.08], T.PANO_OCRE, 0.96);
  saco(o, [0, 0, 0.42], T.PANO_CRU, 0.82);
};

export const boneco: Coisa = (o) => {
  const palha = colmo(T.COLMO, { semente: 4, camada: 0.3 });
  const b = tombar(base(), 0.05);
  for (const g of [0, Math.PI / 2]) o.barra(em(virar(b, g), [-0.42, 0.05, 0]), em(virar(b, g), [0.42, 0.05, 0]), 0.055, liso(T.VIGA));
  o.barra(em(b, [0, 0, 0]), em(b, [0, 1.5, 0]), 0.065, liso(T.VIGA, 0.06));
  o.barra(em(b, [-0.66, 1.22, 0]), em(b, [0.66, 1.22, 0]), 0.1, (u) => (u > 0.2 && u < 1.1 ? { m: T.COLMO, luz: u % 0.2 < 0.05 ? -0.2 : 0.02 } : { m: T.VIGA, luz: 0.1 }));
  const meio = em(b, [0, 1.02, 0]);
  o.bola(meio, [0.28, 0.42, 0.24], (u, v, q) => {
    // O alvo fica no peito, virado para quem olha
    const d = Math.hypot((q.p[0] - meio[0] - q.p[2] + meio[2]) * Math.SQRT1_2, q.p[1] - meio[1] - 0.04);
    if (d < 0.05 || (d > 0.11 && d < 0.165)) return { m: T.PANO_VINHO, luz: 0.03 };
    return Math.abs(v + 0.28) < 0.03 || Math.abs(v - 0.3) < 0.03 ? { m: T.VIGA, luz: 0.1 } : palha(u, v, q);
  });
  o.bola(em(b, [0, 1.62, 0]), [0.2, 0.22, 0.19], (u, v) => (Math.abs(v + 0.16) < 0.03 ? { m: T.VIGA, luz: 0.1 } : { m: T.PANO_CRU, luz: Math.abs(u) < 0.02 ? -0.14 : 0 }));
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? 1 : -1;
    const mao = em(b, [s * 0.66, 1.22, 0]);
    o.barra(mao, som(mao, [s * 0.16, (acaso(i, 2) - 0.6) * 0.22, (acaso(i, 3) - 0.5) * 0.2]), 0.022, liso(T.COLMO, 0.1));
  }
};

export const assento: Coisa = (o) => {
  for (const x of [-0.62, 0.62]) caixa(o, [x, 0, 0], [0.13, 0.42, 0.42], liso(T.VIGA));
  for (const z of [-0.13, 0.13]) caixa(o, [0, 0.42, z], [1.7, 0.08, 0.23], tabuas(T.TABUA, { largura: 0.3, deitadas: true, semente: z > 0 ? 2 : 1, luz: 0.05 }));
  for (const x of [-0.66, 0.66]) caixa(o, [x, 0.45, -0.25], [0.09, 0.5, 0.08], liso(T.VIGA));
  caixa(o, [0, 0.7, -0.24], [1.7, 0.2, 0.07], tabuas(T.TABUA, { largura: 0.2, deitadas: true, semente: 6, luz: 0.05 }));
};

export const flores: Coisa = (o, i) => {
  if (i) {
    caixa(o, [0, 0, 0], [1.5, 0.3, 0.55], pedras(T.CANTARIA, { fiada: 0.16, menor: 0.22, maior: 0.4, semente: 2 }));
    return canteiro(o, base([0, 0.26, 0]), 1.35, 0.4, 0.38, [T.PETALA_LILAS, T.PETALA_CREME, T.PETALA_ROSA], 7);
  }
  o.junto(() => {
    o.tronco([0, 0, 0], 0.42, 0.2, 0.31, (_, v) => ({ m: T.TELHA_VINHO, luz: Math.abs(v - 0.3) < 0.03 ? 0.16 : 0 }));
    o.tronco([0, 0.42, 0], 0.07, 0.34, 0.34, liso(T.TELHA_VINHO, 0.08));
    o.disco([0, 0.49, 0], 0.34, liso(T.VIGA));
  });
  const emVolta = (k: number, r: number, y: number): V3 => [Math.sin(k * 2.4) * r, y, Math.cos(k * 2.4) * r];
  for (let k = 0; k < 7; k++) o.bola(emVolta(k, 0.2, 0.6 + (k % 3) * 0.09), [0.17, 0.16, 0.17], liso(T.FOLHA_VERDE, (acaso(k, 2) - 0.5) * 0.15));
  for (let k = 0; k < 13; k++) o.bola(emVolta(k, 0.34 * Math.sqrt(k / 13), 0.97 - 0.019 * k), [0.07, 0.065, 0.07], liso(k % 3 ? T.PETALA_AMARELA : T.PETALA_CREME, 0.1));
};

/** Estandarte no mastro. O pano é cortado em tiras, e a onda anda da haste para a ponta. */
export const bandeira: Coisa = (o, quadro) => {
  const mastro = 3.9;
  caixa(o, [0, 0, 0], [0.5, 0.22, 0.5], pedras(T.CANTARIA, { fiada: 0.22, menor: 0.25, maior: 0.25 }));
  o.barra([0, 0.2, 0], [0, mastro, 0], 0.05, liso(T.VIGA, 0.1));
  o.bola([0, mastro + 0.1, 0], [0.1, 0.13, 0.1], liso(T.OURO, 0.1));
  const [tiras, passo, alto] = [15, 0.11, 1.12];
  const comprimento = tiras * passo;
  const ponto = (i: number): V3 => {
    const s = i / tiras;
    const onda = Math.sin(s * 7.5 - (quadro / 4) * Math.PI * 2);
    const noMastro: V3 = [0, mastro - 0.16 - alto - s * s * 0.26 + onda * 0.05 * s, 0];
    return som(noMastro, som(vez(DIREITA, 0.05 + i * passo * 0.97), vez([OLHO[0], 0, OLHO[2]], onda * 0.17 * Math.sqrt(s))));
  };
  const marca = brasao(comprimento * 0.42, 0.3, 1.25);
  const pintar: Pintor = (u, v, q) => {
    const bico = 0.34 * (1 - Math.abs(v / alto - 0.5) * 2);
    if (u > comprimento - bico) return undefined;
    if (Math.min(v, alto - v, comprimento - bico - u) < 0.065) return { m: T.OURO, luz: 0.02 };
    const [a, b] = [u - marca.u, v - marca.v];
    const ouro = a >= 0 && b >= 0 && a < marca.largura && b < marca.altura ? marca.pintar(a, b, q) : undefined;
    return ouro ?? { m: T.PANO_AZUL, luz: (ruido(u * 4, v * 2, 5) - 0.5) * 0.06 };
  };
  o.junto(() => {
    for (let i = 0; i < tiras; i++) {
      const [a, b] = [ponto(i), ponto(i + 1)];
      const ao: V3 = [b[0] - a[0], 0, b[2] - a[2]];
      const cai = (b[1] - a[1]) / tam(ao);
      // A dobra que se afasta de quem olha escurece
      const dobra = (ao[0] + ao[2]) * 1.3;
      o.placa(som(a, [0, -0.1, 0]), uni(ao), [0, 1, 0], [tam(ao) + 0.01, alto + 0.2], (u, v, q) => {
        const sobe = v - 0.1 - cai * u;
        const pingo = sobe < 0 || sobe > alto ? undefined : pintar(u + i * passo, sobe, q);
        return pingo && { ...pingo, luz: (pingo.luz ?? 0) + 0.12 + dobra };
      }, { vazada: true });
    }
  });
};

export const fonte: Coisa = (o) => {
  o.tronco([0, 0, 0], 0.14, 1.45, 1.45, liso(T.CANTARIA));
  o.disco([0, 0.14, 0], 1.45, liso(T.CANTARIA, 0.08));
  o.tronco([0, 0.14, 0], 0.42, 1.24, 1.3, pedras(T.PEDRA_PRIMEVA, { fiada: 0.26, menor: 0.4, maior: 0.7, semente: 6, luz: -0.05 }));
  o.tronco([0, 0.3, 0], 0.26, 1.12, 1.12, liso(T.CANTARIA, -0.14));
  anel(o, 0.56, 1.34, 1.1, 16, T.PEDRA_PRIMEVA);
  o.disco([0, 0.42, 0], 1.12, (u, v, q) => {
    const d = Math.hypot(u, v);
    const roda = Math.abs(d - 0.66) < 0.05 || Math.abs(d - 0.92) < 0.025;
    return roda && acaso(Math.floor(Math.atan2(u, v) * 7), 1) > 0.3 ? { m: T.AGUA_CLARA, aceso: true, luz: 0.84 } : aguaParada(4)(u, v, q);
  });
  o.tronco([0, 0.42, 0], 0.86, 0.26, 0.17, liso(T.PEDRA_PRIMEVA, -0.02));
  o.tronco([0, 1.2, 0], 0.22, 0.24, 0.66, (_, v) => ({ m: T.PEDRA_PRIMEVA, luz: v > 0.16 ? 0.1 : -0.04 }));
  o.disco([0, 1.41, 0], 0.64, (u, v, q) => (Math.hypot(u, v) > 0.55 ? { m: T.PEDRA_PRIMEVA, luz: 0.1 } : aguaParada(9)(u, v, q)));
  o.tronco([0, 1.4, 0], 0.5, 0.15, 0.1, liso(T.PEDRA_PRIMEVA));
  o.bola([0, 2.02, 0], [0.17, 0.17, 0.17], liso(T.OURO, 0.08));
  // Fios de água caindo da taça
  [-0.3, 0.35, 0.95, 1.6, 2.2].forEach((a, i) => {
    const fora = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
    const fio: Pintor = (u) => ({ m: T.AGUA_CLARA, aceso: true, luz: (u * 5 + i * 0.37) % 1 < 0.45 ? 0.95 : 0.72 });
    o.junto(() => {
      o.barra(fora(0.62, 1.42), fora(0.74, 1.24), 0.036, fio);
      o.barra(fora(0.74, 1.24), fora(0.78, 0.44), 0.036, fio);
    });
  });
};

export const bigorna: Coisa = (o) => {
  o.junto(() => {
    o.tronco([0, 0, 0], 0.48, 0.34, 0.31, (u) => ({ m: T.VIGA, luz: acaso(Math.floor(u * 14), 5) * 0.2 - 0.1 }));
    o.disco([0, 0.48, 0], 0.31, liso(T.TABUA, 0.05));
  });
  o.junto(() => {
    caixa(o, [0, 0.48, 0], [0.42, 0.09, 0.3], liso(T.FERRO));
    caixa(o, [0, 0.57, 0], [0.22, 0.13, 0.18], liso(T.FERRO, -0.06));
    caixa(o, [-0.04, 0.7, 0], [0.56, 0.18, 0.27], { topo: liso(T.FERRO, 0.24), x: liso(T.FERRO), z: liso(T.FERRO, 0.04) });
    o.bola([0.26, 0.8, 0], [0.34, 0.085, 0.11], liso(T.FERRO, 0.1));
  });
  o.barra([-0.3, 0.9, 0.04], [0.12, 0.93, 0.16], 0.025, liso(T.TABUA, 0.14));
  caixa(o, [0.14, 0.89, 0.17], [0.12, 0.11, 0.2], liso(T.FERRO, 0.16));
};

/** Mesa do Salão, posta para quem chega. */
export const mesa: Coisa = (o) => {
  for (const x of [-1.2, 1.2]) for (const z of [-0.5, 0.5]) caixa(o, [x, 0, z], [0.13, 0.74, 0.13], liso(T.VIGA));
  caixa(o, [0, 0.74, 0], [3, 0.09, 1.5], tabuas(T.TABUA, { largura: 0.25, deitadas: true, semente: 3, luz: 0.03 }));
  const y = 0.832;
  o.placa([-1.45, y, -0.24], [1, 0, 0], [0, 0, 1], [2.9, 0.48], (u, v) => {
    const losango = Math.abs(((u * 2) % 1) - 0.5) < 0.08 && Math.abs(v - 0.24) < 0.06;
    return { m: T.PANO_AZUL, luz: v < 0.06 || v > 0.42 ? 0.24 : losango ? 0.3 : 0 };
  });
  for (const x of [-1, -0.05, 0.9]) for (const z of [-0.5, 0.5]) {
    o.disco([x, y + 0.03, z], 0.17, (u, v) => (Math.hypot(u, v) < 0.1 ? { m: x > 0 ? T.COLMO : T.TELHA_VINHO } : { m: T.PANO_CREME, luz: 0.1 }));
    o.junto(() => {
      o.tronco([x + 0.3, y, z - 0.08], 0.17, 0.065, 0.07, (_, v) => ({ m: v > 0.12 ? T.PANO_CREME : T.TABUA, luz: 0.06 }));
      o.disco([x + 0.3, y + 0.17, z - 0.08], 0.07, liso(T.PETALA_CREME, 0.1));
    });
  }
  for (const [x, z] of [[-0.55, 0.02], [-0.38, -0.08]] as const) o.bola([x, y + 0.1, z], [0.2, 0.11, 0.12], pao);
  for (let i = 0; i < 6; i++) o.bola([0.42 + (i % 3) * 0.11, y + 0.08 + (i > 2 ? 0.08 : 0), -0.02 + (i % 2) * 0.1], [0.075, 0.072, 0.075], liso(i % 2 ? T.PETALA_AMARELA : T.PANO_VINHO, 0.14));
  lanterna(o, [0.02, y + 0.18, 0]);
};

/** Baú com cantos de ferro. Aberto, mostra o que guarda. */
export const bau: Coisa = (o, aberto) => {
  const [L, F] = [1.05, 0.66];
  const face = (largo: number, alto: number): Pintor => (u, v, q) => {
    const cinta = Math.abs(u - largo * 0.3) < 0.035 || Math.abs(u - largo * 0.7) < 0.035;
    const ferragem = cinta || u < 0.08 || u > largo - 0.08 || v < 0.06 || v > alto - 0.05;
    return ferragem ? { m: T.OURO, luz: -0.06 } : tabuas(T.TELHA_VINHO, { largura: 0.14, deitadas: true })(u, v, q);
  };
  caixa(o, [0, 0, 0], [L, 0.46, F], { z: face(L, 0.46), x: face(F, 0.46), topo: liso(T.BREU) });
  if (aberto) {
    for (let i = 0; i < 26; i++) {
      o.bola([(acaso(i, 1) - 0.5) * (L - 0.24), 0.46 + acaso(i, 2) * 0.09, (acaso(i, 3) - 0.5) * (F - 0.2)], [0.07, 0.05, 0.07], () => ({ m: T.OURO, aceso: true, luz: 0.5 + acaso(i, 4) * 0.48 }));
    }
    o.bola([0.2, 0.58, 0.02], [0.09, 0.1, 0.09], liso(T.PETALA_LILAS, 0.15));
  }
  const tampa = aberto ? inclinar(base([0, 0.48, -F / 2]), -1.25) : base([0, 0.46, -F / 2]);
  let y = 0;
  o.junto(() => {
    for (const [alto, recuo] of [[0.16, 0], [0.12, 0.08], [0.07, 0.17]] as const) {
      o.bloco(mover(tampa, [0, y + alto / 2, F / 2]), [L / 2, alto / 2, F / 2 - recuo], face(L, alto + 0.06));
      y += alto;
    }
  });
  if (!aberto) caixa(o, [0, 0.34, F / 2 + 0.03], [0.17, 0.2, 0.06], (u, v) => (Math.hypot(u - 0.085, v - 0.09) < 0.035 ? { m: T.BREU } : { m: T.OURO, luz: 0.16 }));
};
