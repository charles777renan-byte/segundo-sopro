import { DataTexture, LinearFilter, RepeatWrapping, Vector3, Vector4, type IUniform, type Texture } from 'three';
import { acaso } from '../arte/cores.ts';

// O pedaço de sombreador que todo mundo usa para receber luz: o chão, o cenário, as pessoas e os bichos.
// Cada pixel sabe em que ponto do chão está o pé do seu sprite e a que altura ele fica. Assim o lampião clareia
// a parede da frente e não a de trás, a névoa cobre as pernas e deixa a cabeça de fora, e ninguém muda de cor
// só porque passou na frente de uma janela.

/** Pixels de arte de cada lado de uma casa do mapa de luz. Ele é pequeno e macio; os degraus nascem aqui. */
export const CASA_DO_MAPA = 4;
/** O mapa guarda até esta força: várias velas juntas somam, e sem folga o vermelho pararia antes do verde. */
export const MAIOR_LUZ = 4;

const ARREDORES = 128;
/** Três ruídos macios que se repetem sem emenda: nuvens, névoa e poças. */
function criarRuido(): Texture {
  const dados = new Uint8Array(ARREDORES * ARREDORES * 4);
  const suave = (t: number) => t * t * (3 - 2 * t);
  const camada = (x: number, y: number, casas: number, semente: number): number => {
    const [u, v] = [(x / ARREDORES) * casas, (y / ARREDORES) * casas];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const ponto = (a: number, b: number) => acaso(a % casas, b % casas, semente);
    const [tx, ty] = [suave(u - i), suave(v - j)];
    return (ponto(i, j) * (1 - tx) + ponto(i + 1, j) * tx) * (1 - ty) + (ponto(i, j + 1) * (1 - tx) + ponto(i + 1, j + 1) * tx) * ty;
  };
  for (let y = 0; y < ARREDORES; y++) {
    for (let x = 0; x < ARREDORES; x++) {
      const valor = (semente: number) => camada(x, y, 8, semente) * 0.55 + camada(x, y, 16, semente + 1) * 0.3 + camada(x, y, 32, semente + 2) * 0.15;
      dados.set([valor(301) * 255, valor(311) * 255, valor(321) * 255, 255], (y * ARREDORES + x) * 4);
    }
  }
  const textura = new DataTexture(dados, ARREDORES, ARREDORES);
  textura.wrapS = textura.wrapT = RepeatWrapping;
  textura.minFilter = textura.magFilter = LinearFilter;
  textura.needsUpdate = true;
  return textura;
}

function textura1x1(): Texture {
  const nada = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  nada.needsUpdate = true;
  return nada;
}

/** Um valor só para o jogo inteiro: todos os materiais apontam para estes mesmos objetos. */
export const LUZ = {
  /** Zero deixa a arte como ela é: a arena de testes, e o jogo antes de o primeiro mapa abrir. */
  uLuzLigada: { value: 0 } as IUniform<number>,
  /** As luzes somadas, e no alfa quanto sol passa entre as nuvens. */
  uMapaDeLuz: { value: textura1x1() } as IUniform<Texture>,
  /** Canto do mapa de luz, em pixels de arte, e um sobre o tamanho dele. */
  uLuzEm: { value: new Vector4(0, 0, 1, 1) } as IUniform<Vector4>,
  uTomClaro: { value: new Vector3(1, 1, 1) } as IUniform<Vector3>,
  uTomEscuro: { value: new Vector3(1, 1, 1) } as IUniform<Vector3>,
  /** De 0 a 1: quanto a lua esfria as cores. Onde o lampião chega, elas voltam. */
  uLua: { value: 0 } as IUniform<number>,
  /** Quanto o que tem luz própria fica fora da escuridão. */
  uAceso: { value: 0 } as IUniform<number>,
  /** A cor da névoa e a força dela. */
  uNevoa: { value: new Vector4(1, 1, 1, 0) } as IUniform<Vector4>,
  uSol: { value: 1 } as IUniform<number>,
  uMolhado: { value: 0 } as IUniform<number>,
  uCeu: { value: new Vector3(0.6, 0.7, 0.9) } as IUniform<Vector3>,
  uRelogioDaLuz: { value: 0 } as IUniform<number>,
  uRuidoDaLuz: { value: criarRuido() } as IUniform<Texture>,
};

/** Ordem de 0 a 1 para trocar degraus por pontos, sempre a mesma em cada pixel. */
export const PONTILHADO = /* glsl */ `
  // O resto antes da conta: longe do meio do mapa, o quadrado do pixel não cabe na precisão da placa de vídeo
  float doisPorDois(vec2 p) { p = mod(floor(p), 2.0); return fract(p.x * 0.5 + p.y * 0.75); }
  float pontilhado(vec2 p) { return doisPorDois(p * 0.5) * 0.25 + doisPorDois(p); }
`;

