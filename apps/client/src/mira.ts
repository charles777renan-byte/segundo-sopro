import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from 'three';
import { PIXELS_POR_METRO_X, PIXELS_POR_METRO_Y } from './projecao.ts';
import { CAMADA_DAS_MARCAS, uEscala } from './sprites.ts';

const RAIO = 1.05;

export interface Mira {
  malha: Mesh;
  /** Ponto do chão em pixels de arte e direção no chão, com tamanho 1. */
  atualizar(x: number, y: number, olharX: number, olharZ: number): void;
}

/** Arco no chão que mostra a direção exata da mira, já que o sprite só tem oito direções. */
export function criarMira(): Mira {
  const uDirecao = { value: new Vector2(0, 1) };
  const material = new ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vPixel;
      void main() {
        vPixel = vec2(position.x, -position.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec2 uDirecao;
      uniform vec3 uCor;
      varying vec2 vPixel;
      void main() {
        // Arredonda para o pixel de arte antes de voltar ao chão: o arco sai em pixels, como o resto
        vec2 pixel = (floor(vPixel) + 0.5) / vec2(${PIXELS_POR_METRO_X}.0, ${PIXELS_POR_METRO_Y}.0);
        vec2 chao = vec2(pixel.y + pixel.x, pixel.y - pixel.x) / 2.0;
        float distancia = length(chao);
        if (abs(distancia - ${RAIO}) > 0.075 || dot(chao / distancia, uDirecao) < 0.88) discard;
        gl_FragColor = vec4(uCor, 1.0);
      }
    `,
    uniforms: { uDirecao, uCor: { value: new Color().setStyle('#b9f4e4', '') } },
  });
  const malha = new Mesh(new PlaneGeometry(RAIO * 4 * PIXELS_POR_METRO_X, RAIO * 4 * PIXELS_POR_METRO_Y), material);
  malha.frustumCulled = false;
  malha.position.z = CAMADA_DAS_MARCAS;

  return {
    malha,
    atualizar(x, y, olharX, olharZ) {
      const encaixar = (valor: number) => Math.round(valor * uEscala.value) / uEscala.value;
      malha.position.x = encaixar(x);
      malha.position.y = -encaixar(y);
      uDirecao.value.set(olharX, olharZ);
    },
  };
}
