import { paraChao, PIXELS_POR_METRO_DE_ALTURA, PIXELS_POR_METRO_X, PIXELS_POR_METRO_Y } from '../projecao.ts';

import { acaso, cor, type Cor } from './cores.ts';
import type { Folha } from './folha.ts';
import { criarFolha, pintar } from './pintura.ts';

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

const TONS_DO_RASTRO = {
  branco: cor('#ffffff'),
  claro: cor('#d2f7ee'),
  medio: cor('#74dccd'),
  sopro: cor('#2bbcb4'),
};

/**
 * Meia-lua deixada pela espada, do tamanho exato do golpe: o que se vê é o que acerta.
 * Nas colunas, os quadros de um lado e depois os do outro.
 */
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
  );
  for (let direcao = 0; direcao < DIRECOES_DO_CORTE; direcao++) {
    const frente = (direcao * Math.PI * 2) / DIRECOES_DO_CORTE;
    for (let py = 0; py < folha.alturaDoQuadro; py++) {
      for (let px = 0; px < folha.larguraDoQuadro; px++) {
        const { x, z } = paraChao(px + 0.5 - folha.ancoraX, py + 0.5 - folha.ancoraY + ALTURA_DO_CORTE);
        const distancia = Math.hypot(x, z);
        if (distancia > alcance || distancia < alcance * 0.4) continue;
        const angulo = Math.atan2(x, z) - frente;
        const relativo = Math.atan2(Math.sin(angulo), Math.cos(angulo)) / abertura + 0.5;
        if (relativo < 0 || relativo > 1) continue;
        for (const lado of [0, 1]) {
          const onde = lado ? 1 - relativo : relativo;
          for (let q = 0; q < QUADROS_DO_CORTE; q++) {
            const tom = tomDoRastro(q, onde, alcance - distancia);
            if (!tom) continue;
            const coluna = lado * QUADROS_DO_CORTE + q;
            pintar(folha, coluna * folha.larguraDoQuadro + px, direcao * folha.alturaDoQuadro + py, tom);
          }
        }
      }
    }
  }
  return folha;
}

/** Cor de um ponto do rastro: onde ele está no arco, de 0 a 1, e a quantos metros da beirada. */
function tomDoRastro(quadro: number, onde: number, paraDentro: number): Cor | undefined {
  const [cauda, ponta] = RASTRO[quadro]!;
  if (onde < cauda || onde > ponta) return undefined;
  // Fino na cauda, largo perto da ponta, e mais magro a cada quadro
  const forca = (onde - cauda) / (ponta - cauda);
  const largura = 0.14 + 1.05 * forca ** 0.8 * (1 - quadro * 0.17);
  const fundo = paraDentro / largura;
  if (fundo > 1) return undefined;
  // Por dentro, o rastro se desfaz em fios que acompanham o movimento
  const fio = acaso(Math.floor(paraDentro * 11), quadro, 5);
  if (fundo > 0.3 && forca < fio * (0.35 + fundo * 0.65)) return undefined;
  const { branco, claro, medio, sopro } = TONS_DO_RASTRO;
  const apagando = quadro * 0.1;
  if (fundo < 0.4 - apagando) return branco;
  if (fundo < 0.62 - apagando) return claro;
  return fundo < 0.82 - apagando ? medio : sopro;
}

