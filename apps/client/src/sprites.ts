import {
  DataTexture,
  GreaterDepth,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  BufferAttribute,
  Color,
  DynamicDrawUsage,
  Mesh,
  RedFormat,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  type IUniform,
} from 'three';
import type { Folha, FolhaComPaleta } from './arte/folha.ts';
import { emissaoDe } from './luz/emissao.ts';
import { LUZ, RECEBE_LUZ } from './luz/sombreado.ts';

/** Camadas de profundidade. Entre elas, quem está mais para baixo na tela cobre quem está atrás. */
export const CAMADA_DO_CHAO = -8000;
export const CAMADA_DAS_MARCAS = -7000;
export const CAMADA_DAS_SOMBRAS = -6000;
export const CAMADA_DOS_NUMEROS = 6000;
const ORDEM_DA_SILHUETA = 10;

/** Quantos pixels da tela valem um pixel de arte. Um valor só, dividido por todos os materiais. */
export const uEscala: IUniform<number> = { value: 3 };

/** Onde está quem joga: x e y do meio do corpo e a profundidade dele, em pixels de arte. */
export const uFuro: IUniform<Vector3> = { value: new Vector3(0, 0, 1e6) };

const VERTICES = /* glsl */ `
  attribute vec4 aLugar; // x, y, profundidade e quanto o pé da parede desce a cada pixel para a direita
  attribute float aQuadro;
  attribute float aClarao;
  attribute float aVariante;
  uniform vec2 uTamanho;
  uniform vec2 uAncora;
  uniform vec2 uGrade;
  uniform float uEscala;
  varying vec2 vUv;
  varying float vClarao;
  varying float vVariante;
  #ifdef ABRE
    varying vec3 vPonto;
    varying float vAltura;
  #endif
  #ifdef NO_MUNDO
    varying vec3 vPe;
    varying vec2 vCasa;
  #endif

  void main() {
    vClarao = aClarao;
    vVariante = aVariante;
    // Prende o sprite aos pixels da tela, para a arte nunca sair torta ou borrada
    vec2 lugar = floor(aLugar.xy * uEscala + 0.5) / uEscala;
    vec2 ponto = lugar - uAncora + position.xy * uTamanho;
    #ifdef ABRE
      vPonto = vec3(ponto, aLugar.z);
      vAltura = lugar.y - ponto.y;
    #endif
    #ifdef NO_MUNDO
      // A profundidade de um sprite em pé é o y do pé dele: é de lá que vem a luz
      float doMeio = ponto.x - lugar.x + uAncora.x - uTamanho.x * 0.5;
      vPe = vec3(ponto, aLugar.z + doMeio * aLugar.w);
      vCasa = position.xy * uTamanho;
    #endif
    vec2 celula = vec2(mod(aQuadro, uGrade.x), floor(aQuadro / uGrade.x));
    vUv = (celula + position.xy) / uGrade;
    gl_Position = projectionMatrix * viewMatrix * vec4(ponto.x, -ponto.y, aLugar.z, 1.0);
  }
`;

/** Na arte com paleta, a folha guarda o número da cor de cada pixel, e o zero é o vazio. */
const COR_DO_PIXEL = /* glsl */ `
  uniform sampler2D uFolha;
  varying vec2 vUv;
  varying float vVariante;
  #ifdef COM_PALETA
    uniform sampler2D uPaleta;
    uniform float uVariantes;
    vec4 corDoPixel() {
      float numero = floor(texture2D(uFolha, vUv).r * 255.0 + 0.5);
      if (numero < 0.5) return vec4(0.0);
      return texture2D(uPaleta, vec2((numero + 0.5) / 256.0, (vVariante + 0.5) / uVariantes));
    }
  #else
    vec4 corDoPixel() { return texture2D(uFolha, vUv); }
  #endif
`;

