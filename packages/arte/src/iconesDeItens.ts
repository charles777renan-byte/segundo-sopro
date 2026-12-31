import type { IdDeConsumivel, Linha } from '@segundo-sopro/sim';
import { pintarFogo } from './efeitos/fogo.ts';
import { ACO, BRASA, CALCA, CASACO, COURO, CREME, FORRO, GIBAO, LATAO, LILAS, LINHO, MADEIRA, MUSGO, ROXO, SOPRO } from './heroi/materiais.ts';
import { hex, material, type Material } from './material.ts';
import type { Modelo } from './modelo.ts';
import { BRANCO, em2, FRENTE, Tela } from './telaDeIcone.ts';
import { inclinar, mover, tombar, type Base, type V3 } from './vetores.ts';

// Desenhos provisórios das peças da bolsa. Os de verdade esperam a escolha do estilo dos equipamentos.

type Peca = 'elmo' | 'peito' | 'botas';
export type IconeDeItem = `${Peca}-${Linha}` | 'capa' | 'anel' | 'amuleto';

const VINHO = material('#3d0a24', '#6b1238 #ad1f4c #e04a72 #ff9fb4', { luz: 0.1, leve: 0.4 });
const RESINA = material('#2c1c08', '#54370f #8a6118 #c4922c #eccb6a', { luz: 0.05, leve: 0.3 });
const VAPOR = hex('#e8dfd0');
const SAL = hex('#fffdf2');

const aqui = (x: number, y: number, z = 0): Base => mover(FRENTE, [x, y, z]);

/** Um par de botas de lado, a de trás um pouco mais acima. */
function par(m: Modelo, cano: Material, detalhe: Material): void {
  for (const [dx, dy, z] of [[0.13, 0.09, -0.2], [-0.09, -0.05, 0.1]] as const) {
    const p = (x: number, y: number, fora = 0): V3 => em2(x + dx, y + dy, z + fora);
    m.grupo(0.03).cone(cano, p(-0.08, 0.27), p(-0.07, -0.1), 0.125, 0.095).cone(cano, p(-0.07, -0.18), p(0.16, -0.22), 0.108, 0.08);
    m.grupo(0).cone(COURO, p(-0.13, -0.3), p(0.18, -0.3), 0.03, 0.026);
    m.grupo(0).cone(detalhe, p(-0.18, 0.24, 0.03), p(0.02, 0.24, 0.03), 0.048, 0.048);
  }
}

/** Tronco com ombros, mangas e cinto. */
function tronco(m: Modelo, pano: Material, ombro: Material, cinto: Material, barra: number): void {
  m.grupo(0.08)
    .cone(pano, em2(0, 0.14), em2(0, -0.12), 0.21, 0.16)
    .cone(pano, em2(0, -0.12), em2(0, barra), 0.17, 0.24);
  for (const s of [-1, 1]) {
    m.grupo(0.04).cone(pano, em2(s * 0.24, 0.17), em2(s * 0.36, -0.12), 0.1, 0.075);
    m.grupo(0).ovo(ombro, tombar(aqui(s * 0.25, 0.22, 0.04), s * 0.5), [0.14, 0.085, 0.14]);
  }
  m.grupo(0).cone(cinto, em2(-0.15, -0.11, 0.13), em2(0.15, -0.11, 0.13), 0.036, 0.036);
  m.grupo(0).caixa(LATAO, aqui(0, -0.11, 0.2), [0.045, 0.045, 0.02], 0.01);
}

const frasco = (m: Modelo, vidro: Material, largura: number, altura: number) => {
  m.grupo(0.05)
    .ovo(vidro, aqui(0, -0.13), [largura, altura, 0.2])
    .cone(vidro, em2(0, 0.05), em2(0, 0.17), 0.1, 0.07);
  m.grupo(0).cone(MADEIRA, em2(0, 0.21), em2(0, 0.31), 0.066, 0.078);
};
const reflexo = (tela: Tela, x: number, y: number): Tela =>
  tela.pintar((a, b) => (Math.hypot((a - x) / 1, (b - y) / 3) < 1 ? BRANCO : undefined));

