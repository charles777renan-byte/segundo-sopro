import { acaso } from '../../material.ts';
import { ruido } from '../../ruido.ts';
import { base, em, mover, som, tombar, virar, type V3 } from '../../vetores.ts';
import { arcoDePontos, curva } from '../cobertura.ts';
import { altar } from '../coisasDoCampo.ts';
import { aguaReta, caixa, corpo, telhado } from '../construcao.ts';
import { hera, lampiao, lenha, paredes } from '../fachada.ts';
import { liso, type Obra, type Pintor } from '../obra.ts';
import { barril, capim, caixote, estandarte, pousar, vela } from '../pecas.ts';
import { colmo, comRecortes, janela, pedras, porta, PX, tabuas } from '../texturas.ts';
import * as T from '../tintas.ts';

// O que se ergue fora dos muros: a casa do Antigo, a capela de galhos e a tenda do capitão.

export function casaDoAntigo(o: Obra): void {
  const [x, z] = [[-3, 3], [-2.5, 2.5]] as const;
  const { naX, naZ } = paredes(x, z);
  const perfil = aguaReta(2.9, 2.45);
  const y = 2.2;
  const pe = pedras(T.PEDRA_ESCURA, { fiada: 0.24, menor: 0.3, maior: 0.6, semente: 71, musgo: T.FOLHA_VERDE });
  // Toras deitadas: cada uma clareia em cima e escurece embaixo
  const toras: Pintor = (u, v, q) => {
    if (v < 0.4) return pe(u, v, q);
    const k = (v - 0.4) / 0.27;
    const f = k - Math.floor(k);
    const risco = acaso(Math.floor(u * 7), Math.floor(k) * 5 + Math.floor(f * 4), 72);
    return { m: T.VIGA, luz: (f < 0.13 ? -0.26 : f > 0.72 ? 0.14 : f < 0.3 ? -0.08 : 0.03) + (risco > 0.84 ? -0.1 : 0) };
  };
  corpo(o, {
    x,
    z,
    alto: 2.45,
    empena: { eixo: 'x', perfil, y },
    faceZ: comRecortes(toras, [porta(1, 1.05, 1.75, { arco: false, batente: T.TABUA_VELHA, aro: 0.14 }), janela(4.6, 1.05, 0.8, 0.75, { caixilho: T.TABUA_VELHA })]),
    faceX: comRecortes(toras, [janela(1.15, 1.05, 0.8, 0.8, { caixilho: T.TABUA_VELHA }), janela(2.2, 2.6, 0.6, 0.6, { caixilho: T.TABUA_VELHA, vidros: [1, 1] })]),
  });
  // Pontas das toras na quina
  for (let k = 0; k < 7; k++) {
    const h = 0.53 + k * 0.27;
    o.barra([2.9, h, 2.6], [3.22, h, 2.6], 0.125, (u) => (u > 0.3 ? { m: T.TABUA, luz: 0.14 } : { m: T.VIGA, luz: 0.06 }));
  }
  telhado(o, { centro: [0, 0], eixo: 'x', comprimento: 6.9, perfil, y, pintar: (agua) => colmo(T.COLMO, { semente: 74, camada: 0.8, fim: agua + 0.02, luz: -0.04 }), cumeeira: T.VIGA, grossura: 0.22 });
  // Varas que prendem a palha
  for (const s of [-2.9, -1, 0.9, 2.8]) {
    o.barra([s - 0.2, 4.95, -0.3], [s + 0.06, 4.02, 0.95], 0.045, liso(T.VIGA, 0.1));
    o.barra([s + 0.2, 4.95, -0.3], [s - 0.06, 4.02, 0.95], 0.045, liso(T.VIGA, 0.1));
  }
  // A galhada no alto da empena
  const c = em(naX, [2.5, 3.62, 0.1]);
  o.bola(c, [0.1, 0.12, 0.08], liso(T.OSSO));
  for (const s of [-1, 1]) {
    curva(o, [c, som(c, [0.05, 0.08, s * 0.24]), som(c, [0.05, 0.28, s * 0.4]), som(c, [0.03, 0.5, s * 0.36])], 0.036, 0.014, liso(T.OSSO, 0.05));
    o.barra(som(c, [0.05, 0.17, s * 0.32]), som(c, [0.08, 0.2, s * 0.52]), 0.022, liso(T.OSSO, 0.05));
  }
  // Pele esticada em uma moldura de varas
  const m = { ...naZ, o: em(naZ, [3.45, 1.28, 0.16]) };
  for (const s of [-1, 1]) {
    o.barra(em(m, [s * 0.72, -1.05, 0.14]), em(m, [s * 0.66, 0.86, 0]), 0.045, liso(T.TABUA, 0.06));
    o.barra(em(m, [-0.84, s * 0.72, 0.04]), em(m, [0.84, s * 0.72, 0.04]), 0.04, liso(T.TABUA, 0.06));
  }
  o.placa(em(m, [-0.6, -0.64, 0.06]), m.x, m.y, [1.2, 1.28], (u, v) => {
    const [a, b] = [(u - 0.6) / 0.6, (v - 0.64) / 0.64];
    const giro = Math.atan2(b, a);
    const d = Math.hypot(a, b);
    // Quatro patas e o pescoço puxam os cantos
    const borda = 0.7 + 0.24 * Math.cos(giro * 4 + Math.PI) + 0.05 * Math.sin(giro * 9);
    if (d > borda) return Math.abs(Math.abs(a) - Math.abs(b)) < 0.05 ? { m: T.PANO_CRU, luz: 0 } : undefined;
    return { m: T.COURO, luz: d > borda - 0.12 ? 0.22 : ruido(u * 5, v * 5, 76) > 0.6 ? 0.1 : 0.02 };
  }, { vazada: true });
  lenha(o, naX, 3.75, 1.6, 5);
  lampiao(o, naZ, 2.42, 1.85, 0.9);
  caixa(o, em(naX, [0.55, 0, 0.3]), [0.45, 0.45, 0.45], tabuas(T.TABUA_VELHA, { largura: 0.15 }));
  // Chaminé de pedra bruta
  caixa(o, [-2.1, 2.6, -1.1], [0.72, 2.25, 0.72], pedras(T.PEDRA_ESCURA, { fiada: 0.24, menor: 0.26, maior: 0.5, semente: 77 }));
  hera(o, naZ, [[0.12, 0.3, 0.34], [0.2, 0.95, 0.34], [0.12, 1.55, 0.28]], 45);
  capim(o, [[-2.2, 2.62], [0.2, 2.66], [1.6, 2.66], [3.1, 1.7], [3.12, -2.2]], 23);
}

