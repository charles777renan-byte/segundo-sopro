import {
  BufferAttribute,
  Color,
  DynamicDrawUsage,
  GreaterDepth,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LessEqualDepth,
  Mesh,
  ShaderMaterial,
} from 'three';
import { FICHAS, RAIO_DO_IMPACTO, type Mundo } from '@segundo-sopro/sim';
import { paraTela, PIXELS_POR_METRO_X, PIXELS_POR_METRO_Y } from './projecao.ts';
import { CAMADA_DAS_MARCAS, uEscala } from './sprites.ts';

const CAPACIDADE = 64;
const COMPRIMENTO_DA_LINHA = 10;
const MEIA_LARGURA_DA_LINHA = 0.3;
const CIRCULO = 0;
const LINHA = 1;

const VERTICES = /* glsl */ `
  attribute vec4 aArea;   // centro (pixels de arte) e metade do tamanho
  attribute vec4 aForma;  // tipo, raio ou comprimento, meia largura, progresso de 0 a 1
  attribute vec2 aDirecao;
  uniform float uEscala;
  varying vec2 vPixel;
  varying vec4 vForma;
  varying vec2 vDirecao;
  void main() {
    vPixel = position.xy * aArea.zw;
    vForma = aForma;
    vDirecao = aDirecao;
    vec2 centro = floor(aArea.xy * uEscala + 0.5) / uEscala;
    vec2 ponto = centro + vPixel;
    gl_Position = projectionMatrix * viewMatrix * vec4(ponto.x, -ponto.y, ${CAMADA_DAS_MARCAS}.0, 1.0);
  }
`;

const PIXELS = /* glsl */ `
  uniform vec3 uCor;
  uniform float uForca;
  varying vec2 vPixel;
  varying vec4 vForma;
  varying vec2 vDirecao;
  void main() {
    // Arredonda para o pixel de arte antes de voltar ao chão: a marca sai em pixels, como o resto
    vec2 pixel = (floor(vPixel) + 0.5) / vec2(${PIXELS_POR_METRO_X}.0, ${PIXELS_POR_METRO_Y}.0);
    vec2 chao = vec2(pixel.y + pixel.x, pixel.y - pixel.x) / 2.0;
    float ateABorda;
    float cheio;
    if (vForma.x < 0.5) {
      float distancia = length(chao);
      ateABorda = vForma.y - distancia;
      cheio = distancia / vForma.y;
    } else {
      float aoLongo = dot(chao, vDirecao) + vForma.y / 2.0;
      float aoLado = abs(chao.x * vDirecao.y - chao.y * vDirecao.x);
      ateABorda = min(vForma.z - aoLado, min(aoLongo, vForma.y - aoLongo));
      cheio = aoLongo / vForma.y;
    }
    if (ateABorda < 0.0) discard;
    float opacidade = ateABorda < 0.09 ? 0.95 : cheio < vForma.w ? 0.55 : 0.2;
    gl_FragColor = vec4(uCor, opacidade * uForca);
  }
`;

export interface Avisos {
  grupo: Group;
  atualizar(mundo: Mundo): void;
}

/** Marcas no chão de todo ataque forte. Enchem até o momento do golpe. */
export function criarAvisos(): Avisos {
  const forma = new InstancedBufferGeometry();
  forma.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  forma.setIndex([0, 2, 1, 0, 3, 2]);
  const criar = (nome: string, tamanho: number) => {
    const atributo = new InstancedBufferAttribute(new Float32Array(CAPACIDADE * tamanho), tamanho);
    forma.setAttribute(nome, atributo.setUsage(DynamicDrawUsage));
    return atributo;
  };
  const areas = criar('aArea', 4);
  const formas = criar('aForma', 4);
  const direcoes = criar('aDirecao', 2);

  // O segundo desenho aparece fraco por cima do bando: a marca nunca fica escondida por ele
  const grupo = new Group();
  for (const [profundidade, forca, ordem] of [
    [LessEqualDepth, 1, 0],
    [GreaterDepth, 0.4, 9],
  ] as const) {
    const malha = new Mesh(
      forma,
      new ShaderMaterial({
        vertexShader: VERTICES,
        fragmentShader: PIXELS,
        transparent: true,
        depthWrite: false,
        depthFunc: profundidade,
        uniforms: { uEscala, uCor: { value: new Color().setStyle('#ff5a36', '') }, uForca: { value: forca } },
      }),
    );
    malha.frustumCulled = false;
    malha.renderOrder = ordem;
    grupo.add(malha);
  }

  return {
    grupo,
    atualizar(mundo) {
      let i = 0;
      for (const inimigo of mundo.inimigos) {
        if (inimigo.estado !== 'preparando' || inimigo.tipo === 'rato' || i >= CAPACIDADE) continue;
        const progresso = Math.min(1, inimigo.tempo / FICHAS[inimigo.tipo].preparo);
        const { olharX, olharZ } = inimigo;
        if (inimigo.tipo === 'espantalho') {
          const { x, y } = paraTela(inimigo.alvoX, inimigo.alvoZ);
          const largura = Math.ceil(RAIO_DO_IMPACTO * Math.SQRT2 * PIXELS_POR_METRO_X) + 1;
          areas.setXYZW(i, x, y, largura, largura / 2);
          formas.setXYZW(i, CIRCULO, RAIO_DO_IMPACTO, 0, progresso);
        } else {
          const meio = COMPRIMENTO_DA_LINHA / 2 + inimigo.raio;
          const { x, y } = paraTela(inimigo.x + olharX * meio, inimigo.z + olharZ * meio);
          const largura = Math.ceil((COMPRIMENTO_DA_LINHA / 2 + 0.5) * Math.SQRT2 * PIXELS_POR_METRO_X);
          areas.setXYZW(i, x, y, largura, largura / 2);
          formas.setXYZW(i, LINHA, COMPRIMENTO_DA_LINHA, MEIA_LARGURA_DA_LINHA, progresso);
        }
        direcoes.setXY(i, olharX, olharZ);
        i++;
      }
      forma.instanceCount = i;
      areas.needsUpdate = formas.needsUpdate = direcoes.needsUpdate = true;
    },
  };
}
