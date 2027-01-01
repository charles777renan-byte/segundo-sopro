import { AddEquation, BufferAttribute, CustomBlending, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending, OneFactor, ShaderMaterial, Vector2, Vector3, type IUniform } from 'three';
import { acaso, cor } from '../arte/cores.ts';
import { ORDEM_DO_AR } from './brilhos.ts';
import { LUZ, MAIOR_LUZ } from './sombreado.ts';

// Chuva, folhas, palha e vaga-lumes. A placa de vídeo faz tudo: cada grão tem quatro números sorteados, e o lugar
// dele sai do relógio. Eles moram no mundo, em um ladrilho que se repete: quando a câmera anda, a chuva fica.

const COMUM = /* glsl */ `
  attribute vec4 aSorte;
  uniform vec2 uCanto;     // canto da tela, em pixels de arte
  uniform vec2 uLadrilho;
  uniform float uRelogioDaLuz;
  uniform sampler2D uMapaDeLuz;
  uniform vec4 uLuzEm;
  uniform vec3 uTomClaro;
  varying vec2 vPixel;
  varying vec3 vLuz;
  varying vec4 vJeito;
  vec2 noLadrilho(vec2 p) { return uCanto + mod(p - uCanto, uLadrilho); }
  vec3 luzEm(vec2 pe) { return uTomClaro + texture2D(uMapaDeLuz, (pe - uLuzEm.xy) * uLuzEm.zw).rgb * ${MAIOR_LUZ}.0; }
  void mostrar(vec2 canto, vec2 tamanho, float camada) {
    vPixel = position.xy * tamanho;
    vec2 ponto = canto + vPixel;
    gl_Position = projectionMatrix * viewMatrix * vec4(ponto.x, -ponto.y, camada, 1.0);
  }
`;

const CHUVA = {
  vertices: /* glsl */ `
    ${COMUM}
    void main() {
      float volta = uRelogioDaLuz * (1.15 + aSorte.w * 0.3) + aSorte.z * 19.0;
      float ciclo = mod(floor(volta), 997.0);
      float t = fract(volta);
      vec2 pe = floor(noLadrilho(fract(aSorte.xy + ciclo * vec2(0.7548777, 0.5698403)) * uLadrilho));
      vLuz = luzEm(pe);
      if (t < 0.62) {
        float altura = (1.0 - t / 0.62) * 330.0;
        vJeito = vec4(0.0, aSorte.w, 0.0, 0.0);
        mostrar(pe + floor(vec2(-altura * 0.25, -altura)) - vec2(4.0, 16.0), vec2(5.0, 16.0), pe.y);
      } else {
        // O respingo: um ponto que vira anel e some
        vJeito = vec4(1.0, aSorte.w, floor((t - 0.62) / 0.38 * 4.0), 0.0);
        mostrar(pe - vec2(4.0, 3.0), vec2(9.0, 5.0), pe.y + 1.0);
      }
    }
  `,
  pixels: /* glsl */ `
    varying vec2 vPixel;
    varying vec3 vLuz;
    varying vec4 vJeito;
    void main() {
      vec2 p = floor(vPixel);
      float forca;
      if (vJeito.x < 0.5) {
        float comeco = vJeito.y > 0.5 ? 0.0 : 5.0;
        if (p.x != floor(p.y * 0.25) || p.y < comeco) discard;
        forca = p.y > 11.0 ? 0.55 : p.y > 6.0 ? 0.36 : 0.2;
      } else {
        vec2 c = abs(p - vec2(4.0, 2.0));
        bool dentro = vJeito.z < 0.5 ? c.x < 0.5 && c.y < 1.5
          : vJeito.z < 1.5 ? (c.x == 2.0 && c.y == 0.0) || (c.x == 1.0 && c.y == 1.0) || (c.x == 0.0 && c.y == 1.0 && p.y < 2.0)
          : vJeito.z < 2.5 ? (c.x == 3.0 && c.y == 0.0) || (c.x == 2.0 && c.y == 1.0)
          : c.x == 4.0 && c.y == 0.0;
        if (!dentro) discard;
        forca = 0.62 - vJeito.z * 0.13;
      }
      gl_FragColor = vec4(min(vec3(1.0), vec3(0.74, 0.84, 0.98) * (0.3 + vLuz * 0.72)), forca);
    }
  `,
};

