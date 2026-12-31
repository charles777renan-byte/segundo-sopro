import { lerPng } from '@segundo-sopro/arte/png';
import type { FolhaComPaleta, Movimentos } from './folha.ts';
import guia from './imagens/guia.json' with { type: 'json' };

/** Milissegundos por imagem. Depois disso, é melhor avisar do que esperar para sempre. */
const LIMITE_DA_ESPERA = 60_000;

type NomeDeImagem = keyof typeof guia;
export type FolhaAnimada = FolhaComPaleta & Movimentos;
export type Arte = Readonly<Record<NomeDeImagem, FolhaAnimada>>;

/** Uma imagem não chegou ou veio estragada. A mensagem já serve para mostrar a quem joga. */
export class ErroDeArte extends Error {
  constructor(nome: string, causa: unknown) {
    super(`A imagem "${nome}" do jogo não carregou. Confira a conexão e recarregue a página.`, { cause: causa });
  }
}

export async function carregarArte(): Promise<Arte> {
  const enderecos = import.meta.glob<string>('./imagens/*.png', { query: '?url', import: 'default', eager: true });
  const nomes = Object.keys(guia) as NomeDeImagem[];
  const folhas = await Promise.all(
    nomes.map(async (nome) => [nome, await carregarImagem(nome, enderecos[`./imagens/${nome}.png`] ?? '')] as const),
  );
  return Object.fromEntries(folhas) as Arte;
}

export async function carregarImagem(
  nome: NomeDeImagem,
  endereco: string,
  buscar: (endereco: string, opcoes: RequestInit) => Promise<Response> = fetch,
  limite = LIMITE_DA_ESPERA,
): Promise<FolhaAnimada> {
  const { outrasPaletas, ...daFolha } = guia[nome];
  try {
    const resposta = await buscar(endereco, { signal: AbortSignal.timeout(limite) });
    if (!resposta.ok) throw new Error(`O servidor respondeu ${resposta.status}`);
    const { largura, altura, indices, paleta } = await lerPng(new Uint8Array(await resposta.arrayBuffer()));
    if (largura !== daFolha.larguraDoQuadro * daFolha.colunas || altura !== daFolha.alturaDoQuadro * daFolha.linhas) {
      throw new Error('A imagem e o guia são de versões diferentes');
    }
    return { ...daFolha, largura, altura, indices, paletas: [paleta, ...outrasPaletas], escala: 1 };
  } catch (causa) {
    throw new ErroDeArte(nome, causa);
  }
}