export const RECEBE_LUZ = /* glsl */ `
  uniform sampler2D uMapaDeLuz;
  uniform sampler2D uRuidoDaLuz;
  uniform vec4 uLuzEm;
  uniform vec3 uTomClaro;
  uniform vec3 uTomEscuro;
  uniform float uLuzLigada;
  uniform float uAceso;
  uniform float uLua;
  uniform vec4 uNevoa;
  uniform float uRelogioDaLuz;
  ${PONTILHADO}

  /** Quanto de névoa há em um ponto do chão. Duas camadas compridas que andam em passos diferentes. */
  float nevoaEm(vec2 pe) {
    vec2 onde = vec2(pe.x * 0.0015, pe.y * 0.0056);
    float baixa = texture2D(uRuidoDaLuz, onde + vec2(uRelogioDaLuz * 0.0042, 0.0)).g;
    float fina = texture2D(uRuidoDaLuz, onde * 2.3 + vec2(-uRelogioDaLuz * 0.0067, uRelogioDaLuz * 0.0011)).g;
    return baixa * 0.62 + fina * 0.38;
  }

  /**
   * A cor de um pixel do mundo debaixo da luz de agora.
   * emite: luz própria. pe: ponto do chão, em pixels de arte. altura: pixels acima dele.
   * casa: o pixel de arte, para o pontilhado. realce: um pouco mais de luz para quem se mexe.
   */
  vec3 iluminar(vec3 cor, float emite, vec2 pe, float altura, vec2 casa, float realce, out vec3 lampada) {
    lampada = vec3(0.0);
    if (uLuzLigada < 0.5) return cor;
    vec4 mapa = texture2D(uMapaDeLuz, (pe - uLuzEm.xy) * uLuzEm.zw);
    float ordem = pontilhado(casa) - 0.47;

    // A queda da luz em degraus, com a divisa pontilhada
    float forca = max(mapa.r, max(mapa.g, mapa.b)) * ${MAIOR_LUZ}.0;
    float sobe = 1.0 - smoothstep(62.0, 190.0, altura) * 0.82;
    if (forca > 0.01) lampada = mapa.rgb * ${MAIOR_LUZ}.0 / forca * max(0.0, floor(forca * sobe * 9.0 + 0.5 + ordem * 0.45) / 9.0);
    // Entre as nuvens só há dois tons, e uma beirada de pontos
    float aberto = floor(mapa.a * 2.0 + 0.5 + ordem * 0.9) / 2.0;

    float claridade = smoothstep(0.12, 0.72, dot(cor, vec3(0.3, 0.55, 0.15)));
    vec3 tom = mix(uTomEscuro, uTomClaro, claridade) * mix(vec3(0.82, 0.85, 0.93), vec3(1.0), aberto);
    tom += (vec3(1.0) - min(tom, 1.0)) * realce;
    // A lamparina completa o que falta. Muitas juntas ficam mais douradas, e nunca estouram no branco
    // À noite, perto da chama o azul some: luz de fogo por cima de azul daria cinza
    vec3 soma = tom * (1.0 - 0.5 * uAceso * min(1.0, forca * sobe)) + lampada * (1.0 - 0.4 * tom);
    float pico = max(soma.r, max(soma.g, soma.b));
    float dobra = pico > 0.75 ? 0.75 + (pico - 0.75) / (1.0 + (pico - 0.75) * 2.1) : pico;
    soma *= max(min(pico, max(tom.r, max(tom.g, tom.b))), dobra) / pico;
    // Sem lampião, o olho vê a noite em prata e azul: o amarelo da copa não pode virar cáqui
    float cinza = dot(cor, vec3(0.3, 0.55, 0.15));
    vec3 fria = mix(cor, cinza * vec3(0.82, 0.98, 1.18), uLua * 0.38 * (1.0 - realce * 2.0) / (1.0 + forca * 3.0));
    vec3 pronta = fria * soma;
    pronta = mix(pronta, cor * vec3(1.06, 1.03, 1.0), emite * uAceso);

    if (uNevoa.a > 0.004) {
      float densa = smoothstep(0.34, 0.74, nevoaEm(pe) + uNevoa.a * 0.16);
      // Rente ao chão. Quem se mexe aparece mais do que ela: um rato não pode sumir aí dentro
      float teto = 20.0 + 38.0 * densa;
      float quanto = uNevoa.a * (0.16 + 0.84 * densa) * (1.0 - smoothstep(teto * 0.25, teto, altura));
      // O chão pode sumir quase todo; uma pedra ou uma planta em pé, não. À noite, azul sobre azul pede menos
      float maximo = (altura < 1.0 ? 0.7 : 0.5) * (1.0 - 0.2 * uAceso);
      quanto = clamp(floor(quanto * 6.0 + 0.5 + ordem * 0.6) / 6.0, 0.0, 1.0) * max(0.0, maximo - realce * 0.7);
      // À noite ela é funda, e perto de um lampião vira mel: branca, ela brilharia mais que a própria chama
      float perto = uAceso * min(1.0, forca * sobe);
      vec3 bruma = uNevoa.rgb * mix(uTomClaro, uTomEscuro, 0.5 * uAceso) * mix(0.86, 1.0, aberto) * (1.0 - 0.62 * perto) + lampada * vec3(0.52, 0.46, 0.4);
      pronta = mix(pronta, bruma, quanto * (1.0 - emite * 0.6));
    }
    return pronta;
  }
`;
