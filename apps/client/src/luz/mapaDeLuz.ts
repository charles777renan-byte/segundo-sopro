import {
  AddEquation,
  BufferAttribute,
  CustomBlending,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  NoBlending,
  OneFactor,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  WebGLRenderTarget,
  ZeroFactor,
  type IUniform,
  type WebGLRenderer,
} from 'three';
import { PIXELS_POR_METRO_X, PIXELS_POR_METRO_Y } from '../projecao.ts';
import type { Fonte } from './fontes.ts';
import type { Tom } from './hora.ts';
import { CASA_DO_MAPA, LUZ, MAIOR_LUZ } from './sombreado.ts';

/** Luzes que nascem e somem: magias, explosões e quem joga. */
const MAXIMO_DE_CLAROES = 160;
/** Pixels de arte para fora da tela. Embaixo cabe o pé de um prédio de que só se vê o telhado. */
const SOBRA = 20;
const SOBRA_EMBAIXO = 320;

const quadrado = () => {
  const forma = new InstancedBufferGeometry();
  forma.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  forma.setIndex([0, 1, 2, 0, 2, 3]);
  return forma;
};

/** O tremor de uma chama, em passos: pixel art não respira macio. */
export const TREMOR = /* glsl */ `
  uniform float uTremor;
  float tremor(float quanto, float vez) {
    float passo = floor(uRelogioDaLuz * 9.0 + vez * 37.0);
    float a = fract(sin(mod(passo, 719.0) * 12.9898 + vez * 78.233) * 43758.5453);
    return 1.0 - quanto * uTremor * 0.16 * a;
  }
  /** Os lampiões não acendem todos juntos. */
  float acendeu(float aceso, float deDia, float vez) {
    return max(deDia, smoothstep(vez * 0.6, vez * 0.6 + 0.4, aceso));
  }
`;

const VERTICES = /* glsl */ `
  attribute vec3 aPe;    // centro em pixels de arte, e raio em metros
  attribute vec4 aCor;   // cor já com a força, e quanto ela vale de dia
  attribute vec4 aJeito; // para onde a parede olha, tremor e vez de acender
  uniform vec4 uLuzEm;
  uniform float uAceso;
  uniform float uRelogioDaLuz;
  ${TREMOR}
  varying vec2 vMetros;
  varying vec3 vCor;
  varying vec2 vPara;
  void main() {
    vec2 tela = position.xy * aPe.z * vec2(${PIXELS_POR_METRO_X}.0, ${PIXELS_POR_METRO_Y}.0) * 1.41422;
    vec2 p = tela / vec2(${PIXELS_POR_METRO_X}.0, ${PIXELS_POR_METRO_Y}.0);
    vMetros = vec2(p.y + p.x, p.y - p.x) * 0.5 / aPe.z;
    vPara = aJeito.xy * aPe.z;
    vCor = aCor.rgb * acendeu(uAceso, aCor.a, aJeito.w) * tremor(aJeito.z, aJeito.w) / ${MAIOR_LUZ}.0;
    gl_Position = vec4((aPe.xy + tela - uLuzEm.xy) * uLuzEm.zw * 2.0 - 1.0, 0.0, 1.0);
  }
`;
const PIXELS = /* glsl */ `
  varying vec2 vMetros;
  varying vec3 vCor;
  varying vec2 vPara;
  void main() {
    float d = dot(vMetros, vMetros);
    if (d > 1.0) discard;
    float queda = (1.0 - d) * (1.0 - d);
    // A luz de uma parede não atravessa para dentro da casa
    float frente = smoothstep(-1.35, -1.0, dot(vMetros, vPara));
    gl_FragColor = vec4(vCor * queda * frente, 0.0);
  }
`;

/** Um lote de luzes. As paradas vão uma vez para a placa de vídeo; as outras, a cada quadro. */
class LoteDeLuzes {
  readonly malha: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly pes: InstancedBufferAttribute;
  private readonly cores: InstancedBufferAttribute;
  private readonly jeitos: InstancedBufferAttribute;
  private readonly capacidade: number;
  quantas = 0;

  constructor(capacidade: number, material: ShaderMaterial, vivo: boolean) {
    this.capacidade = capacidade;
    const forma = quadrado();
    const criar = (nome: string, tamanho: number) => {
      const atributo = new InstancedBufferAttribute(new Float32Array(Math.max(1, capacidade) * tamanho), tamanho);
      if (vivo) atributo.setUsage(DynamicDrawUsage);
      forma.setAttribute(nome, atributo);
      return atributo;
    };
    this.pes = criar('aPe', 3);
    this.cores = criar('aCor', 4);
    this.jeitos = criar('aJeito', 4);
    forma.instanceCount = 0;
    this.malha = new Mesh(forma, material);
    this.malha.frustumCulled = false;
  }

  por(x: number, z: number, raio: number, cor: Readonly<Tom>, forca: number, deDia: number, paraX = 0, paraZ = 0, tremor = 0, vez = 0): void {
    if (this.quantas >= this.capacidade) return;
    const i = this.quantas++;
    this.pes.setXYZ(i, (x - z) * PIXELS_POR_METRO_X, (x + z) * PIXELS_POR_METRO_Y, raio);
    this.cores.setXYZW(i, cor[0] * forca, cor[1] * forca, cor[2] * forca, deDia);
    this.jeitos.setXYZW(i, paraX, paraZ, tremor, vez);
  }

