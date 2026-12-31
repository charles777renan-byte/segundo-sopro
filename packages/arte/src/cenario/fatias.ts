import type { Arena, Obstaculo, TipoDeObstaculo } from '@segundo-sopro/sim';
import { desenhar, pontoDoPixel, type Area, type Desenho } from '../desenhar.ts';
import { acaso } from '../material.ts';
import { Modelo } from '../modelo.ts';
import { ruido } from '../ruido.ts';
import { em, mover, type Base, type V3 } from '../vetores.ts';
import { FOLHAGEM, MADEIRA, MUSGO, PEDRA } from './materiais.ts';

// Muros e cercas são desenhados inteiros, para as pedras e as tábuas não se repetirem, e depois
// cortados de metro em metro: assim cada pedaço cobre só quem está atrás dele.

export interface Fatia {
  /** Meio do pedaço, no chão. */
  x: number;
  z: number;
  obstaculo: Obstaculo;
}

/** A ordem é a dos quadros na imagem. O jogo usa a mesma função para saber onde pôr cada um. */
export function fatiasDe(arena: Arena, tipo: TipoDeObstaculo): Fatia[] {
  return arena.obstaculos
    .filter((o) => o.tipo === tipo)
    .flatMap((obstaculo) => {
      const { x, z, meiaLargura, meiaProfundidade } = obstaculo;
      const colunas = Math.max(1, Math.round(meiaLargura * 2));
      const linhas = Math.max(1, Math.round(meiaProfundidade * 2));
      return Array.from({ length: colunas * linhas }, (_, i) => ({
        x: x + (i % colunas) - (colunas - 1) / 2,
        z: z + Math.floor(i / colunas) - (linhas - 1) / 2,
        obstaculo,
      }));
    });
}

const AREA: Area = { largura: 100, altura: 100, ancoraX: 50, ancoraY: 70 };
export const AREA_DA_FATIA = AREA;

/** Um pedaço de 1 metro. Inteira mostra também o que os vizinhos têm dentro do mesmo quadro. */
export function desenharFatia({ x, z, obstaculo }: Fatia, inteira = false): Desenho {
  const aoLongoDeX = obstaculo.meiaLargura >= obstaculo.meiaProfundidade;
  const comprimento = 2 * Math.max(obstaculo.meiaLargura, obstaculo.meiaProfundidade);
  // O eixo x da base corre pelo comprimento; o meio do pedaço fica na origem
  const base: Base = {
    o: [obstaculo.x - x, 0, obstaculo.z - z],
    x: aoLongoDeX ? [1, 0, 0] : [0, 0, 1],
    y: [0, 1, 0],
    z: aoLongoDeX ? [0, 0, 1] : [1, 0, 0],
  };
  const semente = Math.round(obstaculo.x * 7 + obstaculo.z * 13);
  const modelo = obstaculo.tipo === 'cerca' ? cerca(base, comprimento, semente) : muro(base, comprimento, semente);
  const desenho = desenhar(modelo, 0, AREA);
  if (inteira) return desenho;
  // As fatias das pontas ficam também com o que sobra para fora: pedra torta, lasca e mato
  const lugar = aoLongoDeX ? x - obstaculo.x : z - obstaculo.z;
  const de = lugar - 0.5 < -comprimento / 2 + 0.01 ? -Infinity : -0.5;
  const ate = lugar + 0.5 > comprimento / 2 - 0.01 ? Infinity : 0.5;
  return recortar(desenho, aoLongoDeX ? 0 : 2, de, ate);
}

/** Deixa só o que está entre dois pontos do eixo. O contorno fica com o pixel em que encosta. */
function recortar({ cores, perto }: Desenho, eixo: 0 | 2, de: number, ate: number): Desenho {
  const { largura } = AREA;
  const deste = (o: number) => {
    const distancia = perto[o];
    if (distancia === undefined || distancia === -Infinity) return false;
    const ponto = pontoDoPixel(o % largura, Math.floor(o / largura), distancia, AREA)[eixo];
    return ponto >= de && ponto <= ate;
  };
  const cortadas = cores.map((cor, o) => {
    if (cor < 0) return -1;
    const temPeca = perto[o] !== -Infinity;
    return (temPeca ? deste(o) : [o - 1, o + 1, o - largura, o + largura].some(deste)) ? cor : -1;
  });
  return { cores: cortadas, perto };
}

const FIADA = 0.27;
/** Metros. O que está mais longe do meio do pedaço não aparece no quadro. */
const FORA_DO_QUADRO = 2.6;

