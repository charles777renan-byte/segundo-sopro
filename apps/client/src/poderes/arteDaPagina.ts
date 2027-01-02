import { carregarImagem, type Arte } from '../arte/carregar.ts';
import guia from '../arte/imagens/guia.json' with { type: 'json' };

// A arte para as páginas que abrem sem o servidor do jogo.

const IMAGENS = import.meta.glob<string>(
  '../arte/imagens/{guardiao,cacador,arcanista,rato,espantalho,desertor,lobo,rezadeira,capitao,sussurro,choro,carrasco,labaredas,explosao,flechas,bolasDeFogo,lagrima,chuva,chao,muros,cercas,feno,trigo,enfeites,corvo,semente,espinhos,sino,gelo,lua,poco,jorro,bafo,clarao,iconesDePoderes}.png',
  { query: '?inline', import: 'default', eager: true },
);

/** As imagens vêm dentro da página: não há nada para buscar. */
export async function carregarArteDaPagina(): Promise<Arte> {
  const deDentro = async (endereco: string) => {
    if (!endereco.startsWith('data:')) return fetch(endereco);
    return new Response(Uint8Array.from(atob(endereco.slice(endereco.indexOf(',') + 1)), (c) => c.charCodeAt(0)));
  };
  const nomes = (Object.keys(guia) as (keyof typeof guia)[]).filter((nome) => IMAGENS[`../arte/imagens/${nome}.png`]);
  const folhas = await Promise.all(nomes.map(async (nome) => [nome, await carregarImagem(nome, IMAGENS[`../arte/imagens/${nome}.png`]!, deDentro)] as const));
  return Object.fromEntries(folhas) as Arte;
}