  enviar(): void {
    this.malha.geometry.instanceCount = this.quantas;
    this.malha.visible = this.quantas > 0;
    this.pes.needsUpdate = this.cores.needsUpdate = this.jeitos.needsUpdate = true;
  }
}

export interface MapaDeLuz {
  trocarFontes(fontes: readonly Fonte[]): void;
  /** Uma luz deste quadro. Vale a cor cheia a qualquer hora: quem chama decide a força. */
  clarao(x: number, z: number, raio: number, cor: Readonly<Tom>, forca: number): void;
  limparClaroes(): void;
  /** A parte do mundo que a tela mostra, em pixels de arte. */
  enquadrar(x: number, y: number, largura: number, altura: number): void;
  desenhar(renderizador: WebGLRenderer): void;
}

export function criarMapaDeLuz(uNuvens: IUniform<number>, uVento: IUniform<number>, uTremor: IUniform<number>): MapaDeLuz {
  const alvo = new WebGLRenderTarget(1, 1, { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  LUZ.uMapaDeLuz.value.dispose();
  LUZ.uMapaDeLuz.value = alvo.texture;
  const cena = new Scene();
  const camera = new OrthographicCamera();

  // O fundo: nenhuma luz, e as sombras das nuvens no alfa
  const ceu = new Mesh(quadrado(), new ShaderMaterial({
    vertexShader: /* glsl */ `
      uniform vec4 uLuzEm;
      varying vec2 vPixel;
      void main() {
        vPixel = (position.xy * 0.5 + 0.5) / uLuzEm.zw + uLuzEm.xy;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uRuidoDaLuz;
      uniform float uNuvens;
      uniform float uVento;
      varying vec2 vPixel;
      void main() {
        // No chão as nuvens são largas: uma leva uns vinte segundos para passar por quem joga
        vec2 p = vPixel / vec2(${PIXELS_POR_METRO_X}.0, ${PIXELS_POR_METRO_Y}.0);
        vec2 chao = vec2(p.y + p.x, p.y - p.x) * 0.5;
        vec2 onde = chao / 320.0 + vec2(-uVento, uVento * 0.22);
        float nuvem = texture2D(uRuidoDaLuz, onde).r * 0.8 + texture2D(uRuidoDaLuz, onde * 3.1).b * 0.2;
        float corte = 0.67 - uNuvens * 0.12;
        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0 - smoothstep(corte, corte + 0.022, nuvem) * min(1.0, uNuvens * 3.0));
      }
    `,
    uniforms: { uLuzEm: LUZ.uLuzEm, uRuidoDaLuz: LUZ.uRuidoDaLuz, uNuvens, uVento },
    blending: NoBlending, depthTest: false, depthWrite: false,
  }));
  ceu.frustumCulled = false;
  ceu.geometry.instanceCount = 1;
  ceu.renderOrder = -1;
  cena.add(ceu);

  const material = (sempre: boolean) => new ShaderMaterial({
    vertexShader: VERTICES, fragmentShader: PIXELS,
    uniforms: { uLuzEm: LUZ.uLuzEm, uAceso: sempre ? { value: 1 } : LUZ.uAceso, uRelogioDaLuz: LUZ.uRelogioDaLuz, uTremor },
    transparent: true, depthTest: false, depthWrite: false,
    // Soma a luz e deixa as nuvens como estão
    blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
  });
  const daCasa = material(false);
  const claroes = new LoteDeLuzes(MAXIMO_DE_CLAROES, material(true), true);
  cena.add(claroes.malha);
  let paradas: LoteDeLuzes | undefined;

  return {
    trocarFontes(fontes) {
      if (paradas) {
        cena.remove(paradas.malha);
        paradas.malha.geometry.dispose();
      }
      paradas = new LoteDeLuzes(fontes.length, daCasa, false);
      for (const f of fontes) paradas.por(f.x, f.z, f.raio, f.cor, f.forca, f.deDia, f.paraX, f.paraZ, f.tremor, f.vez);
      paradas.enviar();
      cena.add(paradas.malha);
    },
    clarao: (x, z, raio, cor, forca) => claroes.por(x, z, raio, cor, forca, 1),
    limparClaroes: () => void (claroes.quantas = 0),
    enquadrar(x, y, largura, altura) {
      // As casas ficam presas ao mundo: a luz não treme quando a câmera anda
      const [x0, y0] = [Math.floor((x - SOBRA) / CASA_DO_MAPA) * CASA_DO_MAPA, Math.floor((y - SOBRA) / CASA_DO_MAPA) * CASA_DO_MAPA];
      const [colunas, linhas] = [Math.ceil((largura + 2 * SOBRA) / CASA_DO_MAPA) + 1, Math.ceil((altura + SOBRA + SOBRA_EMBAIXO) / CASA_DO_MAPA) + 1];
      if (alvo.width !== colunas || alvo.height !== linhas) alvo.setSize(colunas, linhas);
      LUZ.uLuzEm.value.set(x0, y0, 1 / (colunas * CASA_DO_MAPA), 1 / (linhas * CASA_DO_MAPA));
    },
    desenhar(renderizador) {
      if (!LUZ.uLuzLigada.value) return;
      claroes.enviar();
      renderizador.setRenderTarget(alvo);
      renderizador.render(cena, camera);
      renderizador.setRenderTarget(null);
    },
  };
}
