import { desenhar, type Area } from '../desenhar.ts';
import { acaso, material, type Material } from '../material.ts';
import { Modelo } from '../modelo.ts';
import { base, inclinar, mover, som, tombar, uni, vez, virar, type V3 } from '../vetores.ts';
import { noNivelDoChao } from './aparar.ts';
import { FOLHAGEM, MUSGO } from './materiais.ts';
import { PETALA_CREME, PETALA_ROSA, PETALA_LILAS } from './tintas.ts';

// Árvores, moitas e pedras dos mapas. Feitas de tufos que apontam para fora, como as da arena.

export const AREA_DAS_ARVORES: Area = { largura: 260, altura: 280, ancoraX: 130, ancoraY: 226 };

const FOLHA_DOURADA = material('#3a2c26', '#4f5436 #7b7a3c #b09a45 #dcbd58 #f4df8e', { grao: [0.24, 14, 14, 14] });
const FOLHA_AMBAR = material('#3f2426', '#6b3f34 #9a5f38 #c68a42 #e6b258 #f8da8c', { grao: [0.24, 14, 14, 14] });
const FOLHA_FUNDA = material('#1b2a33', '#264340 #365c46 #57793f #8c964c #c4b65f', { grao: [0.24, 14, 14, 14] });
const AGULHA = material('#172632', '#22393f #305246 #47704a #76894d #b3a65c', { grao: [0.24, 16, 10, 16] });
const TRONCO = material('#26151f', '#3d2532 #5d3a3a #84583f #ad7e52', { grao: [0.24, 8, 24, 8] });
const ROCHA = material('#393145', '#5d5468 #7b7078 #9c908d #bcae9c #dacdb3', { grao: [0.13, 9, 9, 9] });
const SECA = material('#2c222c', '#4b3e47 #6d5d5c #94826f #b9a688', { grao: [0.22, 8, 24, 8] });
const MILHO = material('#2c3326', '#4f5f35 #758340 #a59f4d #d2bd62 #f0df94', { grao: [0.16, 16, 16, 16] });
const ESPIGA = material('#5a3a20', '#a8722f #d79f3f #f2c95f #fce79e', { grao: [0.3, 30, 30, 30] });
const ESPINHO = material('#2c1c28', '#573f45 #80604f #b08c62 #dcc08a', { grao: [0.22, 14, 14, 14] });

/** Massa de folhas: um miolo coberto de tufos em espiral. */
export function copa(m: Modelo, folha: Material, meio: V3, raio: number, semente: number, { achatada = 0.8, tamanho = 1, por = 75 } = {}): void {
  m.grupo(0.1).ovo(folha, base(meio), [raio * 0.9, raio * 0.9 * achatada, raio * 0.9]);
  const tufos = Math.round(raio * por);
  for (let i = 0; i < tufos; i++) {
    const alto = 1 - ((i + 0.5) / tufos) * 1.75;
    const giro = i * 2.39996 + semente;
    const largo = Math.sqrt(1 - alto * alto);
    const fora: V3 = [Math.sin(giro) * largo, alto * achatada, Math.cos(giro) * largo];
    const solto = raio * (0.86 + 0.18 * acaso(i, semente, 3));
    const raiz = som(meio, vez(fora, solto));
    const ponta = som(raiz, [fora[0] * 0.14 * tamanho, (fora[1] * 0.07 - 0.1) * tamanho, fora[2] * 0.14 * tamanho]);
    m.cone(folha, raiz, ponta, 0.13 * tamanho, 0.045 * tamanho, (acaso(i, semente + 5, 3) - 0.5) * 0.3);
  }
}

const FOLHAS = [FOLHAGEM, FOLHA_DOURADA, FOLHA_AMBAR, FOLHA_FUNDA] as const;

