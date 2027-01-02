import { Quadro } from '../efeitos/quadro.ts';
import { ACO, BRASA, COURO, CREME, LATAO, LILAS, LINHO, MADEIRA } from '../heroi/materiais.ts';
import { PEDRA } from '../interface/pedra.ts';
import { hex, material, type Material } from '../material.ts';
import type { Modelo } from '../modelo.ts';
import { em2, FRENTE, Tela } from '../telaDeIcone.ts';
import { inclinar, mover, tombar, virar, type Base } from '../vetores.ts';

// Os materiais ganham desenho: até aqui eram só texto.

const COBRE = material('#3a160c', '#7a3418 #b9582a #e58a4e #ffd0a0', { metal: 0.8 });
const FERRO = material('#14151c', '#3a3d4a #646a7c #98a0b2 #dfe5ee', { metal: 0.8 });
const LA = material('#4a4438', '#a89c84 #d2c8b0 #efe8d6 #fffdf4', { leve: 0.5 });
const PELE = material('#2e1a0e', '#6a4022 #94602f #bd8648 #e0b47c', { grao: [0.16, 12, 20, 12] });
const CARVALHO = material('#1f120a', '#432a16 #6a4522 #916232 #bd8a52', { grao: [0.16, 8, 26, 8] });
const PRESA = material('#4b3a22', '#b59a6c #dccba0 #f6ecd0 #ffffff', { metal: 0.3 });
const PALHA = material('#100d16', '#241f30 #3c354c #5b5270 #8a80a0');
const ECO = material('#0e3a42', '#1f7f86 #4fc0b6 #a6f0e0 #ffffff', { leve: 0.8, luz: 0.15 });
const LAGRIMA = material('#16306b', '#3f86d6 #7fbdf2 #c2e6ff #ffffff', { metal: 1, leve: 0.4 });

const aqui = (x: number, y: number, z = 0): Base => mover(FRENTE, [x, y, z]);

/** Três barras empilhadas. */
const barras = (m: Modelo, metal: Material) => {
  for (const [x, y, z] of [[-0.19, -0.2, 0], [0.19, -0.2, 0], [0, 0.04, 0.06]] as const) {
    m.grupo(0).caixa(metal, inclinar(virar(aqui(x, y, z), 0.5), 0.35), [0.15, 0.085, 0.24], 0.03);
  }
};
/** Um rolo de pano, com a ponta solta. */
const rolo = (m: Modelo, pano: Material, fita: Material) => {
  m.grupo(0.03).cone(pano, em2(-0.3, -0.02), em2(0.24, 0.12), 0.19, 0.19).cone(pano, em2(-0.2, -0.24, 0.1), em2(0.3, -0.12, 0.1), 0.07, 0.07);
  m.grupo(0).cone(fita, em2(-0.07, -0.16, 0.14), em2(-0.03, 0.24, 0.14), 0.045, 0.045);
  m.grupo(0).ovo(pano, aqui(0.27, 0.13, 0.14), [0.07, 0.12, 0.06], 0.25);
};
const toras = (m: Modelo, madeira: Material, miolo: Material) => {
  for (const [x, y, z] of [[-0.16, -0.2, 0], [0.16, -0.2, 0.02], [0, 0.07, 0.04]] as const) {
    m.grupo(0).cone(madeira, em2(x - 0.16, y + 0.1, z - 0.3), em2(x, y, z + 0.1), 0.15, 0.15);
    m.grupo(0).ovo(miolo, aqui(x, y, z + 0.22), [0.11, 0.11, 0.04]);
  }
};
const couro = (m: Modelo, pele: Material, costura: Material | undefined) => {
  m.grupo(0.06).ovo(pele, aqui(0, -0.02), [0.25, 0.3, 0.06]);
  for (const [x, y] of [[-0.3, 0.26], [0.3, 0.26], [-0.32, -0.28], [0.32, -0.28]] as const) m.cone(pele, em2(0, y * 0.4), em2(x, y), 0.12, 0.05);
  m.cone(pele, em2(0, 0.2), em2(0, 0.38), 0.1, 0.07);
  if (costura) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) m.grupo(0).cone(costura, em2(s * 0.17, 0.17 - k * 0.12, 0.1), em2(s * 0.2, 0.12 - k * 0.12, 0.1), 0.016, 0.016);
};

