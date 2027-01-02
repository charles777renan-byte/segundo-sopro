import type { Soma } from '@segundo-sopro/sim';
import { semAcento, TAMBEM } from '../textos.ts';
import { armaDaRegiao, REGIOES_ABERTAS, REGIOES_DA_TEIA, TEIA, type Numero, type RegiaoDaTeia } from './conteudo.ts';
import { NOMES_DAS_SOMAS, textoDaTeia, type EfeitoDaTeia } from './efeitos.ts';

// A teia montada: cada ponto com o seu lugar e as suas ligações. Uma mesa redonda com nove fatias. Anéis de
// estrada dão a volta inteira; entre um anel e o próximo ficam as rodas de pontos. O lugar é em passos.

export type TipoDePonto = 'broto' | 'fruto' | 'final' | 'juramento';
export const NOMES_DOS_TIPOS: Record<TipoDePonto, string> = { broto: 'Broto', fruto: 'Fruto', final: 'Fruto final', juramento: 'Juramento' };
export interface PontoDaTeia {
  id: string;
  nome: string;
  tipo: TipoDePonto;
  regiao: RegiaoDaTeia;
  /** Ponto de caminho, fora das rodas. */
  estrada: boolean;
  efeitos: readonly EfeitoDaTeia[];
  x: number;
  y: number;
}
export const COMECO_DA_TEIA = 'comeco';
export const RAIO_DA_TEIA = 45;
const ANEIS = [6, 13, 20, 27, 34, 41] as const;
const FATIA = (Math.PI * 2) / REGIOES_DA_TEIA.length;
export const anguloDaFatia = (regiao: RegiaoDaTeia): number => -Math.PI / 2 + REGIOES_DA_TEIA.indexOf(regiao) * FATIA;
/** Em que lugar de qual faixa fica o Juramento de dentro. Os outros dois ficam para fora do último anel. */
const DO_JURAMENTO = { faixa: 3, vaga: 1 };

/** Os desenhos das rodas: para fora e para o lado. O primeiro ponto sai do anel de dentro; `f` é o Fruto. */
interface Desenho { lugares: readonly (readonly [number, number])[]; fruto: readonly [number, number]; linhas: readonly (readonly [number | 'f', number | 'f'])[]; saida?: number }
const em = (raio: number, graus: number): [number, number] => [-Math.cos((graus * Math.PI) / 180) * raio, Math.sin((graus * Math.PI) / 180) * raio];
const volta = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [i, (i + 1) % n]);
const DESENHOS: readonly Desenho[] = [
  { lugares: [0, 60, 120, 180, 240, 300].map((g) => em(1.85, g)), fruto: [0, 0], linhas: [...volta(6), [3, 'f']], saida: 3 },
  { lugares: [[-2.1, 0], [-1, -1.25], [0.5, -1.6], [-1, 1.25], [0.5, 1.6]], fruto: [1.5, 0], linhas: [[0, 1], [1, 2], [2, 'f'], [0, 3], [3, 4], [4, 'f']] },
  { lugares: [[-2.1, 0], [-1.35, 1.35], [0.1, 1.74], [1.5, 1.25], [1.9, -0.25], [0.9, -1.5]], fruto: [-0.1, -0.1], linhas: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 'f']], saida: 4 },
  { lugares: [[-2, 0], [-0.9, -1.55], [0.9, -1.55], [-0.9, 1.55], [0.9, 1.55], [2, 0]], fruto: [0, 0], linhas: [[0, 1], [0, 3], [1, 2], [3, 4], [2, 5], [4, 5], [1, 'f'], [4, 'f']], saida: 5 },
  { lugares: [0, 45, 90, 135, 180, 225, 270, 315].map((g): [number, number] => [em(2, g)[0], em(1.72, g)[1]]), fruto: [0, 0], linhas: [...volta(8), [2, 'f'], [6, 'f']], saida: 4 },
];