function arvore(i: number): Modelo {
  const m = new Modelo();
  const s = i * 17 + 3;
  const folha = FOLHAS[i]!;
  const torto = (acaso(1, 1, s) - 0.5) * 0.5;
  const topo: V3 = [torto, 2.5, -torto * 0.6];
  m.grupo(0.14).cone(TRONCO, [0, 0, 0], [torto * 0.5, 1.3, 0], 0.32, 0.22).cone(TRONCO, [torto * 0.5, 1.3, 0], topo, 0.22, 0.17);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.257 + acaso(k, 2, s);
    m.cone(TRONCO, [0, 0.2, 0], [Math.sin(a) * 0.56, 0, Math.cos(a) * 0.56], 0.16, 0.05);
  }
  const galhos = 3 + (i % 2);
  const massas: [V3, number][] = [[[torto, 3.95, -torto * 0.6], 1.02]];
  for (let k = 0; k < galhos; k++) {
    const a = (k / galhos) * Math.PI * 2 + 0.7 + acaso(k, 3, s) * 0.6;
    const fora = 0.88 + acaso(k, 4, s) * 0.24;
    const meio: V3 = [torto + Math.sin(a) * fora, 2.95 + acaso(k, 5, s) * 0.5, Math.cos(a) * fora];
    massas.push([meio, 0.72 + acaso(k, 6, s) * 0.2]);
    m.grupo(0.1).cone(TRONCO, [torto * 0.7, 1.6, 0], som(meio, [0, -0.3, 0]), 0.13, 0.07);
  }
  massas.forEach(([meio, raio], k) => copa(m, folha, meio, raio, s + k * 7, { tamanho: 1.2, por: 62 }));
  return m;
}

function pinheiro(i: number): Modelo {
  const m = new Modelo();
  const s = i * 23 + 5;
  const alto = [6, 5.4, 6.4][i]!;
  m.grupo(0.1).cone(TRONCO, [0, 0, 0], [0, alto - 0.6, 0], 0.24, 0.06);
  for (let k = 0; k < 4; k++) m.cone(TRONCO, [0, 0.14, 0], [Math.sin(k * 1.57 + i) * 0.42, 0, Math.cos(k * 1.57 + i) * 0.42], 0.13, 0.05);
  const andares = 9;
  for (let a = 0; a < andares; a++) {
    const f = a / (andares - 1);
    const y = 1.15 + f * (alto - 1.5);
    const raio = (1.5 - 0.16 * i) * (1 - f) ** 0.85 + 0.14;
    const galhos = Math.max(5, Math.round(raio * 11));
    m.grupo(0.05);
    m.cone(AGULHA, [0, y - 0.05, 0], [0, y + 0.45, 0], raio * 0.62, raio * 0.16, -0.06);
    for (let g = 0; g < galhos; g++) {
      const giro = (g / galhos) * Math.PI * 2 + a * 1.1 + acaso(g, a, s) * 0.35;
      const r = raio * (0.86 + 0.26 * acaso(g, a + 20, s));
      const fora: V3 = [Math.sin(giro), 0, Math.cos(giro)];
      const raiz = som([0, y + 0.3, 0], vez(fora, r * 0.25));
      const ponta = som([0, y - 0.16 - raio * 0.2, 0], vez(fora, r));
      m.cone(AGULHA, raiz, ponta, 0.16 + raio * 0.05, 0.04, (acaso(g, a + 40, s) - 0.5) * 0.26);
    }
  }
  m.grupo(0).cone(AGULHA, [0, alto - 0.5, 0], [0, alto, 0], 0.12, 0.02, 0.1);
  return m;
}

