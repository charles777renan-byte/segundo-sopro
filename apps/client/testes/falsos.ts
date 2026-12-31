import type { FolhaAnimada } from '../src/arte/carregar.ts';
import guia from '../src/arte/imagens/guia.json' with { type: 'json' };
import type { Marcas } from '../src/marcas.ts';

/** O guia é o de verdade; os pixels não importam nestes testes. */
export const folhaVazia = (nome: keyof typeof guia): FolhaAnimada => ({
  ...guia[nome],
  largura: 1,
  altura: 1,
  escala: 1,
  indices: new Uint8Array(1),
  paletas: [[0]],
});

export const SEM_MARCAS = { anel: () => {} } as unknown as Marcas;
