import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { escreverPng } from '../../src/png.ts';
import type { Pano } from './pano.ts';

const SAIDA = process.env['SAIDA']!;
mkdirSync(SAIDA, { recursive: true });
export function gravar(nome: string, pano: Pano): void {
  const paleta = [0];
  const numeros = new Map<number, number>();
  const indices = Uint8Array.from(pano.cores, (cor) => {
    if (cor < 0) return 0;
    if (!numeros.has(cor)) numeros.set(cor, paleta.push(cor) - 1);
    return numeros.get(cor)!;
  });
  const png = escreverPng({ largura: pano.largura, altura: pano.altura, indices, paleta }, (b) => deflateSync(b, { level: 9 }));
  writeFileSync(`${SAIDA}/${nome}.png`, png);
  console.log(nome, `${pano.largura}x${pano.altura}`, `${Math.round(png.length / 1024)} kB`);
}
const feitos: Record<string, () => Promise<void>> = {
  grande: async () => gravar('grande', (await import('./grande.ts')).pintarGrande()),
  mesa: async () => gravar('mesa', (await import('./mesa.ts')).pintarMesa()),
  ilhas: async () => gravar('ilhas', (await import('./ilhas.ts')).pintarIlhas()),
  pecas: async () => {
    for (const [nome, pano] of (await import('./pecas.ts')).pintarPecas()) gravar(nome, pano);
  },
};
for (const nome of process.argv.slice(2)) await feitos[nome]!();