export const MATERIAIS: Readonly<Record<string, () => Tela>> = {
  cobre: () => new Tela('bolsa').modelo((m) => barras(m, COBRE)),
  ferro: () => new Tela('bolsa').modelo((m) => barras(m, FERRO)),
  linho: () => new Tela('bolsa').modelo((m) => rolo(m, LINHO, COURO)),
  la: () => new Tela('bolsa').modelo((m) => {
    m.grupo(0.03);
    for (let k = 0; k < 9; k++) m.ovo(LA, aqui(Math.cos(k * 0.7) * 0.2, Math.sin(k * 0.7) * 0.17 - 0.03, 0.02 * (k % 3)), [0.15, 0.14, 0.13]);
    m.ovo(LA, aqui(0, 0, 0.1), [0.2, 0.18, 0.14]);
  }),
  pinho: () => new Tela('bolsa').modelo((m) => toras(m, MADEIRA, CREME)),
  carvalho: () => new Tela('bolsa').modelo((m) => toras(m, CARVALHO, PELE)),
  peleCrua: () => new Tela('bolsa').modelo((m) => couro(m, PELE, undefined)),
  couroCurtido: () => new Tela('bolsa').modelo((m) => couro(m, COURO, CREME)),
  presaPequena: () => new Tela('bolsa').modelo((m) => {
    for (const [x, k] of [[-0.14, 1], [0.15, 0.8]] as const) {
      m.grupo(0.03).cone(PRESA, em2(x, 0.24 * k), em2(x + 0.06, -0.05), 0.13 * k, 0.09 * k).cone(PRESA, em2(x + 0.06, -0.05), em2(x - 0.06, -0.33 * k), 0.09 * k, 0.012);
    }
  }),
  palhaNegra: () => new Tela('bolsa').modelo((m) => {
    for (let k = -4; k <= 4; k++) m.grupo(0).cone(PALHA, em2(k * 0.035, -0.02, Math.abs(k) * -0.02), em2(k * 0.085, 0.36 - Math.abs(k) * 0.03), 0.045, 0.02).cone(PALHA, em2(k * 0.035, -0.02), em2(k * 0.07, -0.36 + Math.abs(k) * 0.025), 0.045, 0.02);
    m.grupo(0).cone(BRASA, em2(-0.14, -0.03, 0.12), em2(0.14, -0.03, 0.12), 0.055, 0.055);
  }),
  contaDeOracao: () => new Tela('bolsa').modelo((m) => {
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * Math.PI * 2;
      m.grupo(0).ovo(k % 3 ? MADEIRA : LILAS, aqui(Math.sin(a) * 0.25, Math.cos(a) * 0.22 + 0.07), [0.07, 0.07, 0.06]);
    }
    m.grupo(0).ovo(LATAO, aqui(0, -0.26), [0.07, 0.07, 0.05]);
    for (const x of [-0.04, 0, 0.04]) m.grupo(0).cone(BRASA, em2(x * 0.5, -0.3), em2(x, -0.42), 0.02, 0.014);
  }),
  insigniaPartida: () => new Tela('bolsa').modelo((m) => {
    for (const s of [-1, 1]) {
      const b = tombar(aqui(s * 0.15, s * 0.03), s * 0.16);
      m.grupo(0.02).caixa(ACO, mover(b, [0, 0.06, 0]), [0.13, 0.2, 0.05], 0.02).cone(ACO, mover(b, [0, -0.1, 0]).o, mover(b, [-s * 0.1, -0.3, 0]).o, 0.12, 0.03);
      m.grupo(0).caixa(BRASA, mover(b, [0, 0.07, 0.06]), [0.04, 0.16, 0.02], 0.01).caixa(BRASA, mover(b, [0, 0.07, 0.06]), [0.12, 0.035, 0.02], 0.01);
    }
  }),
  ecoFraco: () => new Tela('bolsa').modelo((m) => {
    m.grupo(0.05).ovo(ECO, aqui(0, -0.06), [0.17, 0.2, 0.15]).cone(ECO, em2(0, 0.02), em2(0.07, 0.34), 0.12, 0.012);
    for (const [x, y] of [[-0.27, 0.08], [0.27, -0.16], [0.24, 0.22]] as const) m.grupo(0).ovo(ECO, aqui(x, y), [0.045, 0.055, 0.04]);
  }),
  lagrimaSolida: () => new Tela('bolsa').modelo((m) => {
    m.grupo(0).cone(LAGRIMA, em2(0, -0.1), em2(0, 0.36), 0.22, 0.008).cone(LAGRIMA, em2(0, -0.1), em2(0, -0.28), 0.22, 0.1);
  }),
};

// --- Sinais pequenos, à mão --------------------------------------------------------------------------