/** A cor do pixel debaixo da luz de agora. O alfa da paleta diz quanto a cor tem luz própria. */
const NA_LUZ = /* glsl */ `
  #ifdef NO_MUNDO
    uniform float uRealce;
    varying vec3 vPe;
    varying vec2 vCasa;
    ${RECEBE_LUZ}
    vec4 naLuz(vec4 cor) {
      #ifdef COM_PALETA
        float emite = (1.0 - cor.a) * 1.275;
        cor.a = 1.0;
      #else
        float emite = 0.0;
      #endif
      vec3 lampada;
      // Abaixo do chão não há ninguém em pé: é uma imagem deitada
      bool deitado = vPe.z < ${(CAMADA_DAS_SOMBRAS + 1).toFixed(1)};
      vec2 pe = deitado ? vPe.xy : vPe.xz;
      cor.rgb = iluminar(cor.rgb, emite, pe, deitado ? 0.0 : max(0.0, vPe.z - vPe.y), deitado ? vPe.xy : vCasa, uRealce, lampada);
      return cor;
    }
  #else
    vec4 naLuz(vec4 cor) {
      #ifdef COM_PALETA
        cor.a = 1.0;
      #endif
      return cor;
    }
  #endif
`;

const PIXELS = /* glsl */ `
  ${COR_DO_PIXEL}
  ${NA_LUZ}
  varying float vClarao;
  #ifdef ABRE
    uniform vec3 uFuro;
    varying vec3 vPonto;
    varying float vAltura;
    /**
     * Perto de quem joga, o que está na frente abre uma janela: poucos pixels no meio, mais na beirada.
     * O que é baixo não esconde ninguém, e fica inteiro.
     */
    bool aberto() {
      if (vPonto.z < uFuro.z + 3.0 || vAltura < 44.0) return false;
      float longe = length((vPonto.xy - uFuro.xy) * vec2(1.0, 1.15));
      if (longe > 84.0) return false;
      vec2 casa = mod(floor(vPonto.xy), 2.0);
      float ordem = casa.x + casa.y * 2.0;
      return longe < 66.0 ? ordem > 0.5 : longe < 75.0 ? ordem > 1.5 : ordem > 2.5;
    }
  #endif
  void main() {
    vec4 cor = corDoPixel();
    if (cor.a < 0.1) discard;
    #ifdef ABRE
      if (aberto()) discard;
    #endif
    cor = naLuz(cor);
    gl_FragColor = vec4(mix(cor.rgb, vec3(1.0), vClarao), cor.a);
  }
`;

/** Só o contorno do sprite em uma cor. Aqui o clarão vale como opacidade. */
const PIXELS_DO_VULTO = /* glsl */ `
  ${COR_DO_PIXEL}
  uniform vec3 uCor;
  varying float vClarao;
  void main() {
    if (corDoPixel().a < 0.1) discard;
    gl_FragColor = vec4(uCor, vClarao);
  }
`;

/** A mancha embaixo de quem anda: sem sol ela quase some. */
const PIXELS_DA_SOMBRA = /* glsl */ `
  ${COR_DO_PIXEL}
  uniform float uSol;
  uniform vec3 uTomEscuro;
  void main() {
    vec4 cor = corDoPixel();
    if (cor.a < 0.1) discard;
    gl_FragColor = vec4(cor.rgb * uTomEscuro, cor.a * (0.35 + 0.65 * uSol));
  }
`;

const PIXELS_DA_SILHUETA = /* glsl */ `
  ${COR_DO_PIXEL}
  ${NA_LUZ}
  uniform vec3 uCor;
  void main() {
    vec4 cor = corDoPixel();
    if (cor.a < 0.1) discard;
    gl_FragColor = vec4(mix(naLuz(cor).rgb, uCor, 0.3), 0.82);
  }
`;

