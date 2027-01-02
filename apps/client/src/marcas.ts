import {
  AlwaysDepth,
  BufferAttribute,
  DynamicDrawUsage,
  GreaterDepth,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LessEqualDepth,
  Mesh,
  ShaderMaterial,
} from 'three';
import type { Cor } from './arte/cores.ts';
import { paraTela, PIXELS_POR_METRO_X, PIXELS_POR_METRO_Y } from './projecao.ts';
import { CAMADA_DAS_MARCAS, uEscala } from './sprites.ts';

const CAPACIDADE = 200;
/** Depois da tinta dos poderes, e antes das barras de vida e dos números. */
const ORDEM_DOS_AVISOS = 14.6;
const CIRCULO = 0;
const LINHA = 1;
const ANEL = 2;
const CERCO = 3;
const LEQUE = 4;
const MEIA_LARGURA_DA_LINHA = 0.3;

const VERTICES = /* glsl */ `
  attribute vec4 aArea;   // centro (pixels de arte) e metade do tamanho
  attribute vec4 aForma;  // tipo, raio ou comprimento, meia largura, progresso ou força de 0 a 1, ou o relógio
  attribute vec2 aDirecao;
  attribute vec4 aCor;    // e, no fim, quanto a marca aparece por cima do bando
  uniform float uEscala;
  varying vec2 vPixel;
  varying vec4 vForma;
  varying vec2 vDirecao;
  varying vec4 vCor;
  void main() {
    vPixel = position.xy * aArea.zw;
    vForma = aForma;
    vDirecao = aDirecao;
    vCor = aCor;
    vec2 centro = floor(aArea.xy * uEscala + 0.5) / uEscala;
    vec2 ponto = centro + vPixel;
    gl_Position = projectionMatrix * viewMatrix * vec4(ponto.x, -ponto.y, ${CAMADA_DAS_MARCAS}.0, 1.0);
  }
`;

const PIXELS = /* glsl */ `
  uniform float uPorCima;
  uniform float uSoPerigo; // zero desenha tudo; acima disso, só os avisos, com esta força
  varying vec2 vPixel;
  varying vec4 vForma;
  varying vec2 vDirecao;
  varying vec4 vCor;
  /** Borda viva, um fio escuro por dentro dela, e o fundo: o aviso aparece até em trigo ao pôr do sol. */
  vec4 aviso(float ateABorda, bool cheio) {
    if (ateABorda >= 0.09 && ateABorda < 0.14) return vec4(vCor.rgb * 0.18, 0.6);
    return vec4(vCor.rgb, ateABorda < 0.09 ? 0.95 : cheio ? 0.55 : 0.2);
  }
  void main() {
    if (uSoPerigo > 0.0 && (vCor.r < 0.9 || vCor.g > 0.5 || vCor.b > 0.4)) discard;
    float forca = uSoPerigo > 0.0 ? uSoPerigo : mix(1.0, vCor.a, uPorCima);
    // Arredonda para o pixel de arte antes de voltar ao chão: a marca sai em pixels, como o resto
    vec2 pixel = (floor(vPixel) + 0.5) / vec2(${PIXELS_POR_METRO_X}.0, ${PIXELS_POR_METRO_Y}.0);
    vec2 chao = vec2(pixel.y + pixel.x, pixel.y - pixel.x) / 2.0;
    if (vForma.x > 3.5) {
      float longe = length(chao);
      float aberto = acos(clamp(dot(chao, vDirecao) / max(longe, 0.001), -1.0, 1.0));
      float falta = min(vForma.y - longe, (vForma.z - aberto) * longe);
      if (falta < 0.0) discard;
      gl_FragColor = aviso(falta, longe / vForma.y < vForma.w);
      gl_FragColor.a *= forca;
      return;
    }
    if (vForma.x > 2.5) {
      // Área do jogador: riscos que giram e quase nenhum fundo, para não se confundir com um aviso
      float falta = vForma.y - length(chao);
      if (falta < 0.0) discard;
      float volta = atan(chao.y, chao.x) / 6.2831853;
      bool fora = falta < 0.1 && fract((volta + vForma.w * 0.03) * 14.0) < 0.68;
      bool dentro = falta > 0.24 && falta < 0.31 && fract((volta - vForma.w * 0.05) * 9.0) < 0.4;
      gl_FragColor = vec4(vCor.rgb, (fora ? 0.95 : dentro ? 0.8 : 0.13) * forca);
      return;
    }
    if (vForma.x > 1.5) {
      if (abs(length(chao) - vForma.y) > vForma.z) discard;
      gl_FragColor = vec4(vCor.rgb, vForma.w * forca);
      return;
    }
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
    gl_FragColor = aviso(ateABorda, cheio < vForma.w);
    gl_FragColor.a *= forca;
  }
`;