const ESCURO = PEDRA[0]!;
/** Doze por doze. # claro, + meio tom, - fundo. */
const SINAIS = {
  trancado: '....####....|...#....#...|...#....#...|..########..|..#++++++#..|..#++##++#..|..#++##++#..|..#+++++-#..|..########..',
  melhora: '.....##.....|....####....|...######...|..########..|.##########.|....#++#....|....#++#....|....#++#....|....####....',
  martelo: '..#######...|..#+++++##..|..#+++++##..|..####+##...|.....##.....|.....#+.....|.....#+.....|.....#+.....|.....##.....',
  novo: '.....##.....|.....##.....|....#++#....|.###++++###.|..#++++++#..|...#++++#...|...#++++#...|..##+##+##..|..##....##..',
  moeda: '...######...|..#++++++#..|.#++####++#.|.#+#++++#+#.|.#+#++++#+#.|.#+#++++#+#.|.#++####++#.|..#++++++#..|...######...',
  gasta: '.##########.|.#++++++++#.|.#++##++++#.|.#+++##+++#.|.#++##++++#.|..#++##++#..|..##++##+#..|...##+++#...|.....###....',
  lupa: '...#####....|..#-----#...|.#-------#..|.#-------#..|.#-------#..|..#-----#...|...#####+#..|........#+#.|.........##.',
} as const;
export type SinalPequeno = keyof typeof SINAIS;
export const NOMES_DOS_SINAIS_PEQUENOS = Object.keys(SINAIS) as SinalPequeno[];
const COR_DO_SINAL: Record<SinalPequeno, readonly [string, string, string]> = {
  trancado: ['#f6d88a', '#cf9a45', '#5a3218'], melhora: ['#a6f08c', '#4f9a3c', '#1c3a1a'], martelo: ['#e6eaf0', '#a3a8b6', '#434454'], novo: ['#fff2ab', '#f6c44e', '#8a4a22'],
  moeda: ['#eef2f8', '#a3a8b6', '#434454'], gasta: ['#ff9fb4', '#b03058', '#4b1a38'], lupa: ['#f2ead8', '#cf9a45', '#22202c'],
};
export const AREA_DO_SINAL = { largura: 14, altura: 12, ancoraX: 7, ancoraY: 6 };
export function sinalPequeno(nome: SinalPequeno): Int32Array {
  const linhas = SINAIS[nome].split('|');
  const tons = COR_DO_SINAL[nome].map(hex);
  return new Quadro(AREA_DO_SINAL).pintar((x, y) => {
    const c = linhas[Math.floor(y + 6) - 1]?.[Math.floor(x + 7) - 1];
    return c === '#' ? tons[0] : c === '+' ? tons[1] : c === '-' ? tons[2] : undefined;
  }).contornar(ESCURO).cores;
}

// --- O menu e as silhuetas ---------------------------------------------------------------------------

export const AREA_DO_MENU = { largura: 30, altura: 30, ancoraX: 15, ancoraY: 15 };
export const DO_MENU = ['bolsa', 'poderes', 'teia', 'diario', 'mapa', 'oficina', 'opcoes'] as const;
const GRIMORIO = material('#1c0c2c', '#3a1c5c #5d3390 #8a58c4 #c9a0f0', { leve: 0.2 });
const PAPEL = material('#4a3a22', '#b59c6c #dcc896 #f4e8c4 #fffbe8', { leve: 0.4 });
const LACRE = material('#2e0a18', '#6b1238 #ad1f4c #e04a72 #ff9fb4');