/** Galhos que se abrem em dois, cada vez mais finos e mais tortos. */
function morta(i: number): Modelo {
  const m = new Modelo();
  m.grupo(0.06);
  const crescer = (de: V3, rumo: V3, tamanho: number, raio: number, nivel: number, s: number): void => {
    const curva = (k: number): V3 => [(acaso(s, k, 7) - 0.5) * 0.9, 0.05 + acaso(s, k, 9) * 0.25, (acaso(s, k, 8) - 0.5) * 0.9];
    const meio = som(de, vez(rumo, tamanho * 0.5));
    const novo = uni(som(rumo, vez(curva(1), 0.55)));
    const fim = som(meio, vez(novo, tamanho * 0.5));
    m.cone(SECA, de, meio, raio, raio * 0.82).cone(SECA, meio, fim, raio * 0.82, raio * 0.6);
    if (nivel === 0) return;
    for (const k of [0, 1, 2].slice(0, nivel > 2 ? 3 : 2)) {
      const giro = k * 2.3 + acaso(s, k + 3, 5) * 2;
      const abre: V3 = [Math.sin(giro) * 0.95, 0.35 - 0.3 * acaso(s, k, 11), Math.cos(giro) * 0.95];
      crescer(k === 2 ? meio : fim, uni(som(novo, vez(abre, 0.85))), tamanho * 0.68, raio * 0.6, nivel - 1, s * 3 + k + 1);
    }
  };
  for (let k = 0; k < 5; k++) m.cone(SECA, [0, 0.22, 0], [Math.sin(k * 1.26 + i) * 0.52, 0, Math.cos(k * 1.26 + i) * 0.52], 0.15, 0.04);
  crescer([0, 0, 0], uni([[0.14, 1, 0], [-0.25, 1, 0.1], [0.05, 1, -0.2]][i] as unknown as V3), 1.75, 0.25, 4, i * 5 + 2);
  return m;
}

function toco(i: number): Modelo {
  const m = new Modelo();
  const r = i ? 0.3 : 0.4;
  const alto = i ? 0.62 : 0.42;
  m.grupo(0.07);
  // Ripas em volta: a casca quebra em alturas diferentes
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * Math.PI * 2;
    const sobe = alto + (i ? 0.38 * acaso(k, 3, 2) : 0.05 * acaso(k, 3, 2));
    m.cone(TRONCO, [Math.sin(a) * r, 0, Math.cos(a) * r], [Math.sin(a) * r * 0.86, sobe, Math.cos(a) * r * 0.86], 0.13, i ? 0.05 : 0.09);
  }
  for (let k = 0; k < 5; k++) m.cone(TRONCO, [0, 0.14, 0], [Math.sin(k * 1.3) * (r + 0.34), 0, Math.cos(k * 1.3) * (r + 0.34)], 0.15, 0.04);
  const cerne = material('#4a2c22', '#9a6a42 #c0905a #dcb478');
  m.grupo(0).ovo(cerne, base([0, alto, 0]), [r * 0.92, 0.05, r * 0.92], 0.05);
  m.grupo(0).ovo(cerne, base([0, alto + 0.03, 0]), [r * 0.5, 0.05, r * 0.5], -0.2);
  m.grupo(0).ovo(MUSGO, base([-0.1, 0.16, r + 0.08]), [0.2, 0.15, 0.07]).ovo(MUSGO, base([r + 0.05, 0.2, 0]), [0.07, 0.13, 0.16]);
  return m;
}

function arbusto(i: number): Modelo {
  const m = new Modelo();
  const folha = [FOLHAGEM, FOLHA_DOURADA, FOLHA_FUNDA, FOLHAGEM][i]!;
  const massas: [V3, number][] = [[[0, 0.42, 0], 0.5], [[0.42, 0.3, 0.1], 0.36], [[-0.36, 0.28, 0.22], 0.34]];
  if (i === 3) massas.pop();
  massas.forEach(([meio, raio], k) => copa(m, folha, meio, raio, i * 11 + k * 3, { tamanho: 0.8, por: 95 }));
  const flor = [undefined, PETALA_CREME, PETALA_ROSA, PETALA_LILAS][i];
  for (let k = 0; flor && k < 15; k++) {
    const [meio, raio] = massas[k % massas.length]!;
    const [a, y] = [k * 2.4, 0.2 + acaso(k, 4, i) * 0.7];
    const r = raio * Math.sqrt(1 - y * y * 0.8) * 1.1;
    m.grupo(0).ovo(flor, base(som(meio, [Math.sin(a) * r, y * raio * 0.95, Math.cos(a) * r])), [0.065, 0.06, 0.065], 0.15);
  }
  return m;
}

