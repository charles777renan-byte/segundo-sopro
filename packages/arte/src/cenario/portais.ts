import { CIMA, DIREITA, type Area } from '../desenhar.ts';
import { acaso, material } from '../material.ts';
import { ruido } from '../ruido.ts';
import { base, em, mover, som, tombar, vez, virar, type Base, type V3 } from '../vetores.ts';
import { liso, Obra, type Pintor } from './obra.ts';
import { capim, chapa } from './pecas.ts';
import { pedras, PX, PY, tabuas } from './texturas.ts';
import { FOLHA_VERDE, LUZ_ANTIGA, PEDRA_PRIMEVA, TABUA, TABUA_VELHA, VIGA } from './tintas.ts';

// Os arcos dos Primevos, que ligam um mapa a outro, e a fenda, que leva para dentro.

export const AREA_DOS_PORTAIS: Area = { largura: 180, altura: 200, ancoraX: 90, ancoraY: 150 };
export const QUADROS_DO_PORTAL = 8;

const FENDA = material('#8d63c4', '#140c26 #21133c #351f5c #553386 #8a5cc0 #c596ee #ecd0ff #fffaff');
/** Meio vão, altura em que o arco nasce e raio de fora. */
const [VAO, NASCE, FORA] = [0.98, 1.95, 1.42];
const volta = Math.PI * 2;

function contornoDoArco(): [number, number][] {
  const pontos = 14;
  const curva = (r: number) => Array.from({ length: pontos + 1 }, (_, i): [number, number] => [Math.cos((i / pontos) * Math.PI) * r, NASCE + Math.sin((i / pontos) * Math.PI) * r]);
  return [[VAO, 0], [FORA, 0], ...curva(FORA), [-FORA, 0], [-VAO, 0], ...curva(VAO).toReversed()];
}

/** O arco, em pedras talhadas com marcas que se acendem. */
function arco(o: Obra, b: Base, aceso: number | undefined): void {
  const blocos = pedras(PEDRA_PRIMEVA, { fiada: 0.39, menor: 0.5, maior: 0.9, semente: 2, variacao: 0.14 });
  const frente: Pintor = (x, y, q) => {
    const r = Math.hypot(x, y - NASCE);
    const noArco = y > NASCE;
    const giro = noArco ? Math.atan2(y - NASCE, x) / Math.PI : 0;
    const daBeira = noArco ? Math.min(r - VAO, FORA - r) : Math.min(Math.abs(x) - VAO, FORA - Math.abs(x));
    if (daBeira < 0.07) return { m: PEDRA_PRIMEVA, luz: daBeira < PX ? 0.1 : 0.04 };
    // Um traço por pedra, no meio dela
    const passo = noArco ? giro * 9 : y / 0.39;
    const noPasso = passo - Math.floor(passo);
    const doMeio = noArco ? r - (VAO + FORA) / 2 : Math.abs(x) - (VAO + FORA) / 2;
    const marca = Math.abs(doMeio) < 0.045 && noPasso > 0.3 && noPasso < 0.72;
    if (marca) {
      if (aceso === undefined) return { m: PEDRA_PRIMEVA, luz: -0.3 };
      const pulso = 0.5 + 0.5 * Math.sin(aceso * volta + (noArco ? 4 + giro * 6 : y * 2));
      return { m: LUZ_ANTIGA, aceso: true, luz: 0.45 + pulso * 0.5 };
    }
    if (noArco) return { m: PEDRA_PRIMEVA, luz: noPasso < 0.07 ? -0.24 : (acaso(Math.floor(passo), 3, 5) - 0.5) * 0.14 };
    return blocos(x + 4, y, q);
  };
  chapa(o, b, contornoDoArco(), 0.62, frente, pedras(PEDRA_PRIMEVA, { fiada: 0.39, menor: 0.6, maior: 0.9, semente: 4 }));
  for (const s of [-1, 1]) {
    o.bloco(mover(b, [s * 1.2, 0.17, 0]), [0.31, 0.17, 0.46], pedras(PEDRA_PRIMEVA, { fiada: 0.34, menor: 0.4, maior: 0.6, semente: 6, luz: -0.04 }));
    o.bloco(mover(b, [s * 1.2, NASCE, 0]), [0.27, 0.06, 0.37], liso(PEDRA_PRIMEVA, 0.05));
  }
  // A pedra do alto, com um olho de luz
  o.bloco(mover(b, [0, NASCE + 1.24, 0]), [0.2, 0.31, 0.38], (u, v) => {
    const d = Math.hypot(u - 0.2, v - 0.31);
    if (d < 0.095) return aceso === undefined ? { m: PEDRA_PRIMEVA, luz: -0.34 } : { m: LUZ_ANTIGA, aceso: true, luz: 0.95 - d * 3 };
    return { m: PEDRA_PRIMEVA, luz: d < 0.14 ? 0.16 : 0.03 };
  });
}

