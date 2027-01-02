import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import type { Folha } from './folhas.ts';
import type { GuiaDaFolha } from './guia.ts';
import { DE_ITENS } from './iconesDeItens.ts';
import { desenharIcone } from './icones.ts';
import { montarFolha } from './montagem.ts';
import { escreverPng } from './png.ts';
import * as I from './janelas/icones.ts';
import * as P from './janelas/pecas.ts';
import { AREA_DO_ICONE, Tela } from './telaDeIcone.ts';

// A pedra das janelas, os ícones do menu, os materiais e os sinais da bolsa. Separado do resto porque leva um segundo:
//   npm run arte:janelas

const SAIDA = fileURLToPath(new URL('../../../apps/client/src/janelas/imagens/', import.meta.url));
const area = (largura: number, altura = largura) => ({ largura, altura, ancoraX: 0, ancoraY: 0 });
const uma = (nomes: readonly string[]) => Object.fromEntries(nomes.map((n) => [n, 1]));
const folha = (a: Folha['area'], nomes: readonly string[], desenhar: (nome: string) => Int32Array): Folha => ({ area: a, animacoes: uma(nomes), direcoes: 1, inteira: true, desenhar });
const doFundo = (nome: ConstructorParameters<typeof Tela>[0]) => new Set<number>(new Tela(nome).cores);
const LINHA = { arma: 'guardiao', elmo: 'guardiao', peito: 'guardiao', botas: 'guardiao', capa: 'bolsa', amuleto: 'bolsa', anel: 'bolsa' } as const;

const FOLHAS: Readonly<Record<string, Folha>> = {
  janela: folha(area(P.JANELA.lado), ['janela'], P.janela),
  fundo: folha(area(P.FUNDO), ['fundo'], P.fundo),
  cabecalho: folha(area(P.CABECALHO.largura, P.CABECALHO.altura), ['cabecalho'], P.cabecalho),
  casas: folha(area(P.CASA), ['vazia', 'comum', 'incomum', 'rara', 'sobre'], (n) => P.casa(n as P.Casa)),
  botoes: folha(area(P.BOTAO_LARGO.largura, P.BOTAO_LARGO.altura), ['comum', 'sobre', 'forte', 'forteSobre', 'desligado'], (n) => P.botaoLargo(n as P.Botao)),
  abas: folha(area(P.ABA.largura, P.ABA.altura), ['aberta', 'fechada'], (n) => P.aba(n as 'aberta')),
  campo: folha(area(P.CAMPO.lado), ['campo'], P.campo),
  divisor: folha(area(P.DIVISOR.largura, P.DIVISOR.altura), ['divisor'], P.divisor),
  trilho: folha(area(P.TRILHO.largura, P.TRILHO.altura), ['trilho'], P.trilho),
  materiais: folha(AREA_DO_ICONE, Object.keys(I.MATERIAIS), (n) => I.MATERIAIS[n]!().cores),
  sinais: folha(I.AREA_DO_SINAL, I.NOMES_DOS_SINAIS_PEQUENOS, (n) => I.sinalPequeno(n as I.SinalPequeno)),
  menu: folha(I.AREA_DO_MENU, I.DO_MENU, (n) => I.doMenu(n as 'bolsa')),
  silhuetas: folha(AREA_DO_ICONE, I.SILHUETAS, (n) => {
    const linha = LINHA[n as keyof typeof LINHA];
    const cores = n === 'arma' ? desenharIcone('espada') : DE_ITENS[(linha === 'bolsa' ? n : `${n}-guardiao`) as keyof typeof DE_ITENS]().cores;
    return I.silhueta(cores, doFundo(linha));
  }),
};

mkdirSync(SAIDA, { recursive: true });
const guia: Record<string, GuiaDaFolha> = {};
for (const [nome, f] of Object.entries(FOLHAS)) {
  const desenhos = Object.keys(f.animacoes).map((animacao) => f.desenhar(animacao, 0, 0));
  const { imagem, guia: daFolha } = montarFolha(f, desenhos);
  guia[nome] = daFolha;
  const png = escreverPng(imagem, (bytes) => deflateSync(bytes, { level: 9 }));
  writeFileSync(`${SAIDA}${nome}.png`, png);
  console.log(`${nome}: ${desenhos.length} de ${daFolha.larguraDoQuadro}x${daFolha.alturaDoQuadro}, ${(png.length / 1024).toFixed(1)} kB`);
}
writeFileSync(`${SAIDA}guia.json`, `${JSON.stringify(guia, null, 1)}\n`);
