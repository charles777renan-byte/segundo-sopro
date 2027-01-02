import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { deflateSync } from 'node:zlib';
import type { TipoDeArma } from '@segundo-sopro/sim';
import { escreverCamada, type ParteDesenhada } from './boneco/arquivo.ts';
import { CAMADAS, PARA_COMPARAR, type Camada } from './boneco/camadas.ts';
import { desenharParte, mirandoAndando, DIRECOES, emendarDirecoes, MOVIMENTOS, posesDe } from './boneco/desenharParte.ts';
import { PASSO } from './boneco/encaixe.ts';
import { PALETA } from './boneco/paleta.ts';
import { gerarRetrato } from './gerarRetrato.ts';

// Desenha as camadas do personagem. Sem nomes, refaz tudo; com nomes, só o pedido. Um nome com * no fim
// pega todas as que começam assim, e espada, arco ou cajado limitam ao movimento da arma:
//   npm run boneco
//   npm run boneco -- cabelo-* capaDeLa espada
// O retrato redondo é feito das mesmas peças, e vai junto. Sozinho: npm run boneco -- retrato

interface Tarefa {
  arma: TipoDeArma;
  camada: string;
  parte: string;
  direcao: number;
}

const SAIDA = process.env['BONECO_SAIDA'] ?? fileURLToPath(new URL('../../../apps/client/src/arte/boneco/', import.meta.url));
const MAXIMO_DE_PROCESSOS = 9;
const TIPOS_DE_ARMA = Object.keys(MOVIMENTOS) as TipoDeArma[];
const TODAS: Readonly<Record<string, Camada>> = process.env['BONECO_COMPARAR'] ? { ...CAMADAS, ...PARA_COMPARAR } : CAMADAS;

if (isMainThread) await gerarTudo(process.argv.slice(2));
else {
  const poses = new Map<TipoDeArma, ReturnType<typeof posesDe>>();
  parentPort!.on('message', ({ arma, camada, parte, direcao }: Tarefa) => {
    const dela = poses.get(arma) ?? posesDe(arma);
    poses.set(arma, dela);
    parentPort!.postMessage(desenharParte(TODAS[camada]!.partes[parte]!, dela, direcao, mirandoAndando(arma)));
  });
}

async function gerarTudo(pedidos: readonly string[]): Promise<void> {
  const comeco = performance.now();
  if (pedidos.length === 0 || pedidos.includes('retrato')) gerarRetrato();
  if (pedidos.length > 0 && pedidos.every((p) => p === 'retrato')) return;
  const soArmas = TIPOS_DE_ARMA.filter((arma) => pedidos.includes(arma));
  const nomes = pedidos.filter((p) => p !== 'retrato' && !(TIPOS_DE_ARMA as readonly string[]).includes(p));
  const pedida = (nome: string) => nomes.length === 0 || nomes.some((n) => (n.endsWith('*') ? nome.startsWith(n.slice(0, -1)) : n === nome));
  const escolhidas = Object.keys(TODAS).filter(pedida);
  const sobra = nomes.find((n) => !n.endsWith('*') && !TODAS[n]);
  if (sobra || escolhidas.length === 0) throw new Error(`Não conheço "${sobra ?? nomes.join(' ')}". Existem: ${Object.keys(TODAS).join(', ')}`);

  mkdirSync(SAIDA, { recursive: true });
  gravarGuia();
  const trabalhos = (soArmas.length ? soArmas : TIPOS_DE_ARMA).flatMap((arma) =>
    escolhidas.filter((nome) => (TODAS[nome]!.arma ?? arma) === arma).map((camada) => ({ arma, camada })),
  );
  const tarefas = trabalhos.flatMap(({ arma, camada }) =>
    Object.keys(TODAS[camada]!.partes).flatMap((parte) =>
      Array.from({ length: DIRECOES }, (_, direcao): Tarefa => ({ arma, camada, parte, direcao })),
    ),
  );
  const esperando = new Map<string, { falta: number; prontas: ParteDesenhada[] }>();
  for (const { arma, camada } of trabalhos) {
    esperando.set(`${arma}/${camada}`, { falta: Object.keys(TODAS[camada]!.partes).length * DIRECOES, prontas: [] });
  }
  // Cada arquivo é gravado assim que fica pronto: parar no meio não perde o que já foi feito
  await distribuir(tarefas, ({ arma, camada, parte, direcao }, desenho) => {
    const dela = esperando.get(`${arma}/${camada}`)!;
    const partes = Object.keys(TODAS[camada]!.partes);
    dela.prontas[partes.indexOf(parte) * DIRECOES + direcao] = desenho;
    if (--dela.falta > 0) return;
    gravar(arma, camada, partes.map((_, i) => emendarDirecoes(dela.prontas.slice(i * DIRECOES, (i + 1) * DIRECOES))));
    dela.prontas = [];
  });
  if (!process.env['BONECO_COMPARAR']) limpar();
  console.log(`Pronto em ${((performance.now() - comeco) / 1000).toFixed(0)} s`);
}

