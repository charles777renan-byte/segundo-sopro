import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, Mesh, NearestFilter, RedFormat, RepeatWrapping, ShaderMaterial, Vector2, Vector4 } from 'three';
import { TERRENOS, type Terreno } from '@segundo-sopro/mapas';
import type { FolhaAnimada } from '../arte/carregar.ts';
import { acaso } from '../arte/cores.ts';
import { LUZ, RECEBE_LUZ } from '../luz/sombreado.ts';
import { PIXELS_POR_METRO_X, PIXELS_POR_METRO_Y } from '../projecao.ts';
import { CAMADA_DO_CHAO, texturasDe } from '../sprites.ts';

/** Quem está mais alto cresce por cima do vizinho e faz uma sombra fina nele. Zero não tem beirada torta. */
const ALTURA: Record<Terreno, number> = {
  vazio: 0, agua: 1, lama: 2, terra: 3, palha: 4, pedra: 5, calcada: 6, praca: 7, tabua: 8, salaoFundo: 9, salao: 10, mata: 11, grama: 12, trigal: 13,
};
/** Obra de gente tem borda quase reta; chão de verdade, não. */
const RETOS: ReadonlySet<Terreno> = new Set(['vazio', 'tabua', 'salao', 'salaoFundo', 'pedra']);
/** Onde a chuva para em poças. */
const POCAS: Readonly<Partial<Record<Terreno, number>>> = { calcada: 1, praca: 1, terra: 1, lama: 1, pedra: 0.8, palha: 0.4, grama: 0.35, mata: 0.5 };
const LADO_DO_RUIDO = 128;

const VERTICES = /* glsl */ `
  varying vec2 vPixel;
  void main() {
    vPixel = position.xy;
    gl_Position = projectionMatrix * viewMatrix * vec4(position.x, -position.y, ${CAMADA_DO_CHAO}.0, 1.0);
  }
`;

