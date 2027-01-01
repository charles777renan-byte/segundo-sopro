import { ruido } from '../../ruido.ts';
import { base, em, mover, som, tombar, type Base, type V3 } from '../../vetores.ts';
import { caixa, corpo, telhado, type Perfil } from '../construcao.ts';
import { degrau, encostar, hera, paredes } from '../fachada.ts';
import { liso, type Obra, type Pintor } from '../obra.ts';
import { barril, capim, saco } from '../pecas.ts';
import { colmo, comRecortes, janela, pedras, porta, PX, reboco, tabuas, telhas, type Recorte } from '../texturas.ts';
import * as T from '../tintas.ts';

// Os moinhos da encosta e o celeiro: o trabalho do trigo.

/** Pá: a viga, a grade e o pano. `rasgado` vai de 0 a 1. */
function pa(o: Obra, b: Base, comprimento: number, rasgado: number): void {
  const [largura, pe] = [0.95, 0.55];
  const grade: Pintor = (u, v) => {
    const [du, dv] = [Math.abs(((u / 0.32) % 1) - 0.5), Math.abs((((v - pe) / 0.4) % 1) - 0.5)];
    if (v < pe) return undefined;
    const pano = ruido(u * 2.2 + 3, v * 1.4, 8) > rasgado;
    if (u > largura - 0.07 || v > comprimento - 0.07 || v < pe + 0.07) return { m: T.VIGA, luz: 0.1 };
    if (du > 0.44 || dv > 0.44) return { m: pano ? T.PANO_CREME : T.TABUA, luz: pano ? -0.2 : 0.04 };
    return pano ? { m: T.PANO_CREME, luz: -0.04 + (ruido(u * 3, v * 2, 4) - 0.5) * 0.16 } : undefined;
  };
  o.placa(em(b, [0.03, 0, 0]), b.x, b.y, [largura, comprimento], grade, { vazada: true });
  o.barra(em(b, [0, 0, 0.03]), em(b, [0, comprimento + 0.05, 0.03]), 0.065, liso(T.VIGA, 0.1));
}

const naTorre = (raio: number, giro: number, v: number, largura: number, altura: number, arco = true): Recorte => janela(giro * raio - largura / 2, v, largura, altura, { arco, vidros: [2, 2] });

export function moinho(o: Obra): void {
  const [pe, alto] = [1.5, 4.6];
  const pedra = pedras(T.CANTARIA, { semente: 2, fiada: 0.3, menor: 0.4, maior: 0.75, musgo: T.FOLHA_VERDE });
  const entrada = porta(0.12 * 2.5 - 0.5, 1, 1.75, { m: T.PANO_AZUL });
  o.tronco([0, 0, 0], pe, 2.5, 2.36, comRecortes(pedra, [entrada]));
  o.tronco([0, pe, 0], 0.16, 2.46, 2.46, liso(T.VIGA, 0.05));
  const cal = reboco(T.REBOCO, { semente: 5 });
  o.tronco([0, pe + 0.16, 0], alto, 2.3, 1.72, comRecortes((u, v, q) => (v < 0.1 ? entrada.pintar(u - entrada.u, v + pe + 0.16, q) ?? cal(u, v, q) : cal(u, v, q)), [naTorre(2.3, 1.15, 0.85, 0.85, 1.1), naTorre(2.3, 1.3, 2.8, 0.7, 0.9), naTorre(2.3, -0.3, 2.2, 0.7, 0.9)]));
  const topo = pe + 0.16 + alto;
  o.tronco([0, topo, 0], 0.22, 1.95, 1.95, liso(T.VIGA, 0.06));
  const telha = telhas(T.TELHA_AZUL, { semente: 8, largura: 0.3 });
  o.junto(() => {
    o.tronco([0, topo + 0.2, 0], 0.55, 2.12, 1.62, (u, v, q) => telha(u, 3 - v, q));
    o.tronco([0, topo + 0.75, 0], 1.65, 1.62, 0.12, (u, v, q) => telha(u, 2.3 - v * 1.3, q));
  });
  o.bola([0, topo + 2.46, 0], [0.16, 0.18, 0.16], liso(T.OURO, 0.1));
  // O eixo sai para +z, de frente para a estrada
  const cubo: V3 = [0, topo + 0.62, 2.42];
  o.barra([0, topo + 0.62, 1], cubo, 0.17, liso(T.VIGA, 0.06));
  caixa(o, [0, topo + 0.34, 1.75], [0.7, 0.62, 0.5], tabuas(T.TABUA, { largura: 0.2 }));
  for (let k = 0; k < 4; k++) pa(o, tombar(base(som(cubo, [0, 0, 0])), 0.42 + (k * Math.PI) / 2), 2.95, 0.1);
  o.bola(som(cubo, [0, 0, 0.1]), [0.22, 0.22, 0.16], liso(T.OURO, 0));
  const { naZ } = paredes([-2.5, 2.5], [-2.5, 2.5]);
  degrau(o, { ...naZ, o: [-2.5, 0, 2.38] }, 2.8, 1.3, 1);
  saco(o, [1.55, 0, 2.15], T.PANO_CRU, 0.9);
  saco(o, [1.95, 0, 1.85], T.PANO_CRU, 0.78);
  hera(o, { ...naZ, o: [2.35, 0, 0.9], x: [0.3, 0, -0.95], z: [0.95, 0, 0.3] }, [[0.6, 0.3, 0.32], [0.5, 0.85, 0.34], [0.6, 1.5, 0.3], [0.45, 2.1, 0.24]], 6);
}