function milho(i: number): Modelo {
  const m = new Modelo();
  for (let k = 0; k < 8; k++) {
    const a = k * 2.4 + i;
    const r = 0.4 * Math.sqrt(k / 8);
    const pe: V3 = [Math.sin(a) * r, 0, Math.cos(a) * r];
    const alto = 1.75 + acaso(k, i, 4) * 0.45;
    const topo = som(pe, [(acaso(k, i, 5) - 0.5) * 0.3, alto, (acaso(k, i, 6) - 0.5) * 0.3]);
    m.grupo(0).cone(MILHO, pe, topo, 0.045, 0.03, -0.06);
    for (let f = 0; f < 5; f++) {
      const sobe = 0.28 + f * 0.33;
      const giro = a + f * 2.6;
      const fora: V3 = [Math.sin(giro), 0, Math.cos(giro)];
      const raiz = som(pe, vez(som(topo, vez(pe, -1)), sobe / alto));
      const dobra = som(raiz, [fora[0] * 0.27, 0.26, fora[2] * 0.27]);
      const ponta = som(dobra, [fora[0] * 0.3, -0.24 - 0.1 * acaso(k, f, 9), fora[2] * 0.3]);
      m.grupo(0.03).cone(MILHO, raiz, dobra, 0.04, 0.062, 0.03).cone(MILHO, dobra, ponta, 0.062, 0.012, 0.1);
    }
    // O pendão e a espiga
    for (const g of [-1, 0, 1]) m.grupo(0).cone(ESPIGA, topo, som(topo, [g * 0.11, 0.26, -g * 0.08]), 0.025, 0.018);
    if (k % 2 === i % 2) {
      const e = som(pe, [0.1, alto * 0.52, 0.1]);
      m.grupo(0).cone(ESPIGA, e, som(e, [0.06, 0.24, 0.06]), 0.075, 0.045).cone(MILHO, som(e, [0, -0.06, 0]), som(e, [0.02, 0.08, 0.03]), 0.085, 0.07);
    }
  }
  return m;
}

/** Moita fechada de espinhos, com um metro de lado: em fila, vira uma sebe sem buraco. */
function espinheiro(i: number): Modelo {
  const m = new Modelo();
  for (const [x, z] of [[-0.24, -0.24], [0.26, -0.2], [-0.22, 0.26], [0.24, 0.24]] as const) {
    copa(m, FOLHA_FUNDA, [x, 0.48 + acaso(x > 0 ? 1 : 2, z > 0 ? 1 : 2, i) * 0.16, z], 0.44, i * 9 + Math.round(x * 20 + z * 50), { tamanho: 0.7, por: 90, achatada: 1.05 });
  }
  for (let k = 0; k < 15; k++) {
    const a = k * 2.4 + i;
    const r = 0.58;
    const de: V3 = [Math.sin(a) * r * 0.7, 0.1 + acaso(k, 2, i) * 0.3, Math.cos(a) * r * 0.7];
    const meio: V3 = [Math.sin(a + 0.5) * r * 1.08, 0.66 + acaso(k, 3, i) * 0.3, Math.cos(a + 0.5) * r * 1.08];
    const fim: V3 = [Math.sin(a + 1.1) * r * 0.8, 1.08 + acaso(k, 4, i) * 0.22, Math.cos(a + 1.1) * r * 0.8];
    m.grupo(0.02).cone(ESPINHO, de, meio, 0.045, 0.035).cone(ESPINHO, meio, fim, 0.035, 0.014);
    for (const p of [meio, som(vez(meio, 0.5), vez(fim, 0.5))]) m.cone(ESPINHO, p, som(p, [Math.sin(a) * 0.17, 0.08, Math.cos(a) * 0.17]), 0.032, 0.006, 0.2);
  }
  for (let k = 0; k < 5; k++) m.grupo(0).ovo(PETALA_ROSA, base([Math.sin(k * 2 + i) * 0.5, 0.5 + 0.12 * k, Math.cos(k * 2 + i) * 0.5]), [0.055, 0.055, 0.055], -0.05);
  return m;
}