const PIXELS = /* glsl */ `
  precision highp float;
  uniform sampler2D uMapa;
  uniform sampler2D uSombra;
  uniform sampler2D uRuido;
  uniform sampler2D uFolha;
  uniform sampler2D uPaleta;
  uniform vec2 uTamanho;
  uniform vec4 uSombraEm;
  uniform float uFora;
  uniform float uTempo;
  uniform vec2 uQuadro;
  uniform float uColunas;
  uniform float uAltura[${TERRENOS.length}];
  uniform float uReto[${TERRENOS.length}];
  uniform float uPoca[${TERRENOS.length}];
  uniform float uSol;
  uniform float uMolhado;
  uniform vec3 uCeu;
  varying vec2 vPixel;
  ${RECEBE_LUZ}

  vec2 noChao(vec2 pixel) {
    vec2 p = pixel / vec2(${PIXELS_POR_METRO_X}.0, ${PIXELS_POR_METRO_Y}.0);
    return vec2(p.y + p.x, p.y - p.x) / 2.0;
  }
  float cru(vec2 chao) {
    vec2 casa = floor(chao + uTamanho / 2.0);
    if (casa.x < 0.0 || casa.y < 0.0 || casa.x >= uTamanho.x || casa.y >= uTamanho.y) return uFora;
    return floor(texelFetch(uMapa, ivec2(casa), 0).r * 255.0 + 0.5);
  }
  /** O terreno de um pixel, com a divisa torta entre dois vizinhos. */
  float terrenoEm(vec2 chao) {
    float reto = cru(chao);
    if (uReto[int(reto)] > 0.5) return reto;
    vec2 torto = texture2D(uRuido, chao / 23.0).rg - 0.5;
    vec2 miudo = texture2D(uRuido, chao / 7.0).rg - 0.5;
    float outro = cru(chao + torto * 1.5 + miudo * 0.35);
    return uReto[int(outro)] > 0.5 ? reto : outro;
  }

  void main() {
    vec2 pixel = floor(vPixel) + 0.5;
    vec2 chao = noChao(pixel);
    float terreno = terrenoEm(chao);
    vec2 onde = pixel;
    if (terreno == ${TERRENOS.indexOf('agua')}.0) onde.x += floor(uTempo * 5.0);
    vec2 dentro = floor(mod(onde, uQuadro));
    vec2 celula = vec2(mod(terreno, uColunas), floor(terreno / uColunas));
    float numero = floor(texelFetch(uFolha, ivec2(celula * uQuadro + dentro), 0).r * 255.0 + 0.5);
    vec3 cor = texelFetch(uPaleta, ivec2(int(numero), 0), 0).rgb;

    // Manchas largas e fracas: sem elas, o desenho repetido apareceria de longe
    float mancha = texture2D(uRuido, chao / 90.0).r + texture2D(uRuido, chao / 41.0).g;
    cor *= mancha > 1.12 ? 1.05 : mancha < 0.88 ? 0.95 : 1.0;

    float altura = uAltura[int(terreno)];
    float acima = uAltura[int(terrenoEm(noChao(pixel - vec2(1.0, 3.0))))];
    float abaixo = uAltura[int(terrenoEm(noChao(pixel + vec2(0.0, 1.0))))];
    if (acima > altura) cor *= 0.76;
    else if (abaixo < altura) cor *= 0.88;

    vec2 naSombra = (chao - uSombraEm.xy) / uSombraEm.zw;
    if (texture2D(uSombra, naSombra).r > 0.5) cor = cor * mix(vec3(1.0), vec3(0.66, 0.64, 0.76), uSol);

    float agua = 0.0;
    float beira = 0.0;
    if (uMolhado > 0.01) {
      float fundo = texture2D(uRuidoDaLuz, chao / 17.0).b * 0.7 + texture2D(uRuidoDaLuz, chao / 5.3).r * 0.3;
      float cheia = fundo - (0.72 - 0.14 * uMolhado * uPoca[int(terreno)]);
      agua = uPoca[int(terreno)] > 0.0 && cheia > 0.0 ? uMolhado : 0.0;
      beira = agua > 0.0 && cheia < 0.012 ? 1.0 : 0.0;
      cor *= mix(vec3(1.0), vec3(0.8, 0.82, 0.88), uMolhado);
    }
    vec3 lampada;
    vec3 pronta = iluminar(cor, 0.0, pixel, 0.0, pixel, 0.0, lampada);
    if (uMolhado > 0.01) {
      // A pedra molhada brilha nas quinas claras, e a poça devolve o céu e o lampião
      float quina = smoothstep(0.42, 0.62, dot(cor, vec3(0.3, 0.55, 0.15)));
      pronta += (lampada * 0.2 + uCeu * 0.05) * quina * uMolhado;
      vec3 espelho = uCeu * 0.8 + lampada * 0.5;
      pronta = mix(pronta, mix(pronta * 0.8, espelho, beira > 0.5 ? 0.7 : 0.42), agua);
    }
    gl_FragColor = vec4(pronta, 1.0);
  }
`;

export interface Sombras {
  /** Canto de menor x e z, em metros. */
  x: number;
  z: number;
  colunas: number;
  linhas: number;
  porMetro: number;
  casas: Uint8Array<ArrayBuffer>;
}

