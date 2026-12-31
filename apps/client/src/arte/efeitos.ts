import { paraChao, PIXELS_POR_METRO_DE_ALTURA, PIXELS_POR_METRO_X, PIXELS_POR_METRO_Y } from '../projecao.ts';
import { criarFolha, pintar, type Folha } from './assador.ts';
import { cor } from './cores.ts';

export const DIRECOES_DO_CORTE = 16;
export const QUADROS_DO_CORTE = 5;

/** Ponta e cauda do rastro em cada quadro, de 0 (começo do arco) a 1 (fim). */
const RASTRO = [
  [0, 0.45],
  [0.05, 0.85],
  [0.3, 1],
  [0.6, 1],
  [0.82, 1],
] as const;
const ALTURA_DO_CORTE = 0.85 * PIXELS_POR_METRO_DE_ALTURA;

/** Meia-lua deixada pela espada. Nas colunas, os quadros de um lado e depois os do outro. */
export function desenharCortes(alcance: number, abertura: number): Folha {
  const meiaLargura = Math.ceil(alcance * Math.SQRT2 * PIXELS_POR_METRO_X) + 2;
  const meiaAltura = Math.ceil(alcance * Math.SQRT2 * PIXELS_POR_METRO_Y) + 2;
  const folha = criarFolha(
    meiaLargura * 2,
    meiaAltura * 2,
    QUADROS_DO_CORTE * 2,
    DIRECOES_DO_CORTE,
    meiaLargura,
    meiaAltura + ALTURA_DO_CORTE,
    1,
  );
  const [branco, claro, medio] = [cor('#ffffff'), cor('#c9f7ec'), cor('#74d6c8')];
  for (let direcao = 0; direcao < DIRECOES_DO_CORTE; direcao++) {
    const frente = (direcao * Math.PI * 2) / DIRECOES_DO_CORTE;
    for (let py = 0; py < folha.alturaDoQuadro; py++) {
      for (let px = 0; px < folha.larguraDoQuadro; px++) {
        const { x, z } = paraChao(px + 0.5 - folha.ancoraX, py + 0.5 - folha.ancoraY + ALTURA_DO_CORTE);
        const distancia = Math.hypot(x, z);
        if (distancia > alcance || distancia < alcance * 0.5) continue;
        const angulo = Math.atan2(x, z) - frente;
        const relativo = Math.atan2(Math.sin(angulo), Math.cos(angulo)) / abertura + 0.5;
        for (const lado of [0, 1]) {
          const onde = lado ? 1 - relativo : relativo;
          RASTRO.forEach(([cauda, ponta], q) => {
            if (onde < cauda || onde > ponta) return;
            // Fino na cauda, largo perto da ponta
            const forca = (onde - cauda) / (ponta - cauda);
            const largura = 0.12 + 0.75 * Math.sqrt(forca) * (1 - q * 0.17);
            const paraDentro = alcance - distancia;
            if (paraDentro > largura) return;
            const tom = paraDentro < largura * 0.35 ? branco : paraDentro < largura * 0.7 ? claro : medio;
            const coluna = lado * QUADROS_DO_CORTE + q;
            pintar(folha, coluna * folha.larguraDoQuadro + px, direcao * folha.alturaDoQuadro + py, tom);
          });
        }
      }
    }
  }
  return folha;
}

export const CORES_DE_PARTICULA = [
  '#fff6d8',
  '#c4777a',
  '#8f8294',
  '#7fe0d4',
  '#d9f8f1',
  '#c8473f',
  '#e0b455',
  '#8a6a45',
  '#b45c4e',
  '#9be58a',
  '#ffc23d',
  '#fff0a8',
  '#ffb03a',
  '#f2682c',
] as const;

/** Um quadradinho de 2 pixels por cor. */
export function desenharParticulas(): Folha {
  const folha = criarFolha(2, 2, CORES_DE_PARTICULA.length, 1, 1, 1, 1);
  CORES_DE_PARTICULA.forEach((tom, i) => {
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) pintar(folha, i * 2 + x, y, cor(tom));
  });
  return folha;
}

const LARGURA_DO_DESENHO = 4;
const ALTURA_DO_DESENHO = 6;
/** Com um pixel de contorno de cada lado. */
export const LARGURA_DO_ALGARISMO = LARGURA_DO_DESENHO + 2;
const ALGARISMOS = [
  '0110 1001 1001 1001 1001 0110',
  '0010 0110 0010 0010 0010 0111',
  '1110 0001 0010 0100 1000 1111',
  '1110 0001 0110 0001 0001 1110',
  '1001 1001 1111 0001 0001 0001',
  '1111 1000 1110 0001 0001 1110',
  '0110 1000 1110 1001 1001 0110',
  '1111 0001 0010 0010 0100 0100',
  '0110 1001 0110 1001 1001 0110',
  '0110 1001 1001 0111 0001 0110',
  '0110 0110 0110 0110 0000 0110',
].map((desenho) => desenho.split(' '));

export const LINHAS_DOS_NUMEROS = { dano: 0, ferido: 1, cura: 2, critico: 3, fogo: 4, sopro: 5 } as const;
const CORES_DOS_NUMEROS = ['#fff1c4', '#ff8a78', '#9be58a', '#ffc23d', '#ff9a4d', '#7fe0d4'];
export const COLUNAS_DOS_NUMEROS = ALGARISMOS.length;
/** Depois dos dez algarismos vem a exclamação do crítico. */
export const EXCLAMACAO = 10;

/** Uma linha por cor: cada tipo de número tem a sua. */
export function desenharAlgarismos(): Folha {
  const altura = ALTURA_DO_DESENHO + 2;
  const folha = criarFolha(LARGURA_DO_ALGARISMO, altura, ALGARISMOS.length, CORES_DOS_NUMEROS.length, 0, altura);
  CORES_DOS_NUMEROS.forEach((tom, linha) => {
    ALGARISMOS.forEach((desenho, i) => carimbar(folha, i * LARGURA_DO_ALGARISMO, linha * altura, desenho, tom));
  });
  return folha;
}

export const ESTADOS = { marcado: 0, provocado: 1 } as const;

/** Sinais que aparecem em cima da cabeça dos inimigos. */
export function desenharEstados(): Folha {
  const folha = criarFolha(11, 11, 2, 1, 5, 11);
  const marcado = ['001111100', '010010010', '100010001', '100000001', '111000111', '100000001', '100010001', '010010010', '001111100'];
  const provocado = ['000111000', '000111000', '000111000', '000111000', '000010000', '000010000', '000000000', '000111000', '000111000'];
  carimbar(folha, 0, 0, marcado, '#ffc23d');
  carimbar(folha, 11, 0, provocado, '#ff6a45');
  return folha;
}

/** Desenha um mapa de zeros e uns com um pixel de contorno em volta. */
function carimbar(folha: Folha, x0: number, y0: number, desenho: readonly string[], tom: string): void {
  const [cheio, contorno] = [cor(tom), cor('#1d1520')];
  const aceso = (x: number, y: number) => desenho[y]?.[x] === '1';
  for (let y = 0; y < desenho.length + 2; y++) {
    for (let x = 0; x < desenho[0]!.length + 2; x++) {
      const perto = [0, 1, 2].some((a) => [0, 1, 2].some((b) => aceso(x - a, y - b)));
      if (perto) pintar(folha, x0 + x, y0 + y, aceso(x - 1, y - 1) ? cheio : contorno);
    }
  }
}
