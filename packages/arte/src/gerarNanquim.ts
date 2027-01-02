import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { CORES_DA_CORRENTE } from './correntes.ts';
import { corvo, doModelo } from './efeitos/poderes.ts';
import type { Folha } from './folhas.ts';
import type { GuiaDaFolha } from './guia.ts';
import { hex } from './material.ts';
import { Modelo } from './modelo.ts';
import { montarFolha } from './montagem.ts';
import { TINTAS } from './nanquim/cores.ts';
import * as T from './nanquim/tinta.ts';
import { escreverPng } from './png.ts';

// A tinta dos poderes. Separada das outras imagens porque leva meio minuto:
//   npm run arte:nanquim
//   npm run arte:nanquim -- palavras

const SAIDA = fileURLToPath(new URL('../../../apps/client/src/poderes/imagens/', import.meta.url));

/** Cada folha serve a todas as correntes: só a cor de destaque muda. A primeira já vem na folha. */
const variacoes = TINTAS.slice(1).map((nome) => {
  if (nome === 'sopro') return new Map([[T.COR, 0x2bbcb4], [T.COR_FUNDA, 0x157c88]]);
  const tons = CORES_DA_CORRENTE[nome].map(hex);
  const claro = nome === 'veu' || nome === 'raiz' ? 3 : 2;
  return new Map([[T.COR, tons[claro]!], [T.COR_FUNDA, tons[1]!]]);
});
const jeitos = (quadros: number) => ({ um: quadros, dois: quadros, tres: quadros });
const qual = (nome: string) => ['um', 'dois', 'tres'].indexOf(nome);

/** O mesmo modelo, maior. */
function crescer(modelo: Modelo, k: number): Modelo {
  const grande = new Modelo();
  const vezes = (v: readonly [number, number, number]) => [v[0] * k, v[1] * k, v[2] * k] as const;
  grande.grupos.splice(0, 1, ...modelo.grupos.map((g) => g * k));
  for (const p of modelo.pecas) {
    const comum = { centro: vezes(p.centro), raio: p.raio * k };
    if (p.forma === 'cone') grande.pecas.push({ ...p, ...comum, a: vezes(p.a), ate: vezes(p.ate), ra: p.ra * k, rb: p.rb * k, l2: p.l2 * k * k, a2: p.a2 * k * k });
    else if (p.forma === 'ovo') grande.pecas.push({ ...p, ...comum, base: { ...p.base, o: vezes(p.base.o) }, raios: vezes(p.raios) });
    else grande.pecas.push({ ...p, ...comum, base: { ...p.base, o: vezes(p.base.o) }, meia: vezes(p.meia), quina: p.quina * k });
  }
  return grande;
}
const AREA_DO_CORVO_DE_TINTA = { largura: 180, altura: 180, ancoraX: 90, ancoraY: 90 };
/** Só a silhueta, em tinta, com o fio de papel em volta e os olhos acesos. */
function emTinta(cores: Int32Array, largura: number): Int32Array {
  const claro = (c: number) => ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
  return cores.map((c, i) => {
    if (c >= 0) return claro(c) > 0.84 ? T.PAPEL : claro(c) > 0.55 ? T.COR : T.TINTA;
    return [i - 1, i + 1, i - largura, i + largura].some((j) => (cores[j] ?? -1) >= 0) ? T.PAPEL : -1;
  });
}

