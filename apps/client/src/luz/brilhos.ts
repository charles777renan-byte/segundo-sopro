import { AddEquation, BufferAttribute, CustomBlending, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, ShaderMaterial, type IUniform } from 'three';
import { paraTela } from '../projecao.ts';
import { uEscala } from '../sprites.ts';
import type { Fonte } from './fontes.ts';
import { TREMOR } from './mapaDeLuz.ts';
import { LUZ, PONTILHADO } from './sombreado.ts';

const VERTICES = /* glsl */ `
  attribute vec4 aOnde;  // o meio da chama em pixels de arte, a profundidade e o raio
  attribute vec3 aCor;
  attribute vec3 aJeito; // tremor, vez de acender e quanto vale de dia
  uniform float uEscala;
  uniform float uAceso;
  uniform float uRelogioDaLuz;
  uniform vec4 uNevoa;
  ${TREMOR}
  varying vec2 vPixel;
  varying float vRaio;
  varying vec3 vCor;
  void main() {
    vec2 meio = floor(aOnde.xy * uEscala + 0.5) / uEscala;
    // A névoa espalha a luz
    vRaio = aOnde.w * (1.0 + uNevoa.a * 0.55);
    vPixel = position.xy * ceil(vRaio);
    vCor = aCor * acendeu(uAceso, aJeito.z, aJeito.y) * tremor(aJeito.x, aJeito.y) * (1.0 + uNevoa.a * 0.5);
    vec2 ponto = meio + vPixel;
    gl_Position = projectionMatrix * viewMatrix * vec4(ponto.x, -ponto.y, aOnde.z, 1.0);
  }
`;

const PIXELS = /* glsl */ `
  ${PONTILHADO}
  varying vec2 vPixel;
  varying float vRaio;
  varying vec3 vCor;
  void main() {
    vec2 casa = floor(vPixel);
    float longe = length(casa + 0.5) / vRaio;
    if (longe > 1.0) discard;
    float forca = (1.0 - longe) * (1.0 - longe);
    forca = floor(forca * 6.0 + 0.5 + (pontilhado(casa) - 0.47) * 0.9) / 6.0;
    if (forca <= 0.0) discard;
    gl_FragColor = vec4(vCor * forca * 0.42, 0.0);
  }
`;

/** O brilho no ar em volta de cada chama e de cada janela. */
export function criarBrilhos(uTremor: IUniform<number>): { grupo: Group; trocarFontes(fontes: readonly Fonte[]): void } {
  const grupo = new Group();
  const material = new ShaderMaterial({
    vertexShader: VERTICES, fragmentShader: PIXELS,
    uniforms: { uEscala, uAceso: LUZ.uAceso, uRelogioDaLuz: LUZ.uRelogioDaLuz, uNevoa: LUZ.uNevoa, uTremor },
    transparent: true, depthWrite: false, side: DoubleSide,
    blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor,
  });
  let malha: Mesh<InstancedBufferGeometry, ShaderMaterial> | undefined;
  return {
    grupo,
    trocarFontes(fontes) {
      malha?.geometry.dispose();
      grupo.clear();
      const forma = new InstancedBufferGeometry();
      forma.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
      forma.setIndex([0, 1, 2, 0, 2, 3]);
      const [onde, cor, jeito] = [4, 3, 3].map((n) => new Float32Array(Math.max(1, fontes.length) * n)) as [Float32Array, Float32Array, Float32Array];
      fontes.forEach((f, i) => {
        // Um pouco à frente da parede onde ela está: quem passa na frente cobre o brilho
        onde.set([f.telaX, f.telaY, paraTela(f.x, f.z).y + 5, f.brilho], i * 4);
        cor.set(f.cor.map((v, c) => v * (c === 1 ? 0.85 : 1) * Math.min(1, f.forca)), i * 3);
        jeito.set([f.tremor, f.vez, f.deDia], i * 3);
      });
      forma.setAttribute('aOnde', new InstancedBufferAttribute(onde, 4));
      forma.setAttribute('aCor', new InstancedBufferAttribute(cor, 3));
      forma.setAttribute('aJeito', new InstancedBufferAttribute(jeito, 3));
      forma.instanceCount = fontes.length;
      malha = new Mesh(forma, material);
      malha.name = 'brilhos';
      malha.frustumCulled = false;
      malha.renderOrder = ORDEM_DO_AR;
      malha.visible = fontes.length > 0;
      grupo.add(malha);
    },
  };
}

/** O que está no ar vem depois do mundo e antes dos avisos, das sombras e dos números: nada disto os cobre. */
export const ORDEM_DO_AR = -1;
