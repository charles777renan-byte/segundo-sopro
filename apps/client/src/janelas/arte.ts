import { lerPng } from '@segundo-sopro/arte/png';
import type { FolhaAnimada } from '../arte/carregar.ts';
import { pintarQuadro, recortar } from '../interface/pecas.ts';
import './janelas.css';
import guia from './imagens/guia.json' with { type: 'json' };

const IMAGENS = import.meta.glob<string>('./imagens/*.png', { query: '?inline', import: 'default', eager: true });
export type PecasNovas = Readonly<Record<keyof typeof guia, FolhaAnimada>>;
export const bytesDe = (endereco: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(endereco.slice(endereco.indexOf(',') + 1)), (c) => c.charCodeAt(0));

export async function carregarPecas(): Promise<PecasNovas> {
  const nomes = Object.keys(guia) as (keyof typeof guia)[];
  return Object.fromEntries(await Promise.all(nomes.map(async (nome) => {
    const { outrasPaletas, ...daFolha } = guia[nome];
    const { largura, altura, indices, paleta } = await lerPng(bytesDe(IMAGENS[`./imagens/${nome}.png`]!));
    return [nome, { ...daFolha, largura, altura, indices, paletas: [paleta, ...outrasPaletas] }] as const;
  }))) as unknown as PecasNovas;
}

/** Cada peça vira uma variável do estilo da página: `--r-casas-rara`. */
export function vestirPagina(pecas: PecasNovas): void {
  for (const folha of ['janela', 'fundo', 'cabecalho', 'casas', 'botoes', 'abas', 'campo', 'divisor', 'trilho'] as const) {
    for (const nome of Object.keys(pecas[folha].animacoes)) {
      document.documentElement.style.setProperty(`--r-${folha === nome ? nome : `${folha}-${nome}`}`, `url(${pintarQuadro(pecas[folha], nome).toDataURL()})`);
    }
  }
}
export { recortar };
