// Lê as camadas que `packages/arte/src/boneco/arquivo.ts` grava. O formato está descrito lá.

const VERSAO = 2;

/** Uma parte de uma camada, aberta: todas as imagens emendadas e onde cada uma começa. */
export interface ParteAberta {
  larguras: Uint8Array;
  alturas: Uint8Array;
  /** Canto de cada imagem em relação à âncora. */
  cantoX: Int16Array;
  cantoY: Int16Array;
  /** Onde a imagem começa em `cores` e `profundidades`. */
  comecos: Uint32Array;
  /** Em cada quadro, a imagem mais um; zero é nenhuma. */
  imagem: Uint16Array;
  x: Int16Array;
  y: Int16Array;
  z: Int16Array;
  /** Número da cor; zero é vazio. */
  cores: Uint8Array;
  profundidades: Int8Array;
}

export interface CamadaAberta {
  quadros: number;
  partes: ParteAberta[];
}

export function lerCamada(bytes: Uint8Array): CamadaAberta {
  if (bytes[0] !== VERSAO) throw new Error('A camada do boneco é de outra versão');
  let onde = 2;
  const um = (quantos: number): Uint8Array => {
    if (onde + quantos > bytes.length) throw new Error('Camada do boneco cortada no meio');
    return bytes.subarray(onde, (onde += quantos));
  };
  const dois = (quantos: number): Uint16Array => {
    const pares = um(quantos * 2);
    return Uint16Array.from({ length: quantos }, (_, i) => pares[i * 2]! | (pares[i * 2 + 1]! << 8));
  };
  const comSinal = (quantos: number): Int16Array => Int16Array.from(dois(quantos), (v) => (v << 16) >> 16);

  const quadros = dois(1)[0]!;
  const partes = Array.from({ length: bytes[1]! }, (): ParteAberta => {
    const imagens = dois(1)[0]!;
    const [larguras, alturas] = [um(imagens), um(imagens)];
    const [cantoX, cantoY] = [comSinal(imagens), comSinal(imagens)];
    const imagem = dois(quadros);
    const [x, y, z] = [comSinal(quadros), comSinal(quadros), comSinal(quadros)];
    const comecos = new Uint32Array(imagens + 1);
    for (let i = 0; i < imagens; i++) comecos[i + 1] = comecos[i]! + larguras[i]! * alturas[i]!;
    const cores = um(comecos[imagens]!);
    const profundidades = new Int8Array(cores.length);
    for (let i = 0; i < imagens; i++) {
      const largura = larguras[i]!;
      const comeco = comecos[i]!;
      let anterior = 0;
      for (let o = comeco; o < comecos[i + 1]!; o++) {
        if (!cores[o]) continue;
        // A mesma conta de quem gravou: o plano que passa pelos vizinhos já lidos
        const temEsquerda = (o - comeco) % largura > 0;
        const temCima = o - largura >= comeco;
        const esquerda = temEsquerda && cores[o - 1] ? profundidades[o - 1]! : undefined;
        const cima = temCima && cores[o - largura] ? profundidades[o - largura]! : undefined;
        let esperada = esquerda ?? cima ?? anterior;
        if (esquerda !== undefined && cima !== undefined && cores[o - largura - 1]) {
          const plano = esquerda + cima - profundidades[o - largura - 1]!;
          esperada = Math.max(Math.min(esquerda, cima), Math.min(Math.max(esquerda, cima), plano));
        }
        if (onde >= bytes.length) throw new Error('Camada do boneco cortada no meio');
        profundidades[o] = esperada + bytes[onde++]!;
        anterior = profundidades[o]!;
      }
    }
    return { larguras, alturas, cantoX, cantoY, comecos, imagem, x, y, z, cores, profundidades };
  });
  return { quadros, partes };
}

export async function descomprimir(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const fluxo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(fluxo).arrayBuffer());
}