/** Folhas, palha e poeira: descem devagar, com o vento. */
const SOLTAS = {
  vertices: /* glsl */ `
    ${COMUM}
    uniform float uVento;
    uniform float uForca;
    void main() {
      float anda = uRelogioDaLuz * (16.0 + 26.0 * aSorte.w) + uVento * 5200.0;
      vec2 pe = noLadrilho(aSorte.xy * uLadrilho + vec2(anda, anda * 0.16 + sin(uRelogioDaLuz * 0.7 + aSorte.z * 40.0) * 9.0));
      float desce = fract(aSorte.z * 7.0 + uRelogioDaLuz * (0.055 + 0.05 * aSorte.w));
      float altura = (1.0 - desce) * (40.0 + 75.0 * aSorte.z) + sin(uRelogioDaLuz * 2.1 + aSorte.w * 30.0) * 4.0;
      // Nasce e some aos poucos, em pontos
      float some = min(desce * 6.0, (1.0 - desce) * 5.0);
      vJeito = vec4(aSorte.w, floor(uRelogioDaLuz * (3.0 + 3.0 * aSorte.z) + aSorte.w * 9.0), some, aSorte.z);
      vLuz = luzEm(pe);
      mostrar(floor(pe + vec2(0.0, -max(0.0, altura))) - 2.0, vec2(5.0, 4.0), pe.y);
    }
  `,
  pixels: /* glsl */ `
    uniform vec3 uCores[3];
    uniform float uForca;
    varying vec2 vPixel;
    varying vec3 vLuz;
    varying vec4 vJeito;
    void main() {
      vec2 p = floor(vPixel);
      if (vJeito.z < 0.25) discard;
      float pose = mod(vJeito.y, 4.0);
      // Quatro poses de uma coisinha que gira: deitada, de lado, em pé e de lado
      bool dentro = pose < 0.5 ? (p.y == 1.0 && p.x > 0.5 && p.x < 3.5) || (p.y == 2.0 && p.x > 1.5 && p.x < 4.5)
        : pose < 1.5 ? p.x + p.y > 2.5 && p.x + p.y < 4.5 && p.x > 0.5 && p.x < 3.5
        : pose < 2.5 ? p.x == 2.0 && p.y < 3.5
        : p.x - p.y > -0.5 && p.x - p.y < 1.5 && p.x > 0.5 && p.x < 3.5;
      if (!dentro) discard;
      vec3 tom = vJeito.x < 0.34 ? uCores[0] : vJeito.x < 0.67 ? uCores[1] : uCores[2];
      if (p.y > 1.5) tom *= 0.8;
      gl_FragColor = vec4(tom * min(vec3(1.25), vLuz), uForca * (vJeito.z < 0.6 ? 0.55 : 1.0));
    }
  `,
};

/** Vaga-lumes nos campos, e as fagulhas frias da fenda. */
const LUZINHAS = {
  vertices: /* glsl */ `
    ${COMUM}
    uniform float uSobe;
    void main() {
      float t = uRelogioDaLuz * (0.35 + 0.3 * aSorte.w);
      vec2 passeio = vec2(sin(t + aSorte.z * 50.0) * 26.0 + sin(t * 2.7 + aSorte.x * 20.0) * 9.0, cos(t * 0.8 + aSorte.w * 50.0) * 14.0);
      vec2 pe = noLadrilho(aSorte.xy * uLadrilho + passeio);
      float vida = fract(aSorte.z * 13.0 + uRelogioDaLuz * (0.07 + 0.06 * aSorte.w));
      float altura = mix(16.0 + 15.0 * sin(t * 1.9 + aSorte.y * 30.0) + 12.0 * aSorte.w, vida * 95.0, uSobe);
      // Acende e apaga devagar, cada um no seu tempo
      vJeito = vec4(smoothstep(0.0, 0.25, vida) * (1.0 - smoothstep(0.55, 0.9, vida)), aSorte.w, 0.0, 0.0);
      vLuz = vec3(1.0);
      mostrar(floor(pe + vec2(0.0, -altura)) - 6.0, vec2(13.0), pe.y + 2.0);
    }
  `,
  pixels: /* glsl */ `
    uniform vec3 uCores[3];
    uniform float uForca;
    varying vec2 vPixel;
    varying vec4 vJeito;
    void main() {
      vec2 c = abs(floor(vPixel) - 6.0);
      float longe = c.x + c.y;
      float forca = longe < 0.5 ? 1.0 : longe < 1.5 ? 0.5 : length(c) < 4.5 ? 0.13 : length(c) < 6.5 && mod(c.x + c.y, 2.0) < 0.5 ? 0.08 : 0.0;
      if (forca == 0.0) discard;
      vec3 tom = longe < 0.5 ? uCores[2] : vJeito.y < 0.5 ? uCores[0] : uCores[1];
      gl_FragColor = vec4(tom * forca * vJeito.x * uForca, 0.0);
    }
  `,
};

const RECEITAS = { chuva: CHUVA, soltas: SOLTAS, luzinhas: LUZINHAS };

