import type { Area } from '../desenhar.ts';
import { acaso, material, type Material } from '../material.ts';
import { ruido } from '../ruido.ts';
import { base, em, mover, tombar, virar, type Base, type V3 } from '../vetores.ts';
import { aparar } from './aparar.ts';
import { liso, Obra, type Pintor } from './obra.ts';
import { capim, vela } from './pecas.ts';
import { PX, PY, tabuas } from './texturas.ts';
import { BREU, CANTARIA, FERRO, FOLHA_VERDE, TABUA, VIGA } from './tintas.ts';

// Muros, cercas e paredes em pedaços de 1 metro, que se encaixam em qualquer ordem. O jogo os desenha do
// fundo para a frente: cada um cobre a ponta do anterior. Por isso o lado de trás sai sem contorno, e as
// pedras que atravessam a emenda são iguais em todos os pedaços.

export const AREA_DOS_PEDACOS: Area = { largura: 180, altura: 200, ancoraX: 90, ancoraY: 150 };

export type Direcao = 'x' | 'z';
type Fazer = (o: Obra, b: Base, variacao: number) => void;

/** x da base anda no sentido de quem vem para a frente, e z aponta para a face comprida. */
const BASES: Record<Direcao, Base> = {
  x: base(),
  z: { o: [0, 0, 0], x: [0, 0, 1], y: [0, 1, 0], z: [1, 0, 0] },
};

const PAREDE_DE_FENDA = material('#1b1628', '#2f2843 #433a58 #584d6c #736781 #998b98');
const TOPO_DE_FENDA = material('#1b1628', '#211b32 #2b2440 #383050');

/** Alvenaria que fecha em 1 metro. As pedras do meio mudam com a variação; as da emenda, não. */
function alvenaria(m: Material, fiada: number, variacao: number, { luz = 0, contraste = 0.18, musgo = 0 } = {}): Pintor {
  return (u, v) => {
    const linha = Math.floor(v / fiada);
    const daBase = v - linha * fiada;
    const metro = u - Math.floor(u);
    // Fiada sim, fiada não, uma pedra atravessa a emenda
    const cortes = linha % 2 ? [0, 0.42 + 0.16 * acaso(linha, 1, variacao), 1] : [-0.27, 0.27, 0.73, 1.27];
    const i = cortes.findLastIndex((c) => c <= metro);
    const atravessa = linha % 2 === 0 && i !== 1;
    const sorte = acaso(atravessa ? 9 : i, linha, atravessa ? 77 : variacao + 1);
    const [esquerda, direita] = [metro - cortes[i]!, cortes[i + 1]! - metro];
    if (esquerda < PX || daBase < PY) return { m, luz: luz - 0.24 };
    if (musgo && ruido(metro * 3 + 2, v * 2.4, variacao + 5) + (metro < 0.12 || metro > 0.88 ? -0.3 : 0) > 1 - musgo) return { m: FOLHA_VERDE, luz: -0.08 + sorte * 0.1 };
    const quina = daBase > fiada - 1.6 * PY ? 0.13 : esquerda < 2 * PX ? 0.07 : direita < PX || daBase < 2 * PY ? -0.08 : 0;
    const gasto = !atravessa && ruido(u * 6, v * 7, variacao + 3) < 0.2 ? -0.09 : 0;
    return { m, luz: luz + (sorte - 0.5) * contraste + quina + gasto };
  };
}

/** Bloco ao longo do pedaço, dito pelo começo, pelo fim e pelo que ocupa na altura e na grossura. */
function trecho(o: Obra, b: Base, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [z0, z1]: readonly [number, number], frente: Pintor, ponta: Pintor, topo: Pintor): void {
  const meia: V3 = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2];
  const c = mover(b, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
  // Na tela, a face comprida de um muro em z corre ao contrário: a pintura acompanha o metro, não a tela
  const comprida: Pintor = (u, v, q) => frente(u + x0, v + y0, q);
  const curta: Pintor = (u, v, q) => ponta(u + z0, v + y0, q);
  const plana: Pintor = (u, v, q) => topo(u + x0, v + z0, q);
  o.junto(() => {
    o.placa(em(c, [-meia[0], -meia[1], meia[2]]), c.x, c.y, [2 * meia[0], 2 * meia[1]], comprida);
    o.placa(em(c, [meia[0], -meia[1], -meia[2]]), c.z, c.y, [2 * meia[2], 2 * meia[1]], curta);
    o.placa(em(c, [-meia[0], meia[1], -meia[2]]), c.x, c.z, [2 * meia[0], 2 * meia[2]], plana);
    o.placa(em(c, [-meia[0], -meia[1], -meia[2]]), c.x, c.y, [2 * meia[0], 2 * meia[1]], comprida);
    o.placa(em(c, [-meia[0], -meia[1], -meia[2]]), c.z, c.y, [2 * meia[2], 2 * meia[1]], curta);
  });
}