interface Opcoes {
  transparente?: boolean;
  /** Desenha depois da silhueta de quem está escondido, para ela não tampar. O maior fica por cima. */
  porCima?: number;
  /** Aproveita as imagens de outro lote, em vez de enviar outra cópia para a placa de vídeo. */
  texturas?: Texturas;
  vulto?: string;
  /** Árvores e prédios: o que está na frente de quem joga abre uma janela em volta dele. */
  abre?: boolean;
  /**
   * Como ele recebe a hora do dia, os lampiões e a névoa. Sem dizer, vale o de sempre: pessoas e bichos
   * recebem com um realce, as plantas de coleta com um menor, e o que é desenhado por cima de tudo (números, barras, sinais) fica com a cor cheia.
   */
  luz?: 'personagem' | 'coleta' | 'cenario' | 'propria';
}

/** Quem se mexe aparece um pouco mais que o cenário: à noite, é o que não pode se perder. */
const REALCE = { personagem: 0.36, coleta: 0.3, cenario: 0 } as const;

export interface Texturas {
  folha: Texture;
  paleta?: Texture;
}

const enviadas = new WeakMap<Folha | FolhaComPaleta, Texturas>();

/** Cada folha vai para a placa de vídeo uma vez só, mesmo que vários lotes a usem. */
export function texturasDe(folha: Folha | FolhaComPaleta): Texturas {
  const prontas = enviadas.get(folha) ?? enviarTexturas(folha);
  enviadas.set(folha, prontas);
  return prontas;
}

function enviarTexturas(folha: Folha | FolhaComPaleta): Texturas {
  const prontas = ({ folha: f, paleta }: Texturas): Texturas => {
    f.needsUpdate = true;
    if (paleta) paleta.needsUpdate = true;
    return { folha: f, paleta };
  };
  if (!('paletas' in folha)) return prontas({ folha: new DataTexture(folha.pixels, folha.largura, folha.altura) });
  const cores = new Uint8Array(256 * folha.paletas.length * 4);
  folha.paletas.forEach((paleta, linha) => {
    const acende = emissaoDe(paleta);
    paleta.forEach((c, i) => cores.set([c >> 16, (c >> 8) & 255, c & 255, 255 - Math.round((acende[i]?.forca ?? 0) * 200)], (linha * 256 + i) * 4));
  });
  return prontas({
    folha: new DataTexture(folha.indices, folha.largura, folha.altura, RedFormat),
    paleta: new DataTexture(cores, 256, folha.paletas.length),
  });
}

/**
 * Muitos sprites da mesma folha em um único desenho da placa de vídeo.
 * A ordem na frente ou atrás sai da profundidade, então nada precisa ser ordenado aqui.
 */
export class LoteDeSprites {
  readonly malha: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly lugares: InstancedBufferAttribute;
  private readonly quadros: InstancedBufferAttribute;
  private readonly claroes: InstancedBufferAttribute;
  private readonly variantes: InstancedBufferAttribute;
  private readonly folha: Folha | FolhaComPaleta;
  private readonly texturas: Texturas;
  private quantos = 0;

