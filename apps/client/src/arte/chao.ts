import type { Arena, Obstaculo } from '@segundo-sopro/sim';
import { paraChao, PIXELS_POR_METRO_X, PIXELS_POR_METRO_Y } from '../projecao.ts';
import { criarFolha, pintar, type Folha } from './assador.ts';
import { ALTURA_DO_FENO } from './blocos.ts';
import { acaso, cor, type Cor } from './cores.ts';

/** Sobra em volta da arena, em pixels, para a câmera nunca mostrar o fim do mundo. */
const MARGEM = 260;
/** A mesma luz que ilumina os sprites: sombra comprida para a direita. */
const SOMBRA_POR_METRO = { x: 0.6, z: -0.35 };
const ALTURA_DA_SOMBRA: Record<Obstaculo['tipo'], number> = { parede: 1.15, cerca: 0.7, feno: ALTURA_DO_FENO };

// Do caminho batido no meio até o capim alto da beirada
const FAIXAS = ['#b18e5c', '#a07d4e', '#8d6c43', '#85733f', '#7a773f', '#6a6e3b'].map(cor);
const FAIXAS_NA_SOMBRA = ['#745a4c', '#694f43', '#5c453c', '#554b3a', '#4d4d39', '#434737'].map(cor);
const TRIGAL = ['#8f7434', '#9d7f38', '#ad8d3f', '#7d6530'].map(cor);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function desenharChao(arena: Arena): Folha {
  const meiaLargura = (arena.meiaLargura + arena.meiaProfundidade) * PIXELS_POR_METRO_X + MARGEM;
  const meiaAltura = (arena.meiaLargura + arena.meiaProfundidade) * PIXELS_POR_METRO_Y + MARGEM;
  const folha = criarFolha(meiaLargura * 2, meiaAltura * 2, 1, 1, meiaLargura, meiaAltura, 1);

  for (let py = 0; py < folha.altura; py++) {
    for (let px = 0; px < folha.largura; px++) {
      const { x, z } = paraChao(px + 0.5 - meiaLargura, py + 0.5 - meiaAltura);
      const borda = Math.max(Math.abs(x) - arena.meiaLargura, Math.abs(z) - arena.meiaProfundidade);
      pintar(folha, px, py, borda > 0 ? corDoTrigal(px, py) : corDaTerra(x, z, px, py, borda, arena));
    }
  }
  espalharCapim(folha, arena);
  return folha;
}

function corDaTerra(x: number, z: number, px: number, py: number, borda: number, arena: Arena): Cor {
  const distancia = Math.hypot(x, z) / arena.meiaLargura;
  const manchas = ruido(x * 0.16, z * 0.16, 1) * 0.6 + ruido(x * 0.5, z * 0.5, 2) * 0.28 + ruido(x * 1.7, z * 1.7, 3) * 0.12;
  const verde = distancia * 0.55 + manchas * 0.75 - 0.22 + Math.max(0, borda + 2) * 0.1;
  // Pontilhado só na passagem entre duas faixas, como na pixel art clássica
  const pontilhado = (BAYER[(py & 3) * 4 + (px & 3)]! / 16 - 0.5) * 0.035;
  const faixa = Math.max(0, Math.min(FAIXAS.length - 1, Math.floor((verde + pontilhado) * FAIXAS.length)));
  return (naSombra(x, z, arena) ? FAIXAS_NA_SOMBRA : FAIXAS)[faixa]!;
}

function naSombra(x: number, z: number, arena: Arena): boolean {
  for (const o of arena.obstaculos) {
    const altura = ALTURA_DA_SOMBRA[o.tipo];
    if (Math.abs(x - o.x) > o.meiaLargura + 1 || Math.abs(z - o.z) > o.meiaProfundidade + 1) continue;
    for (let h = 0; h <= altura; h += 0.06) {
      const dx = Math.abs(x - SOMBRA_POR_METRO.x * h - o.x);
      const dz = Math.abs(z - SOMBRA_POR_METRO.z * h - o.z);
      if (dx < o.meiaLargura && dz < o.meiaProfundidade) return true;
    }
  }
  return false;
}

function corDoTrigal(px: number, py: number): Cor {
  const fio = acaso(px >> 1, Math.floor((py + (px >> 1) * 5) / 6), 9);
  return TRIGAL[fio > 0.85 ? 2 : fio > 0.5 ? 1 : fio > 0.18 ? 0 : 3]!;
}

/** Tufos e pedrinhas soltos: quebram a repetição e ajudam a sentir a velocidade ao andar. */
function espalharCapim(folha: Folha, arena: Arena): void {
  const [verdeEscuro, verdeClaro, palha] = ['#545a33', '#8f9249', '#c3a765'].map(cor) as [Cor, Cor, Cor];
  const [pedra, pedraClara, pedraSombra] = ['#8b8074', '#b7aa94', '#5e4c40'].map(cor) as [Cor, Cor, Cor];
  const tufo: readonly (readonly [number, number])[] = [[0, 0], [0, -1], [-1, -2], [2, 0], [2, -1], [2, -2], [3, -3], [4, 0], [5, -1]];

  for (let cx = -arena.meiaLargura; cx < arena.meiaLargura; cx++) {
    for (let cz = -arena.meiaProfundidade; cz < arena.meiaProfundidade; cz++) {
      const sorte = acaso(cx, cz, 21);
      const x = cx + acaso(cx, cz, 22);
      const z = cz + acaso(cx, cz, 23);
      if (naSombra(x, z, arena)) continue;
      const px = Math.round((x - z) * PIXELS_POR_METRO_X) + folha.ancoraX;
      const py = Math.round((x + z) * PIXELS_POR_METRO_Y) + folha.ancoraY;
      const longe = Math.hypot(x, z) / arena.meiaLargura;
      if (sorte < 0.1 + longe * 0.4) {
        const tom = acaso(cx, cz, 24) > 0.7 ? palha : verdeClaro;
        for (const [dx, dy] of tufo) pintar(folha, px + dx, py + dy, dy === 0 ? verdeEscuro : tom);
      } else if (sorte > 0.94) {
        for (const dx of [0, 1, 2]) pintar(folha, px + dx, py + 1, pedraSombra);
        for (const dx of [0, 1, 2]) pintar(folha, px + dx, py, pedra);
        for (const dx of [0, 1]) pintar(folha, px + dx, py - 1, pedraClara);
      }
    }
  }
}

function ruido(x: number, z: number, semente: number): number {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const u = suave(x - x0);
  const v = suave(z - z0);
  const cima = acaso(x0, z0, semente) * (1 - u) + acaso(x0 + 1, z0, semente) * u;
  const baixo = acaso(x0, z0 + 1, semente) * (1 - u) + acaso(x0 + 1, z0 + 1, semente) * u;
  return cima * (1 - v) + baixo * v;
}

function suave(t: number): number {
  return t * t * (3 - 2 * t);
}