const topoDePedra = (m: Material): Pintor => (u, v) => {
  const metro = u - Math.floor(u);
  return { m, luz: metro < PX || Math.abs(v) < PX / 2 ? -0.14 : 0.02 };
};

/** Um metro a mais para trás, que o corte tira: é o vizinho que encosta. */
const METROS = [-1, 0] as const;

const ALTO_DA_MURALHA = 2.5;

const muralha: Fazer = (o, b, variacao) => {
  const frente = alvenaria(CANTARIA, 0.36, variacao, { musgo: variacao === 1 ? 0.5 : 0.24 });
  const seteira = variacao === 2;
  const comSeteira: Pintor = (u, v, q) => {
    const [x, y] = [Math.abs(u), v - 1.5];
    if (seteira && ((x < 0.055 && Math.abs(y) < 0.4) || (x < 0.16 && Math.abs(y) < 0.06))) return { m: BREU };
    if (seteira && x < 0.13 && Math.abs(y) < 0.47) return { m: CANTARIA, luz: 0.14 };
    // Rachadura
    if (variacao === 3 && Math.abs(u - 0.06 - Math.sin(v * 5) * 0.08 - Math.sin(v * 13) * 0.03) < 0.02 && v > 0.7 && v < 2.1) return { m: CANTARIA, luz: -0.32 };
    const pe = v < 0.3 ? 0.07 * (1 - v / 0.3) : 0;
    const pingo = frente(u + 0.5, v, q)!;
    return { ...pingo, luz: (pingo.luz ?? 0) - pe };
  };
  const ponta = alvenaria(CANTARIA, 0.36, 9);
  const naPonta: Pintor = (u, v, q) => ponta(u + 0.5, v, q);
  trecho(o, b, [-1.5, 0.5], [0, ALTO_DA_MURALHA], [-0.44, 0.44], comSeteira, naPonta, topoDePedra(CANTARIA));
  trecho(o, b, [-1.5, 0.5], [ALTO_DA_MURALHA - 0.2, ALTO_DA_MURALHA], [-0.5, 0.5], liso(CANTARIA, 0.05), liso(CANTARIA, 0.03), topoDePedra(CANTARIA));
  for (const metro of METROS) {
    for (const z of [-0.5, 0.24]) {
      trecho(o, b, [metro - 0.29, metro + 0.29], [ALTO_DA_MURALHA, ALTO_DA_MURALHA + 0.56], [z, z + 0.26], liso(CANTARIA, 0.02), liso(CANTARIA), liso(CANTARIA, 0.08));
    }
  }
  if (variacao === 1) for (const [x, y] of [[-0.2, 2.3], [0.05, 2.1], [0.2, 2.34], [-0.05, 1.85]] as const) o.bola(em(b, [x, y, 0.5]), [0.16, 0.14, 0.13], liso(FOLHA_VERDE, (x + 0.1) * 0.4));
  matoNoPe(o, b, 0.52, variacao);
};

function matoNoPe(o: Obra, b: Base, longe: number, variacao: number): void {
  const pontos = [0, 1].map((k): [number, number] => {
    const p = em(b, [-0.3 + k * 0.5 + acaso(k, 1, variacao) * 0.15, 0, longe + 0.03]);
    return [p[0], p[2]];
  });
  capim(o, pontos.slice(0, 1 + (variacao % 2)), variacao + 20);
}

/** Quina da muralha: um bloco inteiro, um pouco mais alto. */
function canto(o: Obra): void {
  const b = BASES.x;
  const face = alvenaria(CANTARIA, 0.36, 4, { musgo: 0.2 });
  const pinta: Pintor = (u, v, q) => face(u + 0.5, v, q);
  const alto = ALTO_DA_MURALHA + 0.2;
  trecho(o, b, [-0.5, 0.5], [0, alto], [-0.5, 0.5], pinta, pinta, liso(CANTARIA, 0.04));
  trecho(o, b, [-0.56, 0.56], [alto, alto + 0.14], [-0.56, 0.56], liso(CANTARIA, 0.08), liso(CANTARIA, 0.05), liso(CANTARIA, 0.06));
  for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) {
    trecho(o, b, [x - 0.16, x + 0.16], [alto + 0.14, alto + 0.56], [z - 0.16, z + 0.16], liso(CANTARIA, 0.02), liso(CANTARIA), liso(CANTARIA, 0.08));
  }
  capim(o, [[0.1, 0.55], [0.56, -0.2]], 31);
}