export const CORES_DAS_SOLTAS = {
  folhas: ['#8d9a3f', '#c98a3c', '#a9583a'],
  palha: ['#f0d890', '#dcb45c', '#fff0c0'],
  petalas: ['#f0c8c8', '#fbeed2', '#c9d48a'],
  vagalumes: ['#d8f06a', '#ffe27a', '#fffde0'],
  cinzas: ['#8a5cc0', '#b98ae8', '#f0e0ff'],
} as const;

interface Nuvem {
  malha: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  /** Quantos grãos aparecem por 100 mil pixels de arte com a força cheia. */
  densidade: number;
}

const MAXIMO = { chuva: 1400, soltas: 120, luzinhas: 110 } as const;
/** A chuva que cai embaixo da tela ainda passa por dentro dela. */
const SOBRA = { x: 90, emCima: 8, embaixo: 230 };

export interface Particulas {
  grupo: Group;
  /** Muda o que voa neste lugar. */
  vestir(soltas: keyof typeof CORES_DAS_SOLTAS, luzinhas: keyof typeof CORES_DAS_SOLTAS, sobe: boolean): void;
  /** As forças vão de 0 a 1. */
  atualizar(quadro: { x: number; y: number; largura: number; altura: number }, chuva: number, soltas: number, luzinhas: number): void;
}

export function criarParticulas(uVento: IUniform<number>): Particulas {
  const grupo = new Group();
  const uCanto = { value: new Vector2() };
  const uLadrilho = { value: new Vector2(1, 1) };
  const nuvem = (qual: keyof typeof RECEITAS, densidade: number, soma: boolean): Nuvem => {
    const quantos = MAXIMO[qual];
    const forma = new InstancedBufferGeometry();
    forma.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
    forma.setIndex([0, 1, 2, 0, 2, 3]);
    const sorte = Float32Array.from({ length: quantos * 4 }, (_, i) => acaso(i >> 2, i & 3, 500 + densidade));
    forma.setAttribute('aSorte', new InstancedBufferAttribute(sorte, 4));
    forma.instanceCount = 0;
    const material = new ShaderMaterial({
      vertexShader: RECEITAS[qual].vertices, fragmentShader: RECEITAS[qual].pixels,
      uniforms: {
        uCanto, uLadrilho, uVento,
        uRelogioDaLuz: LUZ.uRelogioDaLuz, uMapaDeLuz: LUZ.uMapaDeLuz, uLuzEm: LUZ.uLuzEm, uTomClaro: LUZ.uTomClaro,
        uForca: { value: 1 }, uSobe: { value: 0 }, uCores: { value: [new Vector3(), new Vector3(), new Vector3()] },
      },
      transparent: true, depthWrite: false, side: DoubleSide,
      ...(soma ? { blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor } : { blending: NormalBlending }),
    });
    const malha = new Mesh(forma, material);
    malha.name = qual;
    malha.frustumCulled = false;
    malha.renderOrder = ORDEM_DO_AR;
    malha.visible = false;
    grupo.add(malha);
    return { malha, densidade };
  };
  const chuva = nuvem('chuva', 190, false);
  const soltas = nuvem('soltas', 8, false);
  const luzinhas = nuvem('luzinhas', 9, true);

  const pintar = ({ malha }: Nuvem, cores: readonly string[]) =>
    cores.forEach((c, i) => (malha.material.uniforms['uCores']!.value as Vector3[])[i]!.fromArray(cor(c).map((v) => v / 255)));
  const mostrar = ({ malha, densidade }: Nuvem, forca: number, area: number, maximo: number) => {
    malha.visible = forca > 0.02;
    malha.geometry.instanceCount = Math.min(maximo, Math.round((area / 1e5) * densidade * forca));
    malha.material.uniforms['uForca']!.value = Math.min(1, forca * 2);
  };
  return {
    grupo,
    vestir(quais, luzes, sobe) {
      pintar(soltas, CORES_DAS_SOLTAS[quais]);
      pintar(luzinhas, CORES_DAS_SOLTAS[luzes]);
      luzinhas.malha.material.uniforms['uSobe']!.value = sobe ? 1 : 0;
    },
    atualizar({ x, y, largura, altura }, daChuva, dasSoltas, dasLuzinhas) {
      uCanto.value.set(x - SOBRA.x, y - SOBRA.emCima);
      // Medidas inteiras: o ladrilho só muda quando a janela muda
      uLadrilho.value.set(Math.ceil(largura) + 2 * SOBRA.x, Math.ceil(altura) + SOBRA.emCima + SOBRA.embaixo);
      const area = uLadrilho.value.x * uLadrilho.value.y;
      mostrar(chuva, daChuva, area, MAXIMO.chuva);
      mostrar(soltas, dasSoltas, area, MAXIMO.soltas);
      mostrar(luzinhas, dasLuzinhas, area, MAXIMO.luzinhas);
    },
  };
}