/** Pedra de blocos inclinados que se fundem um pouco, com musgo por cima. */
export function pedregulho(m: Modelo, tinta: Material, tamanho: number, semente: number, musgo = true): void {
  m.grupo(0.05);
  const blocos = 7;
  for (let k = 0; k < blocos; k++) {
    const a = k * 2.4 + semente;
    const r = k ? tamanho * (0.24 + 0.14 * acaso(k, 7, semente)) : 0;
    const alto = tamanho * (k ? 0.16 + 0.26 * acaso(k, 1, semente) : 0.46);
    let b = mover(base(), [Math.sin(a) * r, alto * 0.72, Math.cos(a) * r]);
    b = tombar(inclinar(virar(b, a * 1.7), 0.25 + acaso(k, 2, semente) * 0.5), (acaso(k, 3, semente) - 0.5) * 1.1);
    const largo = tamanho * (k ? 0.24 + 0.1 * acaso(k, 4, semente) : 0.36);
    m.caixa(tinta, b, [largo, alto, largo * (0.8 + 0.3 * acaso(k, 5, semente))], 0.035, (acaso(k, 6, semente) - 0.5) * 0.1);
    if (musgo && k % 2 === 0) {
      m.grupo(0);
      for (let j = 0; j < 4; j++) {
        const t = largo * (0.24 + 0.2 * acaso(j, k, semente + 2));
        m.ovo(MUSGO, mover(b, [(acaso(j, k, semente + 3) - 0.5) * largo * 1.3, alto, (acaso(j, k, semente + 4) - 0.5) * largo * 1.1]), [t * 1.3, 0.045, t]);
      }
      m.grupo(0.05);
    }
  }
}

function rocha(i: number): Modelo {
  const m = new Modelo();
  pedregulho(m, ROCHA, [0.85, 1.15, 1.5, 1.95][i]!, i * 3 + 1);
  for (let k = 0; k < 7; k++) {
    const a = k * 2.1 + i;
    const r = 0.42 + i * 0.16;
    const pe: V3 = [Math.sin(a) * r, 0, Math.cos(a) * r];
    m.grupo(0);
    for (let j = -1; j <= 1; j++) m.cone(FOLHAGEM, pe, som(pe, [j * 0.08 + Math.sin(a) * 0.05, 0.16 + 0.1 * acaso(k, j + 3, i), -j * 0.08]), 0.032, 0.012);
  }
  return m;
}

const PLANTAS = {
  arvore: [4, arvore],
  pinheiro: [3, pinheiro],
  morta: [3, morta],
  toco: [2, toco],
  arbusto: [4, arbusto],
  milho: [3, milho],
  espinheiro: [2, espinheiro],
  rocha: [4, rocha],
} satisfies Record<string, readonly [quadros: number, fazer: (variacao: number) => Modelo]>;

export type Planta = keyof typeof PLANTAS;
export const QUADROS_DAS_PLANTAS: Readonly<Record<string, number>> = Object.fromEntries(Object.entries(PLANTAS).map(([nome, [quadros]]) => [nome, quadros]));
export const desenharPlanta = (nome: Planta, variacao: number): Int32Array =>
  noNivelDoChao(desenhar(PLANTAS[nome][1](variacao), 0, AREA_DAS_ARVORES), AREA_DAS_ARVORES, nome === 'rocha' ? ROCHA.linha : TRONCO.linha);