const cerca: Fazer = (o, b, variacao) => {
  for (const metro of METROS) {
    const v = metro ? 7 : variacao;
    const torto = (acaso(v, 1, 5) - 0.5) * 0.1;
    const alto = 1 + acaso(v, 2, 5) * 0.14;
    o.junto(() => {
      const c = tombar(mover(b, [metro, alto / 2, 0]), torto);
      o.bloco(c, [0.075, alto / 2, 0.075], tabuas(TABUA, { largura: 0.4, semente: v }));
      o.bloco(mover(c, [0, alto / 2 + 0.02, 0]), [0.05, 0.03, 0.05], liso(TABUA, 0.12));
    });
    // Nas emendas as travessas têm sempre a mesma altura; só o meio cede
    for (const [k, y] of [0.38, 0.74].entries()) {
      const cede = (acaso(v, k + 3, 5) - 0.5) * 0.1;
      const quebrada = variacao === 2 && metro === 0 && k === 1;
      o.junto(() => {
        o.barra(em(b, [metro - 0.5, y, 0.1]), em(b, [metro, y + cede, 0.1]), 0.052, liso(TABUA, 0.06));
        o.barra(em(b, [metro, y + cede, 0.1]), quebrada ? em(b, [metro + 0.3, y - 0.14, 0.13]) : em(b, [metro + 0.5, y, 0.1]), 0.052, liso(TABUA, 0.06));
      });
      if (quebrada) o.barra(em(b, [0.4, y, 0.1]), em(b, [0.5, y, 0.1]), 0.05, liso(TABUA, 0.06));
    }
  }
  matoNoPe(o, b, 0.1, variacao + 1);
};

/** Alturas do muro baixo, de terço em terço de metro. Os dois últimos são pedaços caídos. */
const RUINAS = [[1.3, 1.3, 1.26], [1.3, 1.04, 1.3], [1.04, 0.52, 0.78], [0.52, 0.26, 0.52]] as const;

const muro: Fazer = (o, b, variacao) => {
  const face = alvenaria(CANTARIA, 0.26, variacao + 30, { musgo: 0.34, contraste: 0.24 });
  const pinta: Pintor = (u, v, q) => face(u + 0.5, v, q);
  const terco = 1 / 3;
  o.junto(() => {
    RUINAS[variacao]!.forEach((alto, k) => {
      const de = -0.5 + k * terco;
      trecho(o, b, [k ? de : -1.5, de + terco], [0, alto], [-0.4, 0.4], pinta, pinta, (u, v) => ({ m: ruido(u * 4, v * 4 + variacao, 8) > 0.58 ? FOLHA_VERDE : CANTARIA, luz: ruido(u * 7, v * 7, 9) * 0.16 - 0.06 }));
    });
  });
  // Pedras caídas ao pé dos pedaços quebrados
  for (let k = 0; k < (variacao > 1 ? 4 : 1); k++) {
    const t = 0.1 + 0.07 * acaso(k, 1, variacao);
    const c = mover(b, [-0.32 + k * 0.22, t * 0.8, 0.5 + 0.13 * acaso(k, 2, variacao)]);
    o.bloco(tombar(virar(c, k * 1.3), 0.25), [t * 1.2, t, t], liso(CANTARIA, 0.03));
  }
  matoNoPe(o, b, 0.42, variacao);
};

const ALTO_DA_PAREDE = 3;

const parede: Fazer = (o, b, variacao) => {
  const face = alvenaria(PAREDE_DE_FENDA, 0.5, variacao + 50, { contraste: 0.16 });
  const pinta: Pintor = (u, v, q) => {
    // Rodapé e friso correm a parede toda
    if (v < 0.2) return { m: PAREDE_DE_FENDA, luz: v > 0.2 - PY * 1.5 ? 0.18 : -0.06 };
    if (v > ALTO_DA_PAREDE - 0.26) return { m: PAREDE_DE_FENDA, luz: v < ALTO_DA_PAREDE - 0.26 + PY ? -0.26 : v > ALTO_DA_PAREDE - 2 * PY ? 0.24 : 0.07 };
    if (variacao === 1 && Math.abs(u + 0.05 - Math.sin(v * 4) * 0.12 - Math.sin(v * 11) * 0.04) < 0.022 && v > 0.9) return { m: PAREDE_DE_FENDA, luz: -0.32 };
    if (variacao === 2) {
      // Marca dos Primevos, quase apagada
      const [x, y] = [Math.abs(u), v - 1.7];
      const d = Math.hypot(u, y);
      if (Math.abs(d - 0.28) < 0.028 || (x < 0.025 && Math.abs(y) < 0.44)) return { m: PAREDE_DE_FENDA, luz: 0.34 };
    }
    const pingo = face(u + 0.5, v, q)!;
    return { ...pingo, luz: (pingo.luz ?? 0) - (v < 0.9 ? (0.9 - v) * 0.12 : 0) };
  };
  const ponta = alvenaria(PAREDE_DE_FENDA, 0.5, 60);
  trecho(o, b, [-1.5, 0.5], [0, ALTO_DA_PAREDE], [-0.5, 0.5], pinta, (u, v, q) => (v > ALTO_DA_PAREDE - 0.26 ? pinta(0, v, q) : ponta(u + 0.5, v, q)), (_, v) => ({ m: TOPO_DE_FENDA, luz: v > 0.5 - 0.1 || v < -0.4 ? 0.3 : -0.2 }));
  if (variacao === 3) {
    // Prateleira com velas
    o.bloco(mover(b, [0, 1.42, 0.58]), [0.24, 0.045, 0.1], liso(PAREDE_DE_FENDA, 0.16));
    for (const [x, alto] of [[-0.14, 0.2], [0, 0.3], [0.14, 0.15]] as const) vela(o, em(b, [x, 1.46, 0.6]), alto, 0.045);
  }
};