  constructor(folha: Folha | FolhaComPaleta, capacidade: number, opcoes: Opcoes = {}) {
    const { porCima, transparente = porCima !== undefined, texturas = texturasDe(folha), vulto, abre } = opcoes;
    const { luz = porCima === undefined ? 'personagem' : 'propria' } = opcoes;
    const sombra = transparente && porCima === undefined && !vulto;
    const noMundo = luz !== 'propria' && !vulto && !sombra;
    this.folha = folha;
    this.texturas = texturas;
    const forma = new InstancedBufferGeometry();
    forma.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
    forma.setIndex([0, 2, 1, 0, 3, 2]);
    this.lugares = new InstancedBufferAttribute(new Float32Array(capacidade * 4), 4).setUsage(DynamicDrawUsage);
    this.quadros = new InstancedBufferAttribute(new Float32Array(capacidade), 1).setUsage(DynamicDrawUsage);
    this.claroes = new InstancedBufferAttribute(new Float32Array(capacidade), 1).setUsage(DynamicDrawUsage);
    this.variantes = new InstancedBufferAttribute(new Float32Array(capacidade), 1).setUsage(DynamicDrawUsage);
    forma.setAttribute('aClarao', this.claroes);
    forma.setAttribute('aVariante', this.variantes);
    forma.setAttribute('aLugar', this.lugares);
    forma.setAttribute('aQuadro', this.quadros);
    forma.instanceCount = 0;

    const material = new ShaderMaterial({
      vertexShader: VERTICES,
      fragmentShader: vulto ? PIXELS_DO_VULTO : sombra ? PIXELS_DA_SOMBRA : PIXELS,
      transparent: transparente,
      depthWrite: !transparente,
      defines: { ...(texturas.paleta && { COM_PALETA: '' }), ...(abre && { ABRE: '' }), ...(noMundo && { NO_MUNDO: '' }) },
      uniforms: {
        uFolha: { value: texturas.folha },
        uPaleta: { value: texturas.paleta ?? null },
        uVariantes: { value: 'paletas' in folha ? folha.paletas.length : 1 },
        uTamanho: { value: new Vector2(folha.larguraDoQuadro, folha.alturaDoQuadro) },
        uAncora: { value: new Vector2(folha.ancoraX, folha.ancoraY) },
        uGrade: { value: new Vector2(folha.colunas, folha.linhas) },
        uEscala,
        uFuro,
        ...LUZ,
        uRealce: { value: luz === 'propria' ? 0 : REALCE[luz] },
        uCor: { value: new Color().setStyle(vulto ?? '#ffffff', '') },
      },
    });
    this.malha = new Mesh(forma, material);
    if (porCima !== undefined) this.malha.renderOrder = ORDEM_DA_SILHUETA + porCima;
    this.malha.frustumCulled = false;
  }

  limpar(): void {
    this.quantos = 0;
  }

  /**
   * x e y são o ponto do chão, em pixels de arte. Sem camada, vale a posição na tela.
   * O clarão, de 0 a 1, deixa o sprite branco: é o sinal de que ele levou um golpe.
   * A variante escolhe a paleta, nas folhas que têm mais de uma.
   * A inclinação é de paredes: meio para as que andam no eixo x, menos meio para as do z. Só a luz usa.
   */
  por(x: number, y: number, quadro: number, camada = y, clarao = 0, variante = 0, inclina = 0): void {
    if (this.quantos >= this.quadros.count) return;
    this.lugares.setXYZW(this.quantos, x, y, camada, inclina);
    this.quadros.setX(this.quantos, quadro);
    this.claroes.setX(this.quantos, clarao);
    this.variantes.setX(this.quantos, variante);
    this.quantos++;
  }

  enviar(): void {
    this.malha.geometry.instanceCount = this.quantos;
    this.lugares.needsUpdate = true;
    this.quadros.needsUpdate = true;
    this.claroes.needsUpdate = true;
    this.variantes.needsUpdate = true;
  }

  /** A folha continua na placa de vídeo: outro lote pode estar usando. */
  descartar(): void {
    this.malha.geometry.dispose();
    this.malha.material.dispose();
  }

  /** Outro lote com os mesmos sprites, em uma cor só e transparentes: o rastro de quem corre. */
  criarVultos(cor: string, capacidade: number): LoteDeSprites {
    return new LoteDeSprites(this.folha, capacidade, { transparente: true, texturas: this.texturas, vulto: cor });
  }

  /** Mostra o sprite, tingido, onde algo o cobre: ninguém some atrás de um muro ou no meio do bando. */
  criarSilhueta(cor: string): Mesh {
    const { uniforms, defines } = this.malha.material;
    const material = new ShaderMaterial({
      defines,
      vertexShader: VERTICES,
      fragmentShader: PIXELS_DA_SILHUETA,
      transparent: true,
      depthWrite: false,
      depthFunc: GreaterDepth,
      uniforms: { ...uniforms, uCor: { value: new Color().setStyle(cor, '') } },
    });
    const silhueta = new Mesh(this.malha.geometry, material);
    silhueta.frustumCulled = false;
    silhueta.renderOrder = ORDEM_DA_SILHUETA;
    return silhueta;
  }
}
