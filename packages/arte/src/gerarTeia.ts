import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { escreverPng } from './png.ts';
import { pintarMesa, pintarPecas, pintarSinais } from './teia/desenhos.ts';
import type { Pano } from './teia/pano.ts';

// Desenha a Mesa de Pedra da teia: npm run teia. Rode depois de mudar um ponto de lugar ou uma cor.

const SAIDA = fileURLToPath(new URL('../../../apps/client/src/arte/teia/', import.meta.url));
mkdirSync(SAIDA, { recursive: true });

function gravar(nome: string, pano: Pano): void {
  // O primeiro número da paleta é o vazio
  const paleta = [0];
  const numeros = new Map<number, number>();
  const indices = Uint8Array.from(pano.cores, (cor) => {
    if (cor < 0) return 0;
    if (!numeros.has(cor)) numeros.set(cor, paleta.push(cor) - 1);
    return numeros.get(cor)!;
  });
  if (paleta.length > 256) throw new Error(`"${nome}" tem ${paleta.length} cores. Cabem 256.`);
  const png = escreverPng({ largura: pano.largura, altura: pano.altura, indices, paleta }, (bytes) => deflateSync(bytes, { level: 9 }));
  writeFileSync(`${SAIDA}${nome}.png`, png);
  console.log(`${nome}: ${pano.largura}x${pano.altura}, ${paleta.length} cores, ${Math.round(png.length / 1024)} kB`);
}
gravar('mesa', pintarMesa());
gravar('pecas', pintarPecas());
gravar('sinais', pintarSinais());