/** Véu de luz: faixas que sobem e balançam, lilás embaixo e dourado em cima. */
const veu = (fase: number): Pintor => (x, y) => {
  const r = Math.hypot(x, y - NASCE);
  const ateABeira = y > NASCE ? VAO - r : VAO - Math.abs(x);
  if (ateABeira < 0) return undefined;
  const a = fase * volta;
  const torto = x + 0.1 * Math.sin(y * 2.6 - a) + 0.05 * Math.sin(y * 5.3 + a);
  const faixas = 0.5 + 0.5 * Math.sin(torto * 9 + Math.sin(y * 1.4 + a) * 1.3);
  const sobe = y / (NASCE + VAO);
  // Centelhas que sobem 80 pixels por volta
  const centelha = acaso(Math.floor((x + 2) / PX), (Math.floor(y / PY) + 160 - Math.round(fase * 80)) % 80, 7) > 0.993;
  if (centelha) return { m: LUZ_ANTIGA, aceso: true, luz: 0.97 };
  const beira = Math.max(0, 0.2 - ateABeira) * 2.2;
  return { m: LUZ_ANTIGA, aceso: true, luz: 0.06 + faixas * 0.34 + sobe * 0.38 + beira };
};

const contornoDoVao = (): [number, number][] => [
  [-VAO, 0],
  [VAO, 0],
  ...Array.from({ length: 13 }, (_, i): [number, number] => [Math.cos((i / 12) * Math.PI) * VAO, NASCE + Math.sin((i / 12) * Math.PI) * VAO]),
];

function portal(b: Base, fase: number): Obra {
  const o = new Obra();
  arco(o, b, fase);
  o.placa(b.o, b.x, b.y, contornoDoVao(), veu(fase));
  return o;
}

function fechado(b: Base): Obra {
  const o = new Obra();
  arco(o, b, undefined);
  const tabua = (x: number, y: number, giro: number, meia: number, z: number, velha: boolean, s: number) =>
    o.bloco(tombar(mover(b, [x, y, z]), giro), [meia, 0.12, 0.035], tabuas(velha ? TABUA_VELHA : TABUA, { largura: 0.26, deitadas: true, semente: s, luz: 0.03 }));
  for (const x of [-0.72, 0.74]) o.bloco(mover(b, [x, 1.1, 0.38]), [0.08, 1.1, 0.05], tabuas(VIGA, { largura: 0.3 }));
  tabua(0, 0.42, 0.04, 1.14, 0.46, false, 1);
  tabua(0.03, 0.86, -0.08, 1.1, 0.46, true, 2);
  tabua(-0.02, 1.34, 0.1, 1.12, 0.46, false, 3);
  tabua(0, 1.82, -0.03, 1.02, 0.46, true, 4);
  tabua(0, 1.12, 0.62, 1.3, 0.54, false, 5);
  capim(o, [[-1.2, 0.5], [1.3, 0.5], [0.1, 0.6]].map(([x, z]): [number, number] => {
    const p = em(b, [x!, 0, z!]);
    return [p[0], p[2]];
  }), 4);
  for (const [x, y] of [[-1.25, 2.2], [1.22, 0.6], [0.5, 3.1]] as const) o.bola(em(b, [x, y, 0.3]), [0.17, 0.1, 0.12], liso(FOLHA_VERDE, -0.04));
  return o;
}

