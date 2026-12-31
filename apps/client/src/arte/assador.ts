import type { Cor, Tons } from './cores.ts';
import type { Folha } from './folha.ts';

export type { Folha };

// Arte provisória, feita para ladrilhos de 32 por 16 pixels. O jogo agora usa 48 por 24: ela é
// ampliada uma vez e meia, até cada peça ganhar a versão nova em `packages/arte`.
const PIXELS_POR_METRO_X = 16;
const PIXELS_POR_METRO_Y = 8;
const PIXELS_POR_METRO_DE_ALTURA = 20;
export const AMPLIACAO = 1.5;

// "Assa" sprites de pixel art a partir de formas simples em metros. Para cada pixel, um raio
// paralelo à câmera isométrica procura a forma mais próxima, e a luz escolhe um de três tons.
// Uma roupa vira uma peça a mais no modelo e já sai em todas as direções e quadros.

export type Ponto = readonly [x: number, y: number, z: number];

export interface Peca {
  forma: 'caixa' | 'esfera';
  centro: Ponto;
  /** Metade do tamanho em cada eixo. */
  meia: Ponto;
  tons: Tons;
  /** Balanço para a frente em torno do pivô, em radianos. Serve para braços e pernas. */
  balanco?: number;
  /** Giro da peça para os lados em torno do pivô, depois do balanço. Serve para o arco da espada. */
  rumo?: number;
  pivo?: Ponto;
  /** Muda a cor conforme o ponto da peça (em metros, a partir do centro). Serve para tijolos e palha. */
  pintar?: (x: number, y: number, z: number, eixo: number) => Tons;
}

export interface Opcoes {
  /** Para onde o modelo olha, em radianos. Zero olha para +z. */
  giro?: number;
  contorno?: Cor;
}

// Sentido do raio, do chão para a câmera: andar por ele não muda o pixel.
const RAIO: Ponto = [1, (2 * PIXELS_POR_METRO_Y) / PIXELS_POR_METRO_DE_ALTURA, 1];
const LUZ = normalizar([-0.6, 1, 0.35]);
/** Quantos pixels um metro pode ocupar, na direção em que ele aparece maior. */
const MAIOR_ESCALA = Math.max(
  Math.SQRT2 * PIXELS_POR_METRO_X,
  Math.hypot(PIXELS_POR_METRO_Y, PIXELS_POR_METRO_Y, PIXELS_POR_METRO_DE_ALTURA),
);
/** Diferença de profundidade que merece uma linha escura entre duas peças. */
const DEGRAU = 0.22;

export function criarFolha(
  larguraDoQuadro: number,
  alturaDoQuadro: number,
  colunas: number,
  linhas: number,
  ancoraX: number,
  ancoraY: number,
  escala = AMPLIACAO,
): Folha {
  const largura = larguraDoQuadro * colunas;
  const altura = alturaDoQuadro * linhas;
  const pixels = new Uint8Array(largura * altura * 4);
  return { pixels, largura, altura, larguraDoQuadro, alturaDoQuadro, colunas, linhas, ancoraX, ancoraY, escala };
}

