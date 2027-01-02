import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { escreverCamada, type ParteDesenhada } from './boneco/arquivo.ts';
import { FUNDOS } from './interface/fichas.ts';
import { hex } from './material.ts';
import { CAMADAS_DO_RETRATO } from './retrato/camadas.ts';
import { NUMERO_DA_LETRA, NUMEROS_DO_FUNDO, PALETA_DO_RETRATO } from './retrato/cores.ts';
import { desenharMoldura, desenharParteDoRetrato } from './retrato/desenharRetrato.ts';
import { QUANTOS_ROSTOS } from './retrato/rostos.ts';

// Desenha o retrato de quem joga, em camadas, em um arquivo só. Roda junto de `npm run boneco`, ou sozinho:
//   npm run boneco -- retrato

const SAIDA = fileURLToPath(new URL('../../../apps/client/src/arte/retrato/', import.meta.url));
const cores = ([escuro, claro]: readonly [string, string]) => [hex(escuro), hex(claro)];

export function gerarRetrato(): void {
  const partes: ParteDesenhada[] = [desenharMoldura()];
  // O número de cada parte no arquivo; a moldura é a zero. Parte que não aparece não entra
  const camadas: Record<string, Record<string, number>> = {};
  for (const [nome, daCamada] of Object.entries(CAMADAS_DO_RETRATO)) {
    camadas[nome] = {};
    for (const [parte, versoes] of Object.entries(daCamada)) {
      const desenho = desenharParteDoRetrato(versoes);
      if (desenho.imagens.length) camadas[nome][parte] = partes.push(desenho) - 1;
    }
  }
  if (partes.length > 255) throw new Error(`O retrato tem ${partes.length} partes; cabem 255`);
  const guia = {
    paleta: PALETA_DO_RETRATO,
    letras: NUMERO_DA_LETRA,
    fundo: NUMEROS_DO_FUNDO,
    fundos: { espada: cores(FUNDOS.azul), arco: cores(FUNDOS.verde), cajado: cores(FUNDOS.roxo) },
    rostos: QUANTOS_ROSTOS,
    camadas,
  };
  mkdirSync(SAIDA, { recursive: true });
  const bytes = deflateSync(escreverCamada(partes), { level: 9, memLevel: 9 });
  writeFileSync(`${SAIDA}camadas.bin`, bytes);
  writeFileSync(`${SAIDA}guia.json`, `${JSON.stringify(guia, null, 1)}\n`);
  console.log(`retrato: ${partes.length} partes, ${PALETA_DO_RETRATO.cores.length} cores, ${(bytes.length / 1024).toFixed(0)} kB`);
}