function porta(o: Obra, b: Base): void {
  const [meia, alto] = [1.5, 2.8];
  const pedra = alvenaria(PAREDE_DE_FENDA, 0.4, 70, { luz: 0.06 });
  const pinta: Pintor = (u, v, q) => pedra(u + 0.5, v, q);
  for (const s of [-1, 1]) trecho(o, b, s < 0 ? [-meia, -meia + 0.34] : [meia - 0.34, meia], [0, alto - 0.42], [-0.5, 0.5], pinta, pinta, liso(TOPO_DE_FENDA));
  trecho(o, b, [-meia, meia], [alto - 0.42, alto], [-0.5, 0.5], (u, v, q) => (Math.abs(u) < 0.16 && v > alto - 0.34 && v < alto - 0.08 ? { m: FERRO, luz: 0.1 } : pinta(u, v, q)), pinta, (_, v) => ({ m: TOPO_DE_FENDA, luz: Math.abs(v) > 0.4 ? 0.3 : -0.1 }));
  const largo = meia - 0.34;
  const folha = tabuas(VIGA, { largura: 0.24, semente: 5, luz: 0.05 });
  trecho(o, b, [-largo, largo], [0, alto - 0.42], [-0.28, 0.28], (u, v, q) => {
    const x = Math.abs(u);
    if (x < PX * 0.7) return { m: BREU };
    if ([0.34, 1.16, 2].some((h) => Math.abs(v - h) < 0.085)) {
      const cravo = Math.abs(((x / 0.22) % 1) - 0.5) < 0.16;
      return { m: FERRO, luz: cravo ? 0.28 : 0.02 };
    }
    const argola = Math.hypot(x - 0.2, v - 1.52);
    if (Math.abs(argola - 0.085) < 0.026) return { m: FERRO, luz: 0.36 };
    return folha(u + 3, v, q);
  }, liso(VIGA), liso(VIGA));
}

interface Pedaco {
  quadros: number;
  fazer: Fazer;
  direcao: Direcao;
  /** Peça solta, com contorno dos dois lados. */
  solta?: boolean;
}

export const DA_MURALHA: Readonly<Record<string, Pedaco>> = {
  aoLongoDeX: { quadros: 4, fazer: muralha, direcao: 'x' },
  aoLongoDeZ: { quadros: 4, fazer: muralha, direcao: 'z' },
  canto: { quadros: 1, fazer: canto, direcao: 'x', solta: true },
};

export const PEDACOS: Readonly<Record<string, Pedaco>> = {
  cercaX: { quadros: 3, fazer: cerca, direcao: 'x' },
  cercaZ: { quadros: 3, fazer: cerca, direcao: 'z' },
  muroX: { quadros: 4, fazer: muro, direcao: 'x' },
  muroZ: { quadros: 4, fazer: muro, direcao: 'z' },
  paredeX: { quadros: 4, fazer: parede, direcao: 'x' },
  paredeZ: { quadros: 4, fazer: parede, direcao: 'z' },
  portaX: { quadros: 1, fazer: porta, direcao: 'x', solta: true },
  portaZ: { quadros: 1, fazer: porta, direcao: 'z', solta: true },
};

export const quadrosDe = (pedacos: Readonly<Record<string, Pedaco>>): Readonly<Record<string, number>> => Object.fromEntries(Object.entries(pedacos).map(([nome, { quadros }]) => [nome, quadros]));

export function desenharPedaco({ fazer, direcao, solta }: Pedaco, variacao: number): Int32Array {
  const obra = new Obra();
  fazer(obra, BASES[direcao], variacao);
  const desenho = obra.desenhar(AREA_DOS_PEDACOS);
  if (solta) return desenho.cores;
  const eixo = direcao === 'x' ? 0 : 2;
  return aparar(desenho, AREA_DOS_PEDACOS, (p) => p[eixo] >= -0.5);
}