/** Rasgo no ar: escuro por dentro, com a borda clara que treme. */
function fenda(fase: number): Obra {
  const o = new Obra();
  const a = fase * volta;
  const alto = 3;
  const meio = (v: number) => 0.13 * Math.sin(v * 3.1) + 0.05 * Math.sin(v * 7.3 + a) * Math.sin((v / alto) * Math.PI);
  const meia = (v: number, s: number) => {
    const cheio = Math.sin(prenderDe0a1(v / alto) * Math.PI) ** 0.8;
    // Dentes da borda: andam para cima e voltam ao começo no fim dos quadros
    const dente = Math.abs((((v * 2.4 + s * 0.3) % 1) + 1) % 1 - 0.5) * 0.24 + 0.05 * Math.sin(v * 9 - a + s);
    return 0.46 * cheio + (dente - 0.06) * cheio;
  };
  const largo = 1;
  o.placa(som([0, 0.12, 0], vez(DIREITA, -largo)), DIREITA, CIMA, [2 * largo, alto], (u, v) => {
    const x = u - largo - meio(v);
    const limite = meia(v, x < 0 ? 0 : 1.7);
    const dentro = limite - Math.abs(x);
    if (dentro < 0) return undefined;
    if (dentro < 0.045) return { m: FENDA, aceso: true, luz: 0.95 };
    if (dentro < 0.1) return { m: FENDA, aceso: true, luz: 0.72 + 0.12 * Math.sin(v * 8 - a) };
    if (dentro < 0.15) return { m: FENDA, aceso: true, luz: 0.56 };
    const nevoa = ruido(x * 5 + Math.sin(a) * 0.7, v * 2.4 + Math.cos(a) * 0.7, 31);
    if (acaso(Math.floor((x + 3) / PX), Math.floor(v / PY), 41) > 0.985) return { m: FENDA, aceso: true, luz: 0.5 + 0.4 * Math.abs(Math.sin(a / 2 + v * 5)) };
    return { m: FENDA, aceso: true, luz: 0.04 + nevoa * 0.4 };
  }, { vazada: true });
  // Cacos do mundo em volta, subindo e descendo
  for (let k = 0; k < 9; k++) {
    const lado = k % 2 ? 1 : -1;
    const y = 0.35 + k * 0.33 + 0.07 * Math.sin(a + k * 1.9);
    const longe = lado * (0.62 + 0.24 * acaso(k, 1, 6)) + meio(y);
    const c = som([0, y, 0], vez(DIREITA, longe)) as V3;
    const t = 0.035 + 0.045 * acaso(k, 2, 6);
    o.bloco(tombar(virar(base(c), k), k * 0.9), [t, t * 1.5, t], { z: () => ({ m: FENDA, aceso: true, luz: 0.5 }), x: () => ({ m: FENDA, aceso: true, luz: 0.3 }), topo: () => ({ m: FENDA, aceso: true, luz: 0.8 }) });
  }
  return o;
}

const prenderDe0a1 = (v: number) => Math.max(0, Math.min(1, v));

const NO_EIXO_X = base();
const NO_EIXO_Z: Base = { o: [0, 0, 0], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] };

export const QUADROS_DOS_PORTAIS: Readonly<Record<string, number>> = { portal: QUADROS_DO_PORTAL, portalZ: QUADROS_DO_PORTAL, fechado: 1, fechadoZ: 1, fenda: QUADROS_DO_PORTAL };

export function desenharPortal(nome: string, quadro: number): Int32Array {
  const fase = quadro / QUADROS_DO_PORTAL;
  const eixo = nome.endsWith('Z') ? NO_EIXO_Z : NO_EIXO_X;
  const obra = nome === 'fenda' ? fenda(fase) : nome.startsWith('fechado') ? fechado(eixo) : portal(eixo, fase);
  return obra.desenhar(AREA_DOS_PORTAIS).cores;
}