function gravar(arma: TipoDeArma, camada: string, partes: ParteDesenhada[]): void {
  mkdirSync(`${SAIDA}${arma}`, { recursive: true });
  const bytes = deflateSync(escreverCamada(partes), { level: 9, memLevel: 9 });
  writeFileSync(`${SAIDA}${arma}/${camada}.bin`, bytes);
  const imagens = partes.map((p) => p.imagens.length).join('+');
  console.log(`${arma}/${camada}: ${imagens} desenhos em ${partes[0]!.quadros.length} quadros, ${(bytes.length / 1024).toFixed(0)} kB`);
}

/** Tira os arquivos de camadas que não existem mais. */
function limpar(): void {
  for (const arma of TIPOS_DE_ARMA) {
    if (!existsSync(`${SAIDA}${arma}`)) continue;
    for (const arquivo of readdirSync(`${SAIDA}${arma}`)) {
      if (arquivo.endsWith('.bin') && !CAMADAS[arquivo.slice(0, -4)]) rmSync(`${SAIDA}${arma}/${arquivo}`);
    }
  }
}

/** O que o jogo precisa saber antes de baixar qualquer camada. */
function gravarGuia(): void {
  const movimentos = Object.fromEntries(
    TIPOS_DE_ARMA.map((arma) => {
      let porDirecao = 0;
      const animacoes: Record<string, [number, number]> = {};
      for (const [nome, { quadros }] of Object.entries(MOVIMENTOS[arma])) {
        animacoes[nome] = [porDirecao, quadros];
        porDirecao += quadros;
      }
      return [arma, { direcoes: DIRECOES, porDirecao, animacoes }];
    }),
  );
  const camadas = Object.fromEntries(
    Object.entries(TODAS).map(([nome, { arma, partes }]) => [nome, { ...(arma ? { arma } : {}), partes: Object.keys(partes) }]),
  );
  const guia = `${JSON.stringify({ passo: PASSO, paleta: PALETA, movimentos, camadas }, null, 1)}\n`;
  const arquivo = `${SAIDA}guia.json`;
  if (!existsSync(arquivo) || readFileSync(arquivo, 'utf8') !== guia) writeFileSync(arquivo, guia);
}

function distribuir(tarefas: readonly Tarefa[], receber: (tarefa: Tarefa, desenho: ParteDesenhada) => void): Promise<void> {
  const quantos = Math.min(MAXIMO_DE_PROCESSOS, Math.max(1, availableParallelism() - 2), tarefas.length);
  let proxima = 0;
  let faltam = tarefas.length;
  return new Promise((resolver, recusar) => {
    for (let i = 0; i < quantos; i++) {
      const processo = new Worker(new URL(import.meta.url));
      let atual: Tarefa;
      const pedir = () => {
        if (proxima >= tarefas.length) return void processo.terminate();
        atual = tarefas[proxima++]!;
        processo.postMessage(atual);
      };
      processo.on('message', (desenho: ParteDesenhada) => {
        receber(atual, desenho);
        if (--faltam === 0) resolver();
        pedir();
      });
      processo.on('error', recusar);
      pedir();
    }
  });
}
