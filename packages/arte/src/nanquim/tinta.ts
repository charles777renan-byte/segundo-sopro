import type { Area } from '../desenhar.ts';
import { acaso } from '../material.ts';
import { nuvem } from '../ruido.ts';
import { prender } from '../vetores.ts';
import { Quadro } from '../efeitos/quadro.ts';
import { PAPEL, TINTA } from './cores.ts';

// A direção "Nanquim": pincel carregado de tinta, branco de papel e uma cor só. Nada tem meio tom.

export { PAPEL, TINTA };
/** As duas cores de destaque. Cada corrente troca por elas as suas. */
export const COR = 0x8290ff;
export const COR_FUNDA = 0x4d4fd0;

const VOLTA = Math.PI * 2;
const sorte = (k: number, n: number, semente: number) => acaso(k, n, semente);

// --- O estouro de um golpe ---------------------------------------------------------------------------

export const AREA_DO_ESTOURO: Area = { largura: 250, altura: 220, ancoraX: 125, ancoraY: 110 };
export const QUADROS_DO_ESTOURO = 7;
/** Quanto as pontas alcançam, onde o meio já se abriu e quão grossas elas são, em cada quadro. */
const FASES = [[0.5, 0, 1.5], [1, 0, 1.25], [1.06, 0.14, 1], [1.1, 0.42, 0.8], [1.14, 0.64, 0.6], [1.18, 0.82, 0.42], [1.2, 0.95, 0.25]] as const;

/** Pontas desiguais que saem de um ponto, com miolo de papel, um fio de cor e a borda de tinta. */
export function estouro(jeito: number, i: number, tamanho = 1): Int32Array {
  const [cresce, oco, grosso] = FASES[i]!;
  const quantas = 15;
  const pontas = Array.from({ length: quantas }, (_, k) => {
    const s = (n: number) => sorte(k, n, 300 + jeito);
    const grande = k % 4 === jeito % 4;
    return { a: ((k + s(1) * 0.8) / quantas) * VOLTA, longe: (grande ? 88 : 34 + 34 * s(2)) * cresce, meia: (grande ? 0.17 : 0.11 + 0.06 * s(3)) * grosso };
  });
  /** De 0 na borda a 1 no meio; negativo fora. */
  const dentro = (x: number, y: number, folga: number): number => {
    const [a, longe] = [Math.atan2(y, x), Math.hypot(x, y)];
    let melhor = i < 3 ? 1 - longe / (17 * cresce + folga) : -1;
    for (const p of pontas) {
      const ao = Math.abs(Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a))) * longe;
      const ate = p.longe + folga * 1.8;
      if (longe > ate || longe < p.longe * oco - folga) continue;
      // Fina no fim; e, depois de aberta, fina também no começo
      const corpo = (1 - longe / ate) ** 0.75 * (oco ? Math.min(1, (longe - p.longe * oco + folga) / (p.longe * 0.2)) : 1);
      const largo = p.meia * 46 * corpo + folga * 0.9;
      melhor = Math.max(melhor, 1 - ao / largo);
    }
    return melhor;
  };
  return new Quadro(AREA_DO_ESTOURO).pintar((x0, y0) => {
    // Um pouco achatado: o golpe acontece em um mundo visto de cima
    const [x, y] = [x0 / tamanho, (y0 * 1.18) / tamanho];
    const miolo = dentro(x, y, 0);
    if (miolo > 0) {
      if (i >= 5) return TINTA;
      return miolo > 0.34 || i < 2 ? PAPEL : COR;
    }
    return dentro(x, y, (i < 4 ? 3.4 : 1.4) / tamanho) > 0 ? TINTA : undefined;
  }).cores;
}

// --- Uma pincelada reta ------------------------------------------------------------------------------

export const AREA_DO_RISCO: Area = { largura: 210, altura: 210, ancoraX: 105, ancoraY: 105 };
export const QUADROS_DO_RISCO = 5;
export const DIRECOES_DO_RISCO = 16;

