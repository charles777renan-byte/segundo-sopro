import { CIMA, DIREITA, ESCALA, OLHO, type Area, type Desenho } from '../desenhar.ts';
import { acaso, type Material } from '../material.ts';
import { cruzar, em, escalar, prender, som, sub, uni, vez, type Base, type V3 } from '../vetores.ts';
import { Sombreador } from './sombreador.ts';

// Desenha construções: faces retas, troncos de cone, bolas e barras, cada uma pintada por uma função que
// recebe metros. É mais nítido e muito mais rápido do que `desenhar.ts` para paredes e telhados, e usa a
// mesma câmera, a mesma luz e os mesmos materiais, para os dois parecerem do mesmo lugar.

/** O que há em um ponto de uma face. */
export interface Pingo {
  m: Material;
  /** Clareia ou escurece. */
  luz?: number;
  /** O tom é `luz`, de 0 a 1, sem sol nem sombra: janelas acesas e fogo. */
  aceso?: boolean;
}

export interface Toque {
  p: V3;
  px: number;
  py: number;
}

/** `u` e `v` em metros, a partir do canto da face. Sem retorno, ali há um buraco. */
export type Pintor = (u: number, v: number, toque: Toque) => Pingo | undefined;

export interface Encontro {
  t: number;
  u: number;
  v: number;
  normal: V3;
}

/** Uma superfície que a câmera e o sol podem encontrar. */
export interface Superficie {
  grupo: number;
  pintar: Pintor;
  /** Tem buracos que a luz atravessa. */
  vazada: boolean;
  /** Pontos que a envolvem: dizem que parte da tela ela ocupa. */
  cantos: readonly V3[];
  /** Encontro mais distante ao longo da direção, a partir de `t` igual a `desde`. */
  encontrar(origem: V3, direcao: V3, desde: number): Encontro | undefined;
}

/** Os de `desenhar.ts`. */
const LUZ = uni([-0.75, 1, 0.55]);
const CONTRALUZ = uni([0.9, 0.5, -0.9]);
const MEIO_DO_BRILHO = uni(som(LUZ, OLHO));
/** De onde vem a claridade do céu nas faces que o sol não alcança. */
const CEU = uni([0.8, 1, 0.3]);
const DEGRAU = 0.075;

export interface Extra {
  vazada?: boolean;
}

export const liso =
  (m: Material, luz = 0): Pintor =>
  () => ({ m, luz });

export type Faces = Pintor | { topo?: Pintor; x?: Pintor; z?: Pintor };

export class Obra {
  readonly superficies: Superficie[] = [];
  #grupo = 0;
  #preso = false;

  /** As peças criadas aqui dentro não ganham linha entre elas. */
  junto(fazer: () => void): this {
    this.#grupo++;
    const antes = this.#preso;
    this.#preso = true;
    fazer();
    this.#preso = antes;
    return this;
  }

  #novoGrupo(): number {
    if (!this.#preso) this.#grupo++;
    return this.#grupo;
  }

  /**
   * Face reta. `a` e `b` são os eixos de u e v, de tamanho 1. O contorno são os cantos em metros, ou
   * largura e altura.
   */
  placa(o: V3, a: V3, b: V3, forma: readonly [number, number] | readonly (readonly [number, number])[], pintar: Pintor, { vazada = false }: Extra = {}): this {
    const cantos2d = (typeof forma[0] === 'number'
      ? [[0, 0], [forma[0], 0], [forma[0], forma[1]], [0, forma[1]]]
      : forma) as readonly (readonly [number, number])[];
    const reto = typeof forma[0] === 'number';
    const [largo, alto] = reto ? (forma as readonly [number, number]) : [0, 0];
    let n = uni(cruzar(a, b));
    if (escalar(n, OLHO) < 0) n = vez(n, -1);
    const cantos = cantos2d.map(([u, v]) => som(o, som(vez(a, u), vez(b, v))));
    this.superficies.push({
      grupo: this.#novoGrupo(),
      pintar,
      vazada,
      cantos,
      encontrar(origem, direcao, desde) {
        const frente = escalar(n, direcao);
        if (Math.abs(frente) < 1e-6) return undefined;
        const [dx, dy, dz] = [origem[0] - o[0], origem[1] - o[1], origem[2] - o[2]];
        const t = -(n[0] * dx + n[1] * dy + n[2] * dz) / frente;
        if (t < desde) return undefined;
        const [x, y, z] = [dx + direcao[0] * t, dy + direcao[1] * t, dz + direcao[2] * t];
        const u = x * a[0] + y * a[1] + z * a[2];
        const v = x * b[0] + y * b[1] + z * b[2];
        const dentro = reto ? u >= 0 && v >= 0 && u <= largo && v <= alto : dentroDe(cantos2d, u, v);
        return dentro ? { t, u, v, normal: n } : undefined;
      },
    });
    return this;
  }

