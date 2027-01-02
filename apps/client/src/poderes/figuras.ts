import { COR_DA_TINTA, PAPEL, TINTA, TINTAS, type Tinta } from '@segundo-sopro/arte/tintas';
import type { Arte, FolhaAnimada } from '../arte/carregar.ts';
import { quadroDe } from '../arte/folha.ts';
import { desenharSombra } from '../arte/sombra.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from '../sprites.ts';
import type { Palco } from './palco.ts';

// Os desenhos prontos que a peça `figura` mostra. Uma figura nova é uma linha em `criarFiguras`.

export type NomeDeFigura = 'corvo' | 'lua' | 'semente' | 'sino' | 'gelo';
/** Com mais do que isto na tela, o fio de papel em volta some: junto, ele vira uma massa branca. */
const POUCAS = 12;

/** Cada cor da folha vira tinta, destaque ou papel, pela claridade. */
export function emTinta(folha: FolhaAnimada, qual: Tinta, escuro = 0.4, claro = 0.74): FolhaAnimada {
  return { ...folha, paletas: [folha.paletas[0]!.map((c, i) => {
    if (i === 0) return c;
    const l = ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
    return l < escuro ? TINTA : l < claro ? COR_DA_TINTA[qual] : PAPEL;
  })] };
}

/** Um sprite do jogo em tinta, com um fio de papel em volta para se soltar do fundo. */
export function loteEntintado(palco: Palco, folha: FolhaAnimada, quantos: number): (x: number, y: number, quadro: number, camada: number, contorno?: boolean) => void {
  const lote = new LoteDeSprites(folha, quantos, { luz: 'propria' });
  const fio = lote.criarVultos('#fffaec', quantos * 4);
  palco.acrescentar(lote, fio);
  return (x, y, quadro, camada, contorno = true) => {
    lote.por(x, y, quadro, camada);
    if (contorno) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) fio.por(x + a, y + b, quadro, camada - 0.5, 1);
  };
}

export function criarFiguras(palco: Palco, arte: Pick<Arte, 'semente' | 'sino' | 'gelo'>): void {
  const { tintas } = palco;
  const doJogo = (nome: 'semente' | 'sino' | 'gelo', folha: FolhaAnimada, quantos: number, naFrente: number) => {
    const por = loteEntintado(palco, folha, quantos);
    palco.figuras.set(nome, { folha, limite: POUCAS, por: (x, y, quadro, chao, _cor, poucas) => por(x, y, quadro, chao + naFrente, poucas) });
  };
  doJogo('semente', emTinta(arte.semente, 'raiz'), 40, 2);
  doJogo('sino', emTinta(arte.sino, 'alvor'), 12, 0);
  doJogo('gelo', emTinta(arte.gelo, 'mare', 0.56, 0.9), 200, 2);
  for (const [nome, folha, quantos, naFrente] of [['corvo', tintas.corvoDeTinta, 50, 6], ['lua', tintas.luaDeTinta, 12, 8]] as const) {
    const lote = new LoteDeSprites(folha, quantos, { luz: 'propria', porCima: 4 });
    palco.acrescentar(lote);
    palco.figuras.set(nome, { folha, limite: POUCAS, tinge: true, por: (x, y, quadro, chao, cor) => lote.por(x, y, quadro, chao + naFrente, 0, TINTAS.indexOf(cor)) });
  }
  const daSombra = (raio: number, quantos: number) => {
    const lote = new LoteDeSprites(desenharSombra(raio), quantos, { transparente: true });
    palco.acrescentar(lote);
    return (x: number, y: number) => lote.por(x, y, 0, CAMADA_DAS_SOMBRAS);
  };
  const [pequena, grande] = [daSombra(7, 90), daSombra(20, 24)];
  palco.aoSombrear = (x, y, eGrande) => (eGrande ? grande : pequena)(x, y);
}

/** O quadro de uma animação. Sem repetir, para no último. */
export function quadroDaFigura(folha: FolhaAnimada, animacao: string, tempo: number, repete: boolean, olhar: { dirX: number; dirZ: number }): number {
  const qual = folha.animacoes[animacao] ? animacao : Object.keys(folha.animacoes)[0]!;
  const quantos = folha.animacoes[qual]![1]!;
  return quadroDe(folha, qual, repete ? Math.abs(tempo) : Math.min(quantos - 1, tempo), { x: olhar.dirX, z: olhar.dirZ });
}
