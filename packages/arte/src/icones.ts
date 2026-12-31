import type { IdDeHabilidade, TipoDeArma } from '@segundo-sopro/sim';
import { CIMA, desenhar, DIREITA, OLHO, type Area } from './desenhar.ts';
import { ateAColmeia, escudo } from './efeitos/auras.ts';
import { pintarFogo } from './efeitos/fogo.ts';
import { Quadro } from './efeitos/quadro.ts';
import { cajadoDeBrasa, espadaLonga } from './heroi/armas.ts';
import { ACO, COURO, CREME, LATAO, LINHO, MADEIRA, MUSGO, SOPRO } from './heroi/materiais.ts';
import { hex, material } from './material.ts';
import { Modelo } from './modelo.ts';
import { em, inclinar, mover, som, tombar, vez, virar, type Base, type V3 } from './vetores.ts';

/** Uma por ação da barra. Cada pixel aparece em dobro, como no jogo em 1080p. */
export type Icone = IdDeHabilidade | TipoDeArma | 'pocao';
const LADO = 30;
export const AREA_DO_ICONE: Area = { largura: LADO, altura: LADO, ancoraX: LADO / 2, ancoraY: LADO / 2 };

// Do canto para o meio. A cor diz de que conjunto vem a peça.
const FUNDOS = {
  guardiao: ['#0f1530', '#18214a', '#233168', '#304488'],
  cacador: ['#0d1f1b', '#15312a', '#1f473b', '#2c5f4d'],
  arcanista: ['#190f33', '#28194f', '#3a266e', '#4e358e'],
  pocao: ['#1f1a16', '#33291f', '#4a3a2a', '#624d36'],
};
const TONS_DO_SOPRO = ['#157c88', '#2bbcb4', '#7ef0d6', '#e4fff6'].map(hex);
const TONS_DE_OURO = ['#8a4a22', '#cc8730', '#f6c44e', '#fff2ab'].map(hex);
const TONS_DE_ROSA = ['#8a3a72', '#c95f9c', '#f58ac0', '#ffd6ea'].map(hex);
const BRANCO = hex('#ffffff');
const ESCURO = hex('#14101c');
const FUNDO_DA_TROMPA = hex('#2a1830');
const POCAO = material('#3d0a24', '#6b1238 #ad1f4c #e04a72 #ff9fb4', { luz: 0.1, leve: 0.4 });

/** De frente para quem olha: x para a direita, y para cima e z para fora da tela. */
const FRENTE: Base = { o: vez(OLHO, 4), x: DIREITA, y: CIMA, z: OLHO };
const em2 = (x: number, y: number, z = 0): V3 => em(FRENTE, [x, y, z]);
/** Base de um objeto comprido, com a ponta para um ângulo em graus: 0 é a direita e 90 é para cima. */
const deitar = (x: number, y: number, graus: number): Base =>
  tombar(mover(FRENTE, [x, y, 0]), ((graus - 90) * Math.PI) / 180);

class Tela extends Quadro {
  constructor(fundo: keyof typeof FUNDOS) {
    super(AREA_DO_ICONE);
    const tons = FUNDOS[fundo].map(hex);
    this.pintar((x, y) => {
      if (Math.max(Math.abs(x), Math.abs(y)) > LADO / 2 - 1) return tons[0];
      // A luz vem do alto, à esquerda. Entre dois tons, um xadrez
      const longe = Math.hypot(x + 3, y + 4) / 7.5;
      const xadrez = (Math.floor(x) + Math.floor(y)) % 2 ? 0.22 : -0.22;
      return tons[Math.max(0, Math.min(3, Math.round(3.4 - longe + xadrez)))];
    });
  }

  modelo(montar: (m: Modelo) => void): this {
    const m = new Modelo();
    montar(m);
    return this.colar(desenhar(m, 0, AREA_DO_ICONE).cores);
  }

  colar(cores: ArrayLike<number>): this {
    for (let i = 0; i < cores.length; i++) if (cores[i]! >= 0) this.cores[i] = cores[i]!;
    return this;
  }

  /** Pinta à parte, com contorno, e cola por cima. */
  recorte(pintar: (q: Quadro) => void, linha = ESCURO): this {
    const q = new Quadro(AREA_DO_ICONE);
    pintar(q);
    return this.colar(q.contornar(linha).cores);
  }

