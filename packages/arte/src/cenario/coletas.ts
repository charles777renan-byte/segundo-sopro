import { desenhar, type Area } from '../desenhar.ts';
import { acaso, material, type Material } from '../material.ts';
import { distancia, Modelo, type Peca } from '../modelo.ts';
import { base, inclinar, misV, mover, som, tombar, uni, virar, type V3 } from '../vetores.ts';
import { noNivelDoChao } from './aparar.ts';
import { FOLHAGEM } from './materiais.ts';
import { PETALA_AMARELA, PETALA_LILAS } from './tintas.ts';
import { pedregulho } from './vegetacao.ts';

// O que se colhe nos mapas. Quadro 0 cheio, com cor que se vê de longe; quadro 1, já colhido.

export const AREA_DAS_COLETAS: Area = { largura: 120, altura: 120, ancoraX: 60, ancoraY: 84 };

const ROCHA_DO_COBRE = material('#33283c', '#54465a #756068 #97807a #baa28e', { grao: [0.14, 9, 9, 9] });
const ROCHA_DO_FERRO = material('#262238', '#3c3850 #565069 #757087 #9a95a0', { grao: [0.14, 9, 9, 9] });
const COBRE = material('#5a2c1e', '#9c552f #cf8143 #eeac62 #ffdc9c #fff4d4', { metal: 0.5, luz: 0.12 });
const FERRO_BRUTO = material('#2e3552', '#5f6f94 #8fa3c2 #bccbdc #e6eef2 #ffffff', { metal: 0.5, luz: 0.1 });
const TALO = material('#2a3a2c', '#4d6a3e #76924a #a6b45a #d3cd7a');
const FLOR_DO_LINHO = material('#39386e', '#5f6cc0 #8795e0 #b4bdf3 #e4e6ff', { luz: 0.1 });
const FOLHA_LARGA = material('#1f3a2b', '#2f6340 #4a8a4a #7cb356 #b9d672', { grao: [0.12, 16, 16, 16] });
const LA = material('#7c6a72', '#c3b2ab #e3d6c4 #f8f0de #ffffff', { luz: 0.12 });
const PALHA_SECA = material('#4f3a28', '#8c6c40 #b6934f #d9bb72');

const naVolta = (a: number, r: number, y = 0): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];

/** Onde a reta que vai para dentro encontra a pedra. */
function naPedra(pedra: readonly Peca[], de: V3, ate: V3): V3 {
  for (let k = 0; k <= 60; k++) {
    const p = misV(de, ate, k / 60);
    if (pedra.some((peca) => distancia(peca, ...p) < 0)) return p;
  }
  return ate;
}

/** Pedra com pepitas. Colhida, sobra a pedra partida com os buracos. */
function veio(rocha: Material, metal: Material, colhida: boolean, semente: number): Modelo {
  const m = new Modelo();
  pedregulho(m, rocha, colhida ? 0.72 : 1.05, semente, false);
  const lascas = colhida ? 9 : 4;
  for (let k = 0; k < lascas; k++) {
    const b = virar(base(naVolta(k * 2.2 + semente, 0.5 + 0.2 * acaso(k, 1, semente), 0.06)), k);
    m.grupo(0).caixa(rocha, tombar(b, 0.3), [0.1, 0.07, 0.08], 0.02, 0.05);
  }
  if (colhida) {
    // Só um fio do metal, que dá para reconhecer
    for (const a of [0.4, 1.3]) m.grupo(0).caixa(metal, virar(base(naVolta(a, 0.34, 0.2)), a), [0.06, 0.03, 0.04], 0.01, -0.25);
    return m;
  }
  // As pepitas ficam onde a câmera vê, presas à superfície
  const pedra = m.pecas.slice();
  for (let k = 0; k < 15; k++) {
    const a = -0.7 + ((k * 0.618) % 1) * 3;
    const y = 0.14 + (k / 15) * 0.8;
    const p = naPedra(pedra, naVolta(a, 1.1, y + 0.25), [0, y * 0.75, 0]);
    const t = 0.07 + 0.05 * acaso(k, 4, semente);
    const b = tombar(inclinar(virar(base(p), a), 0.5), acaso(k, 3, semente) * 1.4);
    m.grupo(0).caixa(metal, b, [t, t * 1.35, t], 0.016, (acaso(k, 5, semente) - 0.5) * 0.2);
  }
  return m;
}

function linho(colhida: boolean): Modelo {
  const m = new Modelo();
  for (let k = 0; k < 22; k++) {
    const pe = naVolta(k * 2.4, 0.4 * Math.sqrt(k / 22));
    const alto = colhida ? 0.13 + 0.08 * acaso(k, 1) : 0.68 + 0.28 * acaso(k, 1);
    const abre = colhida ? 1 : 1.35;
    const topo: V3 = [pe[0] * abre, alto, pe[2] * abre];
    m.grupo(0).cone(colhida ? PALHA_SECA : TALO, pe, topo, 0.026, 0.02, (acaso(k, 2) - 0.5) * 0.2);
    if (colhida) continue;
    m.cone(TALO, [pe[0] * 1.1, alto * 0.45, pe[2] * 1.1], [pe[0] * 1.1 + 0.1, alto * 0.64, pe[2] * 1.1 - 0.05], 0.03, 0.008, 0.1);
    m.grupo(0).ovo(FLOR_DO_LINHO, base(topo), [0.088, 0.066, 0.088]);
    m.grupo(0).ovo(PETALA_AMARELA, base(som(topo, [0.02, 0.055, 0.02])), [0.028, 0.025, 0.028], 0.2);
  }
  return m;
}