/** Entra grossa e sai seca: no fim só restam os fios do pincel. */
export function risco(i: number, angulo: number): Int32Array {
  const [c, s] = [Math.cos(angulo), Math.sin(angulo)];
  const t = i / (QUADROS_DO_RISCO - 1);
  const [de, ate] = [-88 + 120 * Math.max(0, t - 0.3), [10, 90, 92, 92, 92][i]!];
  return new Quadro(AREA_DO_RISCO).pintar((x, y) => {
    const ao = x * c + y * s;
    const lado = y * c - x * s + Math.sin(ao * 0.03) * 3;
    const onde = (ao + 88) / 180;
    if (ao < de || ao > ate) return undefined;
    const meia = (13 * Math.sin(Math.min(1, onde * 2.6) * Math.PI * 0.5) * (1 - onde ** 3) + 1) * (1 - t * 0.55);
    const fundo = 1 - Math.abs(lado) / meia;
    if (fundo < 0) return undefined;
    // Os fios secos correm no sentido da pincelada
    const fio = nuvem(lado * 0.9 + 40, ao * 0.05 + 40, 77);
    if (fio < (onde - 0.35) * 0.75 + t * 0.5) return undefined;
    return fundo > 0.52 && i < 3 ? PAPEL : fundo > 0.34 && i < 4 ? COR : TINTA;
  }).cores;
}

// --- O que fica no chão ------------------------------------------------------------------------------

export const AREA_DO_RESPINGO: Area = { largura: 150, altura: 84, ancoraX: 75, ancoraY: 42 };
export const JEITOS_DO_RESPINGO = 6;
/** Ele seca em degraus: primeiro somem os pingos, depois a beirada, e sobra o miolo falhado. */
export const SECAGEM_DO_RESPINGO = 4;

/** Uma mancha de tinta deitada, com os pingos que correram. */
export function respingo(jeito: number, seca = 0): Int32Array {
  const falta = 1 - seca / SECAGEM_DO_RESPINGO;
  const pingos = Array.from({ length: 11 }, (_, k) => {
    const s = (n: number) => sorte(k, n, 500 + jeito);
    const [a, longe] = [s(1) * VOLTA, 24 + 32 * s(2)];
    return { x: Math.cos(a) * longe, y: Math.sin(a) * longe, r: 2 + 4.5 * s(3) * (1 - (longe - 24) / 40), a };
  });
  return new Quadro(AREA_DO_RESPINGO).pintar((x, y0) => {
    const y = y0 * 2;
    const a = Math.atan2(y, x);
    const raio = 15 + 11 * nuvem(Math.cos(a) * 2.2 + 9, Math.sin(a) * 2.2 + 9, 510 + jeito) + 7 * Math.abs(Math.sin(a * 3.5 + jeito));
    if (seca && nuvem(x * 0.16 + 60, y * 0.16 + 60, 530 + jeito) > falta * 1.05) return undefined;
    if (Math.hypot(x, y) < raio * (0.55 + 0.45 * falta)) return TINTA;
    if (seca > 1) return undefined;
    for (const p of pingos) {
      const [dx, dy] = [x - p.x, y - p.y];
      const ao = dx * Math.cos(p.a) + dy * Math.sin(p.a);
      const lado = dy * Math.cos(p.a) - dx * Math.sin(p.a);
      if ((ao / (p.r * 1.9)) ** 2 + (lado / p.r) ** 2 < 1) return TINTA;
    }
    return undefined;
  }).cores;
}

// --- A lua -------------------------------------------------------------------------------------------

export const AREA_DA_LUA_DE_TINTA: Area = { largura: 150, altura: 110, ancoraX: 75, ancoraY: 55 };
export const QUADROS_DA_LUA_DE_TINTA = 12;

/** Um crescente enorme, feito de duas pinceladas que se encontram nas pontas. */
export function luaDeTinta(i: number): Int32Array {
  const a = (i / QUADROS_DA_LUA_DE_TINTA) * VOLTA;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return new Quadro(AREA_DA_LUA_DE_TINTA).pintar((x, y0) => {
    const y = y0 * 1.45;
    const [u, v] = [x * c + y * s, y * c - x * s];
    const seco = nuvem(Math.hypot(u, v) * 0.5 + 30, Math.atan2(v, u) * 2 + 30, 611);
    const [fora, oco] = [58 - Math.hypot(u, v), Math.hypot(u - 24, v) - 45];
    const fundo = Math.min(fora, oco);
    if (fundo < 0) return undefined;
    // A cauda da pincelada, atrás de quem gira, é falhada
    if (v < -18 && seco < (-v - 18) / 48) return undefined;
    if (fundo < 4) return TINTA;
    return fundo < 8.5 ? COR : PAPEL;
  }).cores;
}

