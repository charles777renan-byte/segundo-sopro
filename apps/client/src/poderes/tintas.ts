import type { FolhaAnimada } from '../arte/carregar.ts';
import guia from './imagens/guia.json' with { type: 'json' };
import { lerPng } from '@segundo-sopro/arte/png';

const IMAGENS = import.meta.glob<string>('./imagens/*.png', { query: '?url', import: 'default', eager: true });
export type ArteDaTinta = Readonly<Record<keyof typeof guia, FolhaAnimada>>;

/** O endereço pode ser um arquivo ou, na arena em um arquivo só, a própria imagem. */
async function bytes(endereco: string): Promise<Uint8Array<ArrayBuffer>> {
  if (endereco.startsWith('data:')) return Uint8Array.from(atob(endereco.slice(endereco.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  const resposta = await fetch(endereco);
  if (!resposta.ok) throw new Error(`O servidor respondeu ${resposta.status}`);
  return new Uint8Array(await resposta.arrayBuffer());
}

export async function carregarTintas(): Promise<ArteDaTinta> {
  const nomes = Object.keys(guia) as (keyof typeof guia)[];
  return Object.fromEntries(await Promise.all(nomes.map(async (nome) => {
    const { outrasPaletas, ...daFolha } = guia[nome];
    const { largura, altura, indices, paleta } = await lerPng(await bytes(IMAGENS[`./imagens/${nome}.png`]!));
    return [nome, { ...daFolha, largura, altura, indices, paletas: [paleta, ...outrasPaletas] }] as const;
  }))) as unknown as ArteDaTinta;
}
