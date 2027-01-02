import { lerPng } from '@segundo-sopro/arte/png';
import type { FolhaAnimada } from '../arte/carregar.ts';
import guia from './imagens/guia.json' with { type: 'json' };

const IMAGENS = import.meta.glob<string>('./imagens/*.png', { query: '?inline', import: 'default', eager: true });
export type ArteDaAmostra = Readonly<Record<keyof typeof guia, FolhaAnimada>>;

/** O endereço já traz a imagem dentro dele. */
export const bytesDe = (endereco: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(endereco.slice(endereco.indexOf(',') + 1)), (c) => c.charCodeAt(0));

export async function carregarAmostra(): Promise<ArteDaAmostra> {
  const nomes = Object.keys(guia) as (keyof typeof guia)[];
  const folhas = await Promise.all(nomes.map(async (nome) => {
    const { outrasPaletas, ...daFolha } = guia[nome];
    const { largura, altura, indices, paleta } = await lerPng(bytesDe(IMAGENS[`./imagens/${nome}.png`]!));
    return [nome, { ...daFolha, largura, altura, indices, paletas: [paleta, ...outrasPaletas] }] as const;
  }));
  return Object.fromEntries(folhas) as unknown as ArteDaAmostra;
}
