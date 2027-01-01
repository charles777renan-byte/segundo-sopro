// O formato dos arquivos do boneco, antes de comprimir. Quem lê é `apps/client/src/boneco/arquivo.ts`.
//
//   1 byte    versão
//   1 byte    quantas partes
//   2 bytes   quantos quadros
//   cada parte:
//     2 bytes          quantas imagens
//     largura, altura  1 byte por imagem, uma lista depois da outra
//     x, y             2 bytes por imagem: o canto em relação à âncora
//     imagem           2 bytes por quadro; o zero é nenhuma
//     x, y, z          2 bytes por quadro: onde a âncora está
//     cores            1 byte por pixel de cada imagem; o zero é vazio
//     profundidades    1 byte por pixel cheio: a diferença para o que `prever` espera

export const VERSAO = 2;

/** Um desenho recortado no menor retângulo. */
export interface ImagemDaParte {
  largura: number;
  altura: number;
  /** Canto do alto, à esquerda, em relação à âncora. */
  x: number;
  y: number;
  /** Número da cor na tabela; zero é vazio. */
  cores: Uint8Array;
  /** Passos de profundidade em relação à âncora. Só vale onde há cor. */
  profundidades: Int8Array;
}

export interface ParteDesenhada {
  imagens: readonly ImagemDaParte[];
  /** Em cada quadro, qual imagem e onde fica a âncora. Sem imagem, a parte não aparece. */
  quadros: readonly { imagem: number | undefined; x: number; y: number; z: number }[];
}

/**
 * A profundidade que os vizinhos já lidos fazem esperar: o plano que passa pelo da esquerda, o de cima e o
 * do canto, sem passar dos dois primeiros. `anterior` é a do último pixel cheio.
 */
export function prever(o: number, largura: number, cores: Uint8Array, fundos: Int8Array, anterior: number): number {
  const temEsquerda = o % largura > 0;
  const temCima = o >= largura;
  const esquerda = temEsquerda && cores[o - 1]! > 0 ? fundos[o - 1]! : undefined;
  const cima = temCima && cores[o - largura]! > 0 ? fundos[o - largura]! : undefined;
  if (esquerda === undefined || cima === undefined) return esquerda ?? cima ?? anterior;
  if (!temEsquerda || !temCima || !cores[o - largura - 1]) return esquerda;
  const plano = esquerda + cima - fundos[o - largura - 1]!;
  return Math.max(Math.min(esquerda, cima), Math.min(Math.max(esquerda, cima), plano));
}

export function escreverCamada(partes: readonly ParteDesenhada[]): Uint8Array<ArrayBuffer> {
  const bytes: number[] = [VERSAO, partes.length];
  const dois = (v: number) => bytes.push(v & 255, (v >> 8) & 255);
  dois(partes[0]!.quadros.length);
  for (const { imagens, quadros } of partes) {
    dois(imagens.length);
    for (const i of imagens) bytes.push(i.largura);
    for (const i of imagens) bytes.push(i.altura);
    for (const i of imagens) dois(i.x);
    for (const i of imagens) dois(i.y);
    for (const q of quadros) dois(q.imagem === undefined ? 0 : q.imagem + 1);
    for (const q of quadros) dois(q.x);
    for (const q of quadros) dois(q.y);
    for (const q of quadros) dois(q.z);
    for (const { cores } of imagens) for (const c of cores) bytes.push(c);
    for (const { largura, cores, profundidades } of imagens) {
      let anterior = 0;
      cores.forEach((cor, o) => {
        if (!cor) return;
        bytes.push((profundidades[o]! - prever(o, largura, cores, profundidades, anterior)) & 255);
        anterior = profundidades[o]!;
      });
    }
  }
  return Uint8Array.from(bytes);
}
