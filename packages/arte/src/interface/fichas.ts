import { desenhar } from '../desenhar.ts';
import { hex } from '../material.ts';
import { Modelo, type Peca } from '../modelo.ts';
import { ruido } from '../ruido.ts';
import { sub, vez, type Base, type V3 } from '../vetores.ts';
import { MIOLO_DO_RETRATO, RETRATO } from './medidas.ts';
import { METAIS, type Metal } from './pedra.ts';

// Como se faz um retrato, seja de quem for.

const AMPLIACAO = 2;
/** A folha inteira cabe em 256 cores: a que aparece em menos pixels do que isto vira a mais parecida. */
const MINIMO_DE_PIXELS = 4;

export interface Ficha {
  modelo: () => Modelo;
  /** Ponto do corpo que fica no meio do retrato. */
  centro: V3;
  giro: number;
  metal: Metal;
  /** Cor de baixo e de cima do fundo. */
  fundo: readonly [string, string];
  /** Só os gigantes: com o aumento normal, o rosto não cabe na moldura. */
  ampliacao?: number;
  /** Só quem é feito de luz: quanto do fundo aparece através do corpo, de 0 a 1. */
  transparente?: number;
}
/** Fundos usados por mais de um retrato, para não gastar cores. */
export const FUNDOS = {
  azul: ['#1d3355', '#4c7aa8'],
  verde: ['#1f3a2a', '#5a8a5c'],
  roxo: ['#33204f', '#7d5aa8'],
  terra: ['#3c2a22', '#8a6440'],
  palha: ['#3a2f1c', '#a8874a'],
  cinza: ['#2b2f38', '#77808c'],
  noite: ['#12142b', '#232a52'],
} as const;

/** Rosto de perto em uma moldura redonda: bronze para você, ferro para os inimigos. */
export function desenharFicha({ modelo, centro, giro, metal, fundo, ampliacao = AMPLIACAO, transparente = 0 }: Ficha): Int32Array {
  const meio = RETRATO / 2;
  const area = { largura: RETRATO, altura: RETRATO, ancoraX: meio, ancoraY: meio };
  const tons = METAIS[metal];
  const [escuro, claro] = fundo.map(hex) as [number, number];
  return enxugar(desenhar(ampliar(modelo(), centro, ampliacao), giro, area).cores).map((cor, i) => {
    const [x, y] = [i % RETRATO, Math.floor(i / RETRATO)];
    const atras = molduraEm(x, y, tons, escuro, claro);
    if (!noMiolo(x, y)) return atras;
    return cor >= 0 ? misturar(cor, atras, transparente) : atras;
  });
}

export const noMiolo = (x: number, y: number): boolean => Math.hypot(x + 0.5 - RETRATO / 2, y + 0.5 - RETRATO / 2) <= MIOLO_DO_RETRATO;

/** O aro e, dentro dele, o fundo de duas cores. Menos um é vazio. */
export function molduraEm(x: number, y: number, tons: readonly number[], escuro: number, claro: number): number {
  const [u, v] = [x + 0.5 - RETRATO / 2, y + 0.5 - RETRATO / 2];
  if (!noMiolo(x, y)) return aro(u, v, tons);
  return v + ruido(x / 7, y / 7, 4) * 14 < 4 ? claro : escuro;
}

function misturar(a: number, b: number, quanto: number): number {
  const canal = (casa: number) => Math.round(((a >> casa) & 255) * (1 - quanto) + ((b >> casa) & 255) * quanto) << casa;
  return canal(16) | canal(8) | canal(0);
}

/** Troca as cores raras pela mais parecida entre as que ficam. */
function enxugar(cores: Int32Array): Int32Array {
  const quantos = new Map<number, number>();
  for (const cor of cores) if (cor >= 0) quantos.set(cor, (quantos.get(cor) ?? 0) + 1);
  const ficam = [...quantos].filter(([, n]) => n >= MINIMO_DE_PIXELS).map(([cor]) => cor);
  const longe = (a: number, b: number) =>
    Math.hypot((a >> 16) - (b >> 16), ((a >> 8) & 255) - ((b >> 8) & 255), (a & 255) - (b & 255));
  const troca = new Map(
    [...quantos.keys()].map((cor) => [
      cor,
      ficam.includes(cor) ? cor : ficam.reduce((perto, outra) => (longe(cor, outra) < longe(cor, perto) ? outra : perto)),
    ]),
  );
  return cores.map((cor) => troca.get(cor) ?? cor);
}

/** Aro abaulado, com luz do alto à esquerda, e quatro rebites. */
function aro(u: number, v: number, tons: readonly number[]): number {
  const longe = Math.hypot(u, v);
  const [dentro, fora] = [MIOLO_DO_RETRATO + 1.2, 27.4];
  if (longe > fora + 1.1) return -1;
  if (longe > fora || longe < dentro) return tons[0]!;
  const doRebite = Math.hypot(Math.abs(u) - 17.7, Math.abs(v) - 17.7);
  if (doRebite < 2.2) return tons[u + v < 0 || doRebite < 1 ? 5 : 3]!;
  if (doRebite < 3.2) return tons[0]!;
  const lado = (-u - v) / longe / Math.SQRT2;
  const luz = lado * ((longe - dentro) / (fora - dentro) - 0.35) * 2.2 + 0.5;
  return tons[luz > 1.05 ? 5 : luz > 0.72 ? 4 : luz > 0.42 ? 3 : luz > 0.05 ? 2 : 1]!;
}

/** Aumenta o modelo em volta de um ponto: o rosto ganha pixels novos, em vez de esticar os do jogo. */
export function ampliar(modelo: Modelo, centro: V3, k: number): Modelo {
  // O rosto feito à mão só aumenta em pixels inteiros
  const inteiro = Math.round(k);
  const maior = new Modelo();
  const ponto = (v: V3): V3 => vez(sub(v, centro), k);
  const eixos = (b: Base): Base => ({ ...b, o: ponto(b.o) });
  maior.grupos.splice(0, 1, ...modelo.grupos.map((maciez) => maciez * k));
  for (const p of modelo.pecas) maior.pecas.push({ ...ampliarPeca(p), centro: ponto(p.centro), raio: p.raio * k } as Peca);
  const dobrar = (linhas: readonly string[]) =>
    linhas.flatMap((linha) => new Array<string>(inteiro).fill([...linha].map((c) => c.repeat(inteiro)).join('')));
  for (const c of modelo.carimbos) {
    const { desenho } = c;
    maior.carimbo({
      ...c,
      p: ponto(c.p),
      folga: (c.folga ?? 0.09) * k,
      desenho: typeof desenho === 'function' ? (frente, lado) => dobrar(desenho(frente, lado)) : dobrar(desenho),
    });
  }
  return maior;

  function ampliarPeca(p: Peca): Peca {
    switch (p.forma) {
      case 'cone':
        return { ...p, a: ponto(p.a), ate: vez(p.ate, k), ra: p.ra * k, rb: p.rb * k, l2: p.l2 * k * k, a2: p.a2 * k * k };
      case 'ovo':
        return { ...p, base: eixos(p.base), raios: vez(p.raios, k) };
      case 'caixa':
        return { ...p, base: eixos(p.base), meia: vez(p.meia, k), quina: p.quina * k };
    }
  }
}