  /** Meia-lua de luz: fina no começo, larga perto do fim. Os ângulos são em graus, e crescem no sentido anti-horário. */
  corte(raio: number, de: number, ate: number, largura: number, tons = TONS_DO_SOPRO, cx = 0, cy = 0, achatado = 1): this {
    return this.pintar((x, y) => {
      const [a, b] = [x - cx, -(y - cy) / achatado];
      const volta = ate > de ? 1 : -1;
      const angulo = (((Math.atan2(b, a) * 180) / Math.PI - de) * volta + 720) % 360;
      const onde = angulo / Math.abs(ate - de);
      if (onde > 1) return undefined;
      const grossura = largura * Math.sin(Math.PI * onde ** 1.6) ** 0.7;
      const fundo = raio - Math.hypot(a, b);
      if (fundo < 0 || fundo > grossura) return undefined;
      return tons[fundo < grossura * 0.35 ? 3 : fundo < grossura * 0.7 ? 2 : 1];
    });
  }

  /** Brilho de quatro pontas. */
  brilho(cx: number, cy: number, raio: number, tons = TONS_DO_SOPRO): this {
    return this.pintar((x, y) => {
      const [a, b] = [Math.abs(x - cx), Math.abs(y - cy)];
      const perto = Math.sqrt(a / raio) + Math.sqrt(b / raio);
      return perto > 1.08 ? undefined : perto < 0.8 ? BRANCO : tons[2];
    });
  }

  /** Riscos de velocidade: começo, comprimento e altura de cada um. */
  riscos(lista: readonly (readonly [x: number, y: number, comprimento: number])[], tons = TONS_DO_SOPRO): this {
    return this.pintar((x, y) => {
      for (const [x0, y0, n] of lista) {
        if (Math.abs(y - y0) < 0.6 && x > x0 && x < x0 + n) return tons[x > x0 + n * 0.6 ? 3 : x > x0 + n * 0.25 ? 2 : 1];
      }
      return undefined;
    });
  }
}

/** Mais grossa que a do jogo: em tamanho de ícone, a haste de verdade sumiria. */
function flecha(m: Modelo, x: number, y: number, graus: number, comprimento = 0.72): void {
  const b = deitar(x, y, graus);
  const ao = (t: number) => em(b, [0, t * comprimento, 0]);
  m.grupo(0).cone(MADEIRA, ao(0), ao(0.8), 0.026, 0.026);
  m.grupo(0).cone(ACO, ao(0.72), ao(1), 0.085, 0.004);
  m.grupo(0).cone(SOPRO, ao(0.02), ao(0.24), 0.07, 0.03);
}

/** Bota de lado, com a ponta para a direita. */
function bota(m: Modelo, cano: typeof COURO, detalhe: typeof COURO): void {
  m.grupo(0.03)
    .cone(cano, em2(-0.1, 0.23), em2(-0.08, -0.12), 0.135, 0.105)
    .cone(cano, em2(-0.09, -0.2), em2(0.17, -0.24), 0.12, 0.088);
  m.grupo(0).cone(COURO, em2(-0.16, -0.335), em2(0.2, -0.335), 0.034, 0.03);
  m.grupo(0).cone(detalhe, em2(-0.21, 0.2, 0.03), em2(0.01, 0.2, 0.03), 0.05, 0.05);
  m.grupo(0).cone(detalhe, em2(-0.17, -0.08, 0.06), em2(0.01, -0.08, 0.06), 0.034, 0.034);
}

function espada(m: Modelo, x: number, y: number, graus: number): void {
  // Um pouco virada, para a lâmina mostrar a largura e o fio
  espadaLonga(m, virar(deitar(x, y, graus), 0.25));
}

