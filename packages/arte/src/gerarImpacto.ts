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
import { escreverPng } from './png.ts';
import * as C from './impacto/corte.ts';
import * as E from './impacto/espiritos.ts';
import * as T from './impacto/tinta.ts';

// As imagens da amostra de visual e impacto. Ficam separadas das do jogo, que não precisa carregá-las:
//   npm run impacto:arte
//   npm run impacto:arte -- mariposa

const SAIDA = fileURLToPath(new URL('../../../apps/client/src/impacto/imagens/', import.meta.url));

/** A mesma tinta com a cor de cada corrente: a primeira é o Vendaval, e depois vêm Véu e Alvor. */
const variacoes = (['veu', 'alvor'] as const).map((nome) => {
  const tons = CORES_DA_CORRENTE[nome].map(hex);
  return new Map([[T.COR, tons[3 - Number(nome === 'alvor')]!], [T.COR_FUNDA, tons[1]!]]);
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
  respingo: { area: T.AREA_DO_RESPINGO, animacoes: { respingo: T.JEITOS_DO_RESPINGO }, direcoes: 1, desenhar: (_, i) => T.respingo(i) },
  luaDeTinta: { area: T.AREA_DA_LUA_DE_TINTA, animacoes: { girar: T.QUADROS_DA_LUA_DE_TINTA }, direcoes: 1, variacoes, desenhar: (_, i) => T.luaDeTinta(i) },
  palavras: {
    area: T.AREA_DAS_PALAVRAS, animacoes: Object.fromEntries(Object.keys(T.PALAVRAS).map((p) => [p, T.QUADROS_DAS_PALAVRAS])), direcoes: 1, variacoes,
    desenhar: (nome, i) => T.palavra(nome as keyof typeof T.PALAVRAS, i),
  },
  corvoRei: { area: E.AREA_DO_CORVO_REI, animacoes: E.ANIMACOES_DO_CORVO_REI, direcoes: 1, desenhar: (nome, i) => doModelo(E.corvoRei(nome as 'abrir', i), Math.PI / 4, E.AREA_DO_CORVO_REI) },
  cabecaDoCorvo: { area: E.AREA_DA_CABECA, animacoes: E.ANIMACOES_DA_CABECA, direcoes: 8, desenhar: (nome, i, giro) => doModelo(E.cabecaDoCorvo(nome as 'morder', i), giro, E.AREA_DA_CABECA) },
  serpente: { area: E.AREA_DA_SERPENTE, animacoes: E.ANIMACOES_DA_SERPENTE, direcoes: 16, desenhar: (_, i, giro) => doModelo(E.cabecaDaSerpente(i), giro, E.AREA_DA_SERPENTE) },
  gomo: { area: E.AREA_DO_GOMO, animacoes: { gomo: 1 }, direcoes: 16, desenhar: (_n, _i, giro) => doModelo(E.gomoDaSerpente(), giro, E.AREA_DO_GOMO) },
  mariposa: { area: E.AREA_DA_MARIPOSA, animacoes: { bater: E.QUADROS_DA_MARIPOSA }, direcoes: 8, desenhar: (_, i, giro) => doModelo(E.mariposa(i), giro, E.AREA_DA_MARIPOSA) },
  vigia: { area: E.AREA_DA_VIGIA, animacoes: E.ANIMACOES_DA_VIGIA, direcoes: 8, desenhar: (nome, i, giro) => doModelo(E.vigia(nome as 'mirar', i), giro, E.AREA_DA_VIGIA) },
  pedra: { area: E.AREA_DA_PEDRA, animacoes: { um: 4, dois: 4, tres: 4 }, direcoes: 1, desenhar: (nome, i) => doModelo(E.pedra(qual(nome), i), 0, E.AREA_DA_PEDRA) },
  corvoDeTinta: {
    area: AREA_DO_CORVO_DE_TINTA, animacoes: { voar: 6, descer: 2 }, direcoes: 8, variacoes,
    desenhar: (nome, i, giro) => emTinta(doModelo(crescer(corvo(nome as 'voar', i), 1.7), giro, AREA_DO_CORVO_DE_TINTA), AREA_DO_CORVO_DE_TINTA.largura),
  },
  flor: { area: C.AREA_DA_FLOR, animacoes: jeitos(C.QUADROS_DA_FLOR), direcoes: 1, variacoes, desenhar: (nome, i) => C.flor(qual(nome), i) },
  selo: { area: C.AREA_DO_SELO, animacoes: { selo: C.QUADROS_DO_SELO }, direcoes: 1, variacoes, desenhar: (_, i) => C.selo(i) },
};

const pedidas = process.argv.slice(2);
mkdirSync(SAIDA, { recursive: true });
const arquivoDoGuia = `${SAIDA}guia.json`;
const { existsSync, readFileSync } = await import('node:fs');
const guia: Record<string, GuiaDaFolha> = existsSync(arquivoDoGuia) ? JSON.parse(readFileSync(arquivoDoGuia, 'utf8')) : {};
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
  console.log(`${nome}: ${desenhos.length} quadros de ${daFolha.larguraDoQuadro}x${daFolha.alturaDoQuadro}, ${imagem.paleta.length} cores, ${(png.length / 1024).toFixed(0)} kB`);
}
writeFileSync(arquivoDoGuia, `${JSON.stringify(Object.fromEntries(Object.entries(guia).sort(([a], [b]) => a.localeCompare(b))), null, 1)}\n`);
