import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { deflateSync } from 'node:zlib';
import { ARENA_DE_HALMERE } from '@segundo-sopro/sim';
import { FOLHAS, type Folha } from './folhas.ts';
import type { GuiaDaFolha } from './guia.ts';
import { montarFolha } from './montagem.ts';
import { escreverPng } from './png.ts';

// Desenha as imagens do jogo. Sem nomes, refaz tudo; com nomes, só o pedido:
//   npm run arte
//   npm run arte -- guardiao rato

interface Tarefa {
  folha: string;
  animacao: string;
  quadro: number;
  direcao: number;
}

const SAIDA = fileURLToPath(new URL('../../../apps/client/src/arte/imagens/', import.meta.url));
const MAXIMO_DE_PROCESSOS = 9;

if (isMainThread) await gerarTudo(process.argv.slice(2));
else {
  parentPort!.on('message', ({ folha, animacao, quadro, direcao }: Tarefa) => {
    const { desenhar, direcoes } = FOLHAS[folha]!;
    const cores = desenhar(animacao, quadro, (direcao * Math.PI * 2) / direcoes);
    parentPort!.postMessage(cores, [cores.buffer as ArrayBuffer]);
  });
}

async function gerarTudo(pedidas: string[]): Promise<void> {
  const nomes = pedidas.length ? pedidas : Object.keys(FOLHAS);
  const desconhecida = nomes.find((nome) => !FOLHAS[nome]);
  if (desconhecida) throw new Error(`Não conheço "${desconhecida}". Existem: ${Object.keys(FOLHAS).join(', ')}`);
  const comeco = performance.now();
  mkdirSync(SAIDA, { recursive: true });

  const tarefas = nomes.flatMap((nome) => tarefasDe(nome, FOLHAS[nome]!));
  const desenhos = await distribuir(tarefas);

  const arquivoDoGuia = `${SAIDA}guia.json`;
  const guia: Record<string, GuiaDaFolha> = existsSync(arquivoDoGuia) ? JSON.parse(readFileSync(arquivoDoGuia, 'utf8')) : {};
  let onde = 0;
  for (const nome of nomes) {
    const folha = FOLHAS[nome]!;
    const quantos = tarefasDe(nome, folha).length;
    const { imagem, guia: daFolha } = montarFolha(folha, desenhos.slice(onde, onde + quantos));
    onde += quantos;
    guia[nome] = daFolha;
    const png = escreverPng(imagem, (bytes) => deflateSync(bytes, { level: 9 }));
    writeFileSync(`${SAIDA}${nome}.png`, png);
    const { larguraDoQuadro, alturaDoQuadro } = daFolha;
    console.log(
      `${nome}: ${quantos} quadros de ${larguraDoQuadro}x${alturaDoQuadro}, ${imagem.paleta.length} cores, ` +
        `imagem de ${imagem.largura}x${imagem.altura}, ${(png.length / 1024).toFixed(0)} kB`,
    );
  }
  // Um teste confere se o chão desenhado ainda é o da arena das regras
  if (nomes.includes('chao')) writeFileSync(`${SAIDA}arena.json`, `${JSON.stringify(ARENA_DE_HALMERE, null, 1)}\n`);
  const emOrdem = Object.fromEntries(Object.entries(guia).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(arquivoDoGuia, `${JSON.stringify(emOrdem, null, 1)}\n`);
  console.log(`Pronto em ${((performance.now() - comeco) / 1000).toFixed(1)} s`);
}

/** Direção por direção e, dentro dela, movimento por movimento: é a ordem dos quadros na imagem. */
function tarefasDe(nome: string, folha: Folha): Tarefa[] {
  return Array.from({ length: folha.direcoes }, (_, direcao) =>
    Object.entries(folha.animacoes).flatMap(([animacao, quantos]) =>
      Array.from({ length: quantos }, (_, quadro) => ({ folha: nome, animacao, quadro, direcao })),
    ),
  ).flat();
}

function distribuir(tarefas: readonly Tarefa[]): Promise<Int32Array[]> {
  const prontos: Int32Array[] = new Array(tarefas.length);
  const quantos = Math.min(MAXIMO_DE_PROCESSOS, Math.max(1, availableParallelism() - 2), tarefas.length);
  let proxima = 0;
  let faltam = tarefas.length;
  return new Promise((resolver, recusar) => {
    for (let i = 0; i < quantos; i++) {
      const processo = new Worker(new URL(import.meta.url));
      let atual = 0;
      const pedir = () => {
        if (proxima >= tarefas.length) return void processo.terminate();
        atual = proxima++;
        processo.postMessage(tarefas[atual]);
      };
      processo.on('message', (cores: Int32Array) => {
        prontos[atual] = cores;
        if (--faltam === 0) resolver(prontos);
        pedir();
      });
      processo.on('error', recusar);
      pedir();
    }
  });
}