// --- As letras de quadrinho --------------------------------------------------------------------------

type Traco = readonly (readonly [number, number])[];
/** Cada letra é feita de traços retos, em uma caixa de 10 por 14. */
const LETRAS: Readonly<Record<string, readonly Traco[]>> = {
  Z: [[[0, 0], [10, 0], [0, 14], [10, 14]]],
  R: [[[0, 14], [0, 0], [8, 1], [9, 6], [0, 7.5]], [[4, 7.5], [10, 14.5]]],
  A: [[[0, 14], [5, -1], [10, 14]], [[2, 9.5], [8.5, 9.5]]],
  Á: [[[0, 14], [5, -1], [10, 14]], [[2, 9.5], [8.5, 9.5]], [[5, -4.5], [8.5, -7.5]]],
  K: [[[0, 0], [0, 14]], [[9.5, -0.5], [0.5, 8], [10, 15]]],
  V: [[[0, 0], [5, 14], [10.5, -1]]],
  U: [[[0, 0], [0, 12], [4, 14.5], [9, 12.5], [9, -0.5]]],
  M: [[[0, 14], [1, 0], [5.5, 9], [10, -0.5], [11.5, 14]]],
  B: [[[0, 14], [0, 0], [8, 0.5], [8.5, 5], [0.5, 7], [10, 9], [9, 14], [0, 14]]],
  I: [[[4, 0], [4, 14.5]]],
  C: [[[10, 1], [3, 0], [0, 6], [2, 13], [10, 13.5]]],
  D: [[[0, 0], [0, 14], [7, 12.5], [10, 7], [7, 0.5], [0, 0]]],
  O: [[[4, -0.5], [0, 5], [2, 13], [7, 14.5], [10.5, 8], [8, 0.5], [4, -0.5]]],
  F: [[[10, -0.5], [0, 0], [0, 14.5]], [[0.5, 7], [8, 6.5]]],
  E: [[[10, -0.5], [0, 0], [0, 14], [10, 14.5]], [[0.5, 7], [8, 6.5]]],
  H: [[[0, 0], [0, 14.5]], [[10, -0.5], [10, 14]], [[0, 7.5], [10, 6.5]]],
  L: [[[0, -0.5], [0, 14], [9.5, 13.5]]],
  N: [[[0, 14], [0, 0], [10, 14], [10, -0.5]]],
  P: [[[0, 14.5], [0, 0], [8, 0.5], [9.5, 5], [7, 8.5], [0.5, 8.5]]],
  S: [[[10, 0.5], [3, -0.5], [0, 3.5], [9.5, 9], [8, 14], [0, 13.5]]],
  T: [[[-0.5, 0], [10.5, -0.5]], [[5, 0], [5, 14.5]]],
  '!': [[[3, -2], [2, 9]], [[1.5, 13.6], [1.6, 14]]],
};
/** Uma para cada poder: nenhuma se repete. Os que vieram da arma e da armadura falam só quando pesam. */
export const PALAVRAS = {
  corvos: 'CRA!', semente: 'CROC!', sino: 'DOOM!', forno: 'FUUU!', aurora: 'ZUM!', pele: 'AUUU!', poco: 'CHUÁ!', lua: 'VUUM!', fio: 'ZRAK!',
  inverno: 'CREC!', sombra: 'SHHH!', troca: 'PLOC!', danca: 'SLASH!', esfera: 'BUM!', provocar: 'EI!', muralha: 'CLAN!',
  // Ainda fora do jogo: só na página de efeitos
  trovao: 'KABUM!', colheita: 'VLAP!', andarilho: 'VRUUU!',
} as const;
export const AREA_DAS_PALAVRAS: Area = { largura: 320, altura: 190, ancoraX: 160, ancoraY: 95 };
export const QUADROS_DAS_PALAVRAS = 4;
const TAMANHO_DA_PALAVRA = [1.4, 1.05, 1, 1];
/** As compridas encolhem, para caber na folha. */
const LARGURA_BOA = 128;