export function capela(o: Obra): void {
  // Chão de terra batida com folhas
  const chao: Pintor = (u, v) => {
    const f = ruido(u * 1.6, v * 1.6, 81);
    const daBorda = Math.min(u, 5.6 - u, v, 7.6 - v);
    if (daBorda < 0.5 * ruido(u * 2.4 + 9, v * 2.4, 82)) return undefined;
    return { m: f > 0.66 ? T.FOLHA_VERDE : T.VIGA, luz: acaso(Math.floor(u * 24), Math.floor(v * 24), 83) > 0.93 ? 0.2 : f * 0.2 - 0.14 };
  };
  o.placa([-2.8, 0.01, -3.8], [1, 0, 0], [0, 0, 1], [5.6, 7.6], chao, { vazada: true });
  // Arcos de galhos trançados, do fundo para a frente; os do meio caíram
  const arcos = [[-3.6, 5.3, 1], [-2.1, 5.3, 1], [-0.6, 5.1, 1], [0.9, 4.9, 0.66], [2.4, 4.9, 1], [3.7, 5.3, 1]] as const;
  const noArco = (alto: number, s: number, f: number): readonly [number, number] => [s * 2.62 * (1 - f ** 2.3) ** 0.72 * (1 + 0.05 * Math.sin(f * 7)), alto * f ** 0.86];
  arcos.forEach(([z, alto, inteiro], k) => {
    for (const s of [-1, 1]) {
      const ate = s > 0 && inteiro < 1 ? inteiro : 1;
      const em3 = (f: number): V3 => {
        const [x, y] = noArco(alto, s, f * ate);
        return [x, y, z + 0.1 * Math.sin(f * 9 + k)];
      };
      curva(o, arcoDePontos(10, em3), 0.17, 0.085, (u) => ({ m: T.VIGA, luz: 0.04 + (acaso(Math.floor(u * 9), k) - 0.5) * 0.16 }));
      // Um galho fino enrolado no grosso
      curva(o, arcoDePontos(14, (f) => som(em3(f), [0.15 * Math.sin(f * 24), 0.04, 0.15 * Math.cos(f * 24)])), 0.05, 0.03, liso(T.TABUA_VELHA, 0.06));
      for (let g = 0; g < 4; g++) {
        const p = em3(0.3 + g * 0.18);
        o.barra(p, som(p, [s * (0.2 + 0.16 * acaso(g, k)), 0.24, (acaso(g, k + 9) - 0.5) * 0.5]), 0.026, liso(T.VIGA, 0.1));
      }
    }
  });
  // A cumeeira e as varas que ligam os arcos
  curva(o, arcos.slice(0, 4).map(([z, alto]): V3 => [0, alto, z]), 0.11, 0.08, liso(T.VIGA, 0.08));
  for (const [f, s, ate] of [[0.3, -1, 6], [0.56, -1, 6], [0.8, -1, 4], [0.3, 1, 3], [0.56, 1, 3], [0.8, 1, 3]] as const) {
    curva(o, arcos.slice(0, ate).map(([z, alto]): V3 => [...noArco(alto, s, f), z] as unknown as V3), 0.06, 0.05, liso(T.VIGA, 0.06));
  }
  // O que resta da cobertura de folhas, só do lado do fundo
  for (let i = 0; i < 120; i++) {
    const s = acaso(i, 1, 84) > 0.45 ? -1 : 1;
    const f = 0.34 + 0.62 * acaso(i, 2, 84);
    const z = -3.7 + acaso(i, 3, 84) * (s < 0 ? 6.4 : 2.6);
    if (ruido(f * 4, z * 0.9 + s * 3, 85) < 0.46) continue;
    const [x, y] = noArco(5.2, s, f);
    const t = 0.24 + 0.14 * acaso(i, 4, 84);
    o.bola([x * 1.02, y, z], [t, t * 0.55, t], liso(acaso(i, 5, 84) > 0.72 ? T.COLMO : T.FOLHA_VERDE, (acaso(i, 6, 84) - 0.5) * 0.2));
  }
  // Muretas de vime nos lados
  const vime: Pintor = (u, v) => {
    const trama = (Math.floor(u / 0.22) + Math.floor(v / 0.12)) % 2;
    const alto = 0.55 + ruido(u * 1.6, 2, 86) * 0.55;
    return v > alto ? undefined : { m: T.TABUA_VELHA, luz: (v % 0.12 < PX ? -0.24 : 0) + (trama ? 0.08 : -0.06) };
  };
  o.placa([2.6, 0, 3.6], [0, 0, -1], [0, 1, 0], [7.2, 1.2], vime, { vazada: true });
  o.placa([-2.62, 0, 3.6], [0, 0, -1], [0, 1, 0], [7.2, 1.2], vime, { vazada: true });
  // O altar no fundo, com as velas que alguém ainda acende
  pousar(o, [0, 0, -2.55], () => altar(o, 0));
  for (const [x, z, a] of [[-1.3, -1.6, 0.3], [-1.5, -1.3, 0.18], [1.2, -1.5, 0.24], [0.9, 2.7, 0.2], [-0.9, 3, 0.3], [-1.1, 2.8, 0.16]] as const) vela(o, [x, 0, z], a);
  // Bancos tombados
  for (const [x, z, g, t] of [[-1.1, 0.2, 0.05, 0], [1.1, 0.4, -0.1, 0], [-1, 1.7, 0.3, 0.3]] as const) {
    const b = tombar(virar(base([x, 0.3, z]), g), t);
    o.bloco(b, [0.72, 0.045, 0.17], tabuas(T.TABUA_VELHA, { largura: 0.2, deitadas: true, luz: 0.05 }));
    for (const s of [-0.5, 0.5]) o.bloco(mover(b, [s, -0.17, 0]), [0.06, 0.15, 0.14], liso(T.VIGA));
  }
  capim(o, [[-2.7, 3.7], [2.75, 3.2], [2.75, 1.2], [2.8, -0.9], [2.75, -3], [-1.6, 3.85], [1.4, 3.85]], 27);
}