  /**
   * Caixa com o meio na origem da base. Cada face é pintada a partir do canto de baixo, da esquerda para
   * a direita de quem olha; no topo, u segue x e v segue z.
   */
  bloco(b: Base, [x, y, z]: V3, faces: Faces): this {
    const de = typeof faces === 'function' ? { topo: faces, x: faces, z: faces } : faces;
    const reserva = (de.z ?? de.x ?? de.topo)!;
    const menos = (v: V3) => vez(v, -1);
    const fazer = () => {
      this.placa(em(b, [-x, -y, z]), b.x, b.y, [2 * x, 2 * y], de.z ?? reserva);
      this.placa(em(b, [x, -y, z]), menos(b.z), b.y, [2 * z, 2 * y], de.x ?? reserva);
      this.placa(em(b, [-x, y, -z]), b.x, b.z, [2 * x, 2 * z], de.topo ?? reserva);
      this.placa(em(b, [-x, -y, -z]), b.x, b.y, [2 * x, 2 * y], de.z ?? reserva);
      this.placa(em(b, [-x, -y, z]), menos(b.z), b.y, [2 * z, 2 * y], de.x ?? reserva);
      this.placa(em(b, [-x, -y, -z]), b.x, b.z, [2 * x, 2 * z], de.topo ?? reserva);
    };
    if (this.#preso) fazer();
    else this.junto(fazer);
    return this;
  }

  /** Torre redonda, reta ou afunilada, sem tampa. u anda em volta, em metros no pé; v sobe. */
  tronco([cx, y0, cz]: V3, alto: number, r0: number, r1: number, pintar: Pintor, { vazada = false }: Extra = {}): this {
    const k = (r1 - r0) / alto;
    const r = Math.max(r0, r1);
    const cantos: V3[] = [];
    for (const y of [y0, y0 + alto]) for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) cantos.push([cx + i * r, y, cz + j * r]);
    const grupo = this.#novoGrupo();
    // Pelos buracos da frente se vê a parede do fundo: nas vazadas, os dois lados são superfícies
    const lados = vazada ? ['frente', 'fundo'] : ['qualquer'];
    for (const lado of lados) this.superficies.push({
      grupo,
      pintar: lado === 'fundo' ? (u, v, q) => escurecer(pintar(u, v, q)) : pintar,
      vazada,
      cantos,
      encontrar([ox, oy, oz], [dx, dy, dz], desde) {
        const [px, py, pz] = [ox - cx, oy - y0, oz - cz];
        const [raio, passo] = [r0 + k * py, k * dy];
        const A = dx * dx + dz * dz - passo * passo;
        const B = px * dx + pz * dz - raio * passo;
        const C = px * px + pz * pz - raio * raio;
        const D = B * B - A * C;
        if (D < 0 || Math.abs(A) < 1e-9) return undefined;
        const raiz = Math.sqrt(D);
        // O maior t é o lado de quem olha
        const [longe1, longe2] = A > 0 ? [(-B + raiz) / A, (-B - raiz) / A] : [(-B - raiz) / A, (-B + raiz) / A];
        for (const t of lado === 'frente' ? [longe1] : lado === 'fundo' ? [longe2] : [longe1, longe2]) {
          const v = py + dy * t;
          if (t < desde || v < 0 || v > alto || r0 + k * v < 0) continue;
          const [x, z] = [px + dx * t, pz + dz * t];
          const longe = Math.hypot(x, z) || 1;
          return { t, u: Math.atan2(x, z) * r0, v, normal: uni([x / longe, -k, z / longe]) };
        }
        return undefined;
      },
    });
    return this;
  }

  /** Tampa redonda e plana. */
  disco([cx, y, cz]: V3, r: number, pintar: Pintor): this {
    const redonda: Pintor = (u, v, toque) => (Math.hypot(u - r, v - r) <= r ? pintar(u - r, v - r, toque) : undefined);
    return this.placa([cx - r, y, cz - r], [1, 0, 0], [0, 0, 1], [2 * r, 2 * r], redonda, { vazada: true });
  }

