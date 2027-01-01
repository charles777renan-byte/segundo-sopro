import { CONJUNTOS } from '@segundo-sopro/sim';
import { desenhar } from '../desenhar.ts';
import { DESERTOR, desertor } from '../desertor.ts';
import { espantalho } from '../espantalho.ts';
import { COM_ARCO } from '../heroi/comArco.ts';
import { COM_CAJADO } from '../heroi/comCajado.ts';
import { COM_ESPADA } from '../heroi/comEspada.ts';
import { vestir } from '../heroi/roupa.ts';
import { hex } from '../material.ts';
import { Modelo, type Peca } from '../modelo.ts';
import { capitao } from '../inimigos/capitao.ts';
import { carrasco } from '../inimigos/carrasco.ts';
import { choro } from '../inimigos/choro.ts';
import { lobo } from '../inimigos/lobo.ts';
import { rezadeira } from '../inimigos/rezadeira.ts';
import { sussurro } from '../inimigos/sussurro.ts';
import { rato } from '../rato.ts';
import { ruido } from '../ruido.ts';
import { sub, vez, type Base, type V3 } from '../vetores.ts';
import { MIOLO_DO_RETRATO, RETRATO } from './medidas.ts';
import { METAIS, type Metal } from './pedra.ts';

const AMPLIACAO = 2;
/** A folha inteira cabe em 256 cores: a que aparece em menos pixels do que isto vira a mais parecida. */
const MINIMO_DE_PIXELS = 4;

interface Ficha {
  modelo: () => Modelo;
  /** Ponto do corpo que fica no meio do retrato. */
  centro: V3;
  giro: number;
  metal: Metal;
  /** Cor de baixo e de cima do fundo. */
  fundo: readonly [string, string];
  /** Só os gigantes: com o aumento normal, o rosto não cabe na moldura. */
  ampliacao?: number;
}
/** Fundos usados por mais de um retrato, para não gastar cores. */
const FUNDOS = {
  azul: ['#1d3355', '#4c7aa8'],
  verde: ['#1f3a2a', '#5a8a5c'],
  roxo: ['#33204f', '#7d5aa8'],
  terra: ['#3c2a22', '#8a6440'],
  palha: ['#3a2f1c', '#a8874a'],
  cinza: ['#2b2f38', '#77808c'],
} as const;
const heroi = (modelo: () => Modelo, altura: number, fundo: Ficha['fundo']): Ficha => ({
  modelo,
  centro: [0, altura, 0],
  giro: 0.35,
  metal: 'bronze',
  fundo,
});
const inimigo = (modelo: () => Modelo, centro: V3, fundo: Ficha['fundo']): Ficha => ({
  modelo,
  centro,
  giro: 1.1,
  metal: 'ferro',
  fundo,
});

/** Os heróis pelo nome da arma, que é o que muda o conjunto; os inimigos pelo tipo. */
const FICHAS = {
  espada: heroi(() => vestir(CONJUNTOS[0], COM_ESPADA.parado.pose(0)), 1.36, FUNDOS.azul),
  arco: heroi(() => vestir(CONJUNTOS[1], COM_ARCO.parado.pose(0)), 1.36, FUNDOS.verde),
  cajado: heroi(() => vestir(CONJUNTOS[2], COM_CAJADO.parado.pose(0)), 1.46, FUNDOS.roxo),
  rato: inimigo(() => rato('parado', 0), [0, 0.28, 0.35], FUNDOS.terra),
  espantalho: inimigo(() => espantalho('parado', 0), [0, 1.66, 0], FUNDOS.palha),
  arqueiro: inimigo(() => desertor(DESERTOR.parado.pose(0)), [0, 1.36, 0], FUNDOS.cinza),
  rezadeira: inimigo(() => rezadeira('parado', 0), [0, 1.34, 0.36], FUNDOS.palha),
  lobo: inimigo(() => lobo('preparar', 1), [0, 0.7, 0.72], FUNDOS.verde),
  capitao: inimigo(() => capitao('parado', 0), [0, 1.76, 0.05], FUNDOS.terra),
  sussurro: inimigo(() => sussurro('preparar', 1), [0, 1.02, 0], FUNDOS.roxo),
  choro: inimigo(() => choro('preparar', 1), [0, 1.42, 0.25], FUNDOS.azul),
  carrasco: { ...inimigo(() => carrasco('parado', 0), [0, 2.62, 0.25], FUNDOS.cinza), ampliacao: 1.7 },
} satisfies Record<string, Ficha>;
export type Retratado = keyof typeof FICHAS;
export const RETRATADOS = Object.keys(FICHAS) as Retratado[];

/** Rosto de perto em uma moldura redonda: bronze para você, ferro para os inimigos. */
export function desenharRetrato(quem: Retratado): Int32Array {
  const { modelo, centro, giro, metal, fundo, ampliacao = AMPLIACAO }: Ficha = FICHAS[quem];
  const meio = RETRATO / 2;
  const area = { largura: RETRATO, altura: RETRATO, ancoraX: meio, ancoraY: meio };
  const tons = METAIS[metal];
  const [escuro, claro] = fundo.map(hex) as [number, number];
  return enxugar(desenhar(ampliar(modelo(), centro, ampliacao), giro, area).cores).map((cor, i) => {
    const [x, y] = [i % RETRATO, Math.floor(i / RETRATO)];
    const [u, v] = [x + 0.5 - meio, y + 0.5 - meio];
    if (Math.hypot(u, v) > MIOLO_DO_RETRATO) return aro(u, v, tons);
    return cor >= 0 ? cor : v + ruido(x / 7, y / 7, 4) * 14 < 4 ? claro : escuro;
  });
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
function ampliar(modelo: Modelo, centro: V3, k: number): Modelo {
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
