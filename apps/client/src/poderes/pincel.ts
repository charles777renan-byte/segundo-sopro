import { BufferAttribute, BufferGeometry, DataTexture, Mesh, ShaderMaterial } from 'three';
import { pixelsDoQuadro, type FolhaComPaleta } from '../arte/folha.ts';
import { uEscala } from '../sprites.ts';

/** Em 0xRRGGBB. */
export type Tom = number;
/** Do fundo ao brilho. */
export type Tons = readonly [Tom, Tom, Tom, Tom, Tom];

const ORDEM = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

/** O tom na ordem dos bytes da textura, opaco. */
const EMPACOTAR = (tom: Tom): number => ((255 << 24) | ((tom & 255) << 16) | (tom & 0xff00) | (tom >> 16)) >>> 0;

/**
 * Uma folha do tamanho da tela, em pixels de arte, pintada de novo a cada quadro. É onde ficam os efeitos que
 * mudam de forma: raios, feixes, anéis e partículas. Nada esmaece: o que some vai perdendo pixels.
 */
export class Pincel {
  readonly malha: Mesh<BufferGeometry, ShaderMaterial>;
  /** Algum ponto apareceu neste quadro. */
  pintou = false;
  private pixels = new Uint8Array(4);
  /** Os mesmos bytes, um pixel por vez: encher um disco assim é bem mais rápido. */
  private inteiros = new Uint32Array(this.pixels.buffer);
  private largura = 1;
  private altura = 1;
  private x0 = 0;
  private y0 = 0;
  private textura = new DataTexture(this.pixels, 1, 1);
  private readonly canto = { value: [0, 0] };
  private readonly tamanho = { value: [1, 1] };
  private readonly uFolha = { value: this.textura };

