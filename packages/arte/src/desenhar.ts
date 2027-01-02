import { acaso } from './material.ts';
import type { Material } from './material.ts';
import { distancia, type Carimbo, type Modelo, type Peca } from './modelo.ts';
import { escalar, mis, prender, som, uni, vez, type V3 } from './vetores.ts';

// Desenha o modelo como pixel art, pela câmera isométrica do jogo. Cada pixel é medido em vários
// pontos; a maioria decide o material e o tom, e as linhas saem das diferenças de profundidade.

/** Pixels por metro na horizontal da tela: um metro do chão vira um losango de 48 por 24. */
export const ESCALA = 24 * Math.SQRT2;

export interface Area {
  largura: number;
  altura: number;
  /** Pixel que fica sobre o ponto do chão onde o modelo está. */
  ancoraX: number;
  ancoraY: number;
}

export interface Desenho {
  /** Cor de cada pixel; -1 é vazio. */
  cores: Int32Array;
  /** Quão perto de quem olha, em metros. Só vale onde há peça: no contorno e no vazio é -Infinity. */
  perto: Float32Array;
}

export interface Opcoes {
  amostras?: number;
  /** Força da sombra que uma peça faz na outra, de 0 a 1. */
  sombra?: number;
  contorno?: boolean;
  /** Peças que não aparecem, mas fazem sombra nas outras. Serve para desenhar uma roupa separada do corpo. */
  sombreadores?: Modelo;
}

const R = Math.SQRT1_2;
const C30 = Math.cos(Math.PI / 6);
export const DIREITA: V3 = [R, 0, -R];
export const CIMA: V3 = [-R / 2, C30, -R / 2];
export const OLHO: V3 = [C30 * R, 0.5, C30 * R];
/** Fim de tarde: a luz vem do alto, à esquerda da tela, e outra mais fraca contorna o lado oposto. */
const LUZ = uni([-0.75, 1, 0.55]);
const CONTRALUZ = uni([0.9, 0.5, -0.9]);
const BORDA = 0.42;
/** Diferença de profundidade, em metros, que merece uma linha entre duas peças. */
const DEGRAU = 0.075;
/** Parte do pixel que precisa estar coberta para ele existir. */
const COBERTURA = 0.45;

/** Desfaz o giro do modelo: é mais barato girar a câmera do que todas as peças. */
function desgirar([x, y, z]: V3, giro: number): V3 {
  const [c, s] = [Math.cos(giro), Math.sin(giro)];
  return [x * c - z * s, y, x * s + z * c];
}

/** O ponto do modelo que aparece em um pixel. */
export function pontoDoPixel(px: number, py: number, perto: number, area: Area): V3 {
  const u = (px + 0.5 - area.ancoraX) / ESCALA;
  const v = (area.ancoraY - py - 0.5) / ESCALA;
  return som(som(vez(DIREITA, u), vez(CIMA, v)), vez(OLHO, perto));
}

/** Pixel em que um ponto do modelo aparece. */
export function pixelDoPonto(p: V3, area: Area): { x: number; y: number } {
  return { x: area.ancoraX + escalar(p, DIREITA) * ESCALA, y: area.ancoraY - escalar(p, CIMA) * ESCALA };
}

class Campo {
  readonly pecas: readonly Peca[];
  readonly grupos: readonly number[];
  readonly #acumulado: Float64Array;
  readonly #donos: (Peca | undefined)[];
  readonly #doDono: Float64Array;
  /** A peça responsável pela última medida. */
  dono!: Peca;

  constructor(modelo: Modelo, sombreadores?: Modelo) {
    const antes = modelo.grupos.length;
    const escondidas = (sombreadores?.pecas ?? []).map((p) => ({ ...p, grupo: p.grupo + antes }));
    this.pecas = [...modelo.pecas, ...escondidas];
    this.grupos = [...modelo.grupos, ...(sombreadores?.grupos ?? [])];
    this.#acumulado = new Float64Array(this.grupos.length);
    this.#donos = new Array(this.grupos.length);
    this.#doDono = new Float64Array(this.grupos.length);
  }