/** O chão inteiro em um desenho só: a placa de vídeo escolhe o terreno de cada pixel. */
export function criarChao(
  mapa: { largura: number; fundo: number; fora: Terreno; casas: Uint8Array<ArrayBuffer> },
  sombras: Sombras,
  folha: FolhaAnimada,
): { malha: Mesh; atualizar(segundos: number): void; descartar(): void } {
  const { largura, fundo, fora, casas } = mapa;
  const textura = (dados: Uint8Array<ArrayBuffer>, l: number, a: number, macia = false) => {
    const nova = new DataTexture(dados, l, a, RedFormat);
    nova.minFilter = nova.magFilter = macia ? LinearFilter : NearestFilter;
    nova.unpackAlignment = 1;
    nova.needsUpdate = true;
    return nova;
  };
  const doMapa = textura(casas, largura, fundo);
  const daSombra = textura(sombras.casas, sombras.colunas, sombras.linhas, true);
  const ruido = criarRuido();
  // A câmera mostra bem para fora do mapa quando alguém está no canto dele
  const [l, a] = [(largura + fundo) * 12 + 2200, (largura + fundo) * 6 + 1200];
  const forma = new BufferGeometry();
  forma.setAttribute('position', new BufferAttribute(new Float32Array([-l, -a, 0, l, -a, 0, l, a, 0, -l, a, 0]), 3));
  forma.setIndex([0, 2, 1, 0, 3, 2]);
  const { folha: uFolha, paleta: uPaleta } = texturasDe(folha);
  const material = new ShaderMaterial({
    vertexShader: VERTICES,
    fragmentShader: PIXELS,
    uniforms: {
      uMapa: { value: doMapa },
      uSombra: { value: daSombra },
      uRuido: { value: ruido },
      uFolha: { value: uFolha },
      uPaleta: { value: uPaleta },
      uTamanho: { value: new Vector2(largura, fundo) },
      uSombraEm: { value: new Vector4(sombras.x, sombras.z, sombras.colunas / sombras.porMetro, sombras.linhas / sombras.porMetro) },
      uFora: { value: TERRENOS.indexOf(fora) },
      uTempo: { value: 0 },
      uQuadro: { value: new Vector2(folha.larguraDoQuadro, folha.alturaDoQuadro) },
      uColunas: { value: folha.colunas },
      uAltura: { value: TERRENOS.map((t) => ALTURA[t]) },
      uPoca: { value: TERRENOS.map((t) => POCAS[t] ?? 0) },
      ...LUZ,
      uReto: { value: TERRENOS.map((t) => (RETOS.has(t) ? 1 : 0)) },
    },
  });
  const malha = new Mesh(forma, material);
  malha.frustumCulled = false;
  return {
    malha,
    atualizar: (segundos) => void (material.uniforms['uTempo']!.value += segundos),
    descartar() {
      for (const coisa of [doMapa, daSombra, ruido, forma, material]) coisa.dispose();
    },
  };
}

/** Dois ruídos suaves que se repetem sem emenda. */
function criarRuido(): DataTexture {
  const dados = new Uint8Array(LADO_DO_RUIDO * LADO_DO_RUIDO * 4);
  const suave = (t: number) => t * t * (3 - 2 * t);
  const camada = (x: number, y: number, casas: number, semente: number): number => {
    const [u, v] = [(x / LADO_DO_RUIDO) * casas, (y / LADO_DO_RUIDO) * casas];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const ponto = (a: number, b: number) => acaso(a % casas, b % casas, semente);
    const [tx, ty] = [suave(u - i), suave(v - j)];
    return (ponto(i, j) * (1 - tx) + ponto(i + 1, j) * tx) * (1 - ty) + (ponto(i, j + 1) * (1 - tx) + ponto(i + 1, j + 1) * tx) * ty;
  };
  for (let y = 0; y < LADO_DO_RUIDO; y++) {
    for (let x = 0; x < LADO_DO_RUIDO; x++) {
      const valores = [61, 62].map((s) => camada(x, y, 16, s) * 0.65 + camada(x, y, 32, s + 9) * 0.35);
      dados.set([valores[0]! * 255, valores[1]! * 255, 0, 255], (y * LADO_DO_RUIDO + x) * 4);
    }
  }
  const textura = new DataTexture(dados, LADO_DO_RUIDO, LADO_DO_RUIDO);
  textura.wrapS = textura.wrapT = RepeatWrapping;
  textura.minFilter = textura.magFilter = LinearFilter;
  textura.needsUpdate = true;
  return textura;
}