  constructor(camada: number, porCima?: number) {
    const forma = new BufferGeometry();
    forma.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
    forma.setIndex([0, 2, 1, 0, 3, 2]);
    const material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: porCima === undefined,
      uniforms: { uFolha: this.uFolha, uCanto: this.canto, uTamanho: this.tamanho, uEscala },
      vertexShader: /* glsl */ `
        uniform vec2 uCanto; uniform vec2 uTamanho;
        varying vec2 vUv;
        void main() {
          vUv = position.xy;
          vec2 p = uCanto + position.xy * uTamanho;
          gl_Position = projectionMatrix * viewMatrix * vec4(p.x, -p.y, ${camada.toFixed(1)}, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uFolha; varying vec2 vUv;
        void main() { vec4 c = texture2D(uFolha, vUv); if (c.a < 0.01) discard; gl_FragColor = c; }`,
    });
    this.malha = new Mesh(forma, material);
    this.malha.frustumCulled = false;
    if (porCima !== undefined) this.malha.renderOrder = porCima;
  }

  /** Limpa a folha e a põe em cima do pedaço da cena que aparece agora. */
  comecar({ x, y, largura, altura }: { x: number; y: number; largura: number; altura: number }): void {
    this.pintou = false;
    const [l, a] = [Math.ceil(largura) + 2, Math.ceil(altura) + 2];
    if (l !== this.largura || a !== this.altura) {
      [this.largura, this.altura] = [l, a];
      this.pixels = new Uint8Array(l * a * 4);
      this.inteiros = new Uint32Array(this.pixels.buffer);
      this.textura.dispose();
      this.textura = new DataTexture(this.pixels, l, a);
      this.uFolha.value = this.textura;
      this.tamanho.value = [l, a];
    } else this.inteiros.fill(0);
    this.x0 = Math.floor(x);
    this.y0 = Math.floor(y);
    this.canto.value = [this.x0, this.y0];
  }

  enviar(): void {
    this.textura.needsUpdate = true;
  }

  /** `quanto`, de 0 a 1, é a parte dos pixels que aparece. */
  ponto(x: number, y: number, tom: Tom, quanto = 1, opaco = 255): void {
    const [a, b] = [Math.floor(x) - this.x0, Math.floor(y) - this.y0];
    if (a < 0 || b < 0 || a >= this.largura || b >= this.altura) return;
    if (quanto < 1 && ORDEM[(Math.floor(x) & 3) + (Math.floor(y) & 3) * 4]! > quanto) return;
    this.pintou = true;
    const i = (b * this.largura + a) * 4;
    this.pixels[i] = tom >> 16;
    this.pixels[i + 1] = (tom >> 8) & 255;
    this.pixels[i + 2] = tom & 255;
    this.pixels[i + 3] = opaco;
  }

  /** Passa por um retângulo, só onde ele aparece. A função diz o tom de cada pixel, ou nada. */
  pintar(x: number, y: number, l: number, a: number, tomDe: (x: number, y: number) => Tom | undefined, quanto = 1, opaco = 255): void {
    const [x1, y1] = [Math.max(Math.floor(x), this.x0), Math.max(Math.floor(y), this.y0)];
    const [x2, y2] = [Math.min(x + l, this.x0 + this.largura), Math.min(y + a, this.y0 + this.altura)];
    for (let b = y1; b < y2; b++) {
      for (let c = x1; c < x2; c++) {
        const tom = tomDe(c + 0.5, b + 0.5);
        if (tom !== undefined) this.ponto(c, b, tom, quanto, opaco);
      }
    }
  }

  disco(x: number, y: number, raio: number, tom: Tom, quanto = 1, achatado = 1): void {
    const ry = raio * achatado;
    if (quanto >= 1) {
      const cor = EMPACOTAR(tom);
      const y1 = Math.max(Math.ceil(y - ry - 0.5), this.y0);
      const y2 = Math.min(Math.floor(y + ry - 0.5), this.y0 + this.altura - 1);
      for (let b = y1; b <= y2; b++) {
        const v = (b + 0.5 - y) / ry;
        const meia = raio * Math.sqrt(Math.max(0, 1 - v * v));
        const x1 = Math.max(Math.ceil(x - meia - 0.5), this.x0);
        const x2 = Math.min(Math.floor(x + meia - 0.5), this.x0 + this.largura - 1);
        if (x2 < x1) continue;
        const linha = (b - this.y0) * this.largura - this.x0;
        this.inteiros.fill(cor, linha + x1, linha + x2 + 1);
        this.pintou = true;
      }
      return;
    }
    this.pintar(x - raio, y - ry, raio * 2, ry * 2, (a, b) => (((a - x) / raio) ** 2 + ((b - y) / ry) ** 2 <= 1 ? tom : undefined), quanto);
  }

  /** Um anel deitado no chão. `corta`, com o ângulo em voltas, deixa falhas. */
  anel(x: number, y: number, raio: number, grosso: number, tom: Tom, quanto = 1, corta?: (volta: number) => boolean): void {
    if (raio <= 0) return;
    const passos = Math.ceil(raio * 7);
    for (let g = 0; g < grosso; g += 0.7) {
      for (let i = 0; i < passos; i++) {
        const volta = i / passos;
        if (corta?.(volta)) continue;
        const a = volta * Math.PI * 2;
        this.ponto(x + Math.cos(a) * (raio - g), y + (Math.sin(a) * (raio - g)) / 2, tom, quanto);
      }
    }
  }

  linha(x0: number, y0: number, x1: number, y1: number, tom: Tom, grosso = 1, quanto = 1): void {
    const passos = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
    const meio = (grosso - 1) / 2;
    for (let i = 0; i <= passos; i++) {
      const [x, y] = [x0 + ((x1 - x0) * i) / passos, y0 + ((y1 - y0) * i) / passos];
      for (let a = 0; a < grosso; a++) for (let b = 0; b < grosso; b++) this.ponto(x + a - meio, y + b - meio, tom, quanto);
    }
  }

  /** Uma barra de luz: branca no meio, com as bordas comidas. */
  feixe(x0: number, y0: number, x1: number, y1: number, meia: number, tons: Tons, treme: number): void {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const longe = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / longe, dy / longe];
    const folga = meia + 3;
    this.pintar(Math.min(x0, x1) - folga, Math.min(y0, y1) - folga, Math.abs(dx) + folga * 2, Math.abs(dy) + folga * 2, (x, y) => {
      const ao = (x - x0) * ux + (y - y0) * uy;
      if (ao < -meia * 0.4 || ao > longe) return undefined;
      // Nasce arredondado e acaba em ponta
      const fim = Math.min(1, (longe - ao) / (meia * 5 + 12), 0.35 + (ao + meia * 0.4) / (meia * 1.6 + 1));
      const onda = 1 + 0.13 * Math.sin(ao * 0.16 - treme * 42) + 0.1 * Math.sin(ao * 0.41 - treme * 60);
      const lado = Math.abs((x - x0) * uy - (y - y0) * ux) / (meia * fim * onda);
      return lado > 1 ? undefined : tons[lado < 0.42 ? 4 : lado < 0.68 ? 3 : lado < 0.88 ? 2 : 1];
    });
  }

  /** Um raio quebrado entre dois pontos. O mesmo sorteio dá o mesmo desenho. */
  raio(x0: number, y0: number, x1: number, y1: number, tons: Tons, { desvio = 0.16, grosso = 3, galhos = 0, sorteio = Math.random }: { desvio?: number; grosso?: number; galhos?: number; sorteio?: () => number } = {}): void {
    let pontos: [number, number][] = [[x0, y0], [x1, y1]];
    let solto = Math.hypot(x1 - x0, y1 - y0) * desvio;
    while (solto > 1.5) {
      pontos = pontos.flatMap((p, i) => {
        const q = pontos[i + 1];
        if (!q) return [p];
        const longe = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const d = (sorteio() - 0.5) * 2 * solto;
        return [p, [(p[0] + q[0]) / 2 - ((q[1] - p[1]) / longe) * d, (p[1] + q[1]) / 2 + ((q[0] - p[0]) / longe) * d]] as [number, number][];
      });
      solto *= 0.52;
    }
    for (let g = 0; g < galhos; g++) {
      const [x, y] = pontos[Math.floor((0.2 + 0.6 * sorteio()) * pontos.length)]!;
      const [a, l] = [Math.atan2(y1 - y0, x1 - x0) + (sorteio() - 0.5) * 2.2, 14 + sorteio() * 26];
      this.raio(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, tons, { desvio: 0.25, grosso: Math.max(1, grosso - 2), sorteio });
    }
    const camadas: [Tom, number][] = grosso >= 3 ? [[tons[1], grosso + 2], [tons[2], grosso], [tons[4], Math.max(1, grosso - 2)]] : [[tons[2], grosso + 1], [tons[4], 1]];
    for (const [tom, largo] of camadas) for (let i = 1; i < pontos.length; i++) this.linha(...pontos[i - 1]!, ...pontos[i]!, tom, largo);
  }

  /** Um quadro de uma folha, que pode aparecer só em parte. */
  carimbar(folha: FolhaComPaleta, quadro: number, x: number, y: number, aparece: (x: number, y: number) => boolean): void {
    const pixels = pixelsGuardados(folha, quadro);
    const { larguraDoQuadro: l, alturaDoQuadro: a, ancoraX, ancoraY } = folha;
    const [x1, y1] = [Math.floor(x) - ancoraX, Math.floor(y) - ancoraY];
    for (let b = 0; b < a; b++) {
      for (let c = 0; c < l; c++) {
        const i = (b * l + c) * 4;
        if (!pixels[i + 3] || !aparece(c - ancoraX, b - ancoraY)) continue;
        this.ponto(x1 + c, y1 + b, (pixels[i]! << 16) | (pixels[i + 1]! << 8) | pixels[i + 2]!);
      }
    }
  }
}