  medir(x: number, y: number, z: number, pecas: readonly Peca[] = this.pecas): number {
    const acumulado = this.#acumulado.fill(Infinity);
    let menor = Infinity;
    let dono = -1;
    for (const p of pecas) {
      const g = p.grupo;
      const k = this.grupos[g]!;
      const c = p.centro;
      const [dx, dy, dz] = [x - c[0], y - c[1], z - c[2]];
      // Longe demais para mudar o resultado, mesmo somando a maciez das emendas
      const alcance = menor + k + p.raio;
      if (alcance > 0 && dx * dx + dy * dy + dz * dz > alcance * alcance) continue;
      const d = distancia(p, x, y, z);
      const antes = acumulado[g]!;
      if (antes === Infinity) {
        acumulado[g] = d;
        this.#donos[g] = p;
        this.#doDono[g] = d;
      } else {
        const h = k > 0 ? Math.max(k - Math.abs(antes - d), 0) / k : 0;
        if (d < this.#doDono[g]!) {
          this.#donos[g] = p;
          this.#doDono[g] = d;
        }
        acumulado[g] = Math.min(antes, d) - h * h * k * 0.25;
      }
      if (acumulado[g]! < menor) {
        menor = acumulado[g]!;
        dono = g;
      }
    }
    if (dono >= 0) this.dono = this.#donos[dono]!;
    return menor;
  }
}

interface Amostras {
  materiais: (Material | undefined)[];
  pecas: (Peca | undefined)[];
  tons: Float32Array;
  perto: Float32Array;
}

export function desenhar(modelo: Modelo, giro: number, area: Area, opcoes: Opcoes = {}): Desenho {
  const { amostras: n = 3, sombra = 0.55, contorno = true, sombreadores } = opcoes;
  const camera = {
    direita: desgirar(DIREITA, giro),
    cima: desgirar(CIMA, giro),
    olho: desgirar(OLHO, giro),
    luz: desgirar(LUZ, giro),
    contraluz: desgirar(CONTRALUZ, giro),
  };
  const pixels = juntar(amostrar(modelo, camera, area, n, sombra, sombreadores), area, n);
  const cores = riscar(pixels, area, contorno);
  for (const c of modelo.carimbos) carimbar(c, cores, pixels, camera, area);
  return { cores, perto: pixels.perto };
}

type Camera = Record<'direita' | 'cima' | 'olho' | 'luz' | 'contraluz', V3>;

function amostrar(modelo: Modelo, camera: Camera, area: Area, n: number, sombra: number, sombreadores?: Modelo): Amostras {
  const { direita, cima, olho } = camera;
  const s = ESCALA * n;
  const largura = area.largura * n;
  const altura = area.altura * n;
  const campo = new Campo(modelo, sombreadores);
  const alvos = modelo.pecas.map((peca) => ({
    peca,
    u: escalar(peca.centro, direita) * s + area.ancoraX * n,
    v: area.ancoraY * n - escalar(peca.centro, cima) * s,
    w: escalar(peca.centro, olho),
    r2: ((peca.raio + 0.03) * s) ** 2,
  }));
  const saida: Amostras = {
    materiais: new Array(largura * altura),
    pecas: new Array(largura * altura),
    tons: new Float32Array(largura * altura),
    perto: new Float32Array(largura * altura),
  };
  for (let j = 0; j < altura; j++) {
    const daLinha = alvos.filter((a) => (a.v - j - 0.5) ** 2 < a.r2);
    if (!daLinha.length) continue;
    for (let i = 0; i < largura; i++) {
      const visiveis: Peca[] = [];
      let topo = -Infinity;
      let fundo = Infinity;
      for (const { peca, u, v, w, r2 } of daLinha) {
        if ((u - i - 0.5) ** 2 + (v - j - 0.5) ** 2 > r2) continue;
        visiveis.push(peca);
        topo = Math.max(topo, w + peca.raio);
        fundo = Math.min(fundo, w - peca.raio);
      }
      if (!visiveis.length) continue;
      const u = (i + 0.5 - area.ancoraX * n) / s;
      const v = (area.ancoraY * n - j - 0.5) / s;
      const origem = som(vez(direita, u), vez(cima, v));
      let t = topo + 0.05;
      let d = 1;
      let p = origem;
      // Anda pelo raio até encostar em alguma peça
      for (let k = 0; k < 60 && t > fundo - 0.05; k++) {
        p = som(origem, vez(olho, t));
        d = campo.medir(p[0], p[1], p[2], visiveis);
        if (d < 0.0025) break;
        t -= Math.min(d, 1) * 0.92;
      }
      if (d >= 0.006) continue;
      const dono = campo.dono;
      const o = j * largura + i;
      saida.materiais[o] = dono.material;
      saida.pecas[o] = dono;
      saida.perto[o] = t;
      saida.tons[o] = iluminar(campo, p, dono, visiveis, camera, sombra);
    }
  }
  return saida;
}

