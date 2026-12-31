// PNG com paleta, sem depender do Node nem do navegador. O jogo precisa do número da cor de cada
// pixel, e o navegador só entrega a cor pronta: por isso a leitura é feita aqui.

export interface Imagem {
  largura: number;
  altura: number;
  /** Número da cor de cada pixel. O zero é o vazio. */
  indices: Uint8Array<ArrayBuffer>;
  /** Cores em 0xRRGGBB. */
  paleta: number[];
}

const ASSINATURA = [137, 80, 78, 71, 13, 10, 26, 10];
const COM_PALETA = 3;
const TABELA_DO_CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

function crc(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = TABELA_DO_CRC[(c ^ b) & 255]! ^ (c >>> 8);
  return ~c >>> 0;
}

function emendar(partes: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
  const tudo = new Uint8Array(partes.reduce((soma, p) => soma + p.length, 0));
  let onde = 0;
  for (const p of partes) {
    tudo.set(p, onde);
    onde += p.length;
  }
  return tudo;
}

/** `comprimir` recebe os bytes e devolve no formato zlib. Sem ele, os dados vão inteiros. */
export function escreverPng(
  { largura, altura, indices, paleta }: Imagem,
  comprimir: (bytes: Uint8Array) => Uint8Array = semComprimir,
): Uint8Array<ArrayBuffer> {
  if (paleta.length > 256) throw new Error(`A imagem tem ${paleta.length} cores; o PNG com paleta aceita 256`);
  const parte = (nome: string, dados: Uint8Array): Uint8Array => {
    const corpo = emendar([new TextEncoder().encode(nome), dados]);
    return emendar([emQuatroBytes(dados.length), corpo, emQuatroBytes(crc(corpo))]);
  };
  const linhas = new Uint8Array((largura + 1) * altura);
  for (let y = 0; y < altura; y++) linhas.set(indices.subarray(y * largura, (y + 1) * largura), y * (largura + 1) + 1);
  const cabecalho = emendar([emQuatroBytes(largura), emQuatroBytes(altura), Uint8Array.of(8, COM_PALETA, 0, 0, 0)]);
  return emendar([
    Uint8Array.from(ASSINATURA),
    parte('IHDR', cabecalho),
    parte('PLTE', Uint8Array.from(paleta.flatMap((c) => [c >> 16, (c >> 8) & 255, c & 255]))),
    parte('tRNS', Uint8Array.of(0)),
    parte('IDAT', comprimir(linhas)),
    parte('IEND', new Uint8Array()),
  ]);
}

function emQuatroBytes(n: number): Uint8Array {
  return Uint8Array.of(n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
}

function semComprimir(bytes: Uint8Array): Uint8Array {
  const blocos: Uint8Array[] = [Uint8Array.of(0x78, 0x01)];
  for (let i = 0; i < bytes.length || i === 0; i += 65535) {
    const bloco = bytes.subarray(i, i + 65535);
    const [baixo, alto] = [bloco.length & 255, bloco.length >> 8];
    blocos.push(Uint8Array.of(i + 65535 >= bytes.length ? 1 : 0, baixo, alto, baixo ^ 255, alto ^ 255), bloco);
  }
  let [a, b] = [1, 0];
  for (const v of bytes) {
    a = (a + v) % 65521;
    b = (b + a) % 65521;
  }
  return emendar([...blocos, emQuatroBytes(((b << 16) | a) >>> 0)]);
}

/** Lê só o que `escreverPng` grava: 8 bits, com paleta e sem filtros. */
export async function lerPng(bytes: Uint8Array): Promise<Imagem> {
  if (ASSINATURA.some((b, i) => bytes[i] !== b)) throw new Error('Isto não é um PNG');
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let [largura, altura] = [0, 0];
  let paleta: number[] = [];
  let acabou = false;
  const dados: Uint8Array[] = [];
  for (let i = 8; !acabou; ) {
    if (i + 12 > bytes.length) throw new Error('PNG cortado no meio');
    const tamanho = vista.getUint32(i);
    const nome = String.fromCharCode(...bytes.subarray(i + 4, i + 8));
    const parte = bytes.subarray(i + 8, i + 8 + tamanho);
    if (parte.length < tamanho) throw new Error('PNG cortado no meio');
    if (nome === 'IHDR') {
      largura = vista.getUint32(i + 8);
      altura = vista.getUint32(i + 12);
      if (parte[8] !== 8 || parte[9] !== COM_PALETA) throw new Error('Este PNG não usa paleta de 8 bits');
    } else if (nome === 'PLTE') {
      paleta = Array.from({ length: tamanho / 3 }, (_, c) => (parte[c * 3]! << 16) | (parte[c * 3 + 1]! << 8) | parte[c * 3 + 2]!);
    } else if (nome === 'IDAT') {
      dados.push(parte);
    }
    acabou = nome === 'IEND';
    i += tamanho + 12;
  }
  const linhas = await descomprimir(emendar(dados));
  if (linhas.length !== (largura + 1) * altura) throw new Error('PNG com tamanho errado');
  const indices = new Uint8Array(largura * altura);
  for (let y = 0; y < altura; y++) {
    const comeco = y * (largura + 1);
    if (linhas[comeco] !== 0) throw new Error('PNG com filtro que o jogo não lê');
    indices.set(linhas.subarray(comeco + 1, comeco + 1 + largura), y * largura);
  }
  return { largura, altura, indices, paleta };
}

async function descomprimir(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const fluxo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(fluxo).arrayBuffer());
}