const guardados = new WeakMap<FolhaComPaleta, Map<number, Uint8ClampedArray>>();
function pixelsGuardados(folha: FolhaComPaleta, quadro: number): Uint8ClampedArray {
  const daFolha = guardados.get(folha) ?? new Map<number, Uint8ClampedArray>();
  guardados.set(folha, daFolha);
  const pixels = daFolha.get(quadro) ?? pixelsDoQuadro(folha, quadro);
  daFolha.set(quadro, pixels);
  return pixels;
}

// --- Partículas --------------------------------------------------------------------------------------

interface Grao {
  x: number;
  y: number;
  vx: number;
  vy: number;
  cai: number;
  /** Freia no ar. */
  freio: number;
  tempo: number;
  dura: number;
  tons: readonly Tom[];
  lado: number;
  /** Para onde é puxado, e com que força. */
  puxa: { x: number; y: number; forca: number } | undefined;
  /** O y do chão embaixo dele: ao cair, para ali. */
  chao: number;
}

export interface Jato {
  tons: readonly Tom[];
  forca?: number;
  /** Ângulo do meio na tela, em radianos. Sem ele, para todo lado. */
  rumo?: number | undefined;
  abre?: number;
  sobe?: number;
  cai?: number;
  freio?: number;
  dura?: number;
  lado?: number;
  espalha?: number;
  chao?: number;
  puxa?: Grao['puxa'];
}

