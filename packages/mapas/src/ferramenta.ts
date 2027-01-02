// npm run mapas: lê as plantas, gera os mapas prontos, confere e grava uma imagem de cada um.
import { readFileSync, writeFileSync } from 'node:fs';
import { conferirMapa } from './conferir.ts';
import { gerarMapa } from './gerar.ts';
import { mostrarMapa } from './mostrar.ts';
import { IDS_DE_MAPA, type IdDeMapa, type Planta } from './tipos.ts';

const pasta = (caminho: string) => new URL(`../${caminho}`, import.meta.url);
const pedidos = process.argv.slice(2);
const estranho = pedidos.find((p) => !(IDS_DE_MAPA as readonly string[]).includes(p));
if (estranho) throw new Error(`Não existe o mapa "${estranho}". Os que existem: ${IDS_DE_MAPA.join(', ')}`);

let erros = 0;
for (const id of pedidos.length > 0 ? (pedidos as IdDeMapa[]) : IDS_DE_MAPA) {
  const inicio = performance.now();
  const mapa = gerarMapa(JSON.parse(readFileSync(pasta(`plantas/${id}.json`), 'utf8')) as Planta);
  const problemas = conferirMapa(mapa);
  writeFileSync(pasta(`prontos/${id}.json`), JSON.stringify(mapa));
  writeFileSync(pasta(`imagens/${id}.png`), await mostrarMapa(mapa));
  erros += problemas.length;
  console.log(`${mapa.nome}: ${mapa.objetos.length} objetos, ${mapa.obstaculos.length} obstáculos, ${Math.round(performance.now() - inicio)} ms`);
  for (const problema of problemas) console.log(`  ERRO ${problema}`);
}
if (erros > 0) process.exitCode = 1;
