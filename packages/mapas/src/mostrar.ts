import { deflateSync } from 'node:zlib';
import { escreverPng } from '@segundo-sopro/arte/png';
import { decodificar } from './grade.ts';
import { OBJETOS } from './objetos.ts';
import { TERRENOS, type MapaPronto, type Terreno } from './tipos.ts';

const CORES: Record<Terreno, number> = {
  grama: 0x7d9a52, terra: 0xa97f4f, palha: 0xc9a95a, trigal: 0xe3bf4d, calcada: 0xa9a39c, praca: 0xd6cdb9, mata: 0x55703f, lama: 0x7c6242,
  agua: 0x4f83a8, pedra: 0xb8b1a8, tabua: 0x8f6238, salao: 0x5a5363, salaoFundo: 0x453f50, vazio: 0x1b1524,
};
const PAREDE = 0x3b2b33;
const DESTAQUES = { portal: 0xb060ff, ponto: 0x1560ff, acampamento: 0xd81f3c, coleta: 0xffffff, morador: 0x101010 };
const TAMANHO = 4;

/** O mapa visto de cima, para conferir de relance. O desenho de verdade é o do jogo. */
export function mostrarMapa(mapa: MapaPronto): Uint8Array {
  const { largura, fundo } = mapa;
  const cores = [0, ...TERRENOS.map((t) => CORES[t]), PAREDE, ...Object.values(DESTAQUES)];
  const indices = new Uint8Array(largura * fundo * TAMANHO * TAMANHO);
  const l = largura * TAMANHO;
  const pintar = (x: number, z: number, meiaLargura: number, meiaProfundidade: number, cor: number) => {
    const numero = cores.indexOf(cor, 1);
    const [x0, x1] = [x - meiaLargura, x + meiaLargura].map((v) => Math.round((v + largura / 2) * TAMANHO)) as [number, number];
    const [z0, z1] = [z - meiaProfundidade, z + meiaProfundidade].map((v) => Math.round((v + fundo / 2) * TAMANHO)) as [number, number];
    for (let b = Math.max(0, z0); b < Math.min(fundo * TAMANHO, z1); b++) for (let a = Math.max(0, x0); a < Math.min(l, x1); a++) indices[b * l + a] = numero;
  };
  decodificar(mapa.chao, largura * fundo).forEach((t, i) =>
    pintar((i % largura) + 0.5 - largura / 2, Math.floor(i / largura) + 0.5 - fundo / 2, 0.5, 0.5, CORES[TERRENOS[t]!]));
  for (const [tipo, , x, z] of mapa.objetos) {
    const { largura: a, fundo: b } = OBJETOS[mapa.tipos[tipo]!]!;
    pintar(x, z, Math.max(0.3, a / 2), Math.max(0.3, b / 2), PAREDE);
  }
  for (const { x, z, raio } of mapa.acampamentos) for (let a = 0; a < 64; a++) pintar(x + Math.cos(a / 10.2) * raio, z + Math.sin(a / 10.2) * raio, 0.4, 0.4, DESTAQUES.acampamento);
  for (const { x, z } of mapa.coletas) pintar(x, z, 0.8, 0.8, DESTAQUES.coleta);
  for (const { x, z } of mapa.pontos) pintar(x, z, 1.2, 1.2, DESTAQUES.ponto);
  for (const { x, z } of mapa.portais) pintar(x, z, 1.8, 1.8, DESTAQUES.portal);
  for (const { x, z } of mapa.moradores) pintar(x, z, 0.5, 0.5, DESTAQUES.morador);
  return escreverPng({ largura: l, altura: fundo * TAMANHO, indices, paleta: cores }, (bytes) => deflateSync(bytes, { level: 9 }));
}