const MAXIMO = 2200;

/** Pedacinhos de luz, terra, água e gelo. As cores vão do brilho ao fundo enquanto cada um vive. */
export class Graos {
  private graos: Grao[] = [];

  soltar(quantos: number, x: number, y: number, { tons, forca = 60, rumo, abre = Math.PI * 2, sobe = 0, cai = 0, freio = 1.5, dura = 0.5, lado = 2, espalha = 2, chao = Infinity, puxa }: Jato): void {
    const inteiros = Math.floor(quantos) + (Math.random() < quantos % 1 ? 1 : 0);
    for (let i = 0; i < inteiros && this.graos.length < MAXIMO; i++) {
      const a = (rumo ?? 0) + (Math.random() - 0.5) * abre;
      const f = forca * (0.35 + Math.random() * 0.85);
      this.graos.push({
        x: x + (Math.random() - 0.5) * espalha * 2, y: y + (Math.random() - 0.5) * espalha, vx: Math.cos(a) * f, vy: Math.sin(a) * f * (rumo === undefined ? 0.6 : 1) - sobe * (0.5 + Math.random() * 0.7),
        cai, freio, tempo: 0, dura: dura * (0.55 + Math.random() * 0.75), tons, lado: lado * (0.6 + Math.random() * 0.6), puxa, chao: chao + (Math.random() - 0.5) * 8,
      });
    }
  }

  limpar(): void {
    this.graos = [];
  }

  desenhar(pincel: Pincel, segundos: number): void {
    for (const g of this.graos) {
      g.tempo += segundos;
      const freia = Math.exp(-g.freio * segundos);
      g.vx *= freia;
      g.vy = g.vy * freia + g.cai * segundos;
      if (g.puxa) {
        const [dx, dy] = [g.puxa.x - g.x, g.puxa.y - g.y];
        const longe = Math.hypot(dx, dy) || 1;
        g.vx += (dx / longe) * g.puxa.forca * segundos;
        g.vy += (dy / longe) * g.puxa.forca * segundos;
        if (longe < 5) g.tempo = g.dura;
      }
      g.x += g.vx * segundos;
      g.y += g.vy * segundos;
      if (g.y > g.chao) [g.y, g.vy, g.vx] = [g.chao, -g.vy * 0.25, g.vx * 0.4];
      const t = g.tempo / g.dura;
      if (t >= 1) continue;
      const tom = g.tons[Math.min(g.tons.length - 1, Math.floor(t * g.tons.length))]!;
      const lado = Math.max(1, Math.round(g.lado * (1 - t * t)));
      for (let a = 0; a < lado; a++) for (let b = 0; b < lado; b++) pincel.ponto(g.x + a, g.y + b, tom);
    }
    this.graos = this.graos.filter((g) => g.tempo < g.dura);
  }
}