function iluminar(campo: Campo, [x, y, z]: V3, dono: Peca, visiveis: Peca[], camera: Camera, sombra: number): number {
  const { luz, contraluz, olho } = camera;
  const { material: m } = dono;
  const e = 0.004;
  const normal = uni([
    campo.medir(x + e, y, z, visiveis) - campo.medir(x - e, y, z, visiveis),
    campo.medir(x, y + e, z, visiveis) - campo.medir(x, y - e, z, visiveis),
    campo.medir(x, y, z + e, visiveis) - campo.medir(x, y, z - e, visiveis),
  ]);
  const ao = (quanto: number) => campo.medir(x + normal[0] * quanto, y + normal[1] * quanto, z + normal[2] * quanto);
  // Cantos fundos escurecem: é o que dá volume a dobras de roupa e cabelo
  const oco = prender(1 - (0.07 - Math.min(0.07, ao(0.07))) * 4.5 - (0.18 - Math.min(0.18, ao(0.18))) * 1.6, 0, 1);
  const direta = escalar(normal, luz);
  let sol = 1;
  if (sombra > 0 && direta > 0) {
    let q = 0.05;
    for (let k = 0; k < 14 && q < 1.4; k++) {
      const g = campo.medir(
        x + normal[0] * 0.02 + luz[0] * q,
        y + normal[1] * 0.02 + luz[1] * q,
        z + normal[2] * 0.02 + luz[2] * q,
      );
      sol = Math.min(sol, (g * 9) / q + 0.1);
      if (g < 0.004) {
        sol = 0;
        break;
      }
      q += Math.max(0.03, g);
    }
    sol = prender(sol, 0, 1);
  }
  const leve = m.leve ?? 0;
  let tom = 0.42 + 0.46 * direta * (direta > 0 ? 1 - sombra * (1 - leve) * (1 - sol) : 1 - leve * 0.5);
  tom = tom * (0.45 + 0.55 * mis(oco, 1, leve)) + dono.luz + (m.luz ?? 0);
  if (m.grao) {
    const [forca, gx, gy, gz] = m.grao;
    tom += forca * (acaso(Math.floor(x * gx) + Math.floor(z * gz) * 57, Math.floor(y * gy)) - 0.5);
  }
  if (m.metal) tom += m.metal * (Math.max(0, escalar(normal, uni(som(luz, olho)))) ** 14 - 0.12);
  const borda = (1 - Math.max(0, escalar(normal, olho))) ** 2.2 * Math.max(0, escalar(normal, contraluz));
  return tom + BORDA * borda * 1.7;
}

interface Pixels {
  materiais: (Material | undefined)[];
  pecas: (Peca | undefined)[];
  tons: Int8Array;
  perto: Float32Array;
}