export const QUADROS_DA_ESTRELA = 4;
/** Estrela de quatro pontas no lugar do acerto. A segunda linha é a do crítico. */
export function desenharEstrelas(): Folha {
  const [meio, lado] = [21, 43];
  const folha = criarFolha(lado, lado, QUADROS_DA_ESTRELA, 2, meio + 0.5, meio + 0.5);
  const TAMANHOS = [9, 14, 11, 7];
  for (let linha = 0; linha < 2; linha++) {
    const [branco, claro, beirada] = [cor('#ffffff'), cor('#fff1c4'), cor(linha ? '#ffc23d' : '#f3d999')];
    TAMANHOS.forEach((tamanho, q) => {
      const raio = tamanho * (linha ? 1.4 : 1);
      for (let y = 0; y < lado; y++) {
        for (let x = 0; x < lado; x++) {
          const [a, b] = [Math.abs(x - meio), Math.abs(y - meio)];
          const reta = Math.sqrt(a / raio) + Math.sqrt(b / (raio * 0.8));
          // O crítico ganha mais quatro pontas, menores, na diagonal
          const torta = linha ? Math.sqrt((a + b) / (raio * 0.95)) + Math.sqrt(Math.abs(a - b) / (raio * 0.95)) : 2;
          const perto = Math.min(reta, torta);
          if (perto > 1) continue;
          // No fim, só as pontas continuam
          if (q === 3 && a + b < raio * 0.45) continue;
          pintar(folha, q * lado + x, linha * lado + y, perto < 0.72 ? branco : perto < 0.88 ? claro : beirada);
        }
      }
    });
  }
  return folha;
}

