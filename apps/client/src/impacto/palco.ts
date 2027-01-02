import { BufferAttribute, BufferGeometry, Color, FramebufferTexture, Group, Mesh, OrthographicCamera, Scene, ShaderMaterial, Vector2, type WebGLRenderer } from 'three';
import type { Evento, EventoDePoder, IdDePoder, Jogador } from '@segundo-sopro/sim';
import type { Arte, FolhaAnimada } from '../arte/carregar.ts';
import { pixelsDoQuadro, quadroDe } from '../arte/folha.ts';
import type { Efeitos } from '../efeitos.ts';
import { Graos, Pincel, type Tom, type Tons } from '../poderes/pincel.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA as ALTO } from '../projecao.ts';
import type { Vista } from '../rede/vista.ts';
import { CAMADA_DAS_MARCAS } from '../sprites.ts';
import type { Tela } from '../tela.ts';
import { Bando } from './bando.ts';
import type { ArteDaAmostra } from './imagens.ts';
import type { criarSom } from './som.ts';

// O que as três direções têm em comum: pincéis, câmera, a pausa no acerto, o escuro e a tela de quadrinho.

export type Ente = Vista['entes'][number];
export type DoPoder<T extends EventoDePoder['tipo']> = Extract<EventoDePoder, { tipo: T }>;
/** De onde veio um acerto, para cada direção mostrar do seu jeito. */
export type Fonte = Extract<IdDePoder, 'fio' | 'lua' | 'aurora' | 'corvos'> | undefined;
export type Acerto = Extract<Evento, { tipo: 'acerto' }>;

export interface Direcao {
  limpar(): void;
  /** O que aconteceu em um passo da luta. */
  ouvir(eventos: readonly Evento[], jogador: Jogador): void;
  atualizar(vista: Vista, fracao: number, segundos: number): void;
}

/** Quantos pixels tem um metro do chão no lado mais largo do losango. */
export const METRO = 24 * Math.SQRT2;
export const VOLTA = Math.PI * 2;
/** Entre duas telas de quadrinho. A tela nunca pisca mais do que duas vezes por segundo. */
const ENTRE_IMPACTOS = 0.55;
const MAIOR_PAUSA = 0.11;
/** Quem pediu menos movimento ao computador não leva tranco nem tela piscando. */
const CALMO = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Instante { dura: number; tempo: number; espera: number; desenhar(t: number, tempo: number): void }

/** Um retângulo do tamanho da tela. */
function folhaInteira(profundidade: number | undefined, ordem: number, cor: string): Mesh<BufferGeometry, ShaderMaterial> {
  const forma = new BufferGeometry();
  forma.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const z = profundidade === undefined ? '0.0' : `(projectionMatrix * viewMatrix * vec4(0.0, 0.0, ${profundidade.toFixed(1)}, 1.0)).z`;
  const malha = new Mesh(forma, new ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: profundidade !== undefined,
    uniforms: { uCor: { value: new Color().setStyle(cor, '') }, uQuanto: { value: 0 } },
    vertexShader: `void main() { gl_Position = vec4(position.xy, ${z}, 1.0); }`,
    fragmentShader: 'uniform vec3 uCor; uniform float uQuanto; void main() { gl_FragColor = vec4(uCor, uQuanto); }',
  }));
  malha.frustumCulled = false;
  malha.renderOrder = ordem;
  malha.visible = false;
  return malha;
}

export class Palco {
  readonly grupo = new Group();
  readonly noChao = new Pincel(CAMADA_DAS_MARCAS + 5);
  readonly noAr = new Pincel(0, 14);
  readonly graos = new Graos();
  readonly bando: Bando;
  readonly arte: Arte;
  readonly novas: ArteDaAmostra;
  readonly tela: Tela;
  readonly som: ReturnType<typeof criarSom>;
  readonly efeitos: Efeitos;
  relogio = 0;
  /** Segundos que o desenho ainda fica parado. A luta não para. */
  pausa = 0;
  /** O instante do acerto aparece uma vez antes de tudo parar nele. */
  private mostrado = true;
  private instantes: Instante[] = [];
  private readonly papel = folhaInteira(-5900, 5, '#fffaec');
  private readonly noite = folhaInteira(undefined, 6, '#0b0a1c');
  private escuro = 0;
  private alvoDoEscuro = 0;
  private impacto = { resta: 0, desde: 9, invertido: false, cor: 0 };
  private chutes: { x: number; y: number; tempo: number }[] = [];
  private tremor = 0;
  private foco = { x: 0, y: 0 };
  private readonly lente = criarLente();
  private readonly guardados = new Map<string, Uint8ClampedArray>();