  bola(c: V3, raios: V3, pintar: Pintor): this {
    const [a, b, d] = raios;
    const cantos: V3[] = [];
    for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) cantos.push([c[0] + i * a, c[1] + j * b, c[2] + k * d]);
    this.superficies.push({
      grupo: this.#novoGrupo(),
      pintar,
      vazada: false,
      cantos,
      encontrar(origem, direcao, desde) {
        const o: V3 = [(origem[0] - c[0]) / a, (origem[1] - c[1]) / b, (origem[2] - c[2]) / d];
        const q: V3 = [direcao[0] / a, direcao[1] / b, direcao[2] / d];
        const A = escalar(q, q);
        const B = escalar(o, q);
        const D = B * B - A * (escalar(o, o) - 1);
        if (D < 0) return undefined;
        const t = (-B + Math.sqrt(D)) / A;
        if (t < desde) return undefined;
        const s: V3 = [o[0] + q[0] * t, o[1] + q[1] * t, o[2] + q[2] * t];
        return { t, u: Math.atan2(s[0], s[2]) * a, v: s[1] * b, normal: uni([s[0] / a, s[1] / b, s[2] / d]) };
      },
    });
    return this;
  }

  /** Barra redonda de ponta a ponta. u anda pelo comprimento. */
  barra(a: V3, b: V3, r: number, pintar: Pintor): this {
    const eixo = sub(b, a);
    const l2 = escalar(eixo, eixo) || 1e-9;
    const comprimento = Math.sqrt(l2);
    const cantos: V3[] = [];
    for (const p of [a, b]) for (const i of [-r, r]) for (const j of [-r, r]) for (const k of [-r, r]) cantos.push([p[0] + i, p[1] + j, p[2] + k]);
    this.superficies.push({
      grupo: this.#novoGrupo(),
      pintar,
      vazada: false,
      cantos,
      encontrar(origem, direcao, desde) {
        const o = sub(origem, a);
        const [de, dd, oe, od] = [escalar(direcao, eixo), escalar(direcao, direcao), escalar(o, eixo), escalar(o, direcao)];
        const A = dd - (de * de) / l2;
        const B = od - (oe * de) / l2;
        const C = escalar(o, o) - (oe * oe) / l2 - r * r;
        const D = B * B - A * C;
        if (D < 0) return undefined;
        const t = A > 1e-9 ? (-B + Math.sqrt(D)) / A : desde - 1;
        const s = (oe + de * t) / l2;
        if (A > 1e-9 && s >= 0 && s <= 1) {
          if (t < desde) return undefined;
          const p = som(o, vez(direcao, t));
          return { t, u: s * comprimento, v: 0, normal: uni(sub(p, vez(eixo, s))) };
        }
        // Fora do meio, as pontas são meias bolas
        const ponta = s < 0 ? o : sub(o, eixo);
        const b2 = escalar(ponta, direcao);
        const d2 = b2 * b2 - dd * (escalar(ponta, ponta) - r * r);
        if (d2 < 0) return undefined;
        const t2 = (-b2 + Math.sqrt(d2)) / dd;
        return t2 < desde ? undefined : { t: t2, u: s < 0 ? 0 : comprimento, v: 0, normal: uni(som(ponta, vez(direcao, t2))) };
      },
    });
    return this;
  }

  desenhar(area: Area): Desenho {
    const vistos = this.#ver(area);
    const sol = new Sombreador(this.superficies, LUZ);
    const ceu = new Sombreador(this.superficies, CEU);
    const { largura, altura } = area;
    const tons = new Int8Array(largura * altura);
    vistos.forEach((visto, o) => {
      if (visto) tons[o] = tomDe(visto, sol, ceu);
    });
    return riscar(vistos, tons, area);
  }

  #ver(area: Area): (Visto | undefined)[] {
    const { largura, altura } = area;
    const vistos: (Visto | undefined)[] = new Array(largura * altura).fill(undefined);
    for (const superficie of this.superficies) {
      const xs = superficie.cantos.map((p) => area.ancoraX + escalar(p, DIREITA) * ESCALA);
      const ys = superficie.cantos.map((p) => area.ancoraY - escalar(p, CIMA) * ESCALA);
      const [x0, x1] = [Math.max(0, Math.floor(Math.min(...xs)) - 1), Math.min(largura - 1, Math.ceil(Math.max(...xs)) + 1)];
      const [y0, y1] = [Math.max(0, Math.floor(Math.min(...ys)) - 1), Math.min(altura - 1, Math.ceil(Math.max(...ys)) + 1)];
      for (let py = y0; py <= y1; py++) {
        for (let px = x0; px <= x1; px++) {
          const o = py * largura + px;
          const origem = origemDoPixel(px, py, area);
          const encontro = superficie.encontrar(origem, OLHO, (vistos[o]?.t ?? -Infinity) + 1e-4);
          if (!encontro) continue;
          const p = som(origem, vez(OLHO, encontro.t));
          const pingo = superficie.pintar(encontro.u, encontro.v, { p, px, py });
          if (pingo) vistos[o] = { pingo, p, t: encontro.t, normal: encontro.normal, superficie };
        }
      }
    }
    return vistos;
  }
}

const escurecer = (pingo: Pingo | undefined): Pingo | undefined => pingo && { ...pingo, luz: (pingo.luz ?? 0) - 0.14 };

interface Visto {
  pingo: Pingo;
  p: V3;
  t: number;
  normal: V3;
  superficie: Superficie;
}