export function moinhoQuebrado(o: Obra): void {
  const [pe, alto] = [1.5, 4.2];
  const pedra = pedras(T.CANTARIA, { semente: 12, fiada: 0.3, menor: 0.4, maior: 0.75, musgo: T.FOLHA_VERDE, luz: -0.04 });
  const tijolo = pedras(T.TELHA_VINHO, { semente: 3, fiada: 0.14, menor: 0.24, maior: 0.32, variacao: 0.16, luz: -0.02 });
  const racha = (u: number, v: number, onde: number, de: number, ate: number) => v > de && v < ate && Math.abs(u - onde - Math.sin(v * 3.2) * 0.22 - Math.sin(v * 9) * 0.07) < 0.045;
  const buraco = Object.assign(janela(-0.35, 0.1, 1, 1.5, { arco: true, acesa: false }), {});
  const tabuasNaPorta: Recorte = {
    ...buraco,
    pintar: (a, b, q) => {
      const pingo = buraco.pintar(a, b, q);
      if (!pingo) return undefined;
      const ripa = [0.35, 0.78, 1.15].find((h, i) => Math.abs(b - h - (a - 0.5) * (i % 2 ? 0.2 : -0.16)) < 0.1);
      return ripa ? { m: T.TABUA_VELHA, luz: 0.08 } : { m: T.BREU, luz: 0 };
    },
  };
  o.tronco([0, 0, 0], pe, 2.5, 2.36, comRecortes((u, v, q) => (racha(u, v, 2.3, 0.3, 1.5) ? { m: T.BREU } : pedra(u, v, q)), [tabuasNaPorta]));
  o.tronco([0, pe, 0], 0.14, 2.44, 2.44, liso(T.VIGA, -0.04));
  const cal = reboco(T.PANO_CRU, { semente: 9, luz: -0.03 });
  const borda = (u: number) => alto - 0.5 + ruido(u * 1.1 + 4, 2, 5) * 0.9 - (u > 0.4 && u < 2.1 ? 0.9 * Math.sin(((u - 0.4) / 1.7) * Math.PI) : 0);
  const escura = (u: number, v: number, onde: number, h: number): boolean => Math.abs(u - onde) < 0.32 && v > h && v < h + 0.9 - 0.9 * Math.abs(u - onde) ** 2;
  const casca: Pintor = (u, v, q) => {
    if (v > borda(u)) return undefined;
    if (v > borda(u) - 0.12) return { m: T.CANTARIA, luz: 0.08 };
    if (racha(u, v, 0.5, 1.1, 4)) return { m: T.BREU };
    if (escura(u, v, 2.45, 0.9) || escura(u, v, -0.75, 2)) return { m: T.BREU };
    return ruido(u * 1.1 + 8, v * 1.1, 21) > 0.62 ? tijolo(u, v, q) : cal(u, v, q);
  };
  const topo = pe + 0.14;
  o.tronco([0, topo, 0], alto + 0.4, 2.28, 1.76, casca, { vazada: true });
  o.disco([0, topo + 2.4, 0], 1.95, liso(T.BREU));
  // O que sobrou da cobertura: caibros e um pedaço de telhado
  for (const [a, h] of [[2.6, 1], [3.3, 0.94], [4.1, 0.9], [5, 0.7], [1.9, 0.52]] as const) {
    const pingo: V3 = [Math.sin(a) * 1.72, topo + 3.6, Math.cos(a) * 1.72];
    o.barra(pingo, [Math.sin(a) * (1.72 - 1.6 * h), topo + 3.6 + 2.2 * h, Math.cos(a) * (1.72 - 1.6 * h)], 0.075, liso(T.VIGA, 0.04));
  }
  const telha = telhas(T.TELHA_AZUL, { semente: 8, largura: 0.3, luz: -0.06, musgo: T.TELHA_MUSGO });
  o.tronco([0, topo + 3.75, 0], 2, 1.95, 0.2, (u, v, q) => {
    const giro = u / 1.95;
    const resto = giro < -1.1 - v * 0.24 + ruido(v * 3, 1, 3) * 0.5 || giro > 2.75;
    return resto && v < 1.7 + ruido(u * 2, 3, 4) * 0.3 ? telha(u, 3 - v * 1.3, q) : undefined;
  }, { vazada: true });
  // O eixo partido, sem pás
  o.barra([0, topo + 2.9, 1.2], [0.04, topo + 2.72, 2.55], 0.16, liso(T.VIGA));
  for (const g of [0.5, 3.4]) o.barra([0.04, topo + 2.72, 2.5], [0.04 + Math.sin(g) * 0.62, topo + 2.72 + Math.cos(g) * 0.62, 2.56], 0.06, (u) => ({ m: u > 0.55 ? T.TABUA : T.VIGA, luz: 0.06 }));
  // Entulho
  for (const [x, z, t, g] of [[1.5, 2.2, 0.24, 0.4], [1.95, 1.8, 0.17, 1.2], [0.95, 2.45, 0.14, 2], [2.35, 0.9, 0.2, 0.8]] as const) {
    o.bloco(tombar(mover({ ...base(), o: [x, t * 0.8, z] }, [0, 0, 0]), g * 0.3), [t * 1.3, t, t], liso(T.CANTARIA, 0.02));
  }
  const lado = { ...base([2.3, 0, 1.1]), x: [0.35, 0, -0.94] as V3, z: [0.94, 0, 0.35] as V3 };
  hera(o, { ...lado, comprimento: 1 }, [[0.5, 0.3, 0.4], [0.4, 1, 0.42], [0.55, 1.7, 0.4], [0.35, 2.4, 0.36], [0.5, 3, 0.3], [0.3, 3.5, 0.24]], 8);
  capim(o, [[-1.2, 2.3], [0.3, 2.62], [2.6, 0.2], [2.4, -0.9]], 3);
}