  constructor(arte: Arte, novas: ArteDaAmostra, tela: Tela, som: ReturnType<typeof criarSom>, efeitos: Efeitos) {
    [this.arte, this.novas, this.tela, this.som, this.efeitos] = [arte, novas, tela, som, efeitos];
    this.bando = new Bando(arte, this.noAr);
    this.grupo.add(this.noChao.malha, this.noAr.malha, this.papel, this.noite, this.bando.grupo);
  }

  limpar(x: number, y: number): void {
    this.instantes = [];
    this.chutes = [];
    this.graos.limpar();
    this.bando.limpar();
    Object.assign(this, { pausa: 0, escuro: 0, alvoDoEscuro: 0, tremor: 0 });
    Object.assign(this.impacto, { resta: 0, desde: 9 });
    this.foco = { x, y };
  }

  // --- Lugares ---------------------------------------------------------------------------------------

  ponto(x: number, z: number, altura = 0): { x: number; y: number; chao: number } {
    const p = paraTela(x, z);
    return { x: p.x, y: p.y - altura * ALTO, chao: p.y };
  }
  rumo(dirX: number, dirZ: number): number {
    const p = paraTela(dirX, dirZ);
    return Math.atan2(p.y, p.x);
  }

  // --- Tempo -----------------------------------------------------------------------------------------

  por(dura: number, desenhar: Instante['desenhar'], espera = 0): void {
    this.instantes.push({ dura, tempo: 0, espera, desenhar });
  }
  depois(espera: number, fazer: () => void): void {
    let feito = false;
    this.por(0.05, () => {
      if (!feito) fazer();
      feito = true;
    }, espera);
  }
  parar(segundos: number): void {
    if (this.pausa <= 0) this.mostrado = false;
    this.pausa = Math.min(MAIOR_PAUSA, Math.max(this.pausa, segundos));
  }

  // --- Câmera ----------------------------------------------------------------------------------------

  /** Um tranco para um lado da tela, que volta. Diz de onde veio o golpe, coisa que tremer não diz. */
  chutar(rumo: number, forca: number): void {
    if (!CALMO) this.chutes.push({ x: Math.cos(rumo) * forca, y: Math.sin(rumo) * forca, tempo: 0 });
  }
  tremer(forca: number): void {
    if (!CALMO) this.tremor = Math.max(this.tremor, forca);
  }
  escurecer(quanto: number): void {
    this.alvoDoEscuro = quanto;
  }

  /** Um instante de papel e tinta. Responde se ele aconteceu: muito perto do anterior, não. */
  quadrinho(segundos: number, cor: Tom, invertido: boolean): boolean {
    if (CALMO || this.impacto.desde < ENTRE_IMPACTOS) return false;
    Object.assign(this.impacto, { resta: segundos, desde: 0, cor, invertido });
    return true;
  }

  // --- Desenho ---------------------------------------------------------------------------------------

