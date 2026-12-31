import type { Arena, Obstaculo } from '@segundo-sopro/sim';
import type { Area } from '../desenhar.ts';
import { acaso, hex } from '../material.ts';
import { nuvem, ruido } from '../ruido.ts';
import { mis, prender } from '../vetores.ts';

const [POR_METRO_X, POR_METRO_Y] = [24, 12];
/** Sobra em volta da arena, em pixels, para a câmera nunca mostrar o fim do mundo. */
const MARGEM = 390;
/** Para onde vai a sombra a cada metro de altura: a mesma luz dos personagens. */
const SOMBRA = { x: 0.75, z: -0.55 };
const COR_DA_SOMBRA = hex('#2a1f45');

const GRAMA = ['#47633f', '#577348', '#6d844c', '#8a9656'].map(hex);
const TERRA = ['#86624c', '#9a745a', '#ae8868', '#c49d76'].map(hex);
const BARRANCO = hex('#6d4c42');
const TRIGAL = ['#6b4a2c', '#7d5a32', '#94703a', '#b08a44'].map(hex);
const TUFO = ['#3b563a', '#8a9f55', '#c4c06a'].map(hex) as [number, number, number];
const PALHA = ['#7a6a3c', '#c0a050', '#e6cc7c'].map(hex) as [number, number, number];
const FLORES = ['#f4e9d0', '#ecc55c', '#b79ad0'].map(hex);
const PEDRINHA = ['#5f4a48', '#a3948a', '#cfc2ae'].map(hex) as [number, number, number];

export function areaDoChao({ meiaLargura, meiaProfundidade }: Arena): Area {
  const ancoraX = (meiaLargura + meiaProfundidade) * POR_METRO_X + MARGEM;
  const ancoraY = (meiaLargura + meiaProfundidade) * POR_METRO_Y + MARGEM;
  return { largura: ancoraX * 2, altura: ancoraY * 2, ancoraX, ancoraY };
}

/** Metros até a terra batida: negativo dentro dela. Um terreiro no meio e dois caminhos que o cruzam. */
function ateATerra(x: number, z: number): number {
  const torto = (ruido(x * 0.22 + 9, z * 0.22, 41) - 0.5) * 5;
  const terreiro = Math.hypot(x, z) - 9.5 - torto;
  const caminhos = Math.min(
    Math.abs(x - 2 + (ruido(z * 0.12, 3, 42) - 0.5) * 7) - 1.7,
    Math.abs(z + 1 + (ruido(x * 0.12, 7, 43) - 0.5) * 7) - 1.5,
  );
  return Math.min(terreiro, caminhos) + (ruido(x * 1.6, z * 1.6, 44) - 0.5) * 1.1;
}

export function desenharChao(arena: Arena): Int32Array {
  const area = areaDoChao(arena);
  const { largura, altura, ancoraX, ancoraY } = area;
  const cores = new Int32Array(largura * altura);
  const noChao = (px: number, py: number) => {
    const soma = (py + 0.5 - ancoraY) / POR_METRO_Y;
    const diferenca = (px + 0.5 - ancoraX) / POR_METRO_X;
    return { x: (soma + diferenca) / 2, z: (soma - diferenca) / 2 };
  };
  const sombra = new Uint8Array(largura * altura);

  for (let py = 0; py < altura; py++) {
    for (let px = 0; px < largura; px++) {
      const { x, z } = noChao(px, py);
      const o = py * largura + px;
      const fora = Math.max(Math.abs(x) - arena.meiaLargura, Math.abs(z) - arena.meiaProfundidade);
      if (fora > 0.6 + (ruido(x * 2, z * 2, 45) - 0.5) * 0.8) {
        const fio = acaso(px >> 1, Math.floor((py + (px >> 1) * 5) / 6), 9);
        cores[o] = TRIGAL[fio > 0.85 ? 3 : fio > 0.5 ? 2 : fio > 0.18 ? 1 : 0]!;
        continue;
      }
      if (naSombra(x, z, arena.obstaculos)) sombra[o] = 1;
      cores[o] = corDoChao(x, z);
    }
  }
  const pintar = (px: number, py: number, cor: number) => {
    if (px >= 0 && py >= 0 && px < largura && py < altura) cores[py * largura + px] = cor;
  };
  enfeitar(arena, area, pintar);
  return cores.map((cor, o) => (sombra[o] ? escurecer(cor) : cor));
}

function corDoChao(x: number, z: number): number {
  const terra = ateATerra(x, z);
  // Pinceladas miúdas quebram as manchas grandes sem virar ruído
  const pincel = (ruido(x * 7, z * 7, 46) - 0.5) * 0.16;
  if (terra < 0) {
    const pisado = terra > -0.35 ? -0.22 : 0;
    const f = nuvem(x * 0.5 + 20, z * 0.5, 47) * 1.15 - 0.06 + pincel + pisado + prender(-terra * 0.02, 0, 0.14);
    return TERRA[prender(Math.floor(f * 4), 0, 3)]!;
  }
  if (terra < 0.07) return BARRANCO;
  const f = nuvem(x * 0.42 + 5, z * 0.42 + 8, 50) * 1.2 - 0.1 + pincel;
  return GRAMA[prender(Math.floor(f * 4), 0, 3)]!;
}