export const QUADROS_DA_POEIRA = 5;
export const VARIACOES_DA_POEIRA = 3;
/** Nuvenzinha que cresce e se desfaz em pedaços. */
export function desenharPoeira(): Folha {
  const [largura, altura] = [26, 20];
  const folha = criarFolha(largura, altura, QUADROS_DA_POEIRA, VARIACOES_DA_POEIRA, largura / 2, altura - 4);
  const [escuro, medio, claro] = [cor('#a5846a'), cor('#cdb08d'), cor('#ecdcbd')];
  const CRESCE = [0.55, 0.85, 1, 0.95, 0.75];
  for (let v = 0; v < VARIACOES_DA_POEIRA; v++) {
    for (let q = 0; q < QUADROS_DA_POEIRA; q++) {
      const bolas = [0, 1, 2].map((i) => ({
        x: largura / 2 + (i - 1) * (3 + q * 0.7) + (acaso(i, v, 61) - 0.5) * 2,
        y: altura - 7 - q * 0.8 - acaso(i, v, 62) * 2.5,
        raio: (3 + 1.6 * acaso(i, v, 63)) * CRESCE[q]!,
      }));
      for (let y = 1; y < altura - 1; y++) {
        for (let x = 1; x < largura - 1; x++) {
          for (const bola of bolas) {
            const [dx, dy] = [(x + 0.5 - bola.x) / bola.raio, (y + 0.5 - bola.y) / (bola.raio * 0.85)];
            if (dx * dx + dy * dy > 1) continue;
            // Buracos a partir do meio, cada vez maiores
            if (q > 2 && acaso(x >> 1, y >> 1, v + 64) < (q - 2) * 0.32) continue;
            const luz = -dx * 0.5 - dy;
            pintar(folha, q * largura + x, v * altura + y, luz > 0.35 ? claro : luz > -0.45 ? medio : escuro);
          }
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
  '#ffc84a',
  '#f09a26',
  '#c26a16',
] as const;
/** Âmbar, como as chamas do jogador. */
export const CORES_DO_FOGO = ['#fff0a8', '#ffc84a', '#f09a26', '#c26a16'] as const;

/** Um quadradinho de 2 pixels por cor. */
export function desenharParticulas(): Folha {
  const folha = criarFolha(2, 2, CORES_DE_PARTICULA.length, 1, 1, 1);
  CORES_DE_PARTICULA.forEach((tom, i) => {
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) pintar(folha, i * 2 + x, y, cor(tom));
  });
  return folha;
}

const LARGURA_DO_DESENHO = 6;
const ALTURA_DO_DESENHO = 8;
/** Com um pixel de contorno de cada lado. */
export const LARGURA_DO_ALGARISMO = LARGURA_DO_DESENHO + 2;
const ALGARISMOS = [
  '011110 110011 110011 110011 110011 110011 110011 011110',
  '001100 011100 111100 001100 001100 001100 001100 111111',
  '011110 110011 000011 000110 001100 011000 110000 111111',
  '011110 110011 000011 001110 000011 000011 110011 011110',
  '000110 001110 011110 110110 110110 111111 000110 000110',
  '111111 110000 110000 111110 000011 000011 110011 011110',
  '011110 110011 110000 111110 110011 110011 110011 011110',
  '111111 000011 000110 000110 001100 001100 011000 011000',
  '011110 110011 110011 011110 110011 110011 110011 011110',
  '011110 110011 110011 110011 011111 000011 110011 011110',
  '001100 001100 001100 001100 001100 000000 001100 001100',
].map((desenho) => desenho.split(' '));

export const LINHAS_DOS_NUMEROS = { dano: 0, ferido: 1, cura: 2, critico: 3, fogo: 4, sopro: 5 } as const;
/** A de cima clareia, a de baixo dá peso. */
const CORES_DOS_NUMEROS = [
  ['#fffdf2', '#f6d9a0'],
  ['#ffb3a6', '#f0616a'],
  ['#d6ffb8', '#7ccf6a'],
  ['#fff0a0', '#ffb524'],
  ['#ffdf8a', '#f09a26'],
  ['#d9fff6', '#46cfc2'],
] as const;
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

export const ESTADOS = { marcado: 0, provocado: 1, abalado: 2, preso: 3 } as const;
/** Nem ouro, que é marca e crítico, nem a cor do perigo. */
export const COR_DA_PROVOCACAO = '#f58ac0';

/** Mira em volta de quem está marcado. */
const MARCADO = Array.from({ length: 13 }, (_, y) =>
  Array.from({ length: 13 }, (_, x) => {
    const [a, b] = [Math.abs(x - 6), Math.abs(y - 6)];
    const longe = Math.hypot(a, b);
    const traco = Math.min(a, b) < 0.5 && longe > 2.5;
    return traco || (longe > 3.8 && longe < 5.4) || longe < 0.5 ? '1' : '0';
  }).join(''),
);
/** Um escudo rachado: este recebe mais dano. */
const ABALADO = [
  '111101111',
  '111011111',
  '111101111',
  '111110111',
  '011101110',
  '011011110',
  '001101100',
  '000111000',
  '000010000',
];
/** Raízes que se cruzam: este não sai do lugar. */
const PRESO = [
  '110000011',
  '011000110',
  '001101100',
  '000111000',
  '001101100',
  '011000110',
  '110000011',
  '011000110',
  '001111100',
];
const PROVOCADO = ['01111', '01111', '01111', '01111', '01110', '01110', '01100', '01100', '00000', '11100', '11100', '11100'];

/** Sinais que aparecem em cima da cabeça dos inimigos. */
export function desenharEstados(): Folha {
  const lado = 15;
  const folha = criarFolha(lado, lado, 4, 1, 7, lado);
  carimbar(folha, 0, 0, MARCADO, ['#fff0a0', '#ffc23d']);
  carimbar(folha, lado + 4, 1, PROVOCADO, ['#ffc4e0', COR_DA_PROVOCACAO]);
  carimbar(folha, lado * 2 + 2, 1, ABALADO, ['#fff6d8', '#b9a6e0']);
  carimbar(folha, lado * 3 + 2, 1, PRESO, ['#c4e88a', '#6f9a4a']);
  return folha;
}

/** Desenha um mapa de zeros e uns, em dois tons, com um pixel de contorno em volta. */
function carimbar(folha: Folha, x0: number, y0: number, desenho: readonly string[], tons: readonly [string, string]): void {
  const [claro, escuro, contorno] = [cor(tons[0]), cor(tons[1]), cor('#1d1520')];
  const metade = desenho.length / 2;
  const aceso = (x: number, y: number) => desenho[y]?.[x] === '1';
  for (let y = 0; y < desenho.length + 2; y++) {
    for (let x = 0; x < desenho[0]!.length + 2; x++) {
      const perto = [0, 1, 2].some((a) => [0, 1, 2].some((b) => aceso(x - a, y - b)));
      if (perto) pintar(folha, x0 + x, y0 + y, !aceso(x - 1, y - 1) ? contorno : y <= metade ? claro : escuro);
    }
  }
}
