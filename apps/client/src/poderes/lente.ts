import { BufferAttribute, BufferGeometry, Color, FramebufferTexture, Mesh, OrthographicCamera, Scene, ShaderMaterial, Vector2, type WebGLRenderer } from 'three';

/** Um triângulo que cobre a tela inteira. */
function telaCheia(): BufferGeometry {
  const forma = new BufferGeometry();
  forma.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return forma;
}

/** O fundo liso do instante de tinta: cobre o chão, e deixa em pé quem está em pé. */
export function criarFundo(profundidade: number): Mesh<BufferGeometry, ShaderMaterial> {
  const malha = new Mesh(telaCheia(), new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uCor: { value: new Color() }, uQuanto: { value: 1 } },
    vertexShader: `void main() { gl_Position = vec4(position.xy, (projectionMatrix * viewMatrix * vec4(0.0, 0.0, ${profundidade.toFixed(1)}, 1.0)).z, 1.0); }`,
    fragmentShader: 'uniform vec3 uCor; uniform float uQuanto; void main() { gl_FragColor = vec4(uCor, uQuanto); }',
  }));
  malha.frustumCulled = false;
  malha.renderOrder = 5;
  malha.visible = false;
  return malha;
}

/**
 * Lê a tela pronta e a devolve em papel e tinta, mais a cor do golpe. O vermelho do perigo passa como veio.
 * `quanto` mistura com a imagem comum: a tinta entra de uma vez e vai embora aos poucos, sem clarão na volta.
 */
export function criarLente(): (renderizador: WebGLRenderer, cor: number, escura: boolean, quanto: number) => void {
  const cena = new Scene();
  const camera = new OrthographicCamera();
  let textura: FramebufferTexture | undefined;
  const uniforms = { uTela: { value: undefined as FramebufferTexture | undefined }, uCor: { value: new Color() }, uEscura: { value: 0 }, uQuanto: { value: 1 } };
  const malha = new Mesh(telaCheia(), new ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms,
    vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uTela; uniform vec3 uCor; uniform float uEscura; uniform float uQuanto; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(uTela, vUv).rgb;
        vec3 tinta = vec3(0.078, 0.047, 0.110);
        // O papel é creme, e não branco: a tela clara nunca chega ao brilho máximo
        vec3 papel = vec3(0.886, 0.843, 0.745);
        float claro = dot(c, vec3(0.3, 0.59, 0.11));
        bool perigo = c.r > 0.62 && c.g < c.r * 0.66 && c.b < c.r * 0.6;
        bool dele = distance(c, uCor) < 0.16;
        bool ehPapel = claro > (uEscura > 0.5 ? 0.62 : 0.5);
        vec3 emTinta = perigo ? vec3(1.0, 0.353, 0.212) : dele ? uCor : ehPapel ? papel : tinta;
        gl_FragColor = vec4(mix(c, emTinta, uQuanto), 1.0);
      }`,
  }));
  malha.frustumCulled = false;
  cena.add(malha);
  const tamanho = new Vector2();
  return (renderizador, cor, escura, quanto) => {
    renderizador.getDrawingBufferSize(tamanho);
    if (!textura || textura.image.width !== tamanho.x || textura.image.height !== tamanho.y) {
      textura?.dispose();
      textura = new FramebufferTexture(tamanho.x, tamanho.y);
    }
    uniforms.uTela.value = textura;
    uniforms.uCor.value.setRGB((cor >> 16) / 255, ((cor >> 8) & 255) / 255, (cor & 255) / 255);
    uniforms.uEscura.value = Number(escura);
    uniforms.uQuanto.value = quanto;
    renderizador.copyFramebufferToTexture(textura);
    const limpa = renderizador.autoClear;
    renderizador.autoClear = false;
    renderizador.render(cena, camera);
    renderizador.autoClear = limpa;
  };
}