/** A onomatopeia, torta e crescendo para a direita, com borda de tinta e outra de papel. */
export function palavra(nome: keyof typeof PALAVRAS, i: number): Int32Array {
  const letras = [...PALAVRAS[nome]];
  let onde = 0;
  const tracos: { a: readonly [number, number]; b: readonly [number, number]; grosso: number }[] = [];
  letras.forEach((letra, k) => {
    const grande = 1.4 + k * 0.2;
    const treme = (n: number) => (sorte(k * 7 + n, i, 88) - 0.5) * (i > 1 ? 1.4 : 0);
    for (const traco of LETRAS[letra]!) {
      const pontos = traco.map(([x, y], n) => [onde + x * grande + (14 - y) * 0.42 * grande + treme(n), (y - 7) * grande - k * 2.2 + treme(n + 20)] as const);
      for (let n = 1; n < pontos.length; n++) tracos.push({ a: pontos[n - 1]!, b: pontos[n]!, grosso: 1.95 * grande });
    }
    onde += (letra === '!' ? 8 : 15.2) * grande;
  });
  const escala = TAMANHO_DA_PALAVRA[i]! * Math.min(1, LARGURA_BOA / onde);
  const [meio, c, s] = [onde / 2, Math.cos(-0.16), Math.sin(-0.16)];
  const longeDe = (x: number, y: number): number => {
    let perto = Infinity;
    for (const { a, b, grosso } of tracos) {
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const u = prender(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      // Ponta quadrada: a distância do maior lado deixa as letras duras
      const [px, py] = [Math.abs(x - a[0] - dx * u), Math.abs(y - a[1] - dy * u)];
      perto = Math.min(perto, Math.max(Math.hypot(px, py), Math.max(px, py) * 1.12) - grosso);
    }
    return perto;
  };
  return new Quadro(AREA_DAS_PALAVRAS).pintar((x0, y0) => {
    const [x, y] = [(x0 * c + y0 * s) / escala + meio, (y0 * c - x0 * s) / escala];
    const d = longeDe(x, y);
    if (d < 0) return y > 3 ? COR : PAPEL;
    if (d < 3.2) return TINTA;
    return d < 5 ? PAPEL : undefined;
  }).cores;
}

// --- Espinhos, ondas e fumaça: o que só um poder usa --------------------------------------------------

export const AREA_DO_ESPINHO: Area = { largura: 230, altura: 190, ancoraX: 115, ancoraY: 140 };
export const QUADROS_DO_ESPINHO = 6;
/** Semente Faminta: pinceladas que saem do chão para cima, a do meio primeiro, com um nó em cada uma. */
export function espinho(i: number): Int32Array {
  const abre = [0.25, 0.8, 1.06, 1, 1, 1][i]!;
  const hastes = Array.from({ length: 13 }, (_, k) => {
    const s = (n: number) => sorte(k, n, 720);
    const u = (k - 6) / 6;
    return { x: u * 66 + (s(1) - 0.5) * 8, pe: Math.sqrt(Math.max(0, 1 - u * u)) * (k % 2 ? -13 : 15), torto: u * 20 + (s(2) - 0.5) * 16, alto: (92 - Math.abs(u) * 48 + s(3) * 14) * Math.min(1, abre * (1.15 - Math.abs(u) * 0.3)), meia: 8.6 - Math.abs(u) * 3 };
  }).sort((a, b) => a.pe - b.pe);
  const seca = i > 3 ? (i - 3) * 0.3 : 0;
  const quadro = new Quadro(AREA_DO_ESPINHO);
  for (const h of hastes) {
    quadro.pintar((x, y) => {
      const sobe = (h.pe - y) / h.alto;
      if (sobe < 0 || sobe > 1) return undefined;
      const meio = h.x + h.torto * sobe ** 1.6;
      const no = 1 + 0.5 * Math.exp(-(((sobe - 0.42) * 14) ** 2));
      const meia = h.meia * (1 - sobe ** 1.5) * no + 0.4;
      const fora = Math.abs(x - meio) - meia;
      if (fora > 1.2) return undefined;
      if (seca && nuvem(x * 0.2 + 30, y * 0.09 + 30, 733) < seca) return undefined;
      if (fora > 0) return PAPEL;
      // Pincel carregado de um lado só: a luz fica na borda esquerda
      const lado = (x - meio) / meia;
      return lado > -0.62 && lado < 0.08 && sobe < 0.9 ? COR : lado >= 0.08 && lado < 0.24 && sobe < 0.6 ? PAPEL : TINTA;
    });
  }
  return quadro.cores;
}

export const AREA_DO_VAGALHAO: Area = { largura: 230, altura: 230, ancoraX: 115, ancoraY: 190 };
export const QUADROS_DO_VAGALHAO = 7;
/** Poço da Maré: a água sobe em coluna e se abre em garras de espuma, como nas gravuras de onda. */
export function vagalhao(i: number): Int32Array {
  const t = i / (QUADROS_DO_VAGALHAO - 1);
  const alto = 130 * Math.sin(Math.min(1, t * 1.7 + 0.25) * Math.PI * 0.5) * (1 - Math.max(0, t - 0.62) * 1.5);
  const abre = 12 + 52 * Math.min(1, t * 1.9);
  const garras = Array.from({ length: 19 }, (_, k) => {
    const lado = k % 2 ? 1 : -1;
    const s = (n: number) => sorte(k, n, 810);
    const longe = s(1);
    // No alto formam uma copa; as de fora já vêm caindo
    return { x: lado * abre * longe * 1.1, y: -alto * (1.04 - 0.42 * longe ** 2 - 0.08 * s(2)) + t * t * 46 * longe, r: (8 + 10 * s(3)) * (1 - t * 0.4), lado };
  });
  return new Quadro(AREA_DO_VAGALHAO).pintar((x, y) => {
    // As garras: rolos de papel com um caracol de tinta dentro
    for (const g of garras) {
      const [dx, dy] = [x - g.x, y - g.y];
      const longe = Math.hypot(dx, dy);
      if (longe > g.r + 2.4) continue;
      if (longe > g.r) return TINTA;
      const volta = (Math.atan2(dy, dx * g.lado) / VOLTA + 1) % 1;
      return Math.abs(longe - g.r * (0.25 + 0.6 * volta)) < 1.3 ? TINTA : PAPEL;
    }
    if (y > 9 || y < -alto) return undefined;
    const sobe = Math.max(0, -y / alto);
    const meia = (17 + 16 * (1 - sobe) ** 2 + abre * 0.45 * sobe ** 3) * (1 - t * 0.35);
    const fora = Math.abs(x) - meia;
    if (fora > 2.6) return undefined;
    if (fora > 0) return TINTA;
    if (t > 0.65 && nuvem(x * 0.16 + 9, y * 0.07 + 9, 822) < (t - 0.6) * 1.6) return undefined;
    // Linhas de corrente que sobem com a água
    const fio = (x / meia) * 3.1 + Math.sin(sobe * 5 + x * 0.05) * 0.35;
    const resto = Math.abs(fio - Math.round(fio));
    return resto < 0.1 ? TINTA : resto < 0.27 ? PAPEL : COR;
  }).cores;
}

export const AREA_DO_ROLO: Area = { largura: 100, altura: 100, ancoraX: 50, ancoraY: 50 };
export const QUADROS_DO_ROLO = 7;
/** Boca de Forno: fogo de gravura, em caracóis. Cresce enrolando e acaba em fiapos de fumaça, que é tinta. */
export function rolo(jeito: number, i: number): Int32Array {
  const t = i / (QUADROS_DO_ROLO - 1);
  const r = 7 + 22 * t ** 0.7;
  const gira = jeito * 2.1 + t * 2.4;
  const gomos = Array.from({ length: 6 }, (_, k) => ({ a: (k / 6) * VOLTA + gira, d: r * 0.56, r: r * (0.38 + 0.18 * sorte(k, jeito, 905)) }));
  const dentro = (x: number, y: number) => gomos.reduce((m, g) => Math.max(m, g.r - Math.hypot(x - Math.cos(g.a) * g.d, y - Math.sin(g.a) * g.d)), r * 0.6 - Math.hypot(x, y));
  return new Quadro(AREA_DO_ROLO).pintar((x, y) => {
    const fundo = dentro(x, y);
    if (t > 0.55) return fundo > 1 && nuvem(x * 0.13 + 5, y * 0.13 + 5, 911 + jeito) > 0.3 + (t - 0.55) * 1.1 ? (fundo > r * 0.34 && t < 0.75 ? COR : TINTA) : undefined;
    if (fundo < -2.2) return undefined;
    if (fundo < 0) return TINTA;
    const longe = Math.hypot(x, y);
    const caracol = Math.abs(((Math.atan2(y, x) - gira) / VOLTA - longe / (r * 0.52) + 9) % 1);
    if (longe < r * 0.8 && caracol < 0.13) return TINTA;
    return fundo > r * (0.16 + 0.34 * t) ? PAPEL : COR;
  }).cores;
}
