import type { ParteAberta } from './arquivo.ts';

// Junta as partes de um personagem em uma folha comum. Em cada pixel fica a parte mais próxima de quem
// olha; depois, as linhas são riscadas em volta do resultado, com a mesma regra do gerador de arte.

/** Passos de profundidade de diferença que merecem uma linha: 7,5 centímetros. */
const DEGRAU = 3;
const VAZIO = -32768;

export interface CoresDoBoneco {
  /** Para cada cor, o número da cor de linha do material dela. */
  linhas: ArrayLike<number>;
  /** Do primeiro ao último número dos olhos e da boca, que não riscam linhas em volta. */
  rosto: readonly [de: number, ate: number];
}

/** O que sai da junção. Vira uma `FolhaAnimada` com a paleta e os movimentos. */
export interface FolhaJunta {
  largura: number;
  altura: number;
  larguraDoQuadro: number;
  alturaDoQuadro: number;
  colunas: number;
  linhas: number;
  ancoraX: number;
  ancoraY: number;
  indices: Uint8Array<ArrayBuffer>;
}

interface Caixa {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** O menor retângulo em que nenhum quadro perde nada, já com a linha de fora. */
function caixaDe(partes: readonly ParteAberta[], quadros: number): Caixa {
  const caixa = { x0: 0, y0: 0, x1: 0, y1: 0 };
  for (const p of partes) {
    for (let q = 0; q < quadros; q++) {
      const i = p.imagem[q]! - 1;
      if (i < 0) continue;
      const x = p.x[q]! + p.cantoX[i]!;
      const y = p.y[q]! + p.cantoY[i]!;
      caixa.x0 = Math.min(caixa.x0, x);
      caixa.y0 = Math.min(caixa.y0, y);
      caixa.x1 = Math.max(caixa.x1, x + p.larguras[i]!);
      caixa.y1 = Math.max(caixa.y1, y + p.alturas[i]!);
    }
  }
  return { x0: caixa.x0 - 1, y0: caixa.y0 - 1, x1: caixa.x1 + 1, y1: caixa.y1 + 1 };
}

/** As partes vêm de dentro para fora: na mesma profundidade, a última ganha. */
export function juntar(partes: readonly ParteAberta[], quadros: number, { linhas: linhaDa, rosto }: CoresDoBoneco, maiorLado = 8192): FolhaJunta {
  const caixa = caixaDe(partes, quadros);
  const [l, a] = [caixa.x1 - caixa.x0, caixa.y1 - caixa.y0];
  const colunas = Math.max(1, Math.min(quadros, Math.ceil(Math.sqrt((quadros * a) / l)), Math.floor(maiorLado / l)));
  const linhas = Math.ceil(quadros / colunas);
  const largura = colunas * l;
  const altura = linhas * a;
  if (altura > maiorLado) throw new Error(`O boneco ficou com ${altura} pixels de altura; o máximo é ${maiorLado}`);

  const indices = new Uint8Array(largura * altura);
  // Uma beirada de um pixel poupa conferir se o vizinho existe
  const passo = l + 2;
  const perto = new Int16Array(passo * (a + 2));
  const cores = new Uint8Array(passo * (a + 2));
  const donos = new Uint8Array(passo * (a + 2));
  // Quem ficou em segundo lugar, para quando o primeiro for só um pixel solto
  const pertoDois = new Int16Array(passo * (a + 2));
  const coresDois = new Uint8Array(passo * (a + 2));
  const donosDois = new Uint8Array(passo * (a + 2));
  const vizinhos = [1, -1, passo, -passo] as const;
  const emVolta = [...vizinhos, passo + 1, passo - 1, 1 - passo, -1 - passo] as const;

  for (let q = 0; q < quadros; q++) {
    perto.fill(VAZIO);
    cores.fill(0);
    pertoDois.fill(VAZIO);
    coresDois.fill(0);
    let [x0, y0, x1, y1] = [l, a, 0, 0];
    for (let k = 0; k < partes.length; k++) {
      const p = partes[k]!;
      const i = p.imagem[q]! - 1;
      if (i < 0) continue;
      const largo = p.larguras[i]!;
      const alto = p.alturas[i]!;
      const x = p.x[q]! + p.cantoX[i]! - caixa.x0;
      const y = p.y[q]! + p.cantoY[i]! - caixa.y0;
      const z = p.z[q]!;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x + largo);
      y1 = Math.max(y1, y + alto);
      let de = p.comecos[i]!;
      for (let b = 0; b < alto; b++) {
        let o = (y + b + 1) * passo + x + 1;
        for (let c = 0; c < largo; c++, de++, o++) {
          const cor = p.cores[de]!;
          if (cor === 0) continue;
          const fundo = z + p.profundidades[de]!;
          if (fundo < perto[o]!) {
            if (fundo < pertoDois[o]!) continue;
            pertoDois[o] = fundo;
            coresDois[o] = cor;
            donosDois[o] = k;
            continue;
          }
          pertoDois[o] = perto[o]!;
          coresDois[o] = cores[o]!;
          donosDois[o] = donos[o]!;
          perto[o] = fundo;
          cores[o] = cor;
          donos[o] = k;
        }
      }
    }
    // Dois panos quase na mesma profundidade se furam em pixels soltos: some quem não tem companhia
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const o = (y + 1) * passo + x + 1;
        if (coresDois[o] === 0 || (cores[o]! >= rosto[0] && cores[o]! <= rosto[1])) continue;
        let [meus, dele] = [0, 0];
        for (const v of emVolta) {
          if (cores[o + v] === 0) continue;
          if (donos[o + v] === donos[o]) meus++;
          else if (donos[o + v] === donosDois[o]) dele++;
        }
        if (meus > 0 || dele < 5) continue;
        cores[o] = coresDois[o]!;
        donos[o] = donosDois[o]!;
        perto[o] = pertoDois[o]!;
      }
    }
    const canto = Math.floor(q / colunas) * a * largura + (q % colunas) * l;
    for (let y = Math.max(0, y0 - 1); y < Math.min(a, y1 + 1); y++) {
      for (let x = Math.max(0, x0 - 1); x < Math.min(l, x1 + 1); x++) {
        const o = (y + 1) * passo + x + 1;
        const cor = cores[o]!;
        let saida = cor;
        if (cor === 0) {
          // Contorno de fora, na cor escura de quem está ao lado; de preferência, de quem está em cima
          for (const v of vizinhos) if (cores[o + v]! > 0) saida = linhaDa[cores[o + v]!]!;
        } else if (cor < rosto[0] || cor > rosto[1]) {
          for (const v of vizinhos) {
            const outra = cores[o + v]!;
            if (outra === 0 || donos[o + v] === donos[o] || perto[o + v]! - perto[o]! < DEGRAU) continue;
            if (outra >= rosto[0] && outra <= rosto[1]) continue;
            saida = linhaDa[cor]!;
            break;
          }
        }
        if (saida > 0) indices[canto + y * largura + x] = saida;
      }
    }
  }
  return { largura, altura, larguraDoQuadro: l, alturaDoQuadro: a, colunas, linhas, ancoraX: -caixa.x0, ancoraY: -caixa.y0, indices };
}