const FOLHAS: Readonly<Record<string, Folha>> = {
  estouro: { area: T.AREA_DO_ESTOURO, animacoes: jeitos(T.QUADROS_DO_ESTOURO), direcoes: 1, variacoes, desenhar: (nome, i) => T.estouro(qual(nome), i) },
  /** Para os golpes em série: o grande fica para o que decide. */
  estouroMenor: { area: T.AREA_DO_ESTOURO, animacoes: jeitos(T.QUADROS_DO_ESTOURO), direcoes: 1, variacoes, desenhar: (nome, i) => T.estouro(qual(nome), i, 0.56) },
  risco: { area: T.AREA_DO_RISCO, animacoes: { risco: T.QUADROS_DO_RISCO }, direcoes: T.DIRECOES_DO_RISCO, variacoes, desenhar: (_, i, giro) => T.risco(i, giro) },
  respingo: {
    area: T.AREA_DO_RESPINGO, animacoes: Object.fromEntries(Array.from({ length: T.JEITOS_DO_RESPINGO }, (_, k) => [`r${k}`, T.SECAGEM_DO_RESPINGO])), direcoes: 1,
    desenhar: (nome, i) => T.respingo(Number(nome.slice(1)), i),
  },
  luaDeTinta: { area: T.AREA_DA_LUA_DE_TINTA, animacoes: { girar: T.QUADROS_DA_LUA_DE_TINTA }, direcoes: 1, variacoes, desenhar: (_, i) => T.luaDeTinta(i) },
  espinho: { area: T.AREA_DO_ESPINHO, animacoes: { brotar: T.QUADROS_DO_ESPINHO }, direcoes: 1, variacoes, desenhar: (_, i) => T.espinho(i) },
  vagalhao: { area: T.AREA_DO_VAGALHAO, animacoes: { subir: T.QUADROS_DO_VAGALHAO }, direcoes: 1, variacoes, desenhar: (_, i) => T.vagalhao(i) },
  rolo: { area: T.AREA_DO_ROLO, animacoes: jeitos(T.QUADROS_DO_ROLO), direcoes: 1, variacoes, desenhar: (nome, i) => T.rolo(qual(nome), i) },
  palavras: {
    area: T.AREA_DAS_PALAVRAS, animacoes: Object.fromEntries(Object.keys(T.PALAVRAS).map((p) => [p, T.QUADROS_DAS_PALAVRAS])), direcoes: 1, variacoes,
    desenhar: (nome, i) => T.palavra(nome as keyof typeof T.PALAVRAS, i),
  },
  corvoDeTinta: {
    area: AREA_DO_CORVO_DE_TINTA, animacoes: { voar: 6, descer: 2 }, direcoes: 8, variacoes,
    desenhar: (nome, i, giro) => emTinta(doModelo(crescer(corvo(nome as 'voar', i), 1.7), giro, AREA_DO_CORVO_DE_TINTA), AREA_DO_CORVO_DE_TINTA.largura),
  },
};

const pedidas = process.argv.slice(2);
mkdirSync(SAIDA, { recursive: true });
const arquivoDoGuia = `${SAIDA}guia.json`;
const { existsSync, readFileSync } = await import('node:fs');
const guia: Record<string, GuiaDaFolha> = existsSync(arquivoDoGuia) && pedidas.length ? JSON.parse(readFileSync(arquivoDoGuia, 'utf8')) : {};
for (const nome of pedidas.length ? pedidas : Object.keys(FOLHAS)) {
  const folha = FOLHAS[nome];
  if (!folha) throw new Error(`Não conheço "${nome}". Existem: ${Object.keys(FOLHAS).join(', ')}`);
  const desenhos = Array.from({ length: folha.direcoes }, (_, d) =>
    Object.entries(folha.animacoes).flatMap(([animacao, quantos]) => Array.from({ length: quantos }, (_, i) => folha.desenhar(animacao, i, (d * Math.PI * 2) / folha.direcoes))),
  ).flat();
  const { imagem, guia: daFolha } = montarFolha(folha, desenhos);
  guia[nome] = daFolha;
  const png = escreverPng(imagem, (bytes) => deflateSync(bytes, { level: 9 }));
  writeFileSync(`${SAIDA}${nome}.png`, png);
  console.log(`${nome}: ${desenhos.length} quadros de ${daFolha.larguraDoQuadro}x${daFolha.alturaDoQuadro}, ${(png.length / 1024).toFixed(0)} kB`);
}
writeFileSync(arquivoDoGuia, `${JSON.stringify(Object.fromEntries(Object.entries(guia).sort(([a], [b]) => a.localeCompare(b))), null, 1)}\n`);