const DESENHOS: Record<Icone, () => Tela> = {
  espada: () => new Tela('guardiao').modelo((m) => espada(m, -0.24, -0.24, 45)).brilho(8.5, -8.5, 5),
  corteQueAvanca: () =>
    new Tela('guardiao')
      .riscos([[-14, -5, 10], [-14, 1, 7], [-13, 7, 11]])
      .corte(17, -62, 62, 8, TONS_DO_SOPRO, -5, 0)
      .modelo((m) => espada(m, -0.35, -0.14, 18)),
  danca: () =>
    new Tela('guardiao')
      .corte(14, 200, 20, 5.5)
      .corte(14, 20, -160, 5.5)
      .corte(8.5, 290, 110, 3.5, TONS_DO_SOPRO)
      .modelo((m) => espada(m, 0.2, -0.24, 130)),
  muralha: () => {
    const area = { ...AREA_DO_ICONE, ancoraY: 33 };
    const grande = escudo();
    const tela = new Tela('guardiao').corte(14.5, 150, 30, 2.5).corte(14.5, 330, 210, 2.5);
    return tela.colar(aumentar(desenhar(grande, Math.PI / 4, area).cores, 1.4));
  },
  provocar: () =>
    new Tela('guardiao')
      .modelo((m) => {
        // Trompa de guerra, com a boca virada para as ondas de som
        const pontos = [[-0.34, 0.06], [-0.32, -0.12], [-0.2, -0.25], [-0.04, -0.24], [0.06, -0.12]] as const;
        m.grupo(0.01);
        pontos.slice(1).forEach(([x, y], i) => {
          const [a, b] = pontos[i]!;
          m.cone(CREME, em2(a, b), em2(x, y), 0.032 + i * 0.018, 0.05 + i * 0.018);
        });
        m.grupo(0).cone(LATAO, em2(-0.345, 0.05), em2(-0.35, 0.12), 0.04, 0.048);
        m.grupo(0).cone(LATAO, em2(-0.23, -0.225), em2(-0.18, -0.26), 0.078, 0.082);
        m.grupo(0).cone(LATAO, em2(0.03, -0.155), em2(0.07, -0.1), 0.125, 0.155);
      })
      .recorte((q) =>
        q.pintar((x, y) => {
          // A boca da trompa: um aro de latão com o fundo escuro
          const [a, b] = [(x - 5) * 0.79 + (y - 0.5) * 0.61, (y - 0.5) * 0.79 - (x - 5) * 0.61];
          const longe = Math.hypot(a / 6.2, b / 2.9);
          return longe > 1 ? undefined : longe > 0.66 ? TONS_DE_OURO[b < 0 ? 3 : 2] : FUNDO_DA_TROMPA;
        }),
      )
      .corte(8, -5, 105, 2.2, TONS_DE_ROSA, 3.5, 1)
      .corte(12.5, 0, 100, 2.6, TONS_DE_ROSA, 3.5, 1)
      .corte(17, 8, 92, 2.8, TONS_DE_ROSA, 3.5, 1),
  carga: () =>
    new Tela('guardiao')
      .riscos([[-14, -7, 9], [-14, -1, 7], [-14, 5, 8], [-14, 10, 6]])
      .modelo((m) => bota(m, ACO, LATAO))
      .corte(9, -70, 70, 3, TONS_DE_OURO, 3.5, 6),

  arco: () =>
    new Tela('cacador').modelo((m) => {
      // O arco do jogo não cabe: mesma curva, em tamanho de ícone. Nos eixos dele, y vai para a ponta da flecha
      const b = deitar(0.1, 0.1, 45);
      const encaixe = em(b, [0, -0.42, 0]);
      for (const s of [-1, 1]) {
        const curva = [[0, 0], [0.13, 0.03], [0.27, -0.04], [0.37, -0.18], [0.4, -0.14]] as const;
        const pontos = curva.map(([x, y]) => em(b, [s * x, y, 0]));
        m.grupo(0.01);
        pontos.slice(1).forEach((ate, i) => m.cone(MADEIRA, pontos[i]!, ate, 0.05 - i * 0.007, 0.043 - i * 0.007));
        m.grupo(0).cone(LINHO, em(b, [s * 0.37, -0.18, -0.03]), encaixe, 0.012, 0.012);
      }
      m.grupo(0).cone(COURO, em(b, [-0.07, 0.01, 0.02]), em(b, [0.07, 0.01, 0.02]), 0.056, 0.056);
      flecha(m, -0.2, -0.2, 45, 0.78);
    }),
  flechaDividida: () =>
    new Tela('cacador')
      .corte(15, 66, 24, 1.6, TONS_DO_SOPRO, -10, 10)
      .modelo((m) => {
        for (const graus of [12, 78, 45]) flecha(m, -0.33, -0.33, graus, graus === 45 ? 0.98 : 0.74);
      }),
  temporal: () =>
    new Tela('cacador')
      .corte(12, 180, 359, 2, TONS_DO_SOPRO, 0, 9, 0.4)
      .corte(12, 0, 179, 1.4, TONS_DO_SOPRO, 0, 9, 0.4)
      .pintar((x, y) => {
        for (const [cx, topo] of [[-8.5, -4], [0.5, 2], [9.5, -6]] as const) {
          if (Math.abs(x - cx) < 1.6 && y < topo - 6) return TONS_DO_SOPRO[y < topo - 12 ? 1 : 2];
        }
        return undefined;
      })
      .modelo((m) => {
        flecha(m, -0.25, 0.3, -90, 0.6);
        flecha(m, 0.28, 0.36, -90, 0.6);
        flecha(m, 0.015, 0.14, -90, 0.6);
      }),
  instinto: () =>
    new Tela('cacador')
      .corte(14, 160, 20, 2.4, TONS_DE_OURO, 0, 3)
      .recorte((q) =>
        q.pintar((x, y) => {
          // Amêndoa: onde dois círculos se cruzam
          if (Math.hypot(x, y - 8) > 15 || Math.hypot(x, y + 8) > 15) return undefined;
          const iris = Math.hypot(x, y);
          if (Math.hypot(x + 2, y + 2.5) < 1.5) return BRANCO;
          if (Math.abs(x) < 1.7 * Math.sqrt(Math.max(0, 1 - (y / 5.4) ** 2))) return ESCURO;
          if (iris < 6) return TONS_DE_OURO[iris > 5 ? 0 : y < -1 ? 1 : 2];
          return y < -3.5 ? hex('#9c8470') : x > 5 ? hex('#d3bfa0') : hex('#fffdf2');
        }),
      ),
  marcar: () =>
    new Tela('cacador')
      .recorte((q) =>
        q.pintar((x, y) => {
          // Pegada da presa: a almofada e quatro dedos
          const almofada = Math.hypot(x / 4.2, (y - 3.6) / 3) < 1;
          const dedos = [[-5.6, -0.6], [-2.1, -4.4], [2.1, -4.4], [5.6, -0.6]] as const;
          if (!almofada && !dedos.some(([a, b]) => Math.hypot((x - a) / 1.3, (y - b) / 2) < 1)) return undefined;
          return x + y > 4 ? hex('#d3bfa0') : hex('#fffdf2');
        }),
      )
      .recorte((q) =>
        q.pintar((x, y) => {
          const longe = Math.hypot(x, y);
          const traco = Math.min(Math.abs(x), Math.abs(y)) < 1.1 && longe > 8.5 && longe < 13.8;
          return traco || (longe > 9.6 && longe < 11.8) ? TONS_DE_OURO[x + y < -3 ? 3 : 2] : undefined;
        }),
      ),
  rolamento: () =>
    new Tela('cacador')
      .corte(14.3, 80, -120, 3.6)
      .corte(14.3, 260, 120, 3)
      .modelo((m) => bota(m, COURO, MUSGO)),

  cajado: () =>
    new Tela('arcanista')
      .recorte(
        (q) => pintarFogo(q, [{ x: 0, largura: 7, altura: 13, fase: 1 }], (x, y) => [x - 5, -y - 3]),
        hex('#7a3c10'),
      )
      .modelo((m) => {
        const topo = em2(0.15, 0.14);
        const b = deitar(0, 0, 52);
        cajadoDeBrasa(m, { ...b, o: som(topo, vez(b.y, -0.65)) });
      }),
  esfera: () => {
    const [c, s] = [Math.SQRT1_2, Math.SQRT1_2];
    const linguas = [
      { x: -4.5, largura: 5, altura: 17, fase: 0.6 },
      { x: 4.5, largura: 5, altura: 16, fase: 2.6 },
      { x: 0, largura: 8.5, altura: 24, fase: 1.4 },
    ];
    return new Tela('arcanista')
      .recorte((q) => pintarFogo(q, linguas, (x, y) => [(x + 4) * c + (y - 4) * s, (x + 4) * s - (y - 4) * c]))
      .corte(6, 200, 120, 2, TONS_DE_OURO, -4, 4);
  },
  chamas: () =>
    new Tela('arcanista').recorte((q) =>
      pintarFogo(
        q,
        [
          { x: -9, largura: 4.6, altura: 17, fase: 0.4 },
          { x: 9, largura: 4.6, altura: 19, fase: 2.8 },
          { x: -3.6, largura: 4.6, altura: 21, fase: 4.4 },
          { x: 2.4, largura: 6, altura: 27, fase: 1.6 },
        ],
        (x, y) => [x, 11 - y],
      ),
    ),
  barreira: () =>
    new Tela('arcanista')
      .pintar((x, y) => {
        const longe = Math.hypot(x, y) / 13;
        if (longe > 1) return undefined;
        const curva = 1 + 0.5 * longe ** 3;
        if (longe > 0.35 && ateAColmeia(x * curva, y * curva, 5) < 0.6) return TONS_DO_SOPRO[y < 0 ? 1 : 0];
        return longe > 0.8 ? hex('#1b4c74') : hex('#2a2f6e');
      })
      .corte(13.5, 0, 359.9, 2)
      .pintar((x, y) => {
        const longe = Math.hypot(x, y);
        if (longe > 13.5 || longe < 11.6) return undefined;
        return TONS_DO_SOPRO[x + y < -9 ? 3 : x + y < 2 ? 2 : 1];
      })
      .corte(10, 165, 110, 2.4, [BRANCO, BRANCO, BRANCO, BRANCO])
      .brilho(0, 1, 6.5),
  recuperar: () =>
    new Tela('arcanista')
      .corte(14, 230, 130, 2)
      .corte(14, -50, 50, 2)
      .recorte((q) =>
        q.pintar((x, y) => {
          // Gota: um círculo que afina até a ponta
          const v = (y + 12) / 24;
          if (v < 0 || v > 1) return undefined;
          const meia = v < 0.62 ? 8 * (v / 0.62) ** 1.35 : 8 * Math.sqrt(Math.max(0, 1 - ((v - 0.62) / 0.38) ** 2));
          if (Math.abs(x) > meia) return undefined;
          if (Math.hypot(x + 3, (y - 2) / 1.6) < 1.7) return BRANCO;
          const luz = -x / 8 - (y - 3) / 12;
          return TONS_DO_SOPRO[luz > 0.45 ? 3 : luz > -0.05 ? 2 : luz > -0.75 ? 1 : 0];
        }),
        hex('#0b4a59'),
      )
      .brilho(9.5, -8.5, 4),
  teleporte: () =>
    new Tela('arcanista')
      .corte(10, 0, 359.9, 2, TONS_DO_SOPRO, 0, 9, 0.42)
      .corte(6, 180, -179.9, 1.5, TONS_DO_SOPRO, 0, 9, 0.42)
      .pintar((x, y) => {
        // Coluna de luz que se parte em tiras no alto
        if (Math.abs(x) > 6 || y > 9 || y < -14) return undefined;
        const tira = Math.floor((x + 6) / 2);
        const topo = [-3, -9, -13, -11, -14, -6][tira] ?? 0;
        if (y < topo || (y < topo + 7 && Math.floor(y + tira) % 3 === 0)) return undefined;
        return TONS_DO_SOPRO[Math.abs(x) < 2 ? 3 : Math.abs(x) < 4 ? 2 : 1];
      })
      .brilho(-10, -5, 4)
      .brilho(10, -9, 3.5),

  pocao: () =>
    new Tela('pocao')
      .modelo((m) => {
        m.grupo(0.05)
          .ovo(POCAO, mover(FRENTE, [0, -0.15, 0]), [0.285, 0.265, 0.25])
          .cone(POCAO, em2(0, 0.02), em2(0, 0.14), 0.13, 0.085);
        m.grupo(0).ovo(LINHO, inclinar(mover(FRENTE, [0, 0.17, 0]), 0.3), [0.125, 0.04, 0.11]);
        m.grupo(0).cone(MADEIRA, em2(0, 0.2), em2(0, 0.29), 0.075, 0.088);
        m.grupo(0).cone(LATAO, em2(-0.09, 0.09, 0.05), em2(0.09, 0.09, 0.05), 0.026, 0.026);
      })
      .pintar((x, y) => {
        const reflexo = Math.abs(Math.hypot(x, y - 5) - 6.4) < 0.9 && x < -2.5 && y < 5;
        return reflexo || (Math.abs(x - 4) < 1 && Math.abs(y - 8) < 1) ? BRANCO : undefined;
      }),
};

/** Aumenta o desenho a partir do meio, sem inventar cores: o escudo do jogo é pequeno demais para o ícone. */
function aumentar(cores: Int32Array, vezes: number): Int32Array {
  const meio = LADO / 2;
  return cores.map((_, i) => {
    const [x, y] = [i % LADO, Math.floor(i / LADO)].map((v) => Math.floor((v + 0.5 - meio) / vezes + meio)) as [number, number];
    return cores[y * LADO + x]!;
  });
}

export const ICONES = Object.keys(DESENHOS) as Icone[];
export const desenharIcone = (icone: Icone): Int32Array => DESENHOS[icone]().cores;