export function assar(folha: Folha, coluna: number, linha: number, pecas: readonly Peca[], opcoes: Opcoes): void {
  const { larguraDoQuadro: largura, alturaDoQuadro: altura } = folha;
  const giro = opcoes.giro ?? 0;
  const cos = Math.cos(giro);
  const sen = Math.sin(giro);

  const profundidade = new Float64Array(largura * altura).fill(-Infinity);
  const dono = new Int16Array(largura * altura).fill(-1);
  const cores: (Cor | undefined)[] = new Array(largura * altura);
  const escuros: Cor[] = new Array(largura * altura);

  pecas.forEach((peca, indice) => {
    const { centro, meia, balanco = 0, rumo = 0, pivo = centro } = peca;
    const cosB = Math.cos(balanco);
    const senB = Math.sin(balanco);
    const cosR = Math.cos(rumo);
    const senR = Math.sin(rumo);
    // Todos os raios são paralelos, então a direção vista pela peça vale para todos os pixels
    const raioX = RAIO[0] * cos - RAIO[2] * sen;
    const raioZ = RAIO[0] * sen + RAIO[2] * cos;
    const raioZR = raioX * senR + raioZ * cosR;
    direcao[0] = raioX * cosR - raioZ * senR;
    direcao[1] = RAIO[1] * cosB - raioZR * senB;
    direcao[2] = RAIO[1] * senB + raioZR * cosB;

    const caixa = areaNaTela(folha, peca, pivo, cos, sen, cosB, senB, cosR, senR);
    for (let py = caixa.y0; py <= caixa.y1; py++) {
      for (let px = caixa.x0; px <= caixa.x1; px++) {
        const diferenca = (px + 0.5 - folha.ancoraX) / PIXELS_POR_METRO_X;
        const soma = (py + 0.5 - folha.ancoraY) / PIXELS_POR_METRO_Y;
        const chaoX = (soma + diferenca) / 2;
        const chaoZ = (soma - diferenca) / 2;
        // Do mundo para a peça: desfaz o giro do modelo, depois o rumo e por fim o balanço
        const modeloX = chaoX * cos - chaoZ * sen - pivo[0];
        const modeloZ = chaoX * sen + chaoZ * cos - pivo[2];
        const y = -pivo[1];
        const z = modeloX * senR + modeloZ * cosR;
        origem[0] = modeloX * cosR - modeloZ * senR + pivo[0] - centro[0];
        origem[1] = y * cosB - z * senB + pivo[1] - centro[1];
        origem[2] = y * senB + z * cosB + pivo[2] - centro[2];

        const t = peca.forma === 'caixa' ? acertarCaixa(meia) : acertarEsfera(meia);
        const i = py * largura + px;
        if (t === undefined || t <= profundidade[i]!) continue;
        profundidade[i] = t;
        dono[i] = indice;

        const x = origem[0] + direcao[0] * t;
        const yLocal = origem[1] + direcao[1] * t;
        const zLocal = origem[2] + direcao[2] * t;
        calcularNormal(peca, x, yLocal, zLocal);
        // A normal volta para o mundo, porque a luz não gira junto com o modelo
        const ny = normal[1] * cosB + normal[2] * senB;
        const nzB = normal[2] * cosB - normal[1] * senB;
        const nx = normal[0] * cosR + nzB * senR;
        const nz = nzB * cosR - normal[0] * senR;
        const luz = (nx * cos + nz * sen) * LUZ[0] + ny * LUZ[1] + (nz * cos - nx * sen) * LUZ[2];
        const paleta = peca.pintar?.(x, yLocal, zLocal, eixoDoAcerto) ?? peca.tons;
        cores[i] = paleta[luz > 0.62 ? 2 : luz > 0 ? 1 : 0];
        escuros[i] = paleta[0];
      }
    }
  });

  const { contorno } = opcoes;
  const vizinhos = [1, -1, largura, -largura];
  for (let py = 0; py < altura; py++) {
    for (let px = 0; px < largura; px++) {
      const i = py * largura + px;
      let pintura = cores[i];
      if (contorno) {
        for (const v of vizinhos) {
          if ((v === 1 && px === largura - 1) || (v === -1 && px === 0)) continue;
          const j = i + v;
          if (dono[j] === undefined || dono[j] === -1) continue;
          if (dono[i] === -1) pintura = contorno;
          else if (dono[j] !== dono[i] && profundidade[j]! - profundidade[i]! > DEGRAU) pintura = escuros[i];
        }
      }
      if (pintura) pintar(folha, coluna * largura + px, linha * altura + py, pintura);
    }
  }
}

export function pintar(folha: Folha, x: number, y: number, [r, g, b]: Cor, opacidade = 255): void {
  const i = (y * folha.largura + x) * 4;
  folha.pixels[i] = r;
  folha.pixels[i + 1] = g;
  folha.pixels[i + 2] = b;
  folha.pixels[i + 3] = opacidade;
}