function origemDoPixel(px: number, py: number, { ancoraX, ancoraY }: Area): V3 {
  const [u, v] = [(px + 0.5 - ancoraX) / ESCALA, (ancoraY - py - 0.5) / ESCALA];
  return [DIREITA[0] * u + CIMA[0] * v, CIMA[1] * v, DIREITA[2] * u + CIMA[2] * v];
}

function dentroDe(cantos: readonly (readonly [number, number])[], u: number, v: number): boolean {
  let dentro = false;
  for (let i = 0, j = cantos.length - 1; i < cantos.length; j = i++) {
    const [[a, b], [c, d]] = [cantos[i]!, cantos[j]!];
    if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) dentro = !dentro;
  }
  return dentro;
}

function tomDe({ pingo, p, normal }: Visto, sol: Sombreador, ceu: Sombreador): number {
  const { m, luz = 0, aceso } = pingo;
  const ultimo = m.tons.length - 1;
  if (aceso) return prender(Math.floor(luz * m.tons.length), 0, ultimo);
  const direta = escalar(normal, LUZ);
  let tom = 0.42 + (direta > 0 ? 0.46 : 0.26) * direta;
  const fora = som(p, vez(normal, 0.03));
  if (direta > 0 && sol.tapa(fora, 9)) tom = 0.42 - 0.07 - 0.05 * (1 - direta);
  else if (direta <= 0.05 && ceu.tapa(fora, 1.1)) tom -= 0.1;
  tom += luz + (m.luz ?? 0);
  if (m.grao) {
    const [forca, gx, gy, gz] = m.grao;
    tom += forca * (acaso(Math.floor(p[0] * gx) + Math.floor(p[2] * gz) * 57, Math.floor(p[1] * gy)) - 0.5);
  }
  if (m.metal) tom += m.metal * (Math.max(0, escalar(normal, MEIO_DO_BRILHO)) ** 14 - 0.12);
  tom += 0.7 * (1 - Math.max(0, escalar(normal, OLHO))) ** 2.2 * Math.max(0, escalar(normal, CONTRALUZ));
  return prender(Math.floor(tom * m.tons.length), 0, ultimo);
}

const VIZINHOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Contorno em volta de tudo, linha onde uma peça passa na frente de outra e um fio claro nas quinas de cima. */
function riscar(vistos: readonly (Visto | undefined)[], tons: Int8Array, { largura, altura }: Area): Desenho {
  const cores = new Int32Array(largura * altura).fill(-1);
  const perto = new Float32Array(largura * altura).fill(-Infinity);
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const o = y * largura + x;
      const este = vistos[o];
      let daBeirada: Visto | undefined;
      let atras = false;
      for (const [dx, dy] of VIZINHOS) {
        const [i, j] = [x + dx, y + dy];
        const outro = i < 0 || j < 0 || i >= largura || j >= altura ? undefined : vistos[j * largura + i];
        if (!outro) continue;
        if (!este) daBeirada = dy === -1 ? outro : (daBeirada ?? outro);
        else if (outro.t - este.t > DEGRAU && outro.superficie.grupo !== este.superficie.grupo) atras = true;
      }
      if (!este) {
        if (daBeirada) cores[o] = daBeirada.pingo.m.linha;
        continue;
      }
      perto[o] = este.t;
      const abaixo = vistos[o + largura];
      const quina = abaixo && !este.pingo.aceso && abaixo.superficie !== este.superficie && abaixo.superficie.grupo === este.superficie.grupo
        && este.normal[1] > abaixo.normal[1] + 0.3;
      const { m } = este.pingo;
      cores[o] = atras ? m.linha : m.tons[Math.min(m.tons.length - 1, tons[o]! + (quina ? 1 : 0))]!;
    }
  }
  return { cores, perto };
}

/** Junta dois desenhos da mesma área: em cada pixel fica o que está mais perto. */
export function sobrepor(a: Desenho, b: Desenho, { largura }: Area): Desenho {
  const fundo = ({ cores, perto }: Desenho, o: number) => {
    if (cores[o] === undefined || cores[o]! < 0) return -Infinity;
    if (perto[o] !== -Infinity) return perto[o]!;
    // O contorno acompanha o pixel em que encosta
    return Math.max(perto[o - 1] ?? -Infinity, perto[o + 1] ?? -Infinity, perto[o - largura] ?? -Infinity, perto[o + largura] ?? -Infinity) - 0.02;
  };
  const cores = a.cores.slice();
  const perto = a.perto.slice();
  b.cores.forEach((cor, o) => {
    if (cor < 0 || fundo(b, o) <= fundo(a, o)) return;
    cores[o] = cor;
    perto[o] = b.perto[o]!;
  });
  return { cores, perto };
}