/** Cada pixel fica com o material da maioria das amostras: manchas limpas, sem pixels soltos. */
function juntar(amostras: Amostras, { largura, altura }: Area, n: number): Pixels {
  const saida: Pixels = {
    materiais: new Array(largura * altura),
    pecas: new Array(largura * altura),
    tons: new Int8Array(largura * altura),
    perto: new Float32Array(largura * altura).fill(-Infinity),
  };
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const votos = new Map<Material, { quantos: number; soma: number; perto: number; peca: Peca }>();
      let cheios = 0;
      for (let b = 0; b < n; b++) {
        for (let a = 0; a < n; a++) {
          const o = (y * n + b) * largura * n + x * n + a;
          const m = amostras.materiais[o];
          if (!m) continue;
          cheios++;
          const voto = votos.get(m) ?? { quantos: 0, soma: 0, perto: -Infinity, peca: amostras.pecas[o]! };
          voto.quantos++;
          voto.soma += amostras.tons[o]!;
          if (amostras.perto[o]! > voto.perto) {
            voto.perto = amostras.perto[o]!;
            voto.peca = amostras.pecas[o]!;
          }
          votos.set(m, voto);
        }
      }
      if (cheios < n * n * COBERTURA) continue;
      const [m, voto] = [...votos].reduce((x1, x2) => (x2[1].quantos > x1[1].quantos ? x2 : x1));
      const o = y * largura + x;
      saida.materiais[o] = m;
      saida.pecas[o] = voto.peca;
      saida.perto[o] = voto.perto;
      saida.tons[o] = prender(Math.floor((voto.soma / voto.quantos) * m.tons.length), 0, m.tons.length - 1);
    }
  }
  return saida;
}

const VIZINHOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Pinta os tons e risca as linhas: em volta de tudo e onde uma peça passa na frente de outra. */
function riscar({ materiais, pecas, tons, perto }: Pixels, { largura, altura }: Area, contorno: boolean): Int32Array {
  const cores = new Int32Array(largura * altura).fill(-1);
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const o = y * largura + x;
      const m = materiais[o];
      let vizinho: Material | undefined;
      let atras = false;
      for (const [dx, dy] of VIZINHOS) {
        const [i, j] = [x + dx, y + dy];
        if (i < 0 || j < 0 || i >= largura || j >= altura) continue;
        const q = j * largura + i;
        if (!materiais[q]) continue;
        if (!m) vizinho = dy === -1 ? materiais[q] : (vizinho ?? materiais[q]);
        else if (perto[q]! - perto[o]! > DEGRAU && pecas[q] !== pecas[o]) atras = true;
      }
      if (m) cores[o] = atras ? m.linha : m.tons[tons[o]!]!;
      else if (vizinho && contorno) cores[o] = vizinho.linha;
    }
  }
  return cores;
}

function carimbar(c: Carimbo, cores: Int32Array, { materiais, perto }: Pixels, camera: Camera, area: Area): void {
  const frente = escalar(c.normal, camera.olho);
  if (frente < (c.minimo ?? 0.2)) return;
  const meioX = Math.round(escalar(c.p, camera.direita) * ESCALA + area.ancoraX - 0.5);
  const meioY = Math.round(area.ancoraY - escalar(c.p, camera.cima) * ESCALA - 0.5);
  const fundo = escalar(c.p, camera.olho) + (c.folga ?? 0.09);
  const lado = escalar(c.normal, camera.direita);
  const desenho = typeof c.desenho === 'function' ? c.desenho(frente, lado) : c.desenho;
  desenho.forEach((linha, b) =>
    [...linha].forEach((letra, a) => {
      const cor = c.cores[letra];
      const x = meioX + a - (linha.length >> 1);
      const y = meioY + b - (desenho.length >> 1);
      const o = y * area.largura + x;
      if (cor === undefined || x < 0 || y < 0 || x >= area.largura || y >= area.altura) return;
      if (materiais[o] && perto[o]! <= fundo) cores[o] = cor;
    }),
  );
}
