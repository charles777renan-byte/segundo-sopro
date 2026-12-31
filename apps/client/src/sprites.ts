import {
  DataTexture,
  GreaterDepth,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  BufferAttribute,
  Color,
  DynamicDrawUsage,
  Mesh,
  ShaderMaterial,
  Texture,
  Vector2,
  type IUniform,
} from 'three';
import type { Folha } from './arte/assador.ts';

/** Camadas de profundidade. Entre elas, quem está mais para baixo na tela cobre quem está atrás. */
export const CAMADA_DO_CHAO = -8000;
export const CAMADA_DAS_MARCAS = -7000;
export const CAMADA_DAS_SOMBRAS = -6000;
export const CAMADA_DOS_NUMEROS = 6000;

/** Quantos pixels da tela valem um pixel de arte. Um valor só, dividido por todos os materiais. */
export const uEscala: IUniform<number> = { value: 3 };

const VERTICES = /* glsl */ `
  attribute vec3 aLugar;
  attribute float aQuadro;
  attribute float aClarao;
  uniform vec2 uTamanho;
  uniform vec2 uAncora;
  uniform vec2 uGrade;
  uniform float uEscala;
  varying vec2 vUv;
  varying float vClarao;

  void main() {
    vClarao = aClarao;
    // Prende o sprite aos pixels da tela, para a arte nunca sair torta ou borrada
    vec2 lugar = floor(aLugar.xy * uEscala + 0.5) / uEscala;
    vec2 ponto = lugar - uAncora + position.xy * uTamanho;
    vec2 celula = vec2(mod(aQuadro, uGrade.x), floor(aQuadro / uGrade.x));
    vUv = (celula + position.xy) / uGrade;
    gl_Position = projectionMatrix * viewMatrix * vec4(ponto.x, -ponto.y, aLugar.z, 1.0);
  }
`;

const PIXELS = /* glsl */ `
  uniform sampler2D uFolha;
  varying vec2 vUv;
  varying float vClarao;
  void main() {
    vec4 cor = texture2D(uFolha, vUv);
    if (cor.a < 0.1) discard;
    gl_FragColor = vec4(mix(cor.rgb, vec3(1.0), vClarao), cor.a);
  }
`;

/** Só o contorno do sprite em uma cor. Aqui o clarão vale como opacidade. */
const PIXELS_DO_VULTO = /* glsl */ `
  uniform sampler2D uFolha;
  uniform vec3 uCor;
  varying vec2 vUv;
  varying float vClarao;
  void main() {
    if (texture2D(uFolha, vUv).a < 0.1) discard;
    gl_FragColor = vec4(uCor, vClarao);
  }
`;

const PIXELS_DA_SILHUETA = /* glsl */ `
  uniform sampler2D uFolha;
  uniform vec3 uCor;
  varying vec2 vUv;
  void main() {
    vec4 cor = texture2D(uFolha, vUv);
    if (cor.a < 0.1) discard;
    gl_FragColor = vec4(mix(cor.rgb, uCor, 0.3), 0.82);
  }
`;

interface Opcoes {
  transparente?: boolean;
  /** Aproveita a imagem de outro lote, em vez de enviar outra cópia para a placa de vídeo. */
  textura?: Texture;
  vulto?: string;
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
  private readonly folha: Folha;
  private quantos = 0;

  constructor(folha: Folha, capacidade: number, { transparente = false, textura, vulto }: Opcoes = {}) {
    this.folha = folha;
    const forma = new InstancedBufferGeometry();
    forma.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
    forma.setIndex([0, 2, 1, 0, 3, 2]);
    this.lugares = new InstancedBufferAttribute(new Float32Array(capacidade * 3), 3).setUsage(DynamicDrawUsage);
    this.quadros = new InstancedBufferAttribute(new Float32Array(capacidade), 1).setUsage(DynamicDrawUsage);
    this.claroes = new InstancedBufferAttribute(new Float32Array(capacidade), 1).setUsage(DynamicDrawUsage);
    forma.setAttribute('aClarao', this.claroes);
    forma.setAttribute('aLugar', this.lugares);
    forma.setAttribute('aQuadro', this.quadros);
    forma.instanceCount = 0;

    if (!textura) {
      textura = new DataTexture(folha.pixels, folha.largura, folha.altura);
      textura.needsUpdate = true;
    }
    const material = new ShaderMaterial({
      vertexShader: VERTICES,
      fragmentShader: vulto ? PIXELS_DO_VULTO : PIXELS,
      transparent: transparente,
      depthWrite: !transparente,
      uniforms: {
        uFolha: { value: textura },
        uTamanho: { value: new Vector2(folha.larguraDoQuadro, folha.alturaDoQuadro) },
        uAncora: { value: new Vector2(folha.ancoraX, folha.ancoraY) },
        uGrade: { value: new Vector2(folha.colunas, folha.linhas) },
        uEscala,
        uCor: { value: new Color().setStyle(vulto ?? '#ffffff', '') },
      },
    });
    this.malha = new Mesh(forma, material);
    this.malha.frustumCulled = false;
  }

  limpar(): void {
    this.quantos = 0;
  }

  /**
   * x e y são o ponto do chão, em pixels de arte. Sem camada, vale a posição na tela.
   * O clarão, de 0 a 1, deixa o sprite branco: é o sinal de que ele levou um golpe.
   */
  por(x: number, y: number, quadro: number, camada = y, clarao = 0): void {
    if (this.quantos >= this.quadros.count) return;
    this.lugares.setXYZ(this.quantos, x, y, camada);
    this.quadros.setX(this.quantos, quadro);
    this.claroes.setX(this.quantos, clarao);
    this.quantos++;
  }

  enviar(): void {
    this.malha.geometry.instanceCount = this.quantos;
    this.lugares.needsUpdate = true;
    this.quadros.needsUpdate = true;
    this.claroes.needsUpdate = true;
  }

  /** Outro lote com os mesmos sprites, em uma cor só e transparentes: o rastro de quem corre. */
  criarVultos(cor: string, capacidade: number): LoteDeSprites {
    const textura = this.malha.material.uniforms['uFolha']!.value as Texture;
    return new LoteDeSprites(this.folha, capacidade, { transparente: true, textura, vulto: cor });
  }

  /** Mostra o sprite, tingido, onde algo o cobre: ninguém some atrás de um muro ou no meio do bando. */
  criarSilhueta(cor: string): Mesh {
    const { uniforms } = this.malha.material;
    const material = new ShaderMaterial({
      vertexShader: VERTICES,
      fragmentShader: PIXELS_DA_SILHUETA,
      transparent: true,
      depthWrite: false,
      depthFunc: GreaterDepth,
      uniforms: { ...uniforms, uCor: { value: new Color().setStyle(cor, '') } },
    });
    const silhueta = new Mesh(this.malha.geometry, material);
    silhueta.frustumCulled = false;
    silhueta.renderOrder = 10;
    return silhueta;
  }
}