/** Muro velho de pedras soltas, mais baixo onde caiu, com musgo em cima e mato no pé. */
function muro(base: Base, comprimento: number, semente: number): Modelo {
  const m = new Modelo();
  const meio = comprimento / 2;
  const fiadasEm = (u: number) => 3 + Math.round(ruido(u * 0.75 + 40, semente, 3) * 2.4);
  const daFatia = base.o[0] * base.x[0] + base.o[2] * base.x[2];
  for (let fiada = 0; fiada < 5; fiada++) {
    let u = -meio;
    for (let i = 0; u < meio - 0.05; i++) {
      let largura = 0.34 + 0.3 * acaso(i, fiada, semente);
      if (meio - u - largura < 0.2) largura = meio - u;
      const centro = u + largura / 2;
      u += largura;
      if (fiada >= fiadasEm(centro) || Math.abs(centro + daFatia) > FORA_DO_QUADRO) continue;
      const noTopo = fiada + 1 >= fiadasEm(centro);
      const corte = (acaso(i, fiada, semente + 5) - 0.5) * 0.35;
      for (const [de, ate] of [[-0.5, corte], [corte, 0.5]] as const) {
        const sorte = acaso(i * 2 + (de < 0 ? 0 : 1), fiada, semente + 9);
        const torto = (sorte - 0.5) * 0.05;
        const pedra = mover(base, [centro, (fiada + 0.5) * FIADA + (noTopo ? torto : 0), (de + ate) / 2 + torto]);
        const meia: V3 = [largura / 2 - 0.006, FIADA / 2 - 0.004, (ate - de) / 2 - 0.006];
        m.grupo(0).caixa(PEDRA, pedra, meia, 0.045, (sorte - 0.5) * 0.18);
        if (noTopo && sorte > 0.45) {
          m.grupo(0).ovo(MUSGO, mover(pedra, [torto, meia[1], 0]), [meia[0] * 0.95, 0.045, meia[2] * 0.9]);
        }
        if (de >= corte && sorte < 0.3) {
          m.grupo(0).ovo(MUSGO, mover(pedra, [0, 0, meia[2]]), [0.13, 0.11, 0.03]);
        }
      }
    }
  }
  mato(m, base, comprimento, 0.55, semente);
  return m;
}

/** Mourões tortos com duas tábuas gastas. */
function cerca(base: Base, comprimento: number, semente: number): Modelo {
  const m = new Modelo();
  const quantos = Math.round(comprimento / 1.25);
  const noMourao = (i: number, altura: number): V3 => {
    const u = -comprimento / 2 + 0.12 + (i * (comprimento - 0.24)) / quantos;
    return em(base, [u + (acaso(i, 1, semente) - 0.5) * 0.12 * altura, altura, (acaso(i, 2, semente) - 0.5) * 0.1 * altura]);
  };
  for (let i = 0; i <= quantos; i++) {
    m.grupo(0).cone(MADEIRA, noMourao(i, 0), noMourao(i, 0.95 + acaso(i, 3, semente) * 0.14), 0.085, 0.07);
    if (i === quantos) continue;
    for (const altura of [0.36, 0.7]) {
      const cai = (acaso(i, Math.round(altura * 10), semente) - 0.5) * 0.09;
      const [a, b] = [noMourao(i, altura + cai), noMourao(i + 1, altura - cai)];
      const paraFora = ([x, y, z]: V3, quanto: number): V3 => [x + base.z[0] * quanto, y, z + base.z[2] * quanto];
      m.grupo(0).cone(MADEIRA, paraFora(a, 0.07), paraFora(b, 0.07), 0.05, 0.045);
    }
  }
  mato(m, base, comprimento, 0.12, semente);
  return m;
}

function mato(m: Modelo, base: Base, comprimento: number, afastado: number, semente: number): void {
  const moitas = Math.round(comprimento * 1.6);
  for (let i = 0; i < moitas; i++) {
    const u = (acaso(i, 71, semente) - 0.5) * comprimento;
    m.grupo(0);
    for (let j = 0; j < 4; j++) {
      const [abre, alto] = [(j - 1.5) * 0.07, 0.13 + 0.16 * acaso(i, j, semente + 77)];
      m.cone(FOLHAGEM, em(base, [u + abre * 0.5, 0, afastado]), em(base, [u + abre * 1.7, alto, afastado + 0.06]), 0.032, 0.012);
    }
  }
}