export function tendaGrande(o: Obra): void {
  const perfil = [[0, 1.55], [1.2, 0.72], [2.35, 0]] as const;
  const y = 1.75;
  const listra = (u: number) => (Math.floor(u / 0.62 + 20) % 2 ? T.PANO_VINHO : T.PANO_CREME);
  const lona = (escuro = 0): Pintor => (u, v) => {
    const dobra = Math.abs(((u / 0.62 + 20) % 1) - 0.5);
    return { m: listra(u), luz: -escuro + (dobra > 0.46 ? -0.14 : 0) + (ruido(u * 2.4, v * 1.6, 91) - 0.5) * 0.14 + (v < 0.25 ? -0.08 : 0) };
  };
  const aberta: Pintor = (u, v, q) => {
    const x = Math.abs(u - 2.3);
    const vao = 0.72 * (1 - (v / 2.5) ** 2);
    if (v < 2.5 && x < vao) return v < 0.9 && x < vao - 0.1 ? { m: T.VIDRO, aceso: true, luz: 0.12 + 0.3 * (0.9 - v) * (1 - x) } : { m: T.BREU, luz: 0.04 };
    if (v < 2.55 && x < vao + 0.13) return { m: T.OURO, luz: 0.06 };
    return lona()(u, v, q);
  };
  corpo(o, { x: [-2.3, 2.3], z: [-1.85, 1.85], alto: 1.8, empena: { eixo: 'z', perfil, y }, faceZ: aberta, faceX: lona(0.02) });
  telhado(o, { centro: [0, 0], eixo: 'z', comprimento: 4.1, perfil, y, pintar: () => lona(), beira: T.PANO_VINHO, cumeeira: T.OURO, grossura: 0.06 });
  // Barra recortada na beira do telhado
  const sanefa: Pintor = (u, v) => {
    const casa = ((u / 0.31) % 1) - 0.5;
    return v < 0.7 * casa * casa ? undefined : { m: listra(u), luz: v < 0.7 * casa * casa + 0.05 ? 0.16 : 0.02 };
  };
  o.placa([2.37, y - 0.3, 2.05], [0, 0, -1], [0, 1, 0], [4.1, 0.34], sanefa, { vazada: true });
  for (const z of [-1.95, 2.08]) {
    o.barra([0, 0, z], [0, 3.52, z], 0.055, liso(T.VIGA, 0.08));
    o.bola([0, 3.58, z], [0.1, 0.13, 0.1], liso(T.OURO, 0.1));
  }
  // Cordas e estacas
  for (const z of [1.9, 0, -1.8]) {
    o.barra([2.3, 1.62, z], [2.85, 0.06, z + 0.1], 0.016, liso(T.PANO_CRU, -0.06));
    o.barra([2.85, 0, z + 0.1], [2.9, 0.2, z + 0.1], 0.035, liso(T.VIGA));
  }
  // O estandarte rasgado do capitão, ao lado da entrada
  o.barra([1.75, 0, 2.3], [1.75, 2.75, 2.3], 0.045, liso(T.VIGA, 0.06));
  o.barra([1.4, 2.62, 2.3], [2.1, 2.62, 2.3], 0.03, liso(T.VIGA, 0.1));
  const pano = estandarte(0.62, 1.5, T.PANO_VINHO, 0.001);
  o.placa([1.44, 1.1, 2.34], [1, 0, 0], [0, 1, 0], [0.62, 1.5], (u, v, q) => {
    if (v < 0.5 && ruido(u * 9, v * 3, 93) > 0.35 + v) return undefined;
    // Uma lâmina quebrada: eles já foram soldados
    const [a, b] = [u - 0.31, v - 0.85];
    const lamina = (Math.abs(a) < 0.035 && b > -0.3 && b < 0.3 && Math.abs(b - a - 0.05) > 0.035) || (Math.abs(b + 0.14) < 0.028 && Math.abs(a) < 0.13);
    return lamina ? { m: T.PANO_CREME, luz: 0.1 } : pano(u, v, q);
  }, { vazada: true });
  barril(o, [-1.85, 0, 2.22], 0.28, 0.76);
  caixote(o, mover(base([2.62, 0, 0.95]), [0, 0.24, 0]), [0.22, 0.24, 0.26], T.TABUA, 5);
  capim(o, [[-2.35, 2], [0.95, 2.02], [2.45, -0.8]], 29);
}