/** Os ícones do menu não têm fundo: o botão já é a moldura. */
export function doMenu(nome: (typeof DO_MENU)[number]): Int32Array {
  const t = new Tela('bolsa');
  const vazio = new Int32Array(t.cores.length).fill(-1);
  t.cores.set(vazio);
  return t.modelo((m) => {
    switch (nome) {
      case 'bolsa':
        m.grupo(0.05).ovo(COURO, aqui(0, -0.1), [0.33, 0.28, 0.22]).cone(COURO, em2(-0.16, 0.1), em2(0.16, 0.1), 0.17, 0.17);
        m.grupo(0).cone(CREME, em2(-0.2, 0.17, 0.1), em2(0.2, 0.17, 0.1), 0.045, 0.045);
        m.grupo(0).caixa(LATAO, aqui(0, -0.04, 0.24), [0.07, 0.08, 0.03], 0.02);
        for (const s of [-1, 1]) m.grupo(0).cone(COURO, em2(s * 0.09, 0.24), em2(0, 0.38), 0.035, 0.03);
        return;
      case 'poderes':
        m.grupo(0).caixa(GRIMORIO, virar(aqui(0, 0), 0.35), [0.27, 0.34, 0.1], 0.03).caixa(PAPEL, virar(aqui(0.05, 0, -0.01), 0.35), [0.25, 0.3, 0.07], 0.01);
        m.grupo(0).ovo(ECO, aqui(-0.03, 0.03, 0.17), [0.1, 0.13, 0.04]).cone(ECO, em2(-0.03, 0.08, 0.19), em2(0.02, 0.24, 0.17), 0.05, 0.01);
        return;
      case 'teia':
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + 0.52;
          const p = em2(Math.cos(a) * 0.3, Math.sin(a) * 0.3);
          m.grupo(0).cone(LATAO, em2(0, 0), p, 0.03, 0.03);
          m.grupo(0).ovo(k % 2 ? LILAS : ECO, mover(FRENTE, [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.02]), [0.075, 0.075, 0.07]);
        }
        m.grupo(0).ovo(ECO, aqui(0, 0, 0.05), [0.12, 0.12, 0.1]);
        return;
      case 'diario':
        m.grupo(0).caixa(COURO, tombar(aqui(0, 0), 0.1), [0.28, 0.34, 0.07], 0.03).caixa(PAPEL, tombar(aqui(0.03, 0.01, 0.05), 0.1), [0.22, 0.29, 0.05], 0.01);
        for (const y of [0.15, 0.04, -0.07]) m.grupo(0).caixa(COURO, tombar(aqui(0.02, y, 0.11), 0.1), [0.15, 0.018, 0.01], 0.005);
        m.grupo(0).ovo(LACRE, aqui(0.12, -0.22, 0.13), [0.08, 0.08, 0.04]);
        return;
      case 'mapa':
        for (const [x, s] of [[-0.22, 1], [0, -1], [0.22, 1]] as const) m.grupo(0).caixa(PAPEL, virar(aqui(x, 0), s * 0.45), [0.13, 0.29, 0.02], 0.01);
        m.grupo(0).cone(LACRE, em2(0.1, -0.05, 0.14), em2(0.1, 0.1, 0.14), 0.012, 0.07);
        m.grupo(0).cone(COURO, em2(-0.24, -0.14, 0.1), em2(-0.06, -0.06, 0.1), 0.016, 0.016).cone(COURO, em2(-0.06, -0.06, 0.1), em2(0.05, -0.12, 0.12), 0.016, 0.016);
        return;
      case 'oficina':
        m.grupo(0).caixa(ACO, tombar(aqui(0, -0.2), 0), [0.3, 0.07, 0.13], 0.03).caixa(ACO, aqui(0, -0.3), [0.12, 0.07, 0.1], 0.02).caixa(ACO, aqui(0, -0.38), [0.22, 0.035, 0.13], 0.02);
        m.grupo(0).cone(COURO, em2(0.3, 0.38, 0.1), em2(-0.06, 0.08, 0.12), 0.035, 0.035);
        m.grupo(0).caixa(LATAO, tombar(aqui(-0.07, 0.07, 0.14), -0.88), [0.085, 0.15, 0.085], 0.02);
        return;
      case 'opcoes':
        for (let k = 0; k < 8; k++) m.grupo(0).caixa(ACO, tombar(mover(tombar(aqui(0, 0), (k / 8) * Math.PI * 2), [0, 0.28, 0]), 0), [0.06, 0.07, 0.06], 0.015);
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          m.grupo(0.03).ovo(ACO, aqui(Math.cos(a) * 0.19, Math.sin(a) * 0.19), [0.09, 0.09, 0.07]);
        }
        m.grupo(0);
        for (let k = 0; k < 12; k++) m.ovo(LATAO, aqui(Math.cos((k / 12) * Math.PI * 2) * 0.1, Math.sin((k / 12) * Math.PI * 2) * 0.1, 0.05), [0.03, 0.03, 0.03]);
    }
  }).cores;
}

export const SILHUETAS = ['arma', 'elmo', 'peito', 'botas', 'capa', 'amuleto', 'anel'] as const;
/** O contorno da peça que falta, em dois tons de pedra. */
export function silhueta(cores: Int32Array, fundo: ReadonlySet<number>): Int32Array {
  return cores.map((c, i) => {
    if (fundo.has(c)) return -1;
    const [x, y] = [i % 30, Math.floor(i / 30)];
    const beirada = [i - 1, i + 1, i - 30, i + 30].some((j) => cores[j] === undefined || fundo.has(cores[j]!));
    if (x === 0 || y === 0 || x === 29 || y === 29) return -1;
    return beirada ? PEDRA[2]! : PEDRA[1]!;
  });
}
