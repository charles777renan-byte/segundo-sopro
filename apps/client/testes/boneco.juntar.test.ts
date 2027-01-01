import { deflateSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { escreverCamada, type ParteDesenhada } from '../../../packages/arte/src/boneco/arquivo.ts';
import { descomprimir, lerCamada, type ParteAberta } from '../src/boneco/arquivo.ts';
import { juntar } from '../src/boneco/juntar.ts';

/** Uma parte com um desenho só, igual em todos os quadros. As letras são os números das cores. */
function parte(desenho: readonly string[], profundidade: number | readonly number[], lugar = { x: 0, y: 0, z: 0 }): ParteAberta {
  const [largura, altura] = [desenho[0]!.length, desenho.length];
  const cores = Uint8Array.from(desenho.join(''), Number);
  const fundo = (i: number) => (typeof profundidade === 'number' ? profundidade : profundidade[i]!);
  const desenhada: ParteDesenhada = {
    imagens: [{ largura, altura, x: 0, y: 0, cores, profundidades: Int8Array.from(cores, (_, i) => fundo(i)) }],
    quadros: [{ imagem: 0, ...lugar }],
  };
  return lerCamada(escreverCamada([desenhada])).partes[0]!;
}

// Cores 1 e 2 são de um material de linha 1; 3 e 4, de outro de linha 3; 9 é um olho
const CORES = { linhas: [0, 1, 1, 3, 3, 5, 5, 5, 5, 1], rosto: [9, 9] as const };
const linhasDe = (partes: ParteAberta[]): string[] => {
  const { largura, altura, indices } = juntar(partes, 1, CORES);
  return Array.from({ length: altura }, (_, y) => [...indices.subarray(y * largura, (y + 1) * largura)].join(''));
};

describe('arquivo da camada', () => {
  test('o que o gerador grava volta igual', async () => {
    const original: ParteDesenhada = {
      imagens: [
        { largura: 3, altura: 2, x: -7, y: -300, cores: Uint8Array.of(0, 5, 6, 7, 0, 8), profundidades: Int8Array.of(0, -3, 4, 127, 0, -128) },
        { largura: 1, altura: 1, x: 2, y: 3, cores: Uint8Array.of(1), profundidades: Int8Array.of(9) },
      ],
      quadros: [{ imagem: 1, x: -4, y: 300, z: -60 }, { imagem: undefined, x: 0, y: 0, z: 0 }, { imagem: 0, x: 1, y: 2, z: 3 }],
    };
    const comprimida = new Uint8Array(deflateSync(escreverCamada([original, original])));
    const { quadros, partes } = lerCamada(await descomprimir(comprimida));
    expect([quadros, partes.length]).toEqual([3, 2]);
    for (const p of partes) {
      expect([...p.imagem]).toEqual([2, 0, 1]);
      expect([[...p.x], [...p.y], [...p.z]]).toEqual([[-4, 0, 1], [300, 0, 2], [-60, 0, 3]]);
      expect([[...p.cantoX], [...p.cantoY]]).toEqual([[-7, 2], [-300, 3]]);
      expect([...p.cores]).toEqual([0, 5, 6, 7, 0, 8, 1]);
      expect([...p.profundidades]).toEqual([0, -3, 4, 127, 0, -128, 9]);
    }
  });

  test('recusa um arquivo cortado ou de outra versão', () => {
    const bytes = escreverCamada([{ imagens: [], quadros: [{ imagem: undefined, x: 0, y: 0, z: 0 }] }]);
    expect(() => lerCamada(bytes.subarray(0, bytes.length - 1))).toThrow(/cortada/);
    expect(() => lerCamada(Uint8Array.of(9, ...bytes.subarray(1)))).toThrow(/versão/);
  });
});

describe('junção por profundidade', () => {
  test('em cada pixel fica a parte mais próxima, venha ela antes ou depois', () => {
    const atras = parte(['222'], 0);
    const naFrente = parte(['040'], 2);
    expect(linhasDe([atras, naFrente])[1]).toBe('12421');
    expect(linhasDe([naFrente, atras])[1]).toBe('12421');
    expect(linhasDe([parte(['222'], 5), naFrente])[1]).toBe('12221');
  });

  test('na mesma profundidade, a última é a de fora e ganha', () => {
    expect(linhasDe([parte(['2'], 1), parte(['4'], 1)])[1]).toBe('343');
    expect(linhasDe([parte(['4'], 1), parte(['2'], 1)])[1]).toBe('121');
  });

  test('o lugar da âncora soma na posição e na profundidade', () => {
    const longe = parte(['4'], 0, { x: 0, y: 0, z: -9 });
    const perto = parte(['22'], -5, { x: 1, y: 0, z: 0 });
    // A linha separa as duas porque a de trás está bem longe
    expect(linhasDe([longe, perto])[1]).toBe('33221');
  });

  test('quem está bem atrás ganha uma linha na cor escura dele; quem está encostado, não', () => {
    const fundo = parte(['22222'], 0);
    expect(linhasDe([fundo, parte(['00400'], 3)])[1]).toBe('1214121');
    expect(linhasDe([fundo, parte(['00400'], 2)])[1]).toBe('1224221');
  });

  test('onde dois panos se cruzam, um pixel sozinho volta para quem está em volta', () => {
    const pano = parte(['222', '222', '222'], [5, 5, 5, 5, 3, 5, 5, 5, 5]);
    const outro = parte(['444', '444', '444'], 4);
    expect(linhasDe([pano, outro])[2]).toBe('12221');
    // Uma corda fina em diagonal não é um pixel sozinho
    const corda = parte(['400', '040', '004'], 6);
    expect(linhasDe([parte(['222', '222', '222'], 5), corda]).slice(1, 4)).toEqual(['34221', '12421', '12243']);
  });

  test('os olhos aparecem sem riscar o rosto em volta', () => {
    expect(linhasDe([parte(['222'], 0), parte(['090'], 5)])[1]).toBe('12921');
  });

  test('o contorno de fora cabe no quadro, e a âncora continua no mesmo ponto', () => {
    const folha = juntar([parte(['22', '22'], 0, { x: 3, y: -4, z: 0 })], 1, CORES);
    expect([folha.larguraDoQuadro, folha.alturaDoQuadro]).toEqual([7, 6]);
    expect([folha.ancoraX, folha.ancoraY]).toEqual([1, 5]);
    expect(folha.indices[(folha.ancoraY - 4) * folha.largura + folha.ancoraX + 3]).toBe(2);
  });
});
