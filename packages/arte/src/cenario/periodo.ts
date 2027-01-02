import type { Area } from '../desenhar.ts';
import { acaso } from '../material.ts';

// Os terrenos se repetem na tela a cada 384 por 192 pixels. No chão, isso é andar 8 metros em x e 8 em z
// (para baixo) ou 8 em x e -8 em z (para a direita). Tudo aqui dá a volta nesse passo, sem emenda.

export const AREA_DO_TERRENO: Area = { largura: 384, altura: 192, ancoraX: 0, ancoraY: 0 };
/** Unidades por metro no chão: um pixel para a direita anda 1 em x; um para baixo anda 2. */
export const UNIDADES = 48;
/** Metros que o desenho anda em cada eixo do chão até se repetir. */
const PASSO = 8;
const PASSO_EM_UNIDADES = PASSO * UNIDADES;

/** Um pixel do terreno, no chão. As contas em inteiros deixam as linhas de 2 por 1 sem dentes. */
export interface PontoDoChao {
  px: number;
  py: number;
  /** Em unidades de 1/48 de metro. */
  ux: number;
  uz: number;
  x: number;
  z: number;
}

export function noChao(px: number, py: number): PontoDoChao {
  const [ux, uz] = [px + 2 * py, 2 * py - px];
  return { px, py, ux, uz, x: ux / UNIDADES, z: uz / UNIDADES };
}

export const resto = (n: number, d: number): number => ((n % d) + d) % d;

/** A mesma casa, dita sempre do mesmo jeito. `n` é quantas casas cabem em 8 metros. */
function casaNoPeriodo(i: number, j: number, n: number): [i: number, j: number] {
  const voltas = Math.floor(j / n);
  return [resto(i - voltas * n, 2 * n), j - voltas * n];
}

export function acasoDaCasa(i: number, j: number, n: number, semente: number): number {
  const [a, b] = casaNoPeriodo(i, j, n);
  return acaso(a, b, semente);
}

const suave = (t: number) => t * t * (3 - 2 * t);

/** Manchas suaves, de 0 a 1, com `n` manchas a cada 8 metros. */
export function mancha({ x, z }: { x: number; z: number }, n: number, semente: number): number {
  const [a, b] = [(x * n) / PASSO, (z * n) / PASSO];
  const [i, j] = [Math.floor(a), Math.floor(b)];
  const [u, v] = [suave(a - i), suave(b - j)];
  const em = (p: number, q: number) => acasoDaCasa(p, q, n, semente);
  return (em(i, j) * (1 - u) + em(i + 1, j) * u) * (1 - v) + (em(i, j + 1) * (1 - u) + em(i + 1, j + 1) * u) * v;
}

/** Manchas com detalhes menores por cima, de 0 a 1 e com média perto de 0,5. */
export function manchas(p: { x: number; z: number }, n: number, semente: number): number {
  return mancha(p, n, semente) * 0.5 + mancha(p, n * 2 + 1, semente + 1) * 0.3 + mancha(p, n * 4 + 1, semente + 2) * 0.2;
}

export interface Laje {
  /** Número só dela, igual em todas as repetições. */
  numero: number;
  /** Unidades até as quatro bordas: a de menor x, a de maior x, a de menor z e a de maior z. */
  daBorda: readonly [x0: number, x1: number, z0: number, z1: number];
  comprimento: number;
}

export interface Assentamento {
  /** Largura da fiada, em unidades. Precisa dividir 384. */
  fiada: number;
  menor: number;
  maior: number;
  semente: number;
}

const emendasFeitas = new Map<string, number[]>();

/** Onde cada peça de uma fiada começa. A fiada dá a volta em 16 metros. */
function emendas({ menor, maior, semente }: Assentamento, linha: number): number[] {
  const chave = `${menor} ${maior} ${semente} ${linha}`;
  const prontas = emendasFeitas.get(chave);
  if (prontas) return prontas;
  const volta = 2 * PASSO_EM_UNIDADES;
  const tamanhos: number[] = [];
  let soma = 0;
  for (let i = 0; soma < volta - maior; i++) {
    const tamanho = 2 * Math.round((menor + (maior - menor) * acaso(i, linha, semente)) / 2);
    tamanhos.push(tamanho);
    soma += tamanho;
  }
  // O que falta para fechar a volta é dividido por todas, em passos pares
  let falta = volta - soma;
  for (let i = 0; falta > 0; i = (i + 7) % tamanhos.length, falta -= 2) tamanhos[i]! += 2;
  let onde = 2 * Math.round(acaso(linha, 91, semente) * maior * 0.5);
  const comecos = tamanhos.map((tamanho) => (onde += tamanho) - tamanho);
  emendasFeitas.set(chave, comecos);
  return comecos;
}

/** Fiadas ao longo de x, com emendas desencontradas: serve para pedras, lajes e tábuas. */
export function lajeEm({ ux, uz }: PontoDoChao, assentamento: Assentamento): Laje {
  const { fiada } = assentamento;
  const porPasso = PASSO_EM_UNIDADES / fiada;
  const linhaInteira = Math.floor(uz / fiada);
  const voltas = Math.floor(linhaInteira / porPasso);
  const linha = linhaInteira - voltas * porPasso;
  const volta = 2 * PASSO_EM_UNIDADES;
  const comecos = emendas(assentamento, linha);
  const u = resto(ux - voltas * PASSO_EM_UNIDADES - comecos[0]!, volta) + comecos[0]!;
  let qual = comecos.length - 1;
  while (comecos[qual]! > u) qual--;
  const de = comecos[qual]!;
  const ate = comecos[qual + 1] ?? comecos[0]! + volta;
  const v = resto(uz, fiada);
  return { numero: linha * 256 + qual, daBorda: [u - de, ate - 1 - u, v, fiada - 1 - v], comprimento: ate - de };
}

/** Tela de um terreno: o que sai por um lado entra pelo outro. */
export class Ladrilho {
  readonly cores = new Int32Array(AREA_DO_TERRENO.largura * AREA_DO_TERRENO.altura);

  por(px: number, py: number, cor: number): void {
    const { largura, altura } = AREA_DO_TERRENO;
    this.cores[resto(Math.round(py), altura) * largura + resto(Math.round(px), largura)] = cor;
  }

  em(px: number, py: number): number {
    const { largura, altura } = AREA_DO_TERRENO;
    return this.cores[resto(py, altura) * largura + resto(px, largura)]!;
  }

  pintar(corEm: (p: PontoDoChao) => number): this {
    const { largura, altura } = AREA_DO_TERRENO;
    for (let py = 0; py < altura; py++) {
      for (let px = 0; px < largura; px++) this.cores[py * largura + px] = corEm(noChao(px, py));
    }
    return this;
  }

  /** Um ponto sorteado em cada casa de `lado` por `lado / 2` pixels, de cima para baixo. */
  espalhar(lado: number, semente: number, enfeitar: (px: number, py: number, sorte: number, i: number) => void): this {
    const { largura, altura } = AREA_DO_TERRENO;
    const alto = lado / 2;
    const pontos: [px: number, py: number, sorte: number, i: number][] = [];
    for (let j = 0; j < altura / alto; j++) {
      for (let i = 0; i < largura / lado; i++) {
        const px = Math.floor((i + acaso(i, j, semente)) * lado);
        const py = Math.floor((j + acaso(i, j, semente + 1)) * alto);
        pontos.push([px, py, acaso(i, j, semente + 2), i * 131 + j]);
      }
    }
    pontos.sort((a, b) => a[1] - b[1]).forEach((p) => enfeitar(...p));
    return this;
  }
}