function montar(): { pontos: PontoDaTeia[]; ligacoes: [string, string][] } {
  const pontos: PontoDaTeia[] = [];
  const ligacoes: [string, string][] = [];
  const deSoma = ([soma, valor]: Numero): Pick<PontoDaTeia, 'nome' | 'efeitos'> => ({ nome: NOMES_DAS_SOMAS[soma], efeitos: [{ soma, valor }] });
  const por = (id: string, regiao: RegiaoDaTeia, r: number, a: number, resto: Pick<PontoDaTeia, 'nome' | 'efeitos' | 'tipo' | 'estrada'>): void =>
    void pontos.push({ id, regiao, x: Math.cos(a) * r, y: Math.sin(a) * r, ...resto });
  /** Na divisa com uma arma, o ponto é da outra região: quem passa por ali não gasta em uma arma que não usa. */
  const regiaoEm = (a: number): RegiaoDaTeia => {
    const [uma, outra] = [-1e-6, 1e-6].map((d) => REGIOES_DA_TEIA[Math.round((a + d + Math.PI / 2) / FATIA + 90) % 9]!) as [RegiaoDaTeia, RegiaoDaTeia];
    return armaDaRegiao(outra) ? uma : outra;
  };
  const estrada = (id: string, r: number, a: number, qual: number) => {
    const regiao = regiaoEm(a);
    por(id, regiao, r, a, { ...deSoma(TEIA[regiao].estrada[qual % 3]!), tipo: 'broto', estrada: true });
  };
  const anguloDaVaga = (i: number, faixa: number, vaga: number) => -Math.PI / 2 + (i - 0.5 + (vaga + 0.5) / (faixa + 1)) * FATIA;

  // Os anéis. Cada um tem um ponto na frente de cada roda, de um lado e do outro, e outros para encher os vãos
  const doAnel = ANEIS.map((raio, k) => {
    const pedidos = REGIOES_DA_TEIA.flatMap((_, i) => [
      -Math.PI / 2 + (i - 0.5) * FATIA,
      ...[k - 1, k].filter((faixa) => faixa >= 0 && faixa < ANEIS.length - 1).flatMap((faixa) => Array.from({ length: faixa + 1 }, (_, vaga) => anguloDaVaga(i, faixa, vaga))),
    ]).sort((a, b) => a - b);
    const juntos = pedidos.filter((a, i) => i === 0 || (a - pedidos[i - 1]!) * raio > 1.05);
    const todos = juntos.flatMap((a, i) => {
      const vao = (juntos[i + 1] ?? juntos[0]! + Math.PI * 2) - a;
      const quantos = Math.max(1, Math.round((vao * raio) / 2.1));
      return Array.from({ length: quantos }, (_, q) => a + (vao * q) / quantos);
    });
    todos.forEach((a, n) => estrada(`anel${k}.${n}`, raio, a, n + k));
    todos.forEach((_, n) => ligacoes.push([`anel${k}.${n}`, `anel${k}.${(n + 1) % todos.length}`]));
    return todos;
  });
  const noAnel = (k: number, a: number): string => {
    const longe = (b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    let melhor = 0;
    doAnel[k]!.forEach((b, n) => longe(b) < longe(doAnel[k]![melhor]!) && (melhor = n));
    return `anel${k}.${melhor}`;
  };

  // Do centro ao primeiro anel, e uma estrada reta em cada divisa
  REGIOES_DA_TEIA.forEach((regiao, i) => {
    const meio = anguloDaFatia(regiao);
    estrada(`${regiao}.saida0`, 2.7, meio, 0);
    estrada(`${regiao}.saida1`, 4.3, meio, 1);
    ligacoes.push([COMECO_DA_TEIA, `${regiao}.saida0`], [`${regiao}.saida0`, `${regiao}.saida1`], [`${regiao}.saida1`, noAnel(0, meio)]);
    const divisa = meio - FATIA / 2;
    for (let k = 0; k < ANEIS.length - 1; k++) {
      const ids = [1.75, 3.5, 5.25].map((d, n) => {
        estrada(`divisa${i}.${k}.${n}`, ANEIS[k]! + d, divisa, n + k);
        return `divisa${i}.${k}.${n}`;
      });
      const caminho = [noAnel(k, divisa), ...ids, noAnel(k + 1, divisa)];
      caminho.slice(1).forEach((id, n) => ligacoes.push([caminho[n]!, id]));
    }
  });

  REGIOES_DA_TEIA.forEach((regiao, i) => {
    const { rodas, juramentos, estrada: daEstrada } = TEIA[regiao];
    const meio = anguloDaFatia(regiao);
    let qual = 0;
    for (let faixa = 0; faixa < ANEIS.length - 1; faixa++) {
      for (let vaga = 0; vaga <= faixa; vaga++) {
        const a = anguloDaVaga(i, faixa, vaga);
        const r = ANEIS[faixa]! + 3.5;
        const [cx, cy] = [Math.cos(a) * r, Math.sin(a) * r];
        const lugar = ([u, v]: readonly [number, number], vira: number) => ({ x: cx + Math.cos(a) * u - Math.sin(a) * v * vira, y: cy + Math.sin(a) * u + Math.cos(a) * v * vira });
        if (faixa === DO_JURAMENTO.faixa && vaga === DO_JURAMENTO.vaga) {
          const { nome, efeitos } = juramentos[0];
          const id = (n: number | 'j') => `${regiao}.j0.${n}`;
          ([[-2.1, 0], [-1.2, 1.3], [0.4, 1.6]] as const).forEach((l, n) => pontos.push({ id: id(n), regiao, estrada: true, tipo: 'broto', ...deSoma(daEstrada[n % 3]!), ...lugar(l, 1) }));
          pontos.push({ id: id('j'), regiao, estrada: false, tipo: 'juramento', nome, efeitos, ...lugar([1, -0.2], 1) });
          ligacoes.push([noAnel(faixa, a), id(0)], [id(0), id(1)], [id(1), id(2)], [id(2), id('j')]);
          continue;
        }
        const roda = rodas[qual]!;
        // Perto do centro, só os desenhos pequenos: o primeiro Fruto chega logo
        const desenho = DESENHOS[faixa ? (qual * 2 + i * 3 + faixa) % DESENHOS.length : i % 2]!;
        const vira = (qual + i) % 2 ? 1 : -1;
        const id = (n: number | 'f') => `${regiao}.r${qual}.${n}`;
        desenho.lugares.forEach((l, n) => pontos.push({ id: id(n), regiao, estrada: false, tipo: 'broto', ...deSoma(roda.brotos[n % 2]!), ...lugar(l, vira) }));
        pontos.push({ id: id('f'), regiao, estrada: false, tipo: roda.final ? 'final' : 'fruto', nome: roda.nome, efeitos: roda.efeitos, ...lugar(desenho.fruto, vira) });
        ligacoes.push([noAnel(faixa, a), id(0)], ...desenho.linhas.map(([b, c]): [string, string] => [id(b), id(c)]));
        if (desenho.saida !== undefined) ligacoes.push([id(desenho.saida), noAnel(faixa + 1, a)]);
        qual++;
      }
    }
    for (const [n, lado] of [[1, -0.26], [2, 0.26]] as const) {
      const a = meio + lado * FATIA;
      const { nome, efeitos } = juramentos[n];
      const dentro = doAnel[5]![Number(noAnel(5, a).split('.')[1])]!;
      pontos.push({ id: `${regiao}.j${n}.0`, regiao, estrada: true, tipo: 'broto', ...deSoma(daEstrada[n]!), x: Math.cos(dentro) * 42.5, y: Math.sin(dentro) * 42.5 });
      por(`${regiao}.j${n}.j`, regiao, 44.4, dentro, { nome, efeitos, tipo: 'juramento', estrada: false });
      ligacoes.push([noAnel(5, a), `${regiao}.j${n}.0`], [`${regiao}.j${n}.0`, `${regiao}.j${n}.j`]);
    }
  });
  return { pontos, ligacoes };
}

export const { pontos: PONTOS_DA_TEIA, ligacoes: LIGACOES_DA_TEIA } = montar() as { pontos: readonly PontoDaTeia[]; ligacoes: readonly (readonly [string, string])[] };
export const PONTO_DA_TEIA: ReadonlyMap<string, PontoDaTeia> = new Map(PONTOS_DA_TEIA.map((p) => [p.id, p]));
export const VIZINHOS_NA_TEIA: ReadonlyMap<string, readonly string[]> = (() => {
  const mapa = new Map<string, string[]>();
  for (const [a, b] of LIGACOES_DA_TEIA) for (const [de, para] of [[a, b], [b, a]] as const) mapa.set(de, [...(mapa.get(de) ?? []), para]);
  return mapa;
})();

export const textoDoPontoDaTeia = ({ efeitos }: PontoDaTeia): string => `${efeitos.map(textoDaTeia).join('. ')}.`;
/** Dá para pegar: a região dele já abriu. */
export const pontoAberto = (id: string): boolean => REGIOES_ABERTAS.has(PONTO_DA_TEIA.get(id)?.regiao ?? 'espada');

/** O caminho mais curto do que já é seu até um ponto, só por regiões abertas, na ordem de pegar. Empatando, o que passa menos por regiões de arma. */
export function caminhoNaTeia(meus: ReadonlySet<string>, ate: string): string[] {
  if (meus.has(ate) || !pontoAberto(ate)) return [];
  const veio = new Map<string, string | undefined>();
  const passos = new Map<string, { longe: number; deArma: number }>();
  for (const id of [COMECO_DA_TEIA, ...meus]) passos.set(id, { longe: 0, deArma: 0 });
  // Os pontos entram em ordem de distância: quando chega a vez de um, o melhor jeito de chegar a ele já é certo
  for (const [id, { longe, deArma }] of passos) {
    if (id === ate) break;
    for (const vizinho of VIZINHOS_NA_TEIA.get(id) ?? []) {
      if (!pontoAberto(vizinho)) continue;
      const soma = deArma + Number(armaDaRegiao(PONTO_DA_TEIA.get(vizinho)?.regiao ?? 'brasa') !== undefined);
      const antes = passos.get(vizinho);
      if (antes && (antes.longe !== longe + 1 || antes.deArma <= soma)) continue;
      passos.set(vizinho, { longe: longe + 1, deArma: soma });
      veio.set(vizinho, id);
    }
  }
  const caminho: string[] = [];
  for (let id: string | undefined = ate; id && id !== COMECO_DA_TEIA && !meus.has(id); id = veio.get(id)) caminho.unshift(id);
  return caminho;
}

/** O que sobra depois de devolver um ponto: o que ficou solto volta junto. */
export function semOPonto(meus: ReadonlySet<string>, tirar: string): Set<string> {
  const ficam = new Set<string>([COMECO_DA_TEIA]);
  for (const id of ficam) for (const vizinho of VIZINHOS_NA_TEIA.get(id) ?? []) if (vizinho !== tirar && meus.has(vizinho)) ficam.add(vizinho);
  ficam.delete(COMECO_DA_TEIA);
  return ficam;
}

/** Os números de todos os pontos somados, e o que não é número, para a pessoa ler o que a build faz. */
export function resumoDaTeia(meus: Iterable<string>): { numeros: string[]; especiais: PontoDaTeia[] } {
  const somas = new Map<string, { soma: Soma; valor: number; arma: string }>();
  const especiais: PontoDaTeia[] = [];
  for (const id of meus) {
    const ponto = PONTO_DA_TEIA.get(id)!;
    if (ponto.tipo !== 'broto') especiais.push(ponto);
    for (const efeito of ponto.efeitos) {
      if (!('soma' in efeito) || efeito.quando) continue;
      const arma = armaDaRegiao(ponto.regiao) ? ` (${TEIA[ponto.regiao].nome.toLowerCase()})` : '';
      const chave = efeito.soma + arma;
      somas.set(chave, { soma: efeito.soma, arma, valor: (somas.get(chave)?.valor ?? 0) + efeito.valor });
    }
  }
  const peso = { juramento: 0, final: 1, fruto: 2, broto: 3 };
  especiais.sort((a, b) => peso[a.tipo] - peso[b.tipo]);
  return { especiais, numeros: [...somas.values()].filter(({ valor }) => Math.abs(valor) > 1e-9).map(({ soma, valor, arma }) => textoDaTeia({ soma, valor }) + arma) };
}

const procuraveis = new Map(PONTOS_DA_TEIA.map((p) => [p.id, semAcento(`${p.nome} ${textoDoPontoDaTeia(p)} ${TEIA[p.regiao].nome}`)]));
/** Todas as palavras precisam aparecer no nome, no efeito ou na região. */
export function buscarNaTeia(busca: string): Set<string> {
  const palavras = semAcento(busca.trim()).split(/\s+/).filter(Boolean);
  if (!palavras.length) return new Set();
  return new Set(PONTOS_DA_TEIA.filter(({ id }) => palavras.every((p) => procuraveis.get(id)!.includes(p) || (TAMBEM[p] && procuraveis.get(id)!.includes(TAMBEM[p]!)))).map(({ id }) => id));
}