  /** Um quadro de uma folha por cima da cena. `quanto` é a parte dos pixels que aparece. */
  carimbo(folha: FolhaAnimada, quadro: number, x: number, y: number, { quanto = 1, paleta = 0, chao = false, aparece }: { quanto?: number; paleta?: number; chao?: boolean; aparece?: (x: number, y: number) => boolean } = {}): void {
    const chave = `${folha.largura}x${folha.altura}x${folha.ancoraX}/${quadro}/${paleta}`;
    let pixels = this.guardados.get(chave);
    if (!pixels) {
      if (this.guardados.size > 500) this.guardados.clear();
      this.guardados.set(chave, (pixels = pixelsDoQuadro(folha, quadro, paleta)));
    }
    const pincel = chao ? this.noChao : this.noAr;
    const { larguraDoQuadro: l, alturaDoQuadro: a, ancoraX, ancoraY } = folha;
    const [x1, y1] = [Math.floor(x) - ancoraX, Math.floor(y) - ancoraY];
    for (let b = 0; b < a; b++) for (let c = 0; c < l; c++) {
      const i = (b * l + c) * 4;
      if (!pixels[i + 3] || (aparece && !aparece(c - ancoraX, b - ancoraY))) continue;
      pincel.ponto(x1 + c, y1 + b, (pixels[i]! << 16) | (pixels[i + 1]! << 8) | pixels[i + 2]!, quanto);
    }
  }
  /** Uma animação inteira em um lugar. */
  animar(folha: FolhaAnimada, nome: string, x: number, y: number, dura: number, opcoes: { paleta?: number; espera?: number } = {}): void {
    const quantos = folha.animacoes[nome]![1]!;
    this.por(dura, (t) => this.carimbo(folha, quadroDe(folha, nome, Math.min(quantos - 1, t * quantos)), x, y, opcoes), opcoes.espera);
  }

  /** Um corte em forma de olho: fino nas pontas, largo no meio. */
  olho(x0: number, y0: number, x1: number, y1: number, meia: number, tons: readonly [dentro: Tom, beira: Tom], quanto = 1): void {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const longe = Math.hypot(dx, dy) || 1;
    const folga = meia + 2;
    this.noAr.pintar(Math.min(x0, x1) - folga, Math.min(y0, y1) - folga, Math.abs(dx) + folga * 2, Math.abs(dy) + folga * 2, (x, y) => {
      const u = ((x - x0) * dx + (y - y0) * dy) / longe ** 2;
      if (u < 0 || u > 1) return undefined;
      const lado = Math.abs((x - x0) * dy - (y - y0) * dx) / longe;
      const largo = Math.max(0.5, meia * (1 - (2 * u - 1) ** 2));
      return lado > largo ? undefined : lado > largo - 1.3 && largo > 2 ? tons[1] : tons[0];
    }, quanto);
  }

  // --- Quadro ----------------------------------------------------------------------------------------

  /** Antes de desenhar. Responde quantos segundos o desenho anda: nenhum, se ele estiver parado no acerto. */
  andar(segundos: number): number {
    if (this.pausa <= 0) return segundos;
    if (!this.mostrado) {
      this.mostrado = true;
      return segundos;
    }
    this.pausa -= segundos;
    return 0;
  }

  comecar(segundos: number): void {
    this.relogio += segundos;
    const quadro = this.tela.quadro();
    this.noChao.comecar(quadro);
    this.noAr.comecar(quadro);
    this.impacto.desde += segundos;
    this.impacto.resta -= segundos;
    const papel = this.impacto.resta > 0;
    this.papel.visible = papel;
    this.papel.material.uniforms['uQuanto']!.value = 1;
    (this.papel.material.uniforms['uCor']!.value as Color).setStyle(this.impacto.invertido ? '#140c1c' : '#fffaec', '');
    this.bando.todos = papel ? (this.impacto.invertido ? 'papel' : 'tinta') : undefined;
    // Escurece depressa e clareia devagar
    this.escuro += (this.alvoDoEscuro - this.escuro) * (1 - Math.exp(-(this.alvoDoEscuro > this.escuro ? 22 : 7) * segundos));
    this.noite.visible = this.escuro > 0.02 && !papel;
    this.noite.material.uniforms['uQuanto']!.value = this.escuro;
  }

  instantesDeAgora(segundos: number): void {
    for (const i of [...this.instantes]) {
      if (i.espera > 0) {
        i.espera -= segundos;
        continue;
      }
      i.tempo += segundos;
      if (i.tempo < i.dura) i.desenhar(i.tempo / i.dura, i.tempo);
    }
    this.instantes = this.instantes.filter((i) => i.espera > 0 || i.tempo < i.dura);
    this.graos.desenhar(this.noAr, segundos);
  }

  acabar(): void {
    this.noChao.enviar();
    this.noAr.enviar();
  }