function ervas(colhida: boolean): Modelo {
  const m = new Modelo();
  const folhas = colhida ? 5 : 15;
  for (let k = 0; k < folhas; k++) {
    const a = k * 2.4;
    const dentro = k / folhas;
    const r = 0.52 - dentro * 0.3;
    const alto = (colhida ? 0.12 : 0.24) + dentro * 0.34;
    const meio = naVolta(a, r * 0.6, alto);
    const ponta = naVolta(a, r, alto * 0.72);
    m.grupo(0.03).cone(FOLHA_LARGA, naVolta(a, 0.05, 0.03), meio, 0.035, 0.095, (acaso(k, 3) - 0.5) * 0.14).cone(FOLHA_LARGA, meio, ponta, 0.095, 0.014, 0.08);
  }
  if (colhida) {
    for (let k = 0; k < 4; k++) m.grupo(0).cone(TALO, naVolta(k * 1.6, 0.08), naVolta(k * 1.6, 0.12, 0.17), 0.03, 0.026);
    return m;
  }
  for (let k = 0; k < 6; k++) {
    const topo = naVolta(k * 1.1, 0.24 + 0.09 * (k % 2), 0.66 + 0.34 * acaso(k, 5));
    m.grupo(0).cone(TALO, naVolta(k * 1.1, 0.06, 0.2), topo, 0.022, 0.018);
    for (let p = 0; p < 5; p++) m.grupo(0).ovo(PETALA_AMARELA, base(som(topo, naVolta(p * 1.257, 0.065, 0))), [0.05, 0.035, 0.05], 0.12);
    m.grupo(0).ovo(LA, base(som(topo, [0.01, 0.035, 0.01])), [0.035, 0.03, 0.035]);
  }
  return m;
}

/** Cardo que segura a lã dos carneiros que passaram. */
function la(colhida: boolean): Modelo {
  const m = new Modelo();
  for (let k = 0; k < 13; k++) {
    const a = k * 2.4;
    const r = 0.42 * Math.sqrt((k + 1) / 13);
    const alto = 0.9 - r * 0.75 + 0.1 * acaso(k, 2);
    const meio = naVolta(a, r * 0.7, alto * 0.55);
    const topo = naVolta(a, r, alto);
    m.grupo(0.02).cone(FOLHAGEM, naVolta(a, 0.06), meio, 0.045, 0.034).cone(FOLHAGEM, meio, topo, 0.034, 0.026);
    for (const s of [-1, 1]) {
      const lado = uni(naVolta(a + s * 1.1, 1, 0.5));
      m.cone(FOLHAGEM, meio, som(meio, [lado[0] * 0.2, lado[1] * 0.2, lado[2] * 0.2]), 0.05, 0.008, 0.1);
    }
    m.grupo(0).ovo(FOLHAGEM, base(topo), [0.062, 0.06, 0.062]);
    m.grupo(0).cone(PETALA_LILAS, som(topo, [0, 0.03, 0]), som(topo, [0, 0.11, 0]), 0.035, 0.062);
  }
  if (colhida) return m;
  for (let k = 0; k < 9; k++) {
    const a = -0.6 + k * 0.62 * 1.6;
    const c = naVolta(a, 0.36 + 0.1 * (k % 2), 0.22 + 0.16 * (k % 4));
    m.grupo(0.05);
    for (let j = 0; j < 4; j++) m.ovo(LA, mover(base(c), [(acaso(k, j) - 0.5) * 0.17, (acaso(k, j + 5) - 0.5) * 0.12, (acaso(k, j + 9) - 0.5) * 0.17]), [0.1, 0.085, 0.1]);
    m.cone(LA, c, som(c, [0.04, -0.2, 0.05]), 0.04, 0.01);
  }
  return m;
}

const COLETAS = {
  cobre: (colhida: boolean) => veio(ROCHA_DO_COBRE, COBRE, colhida, 3),
  ferro: (colhida: boolean) => veio(ROCHA_DO_FERRO, FERRO_BRUTO, colhida, 8),
  linho,
  ervas,
  la,
};

export type Coleta = keyof typeof COLETAS;
export const QUADROS_DAS_COLETAS: Readonly<Record<string, number>> = Object.fromEntries(Object.keys(COLETAS).map((nome) => [nome, 2]));
export const desenharColeta = (nome: Coleta, quadro: number): Int32Array => 
  noNivelDoChao(desenhar(COLETAS[nome](quadro === 1), 0, AREA_DAS_COLETAS), AREA_DAS_COLETAS, nome === 'cobre' || nome === 'ferro' ? ROCHA_DO_FERRO.linha : TALO.linha);