// Rascunhos reaproveitados, para não criar objetos em cada pixel.
const origem: [number, number, number] = [0, 0, 0];
const direcao: [number, number, number] = [0, 0, 0];
const normal: [number, number, number] = [0, 0, 0];
let eixoDoAcerto = 0;

/** Retângulo do quadro onde a peça pode aparecer, para não testar os outros pixels. */
function areaNaTela(
  folha: Folha,
  peca: Peca,
  pivo: Ponto,
  cos: number,
  sen: number,
  cosB: number,
  senB: number,
  cosR: number,
  senR: number,
) {
  const { centro, meia } = peca;
  const x = centro[0] - pivo[0];
  const y = centro[1] - pivo[1];
  const z = centro[2] - pivo[2];
  const cy = y * cosB + z * senB + pivo[1];
  const zB = z * cosB - y * senB;
  const cx = x * cosR + zB * senR + pivo[0];
  const cz = zB * cosR - x * senR + pivo[2];
  const mundoX = cx * cos + cz * sen;
  const mundoZ = cz * cos - cx * sen;
  const telaX = (mundoX - mundoZ) * PIXELS_POR_METRO_X + folha.ancoraX;
  const telaY = (mundoX + mundoZ) * PIXELS_POR_METRO_Y - cy * PIXELS_POR_METRO_DE_ALTURA + folha.ancoraY;
  const raio = Math.hypot(...meia) * MAIOR_ESCALA + 1;
  return {
    x0: Math.max(0, Math.floor(telaX - raio)),
    x1: Math.min(folha.larguraDoQuadro - 1, Math.ceil(telaX + raio)),
    y0: Math.max(0, Math.floor(telaY - raio)),
    y1: Math.min(folha.alturaDoQuadro - 1, Math.ceil(telaY + raio)),
  };
}

/** Distância no raio até a face visível, ou undefined se o raio não passa pela peça. */
function acertarCaixa(meia: Ponto): number | undefined {
  let entrada = -Infinity;
  let saida = Infinity;
  for (let e = 0; e < 3; e++) {
    const d = direcao[e]!;
    const o = origem[e]!;
    if (Math.abs(d) < 1e-9) {
      if (Math.abs(o) > meia[e]!) return undefined;
      continue;
    }
    const a = (-meia[e]! - o) / d;
    const b = (meia[e]! - o) / d;
    entrada = Math.max(entrada, Math.min(a, b));
    if (Math.max(a, b) < saida) {
      saida = Math.max(a, b);
      eixoDoAcerto = e;
    }
  }
  return entrada <= saida ? saida : undefined;
}

function acertarEsfera(meia: Ponto): number | undefined {
  let a = 0;
  let b = 0;
  let c = -1;
  for (let e = 0; e < 3; e++) {
    const o = origem[e]! / meia[e]!;
    const d = direcao[e]! / meia[e]!;
    a += d * d;
    b += o * d;
    c += o * o;
  }
  const delta = b * b - a * c;
  return delta < 0 ? undefined : (-b + Math.sqrt(delta)) / a;
}

function calcularNormal({ forma, meia }: Peca, x: number, y: number, z: number): void {
  if (forma === 'caixa') {
    normal.fill(0);
    normal[eixoDoAcerto] = Math.sign(direcao[eixoDoAcerto]!);
    return;
  }
  normal[0] = x / meia[0] ** 2;
  normal[1] = y / meia[1] ** 2;
  normal[2] = z / meia[2] ** 2;
  const tamanho = Math.sqrt(normal[0] ** 2 + normal[1] ** 2 + normal[2] ** 2);
  normal[0] /= tamanho;
  normal[1] /= tamanho;
  normal[2] /= tamanho;
}

function normalizar([x, y, z]: Ponto): Ponto {
  const tamanho = Math.hypot(x, y, z);
  return [x / tamanho, y / tamanho, z / tamanho];
}