/** O perfil quebrado dos celeiros: uma água deitada em cima e outra em pé embaixo. */
const QUEBRADO: Perfil = [[0, 3.75], [2.35, 2.65], [4.6, 0.55], [4.95, 0]];

export function celeiro(o: Obra): void {
  const [x, z] = [[-4.5, 4.5], [-3.5, 3.5]] as const;
  const { naX, naZ } = paredes(x, z);
  const y = 2.75;
  const ripas = tabuas(T.TELHA_VINHO, { largura: 0.3, semente: 3 });
  const pe = pedras(T.CANTARIA, { fiada: 0.25, menor: 0.35, maior: 0.7, semente: 4 });
  const parede: Pintor = (u, v, q) => (v < 0.5 ? pe(u, v, q) : ripas(u, v, q));
  const branco = T.PANO_CREME;
  /** Portão de duas folhas com travessas em X. */
  const portao = (u0: number, largura: number, altura: number): Recorte => ({
    u: u0,
    v: 0,
    largura,
    altura,
    pintar(u, v, q) {
      const folha = largura / 2;
      const a = u < folha ? u : u - folha;
      if (Math.min(u, largura - u, altura - v) < 0.14) return { m: branco, luz: -0.1 };
      if (Math.abs(u - folha) < PX * 0.8) return { m: T.BREU };
      const [l, h] = [folha, altura - 0.14];
      const x1 = Math.abs((v / h) * l - a) / Math.hypot(1, l / h);
      const x2 = Math.abs((1 - v / h) * l - a) / Math.hypot(1, l / h);
      if (a < 0.13 || a > l - 0.13 || v < 0.13 || Math.abs(v - h) < 0.13 || Math.min(x1, x2) < 0.065) return { m: branco, luz: Math.min(x1, x2) > 0.045 ? -0.2 : -0.06 };
      return tabuas(T.TELHA_VINHO, { largura: 0.2, semente: 6, luz: -0.14 })(u, v, q);
    },
  });
  const moldura = (u0: number, v0: number, largura: number, altura: number, dentro: Pintor): Recorte => ({
    u: u0,
    v: v0,
    largura,
    altura,
    pintar: (u, v, q) => (Math.min(u, largura - u, v, altura - v) < 0.11 ? { m: branco, luz: -0.08 } : dentro(u, v, q)),
  });
  const feno: Pintor = (u, v) => (v < 0.95 + ruido(u * 3, 1, 2) * 0.35 ? colmo(T.COLMO, { semente: 3, camada: 0.5, luz: -0.02 })(u, v, { p: [0, 0, 0], px: 0, py: 0 }) : { m: T.BREU });
  corpo(o, {
    x,
    z,
    alto: 3,
    empena: { eixo: 'z', perfil: QUEBRADO, y },
    faceZ: comRecortes((u, v, q) => (Math.abs(v - 3.35) < 0.08 || u < 0.16 || u > 8.84 ? { m: branco, luz: Math.abs(v - 3.35) > 0.045 ? -0.2 : -0.06 } : parede(u, v, q)), [portao(2.75, 3.5, 2.95), moldura(3.75, 3.75, 1.5, 1.6, feno), moldura(0.85, 1.25, 1.05, 1.05, janela(0, 0, 1.05, 1.05).pintar), moldura(7.1, 1.25, 1.05, 1.05, janela(0, 0, 1.05, 1.05).pintar)]),
    faceX: comRecortes((u, v, q) => (u < 0.16 || u > 6.84 ? { m: branco, luz: -0.06 } : parede(u, v, q)), [moldura(1.2, 1.25, 1.05, 1.05, janela(0, 0, 1.05, 1.05).pintar), moldura(4.75, 1.25, 1.05, 1.05, janela(0, 0, 1.05, 1.05).pintar)]),
  });
  telhado(o, { centro: [0, 0], eixo: 'z', comprimento: 7.9, perfil: QUEBRADO, y, pintar: (agua) => colmo(T.COLMO, { semente: 5, camada: 0.95, fim: agua + 0.02 }), beira: T.VIGA, cumeeira: T.COLMO, grossura: 0.24 });
  // Viga com roldana e o gancho
  o.barra([0, 6.05, 3.2], [0, 6.05, 3.98], 0.08, liso(T.VIGA, 0.1));
  o.barra([0, 6.0, 3.88], [0, 4.7, 3.88], 0.018, liso(T.PANO_CRU));
  saco(o, [0, 4.1, 3.88], T.PANO_CRU, 0.8);
  barril(o, [-3.85, 0, 3.78], 0.3, 0.84);
  for (const [u, v] of [[6.35, 0], [6.75, 0], [6.55, 0.36]] as const) encostar(o, naZ, u + 1.2, v, [0.42, 0.38, 0.36], colmo(T.COLMO, { camada: 0.4 }));
  encostar(o, naX, 3.5, 0, [1.3, 0.42, 0.4], tabuas(T.TABUA_VELHA, { largura: 0.2, deitadas: true }));
  capim(o, [[4.6, 2.9], [4.6, -2.2], [-2.6, 3.62], [2.6, 3.6]], 7);
}