export interface Marcas {
  grupo: Group;
  limpar(): void;
  /** Área que enche do centro para a borda, conforme o progresso. */
  circulo(x: number, z: number, raio: number, progresso: number, cor: Cor, porCima: number): void;
  /** Faixa que sai de um ponto e enche ao longo da direção. */
  linha(x: number, z: number, dirX: number, dirZ: number, comprimento: number, progresso: number, cor: Cor, porCima: number, meiaLargura?: number): void;
  /** Fatia de círculo que enche de quem golpeia para fora. A abertura é o ângulo inteiro. */
  leque(x: number, z: number, raio: number, abertura: number, dirX: number, dirZ: number, progresso: number, cor: Cor, porCima: number): void;
  /** Área de uma habilidade do jogador, com a borda em riscos que giram com o relógio. */
  cerco(x: number, z: number, raio: number, relogio: number, cor: Cor, porCima: number): void;
  anel(x: number, z: number, raio: number, meiaLargura: number, forca: number, cor: Cor): void;
  /** De 0 a 1: quanto os avisos de perigo aparecem por cima de tudo. É para a tinta dos poderes nunca escondê-los. */
  avisosPorCima(forca: number): void;
  enviar(): void;
}

/** Tudo o que se desenha no chão: avisos de ataque, áreas de habilidades e ondas de choque. */
export function criarMarcas(): Marcas {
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
  const cores = criar('aCor', 4);
  let quantas = 0;

  // O segundo desenho aparece fraco por cima do bando: um aviso nunca fica escondido por ele
  const grupo = new Group();
  const avisos = { value: 0 };
  let doAviso!: Mesh;
  for (const [porCima, profundidade, ordem] of [
    [0, LessEqualDepth, 0],
    [1, GreaterDepth, 9],
    [0, AlwaysDepth, ORDEM_DOS_AVISOS],
  ] as const) {
    const soPerigo = profundidade === AlwaysDepth;
    const material = new ShaderMaterial({
      vertexShader: VERTICES,
      fragmentShader: PIXELS,
      transparent: true,
      depthWrite: false,
      depthFunc: profundidade,
      uniforms: { uEscala, uPorCima: { value: porCima }, uSoPerigo: soPerigo ? avisos : { value: 0 } },
    });
    const malha = new Mesh(forma, material);
    malha.frustumCulled = false;
    malha.renderOrder = ordem;
    if (soPerigo) doAviso = malha;
    grupo.add(malha);
  }

  /** O alcance é a distância do centro até o ponto mais longe da marca, em metros. */
  function por(x: number, z: number, alcance: number, [r, g, b]: Cor, porCima: number): number | undefined {
    if (quantas >= CAPACIDADE) return undefined;
    const tela = paraTela(x, z);
    const largura = Math.ceil(alcance * Math.SQRT2 * PIXELS_POR_METRO_X) + 1;
    areas.setXYZW(quantas, tela.x, tela.y, largura, largura / 2);
    cores.setXYZW(quantas, r / 255, g / 255, b / 255, porCima);
    return quantas++;
  }

  doAviso.visible = false;

  return {
    grupo,
    limpar: () => (quantas = 0),
    circulo(x, z, raio, progresso, cor, porCima) {
      const i = por(x, z, raio, cor, porCima);
      if (i !== undefined) formas.setXYZW(i, CIRCULO, raio, 0, progresso);
    },
    linha(x, z, dirX, dirZ, comprimento, progresso, cor, porCima, meiaLargura = MEIA_LARGURA_DA_LINHA) {
      const meio = comprimento / 2;
      const i = por(x + dirX * meio, z + dirZ * meio, meio + meiaLargura, cor, porCima);
      if (i === undefined) return;
      formas.setXYZW(i, LINHA, comprimento, meiaLargura, progresso);
      direcoes.setXY(i, dirX, dirZ);
    },
    leque(x, z, raio, abertura, dirX, dirZ, progresso, cor, porCima) {
      const i = por(x, z, raio, cor, porCima);
      if (i === undefined) return;
      formas.setXYZW(i, LEQUE, raio, abertura / 2, progresso);
      direcoes.setXY(i, dirX, dirZ);
    },
    anel(x, z, raio, meiaLargura, forca, cor) {
      const i = por(x, z, raio + meiaLargura, cor, forca * 0.35);
      if (i !== undefined) formas.setXYZW(i, ANEL, raio, meiaLargura, forca);
    },
    cerco(x, z, raio, relogio, cor, porCima) {
      const i = por(x, z, raio, cor, porCima);
      if (i !== undefined) formas.setXYZW(i, CERCO, raio, 0, relogio);
    },
    avisosPorCima(forca) {
      avisos.value = forca;
      doAviso.visible = forca > 0.02;
    },
    enviar() {
      forma.instanceCount = quantas;
      areas.needsUpdate = formas.needsUpdate = direcoes.needsUpdate = cores.needsUpdate = true;
    },
  };
}