  /** A câmera segue quem joga, com os trancos por cima. */
  mover(x: number, y: number, segundos: number): void {
    const quanto = 1 - Math.exp(-10 * segundos);
    this.foco.x += (x - this.foco.x) * quanto;
    this.foco.y += (y - this.foco.y) * quanto;
    let [dx, dy] = [(Math.random() - 0.5) * this.tremor * 2, (Math.random() - 0.5) * this.tremor * 2];
    this.tremor = this.tremor < 0.3 ? 0 : this.tremor * Math.exp(-11 * segundos);
    for (const c of this.chutes) {
      c.tempo += segundos;
      const vale = Math.exp(-9 * c.tempo) * Math.cos(c.tempo * 24);
      dx += c.x * vale;
      dy += c.y * vale;
    }
    this.chutes = this.chutes.filter((c) => c.tempo < 0.6);
    this.tela.irPara(this.foco.x + dx, this.foco.y + dy);
  }

  /** Depois da cena pronta: o cenário que sobrou colorido também vira papel e tinta. */
  revelar(renderizador: WebGLRenderer): void {
    if (this.impacto.resta > 0) this.lente(renderizador, this.impacto.cor, this.impacto.invertido);
  }
}

/** Lê a tela pronta e a devolve em duas cores, mais a do golpe e a do perigo. */
function criarLente(): (renderizador: WebGLRenderer, cor: Tom, invertido: boolean) => void {
  const cena = new Scene();
  const camera = new OrthographicCamera();
  let textura: FramebufferTexture | undefined;
  const uniforms = { uTela: { value: undefined as FramebufferTexture | undefined }, uCor: { value: new Color() }, uInverte: { value: 0 } };
  const malha = new Mesh(folhaInteira(undefined, 0, '#ffffff').geometry, new ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms,
    vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uTela; uniform vec3 uCor; uniform float uInverte; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(uTela, vUv).rgb;
        vec3 tinta = vec3(0.078, 0.047, 0.110);
        vec3 papel = vec3(1.0, 0.980, 0.925);
        float claro = dot(c, vec3(0.3, 0.59, 0.11));
        // O perigo continua sendo perigo, e o golpe guarda a cor dele
        bool perigo = c.r > 0.62 && c.g < c.r * 0.66 && c.b < c.r * 0.6;
        bool dele = distance(c, uCor) < 0.16;
        bool ehPapel = claro > (uInverte > 0.5 ? 0.62 : 0.5);
        gl_FragColor = vec4(perigo ? vec3(1.0, 0.353, 0.212) : dele ? uCor : ehPapel ? papel : tinta, 1.0);
      }`,
  }));
  malha.frustumCulled = false;
  cena.add(malha);
  const tamanho = new Vector2();
  return (renderizador, cor, invertido) => {
    renderizador.getDrawingBufferSize(tamanho);
    if (!textura || textura.image.width !== tamanho.x || textura.image.height !== tamanho.y) {
      textura?.dispose();
      textura = new FramebufferTexture(tamanho.x, tamanho.y);
    }
    uniforms.uTela.value = textura;
    uniforms.uCor.value.setRGB((cor >> 16) / 255, ((cor >> 8) & 255) / 255, (cor & 255) / 255);
    uniforms.uInverte.value = Number(invertido);
    renderizador.copyFramebufferToTexture(textura);
    const limpa = renderizador.autoClear;
    renderizador.autoClear = false;
    renderizador.render(cena, camera);
    renderizador.autoClear = limpa;
  };
}

/** Os acertos de um passo, cada um com o poder de onde veio. */
export function separar(eventos: readonly Evento[]): { dos: EventoDePoder[]; fonteDe(x: number, z: number): Fonte } {
  const dos = eventos.flatMap((e) => (e.tipo === 'poder' ? [e.que] : []));
  return {
    dos,
    fonteDe(x, z) {
      for (const e of dos) {
        if (e.tipo === 'salto' && Math.hypot(e.paraX - x, e.paraZ - z) < 0.4) return 'fio';
        if (e.tipo === 'batida' && Math.hypot(e.x - x, e.z - z) < 0.6) return 'lua';
        if (e.tipo === 'bicada' && Math.hypot(e.x - x, e.z - z) < 0.6) return 'corvos';
        if (e.tipo === 'feixe' || e.tipo === 'rachou') return 'aurora';
      }
      return undefined;
    },
  };
}
export type { Tons };