function escurecer(cor: number): number {
  const canal = (d: number) => Math.round(mis((cor >> d) & 255, (COR_DA_SOMBRA >> d) & 255, 0.42)) << d;
  return canal(16) | canal(8) | canal(0);
}

/** Alturas em que cada coisa tem corpo: a sombra da cerca mostra as tábuas. */
function temCorpo(o: Obstaculo, aoLongo: number, altura: number): boolean {
  if (o.tipo === 'feno') return altura < 1.12;
  if (o.tipo === 'parede') return altura < 1.1;
  const doMourao = Math.abs(((aoLongo / 1.25) % 1) - 0.5) > 0.44 && altura < 1;
  return doMourao || Math.abs(altura - 0.36) < 0.07 || Math.abs(altura - 0.7) < 0.07;
}

function naSombra(x: number, z: number, obstaculos: readonly Obstaculo[]): boolean {
  for (const o of obstaculos) {
    const [largo, fundo] = o.tipo === 'cerca' ? [Math.max(0.09, o.meiaLargura - 0.17), Math.max(0.09, o.meiaProfundidade - 0.17)] : [o.meiaLargura, o.meiaProfundidade];
    if (Math.abs(x - o.x) > largo + 1.1 || Math.abs(z - o.z) > fundo + 1.1) continue;
    for (let h = 0; h <= 1.12; h += 0.04) {
      const [dx, dz] = [x - SOMBRA.x * h - o.x, z - SOMBRA.z * h - o.z];
      const folga = h === 0 ? 0.08 : 0;
      if (Math.abs(dx) > largo + folga || Math.abs(dz) > fundo + folga) continue;
      if (h === 0 || temCorpo(o, (largo > fundo ? dx + largo : dz + fundo) + 100 * 1.25, h)) return true;
    }
  }
  return false;
}

type Pintar = (px: number, py: number, cor: number) => void;

/** Tufos, flores, pedrinhas e palha caída. Ajudam a sentir a velocidade ao andar. */
function enfeitar(arena: Arena, { ancoraX, ancoraY }: Area, pintar: Pintar): void {
  const lado = 0.55;
  const enfeites: { py: number; desenhar(): void }[] = [];
  for (let i = -Math.ceil(arena.meiaLargura / lado); i * lado < arena.meiaLargura; i++) {
    for (let j = -Math.ceil(arena.meiaProfundidade / lado); j * lado < arena.meiaProfundidade; j++) {
      const x = (i + acaso(i, j, 22)) * lado;
      const z = (j + acaso(i, j, 23)) * lado;
      if (arena.obstaculos.some((o) => Math.abs(x - o.x) < o.meiaLargura && Math.abs(z - o.z) < o.meiaProfundidade)) continue;
      const px = Math.round((x - z) * POR_METRO_X) + ancoraX;
      const py = Math.round((x + z) * POR_METRO_Y) + ancoraY;
      const terra = ateATerra(x, z);
      const sorte = acaso(i, j, 21);
      const semente = i * 131 + j;
      if (terra < -0.3) {
        if (sorte > 0.955) enfeites.push({ py, desenhar: () => pedrinha(px, py, semente, pintar) });
        else if (sorte < 0.03) enfeites.push({ py, desenhar: () => tufo(px, py, semente, PALHA, 3, pintar) });
        continue;
      }
      // Mais mato na beira da terra e perto do trigal
      const daBeirada = Math.min(arena.meiaLargura - Math.abs(x), arena.meiaProfundidade - Math.abs(z));
      const chance = 0.16 + (terra < 0.8 ? 0.22 : 0) + (daBeirada < 4 ? 0.2 : 0);
      if (sorte < chance) {
        const flor = acaso(i, j, 25) > 0.86 ? FLORES[Math.floor(ruido(x * 0.3, z * 0.3, 53) * 2.99)] : undefined;
        const tons = daBeirada < 3 && acaso(i, j, 26) > 0.5 ? PALHA : TUFO;
        const alto = 4 + Math.floor(acaso(i, j, 24) * (daBeirada < 4 ? 7 : 4));
        enfeites.push({ py, desenhar: () => tufo(px, py, semente, tons, alto, pintar, flor) });
      }
    }
  }
  enfeites.sort((a, b) => a.py - b.py).forEach((e) => e.desenhar());
}

function tufo(
  px: number,
  py: number,
  semente: number,
  [base, meio, ponta]: readonly [number, number, number],
  alto: number,
  pintar: Pintar,
  flor?: number,
): void {
  for (let j = -2; j <= 2; j += 1 + Math.floor(acaso(semente, j + 9) * 2)) {
    const h = alto - Math.abs(j) + Math.floor(acaso(semente, j + 20) * 2);
    for (let q = 0; q < h; q++) {
      const x = px + j + (q > h * 0.6 ? Math.sign(j) : 0);
      pintar(x, py - q, q > h * 0.62 ? ponta : q > 0 ? meio : base);
    }
  }
  if (flor === undefined) return;
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) pintar(px + a, py - alto - b, flor);
  pintar(px, py - alto + 1, base);
}

function pedrinha(px: number, py: number, semente: number, pintar: Pintar): void {
  const [escura, media, clara] = PEDRINHA;
  const largo = 3 + Math.floor(acaso(semente, 3) * 3);
  for (let i = 0; i < largo; i++) {
    pintar(px + i, py + 1, escura);
    pintar(px + i, py, media);
    if (i > 0 && i < largo - 1) pintar(px + i, py - 1, clara);
  }
}