export const DE_ITENS: Record<IconeDeItem | IdDeConsumivel, () => Tela> = {
  'elmo-guardiao': () =>
    new Tela('guardiao').modelo((m) => {
      m.grupo(0.04).ovo(ACO, aqui(0, 0.06), [0.29, 0.3, 0.27]).cone(ACO, em2(0, 0), em2(0, -0.2), 0.27, 0.23);
      m.grupo(0).caixa(CALCA, aqui(0, -0.02, 0.27), [0.2, 0.035, 0.03], 0.01);
      m.grupo(0).caixa(CALCA, aqui(0, -0.18, 0.25), [0.028, 0.13, 0.04], 0.01);
      m.grupo(0).cone(LATAO, em2(0, 0.38), em2(0, 0.06, 0.29), 0.04, 0.03);
      for (const s of [-1, 1]) m.grupo(0).ovo(LATAO, aqui(s * 0.27, 0.02, 0.12), [0.05, 0.06, 0.05]);
    }),
  'elmo-cacador': () =>
    new Tela('cacador').modelo((m) => {
      m.grupo(0.08)
        .ovo(MUSGO, aqui(0, 0.04), [0.3, 0.31, 0.26])
        .cone(MUSGO, em2(0.04, 0.26, -0.05), em2(0.2, 0.4, -0.1), 0.13, 0.03)
        .cone(MUSGO, em2(-0.2, -0.28), em2(0.2, -0.28), 0.13, 0.13);
      m.grupo(0).ovo(CALCA, aqui(0, -0.04, 0.2), [0.18, 0.2, 0.12]);
      m.grupo(0).cone(LATAO, em2(-0.04, -0.3, 0.16), em2(0.04, -0.3, 0.16), 0.04, 0.04);
    }),
  'elmo-arcanista': () =>
    new Tela('arcanista').modelo((m) => {
      m.grupo(0).ovo(ROXO, inclinar(aqui(0, -0.17), 0.25), [0.44, 0.05, 0.3]);
      m.grupo(0.06)
        .cone(ROXO, em2(0, -0.12), em2(0.02, 0.16), 0.23, 0.13)
        .cone(ROXO, em2(0.02, 0.16), em2(0.2, 0.33), 0.12, 0.03);
      m.grupo(0).cone(LATAO, em2(-0.2, -0.08, 0.08), em2(0.2, -0.08, 0.08), 0.05, 0.05);
      m.grupo(0).ovo(LILAS, aqui(0, -0.08, 0.2), [0.06, 0.07, 0.04]);
    }),
  'peito-guardiao': () =>
    new Tela('guardiao').modelo((m) => {
      tronco(m, CASACO, ACO, COURO, -0.34);
      m.grupo(0.02).ovo(ACO, aqui(0, 0.09, 0.14), [0.19, 0.17, 0.1]);
      m.grupo(0).cone(LATAO, em2(0, 0.22, 0.24), em2(0, -0.03, 0.26), 0.018, 0.018);
    }),
  'peito-cacador': () =>
    new Tela('cacador').modelo((m) => {
      tronco(m, GIBAO, MUSGO, COURO, -0.3);
      for (const y of [0.16, 0.08, 0]) m.grupo(0).cone(CREME, em2(-0.05, y, 0.22), em2(0.05, y - 0.03, 0.22), 0.016, 0.016);
      m.grupo(0).cone(COURO, em2(0.2, 0.26, 0.14), em2(-0.15, -0.08, 0.2), 0.03, 0.03);
    }),
  'peito-arcanista': () =>
    new Tela('arcanista').modelo((m) => {
      tronco(m, ROXO, LILAS, LATAO, -0.4);
      m.grupo(0).cone(LILAS, em2(0, -0.16, 0.2), em2(0, -0.4, 0.26), 0.04, 0.07);
      for (const s of [-1, 1]) m.grupo(0).cone(LATAO, em2(s * 0.12, 0.28, 0.14), em2(0, 0.06, 0.22), 0.022, 0.018);
    }),
  'botas-guardiao': () => new Tela('guardiao').modelo((m) => par(m, ACO, LATAO)),
  'botas-cacador': () => new Tela('cacador').modelo((m) => par(m, COURO, MUSGO)),
  'botas-arcanista': () => new Tela('arcanista').modelo((m) => par(m, ROXO, LATAO)),

  capa: () =>
    new Tela('bolsa').modelo((m) => {
      m.grupo(0.05);
      for (const x of [-0.3, -0.15, 0, 0.15, 0.3]) {
        m.cone(FORRO, em2(x * 0.45, 0.26, x === 0 ? 0.05 : 0), em2(x, -0.32, Math.abs(x) % 0.3 === 0 ? 0.06 : 0), 0.09, 0.115);
      }
      m.grupo(0.03).cone(CREME, em2(-0.2, 0.28, 0.08), em2(0.2, 0.28, 0.08), 0.085, 0.085);
      m.grupo(0).ovo(LATAO, aqui(0, 0.22, 0.18), [0.06, 0.06, 0.04]);
    }),
  anel: () =>
    new Tela('bolsa')
      .modelo((m) => {
        m.grupo(0.01);
        const noAro = (i: number): V3 => em2(Math.sin((i * Math.PI) / 9) * 0.24, -0.08 - Math.cos((i * Math.PI) / 9) * 0.24);
        for (let i = 0; i < 18; i++) m.cone(LATAO, noAro(i), noAro(i + 1), 0.05, 0.05);
        m.grupo(0).ovo(LATAO, aqui(0, 0.18, 0.02), [0.13, 0.07, 0.1]);
        m.grupo(0).ovo(LILAS, aqui(0, 0.24, 0.05), [0.105, 0.105, 0.09]);
      })
      .brilho(7, -9, 4, [BRANCO, BRANCO, SAL, BRANCO]),
  amuleto: () =>
    new Tela('bolsa').modelo((m) => {
      m.grupo(0);
      const elos = 9;
      for (const s of [-1, 1]) {
        for (let i = 0; i < elos; i++) {
          const t = i / (elos - 1);
          m.ovo(LATAO, aqui(s * 0.36 * Math.cos(t * 1.45), 0.4 - 0.42 * Math.sin(t * 1.5)), [0.032, 0.032, 0.03]);
        }
      }
      m.grupo(0).ovo(LATAO, aqui(0, -0.17), [0.2, 0.22, 0.08]);
      m.grupo(0).ovo(CREME, aqui(0, -0.17, 0.06), [0.13, 0.15, 0.08]);
      m.grupo(0).cone(CALCA, em2(0, -0.09, 0.15), em2(0, -0.25, 0.15), 0.022, 0.012);
    }),

  pocaoVermelha: () => reflexo(new Tela('bolsa').modelo((m) => {
    frasco(m, VINHO, 0.2, 0.25);
    m.grupo(0).cone(LATAO, em2(-0.17, -0.12, 0.12), em2(0.17, -0.12, 0.12), 0.034, 0.034);
  }), -3.2, 1),
  pocaoDeSopro: () => reflexo(new Tela('bolsa').modelo((m) => {
    frasco(m, SOPRO, 0.3, 0.22);
    m.grupo(0).cone(LINHO, em2(-0.08, 0.1, 0.06), em2(0.08, 0.1, 0.06), 0.03, 0.03);
  }), -5, 3).brilho(9, -8, 4),
  oleoDeBrasa: () =>
    new Tela('bolsa')
      .recorte((q) => pintarFogo(q, [{ x: 0, largura: 8, altura: 15, fase: 1.2 }], (x, y) => [x, -y - 1]), hex('#7a3c10'))
      .modelo((m) => {
        m.grupo(0.03).cone(COURO, em2(0, -0.32), em2(0, -0.1), 0.24, 0.2).cone(COURO, em2(0, -0.08), em2(0, 0.02), 0.1, 0.1);
        m.grupo(0).cone(BRASA, em2(-0.19, -0.2, 0.12), em2(0.19, -0.2, 0.12), 0.05, 0.05);
      }),
  bombaDeResina: () =>
    new Tela('bolsa')
      .modelo((m) => {
        m.grupo(0.03).ovo(RESINA, aqui(-0.02, -0.08), [0.3, 0.28, 0.26]);
        for (const [x, y] of [[-0.2, -0.3], [0.12, -0.34]] as const) m.cone(RESINA, em2(x, y + 0.14, 0.1), em2(x, y - 0.04, 0.1), 0.06, 0.04);
        m.grupo(0).cone(MADEIRA, em2(0.08, 0.16), em2(0.13, 0.25), 0.075, 0.07);
        m.grupo(0).cone(LINHO, em2(0.13, 0.27), em2(0.26, 0.36), 0.025, 0.02);
        m.grupo(0).cone(COURO, em2(-0.26, 0.02, 0.14), em2(0.22, -0.16, 0.18), 0.026, 0.026);
      })
      .brilho(9, -11, 4, [BRANCO, BRANCO, SAL, BRANCO]),
  ensopadoDeHalmere: () =>
    new Tela('bolsa')
      .pintar((x, y) => {
        // Três fios de vapor
        for (const cx of [-6, 0, 6]) if (y < -2 && y > -13 && Math.abs(x - cx - Math.sin(y * 0.7 + cx) * 1.6) < 0.9) return VAPOR;
        return undefined;
      })
      .modelo((m) => {
        m.grupo(0.04).ovo(LINHO, aqui(0, -0.17), [0.38, 0.23, 0.2]).cone(LINHO, em2(-0.12, -0.38), em2(0.12, -0.38), 0.06, 0.06);
        m.grupo(0).ovo(LINHO, aqui(0, -0.03, 0.16), [0.42, 0.12, 0.08]);
        m.grupo(0).ovo(GIBAO, aqui(0, -0.025, 0.24), [0.34, 0.075, 0.04]);
        for (const [x, y] of [[-0.16, -0.02], [0.04, -0.045], [0.18, -0.01]] as const) m.grupo(0).ovo(CREME, aqui(x, y, 0.29), [0.05, 0.035, 0.03]);
      }),
  paoDeSal: () =>
    new Tela('bolsa')
      .modelo((m) => {
        m.grupo(0.04).ovo(GIBAO, tombar(aqui(0, -0.04), 0.35), [0.4, 0.23, 0.25]);
        for (const x of [-0.17, 0, 0.17]) m.grupo(0).cone(CREME, em2(x - 0.05, 0.1 + x * 0.36, 0.2), em2(x + 0.05, -0.04 + x * 0.36, 0.25), 0.026, 0.02);
      })
      .pintar((x, y) => ([[-9, 8], [-4, 10], [8, 5], [11, 9], [3, 12]].some(([a, b]) => Math.hypot(x - a!, y - b!) < 0.9) ? SAL : undefined)),
};
