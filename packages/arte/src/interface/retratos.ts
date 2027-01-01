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

interface Ficha {
  modelo: () => Modelo;
  /** Ponto do corpo que fica no meio do retrato. */
  centro: V3;
  giro: number;
  metal: Metal;
  /** Cor de baixo e de cima do fundo. */
  fundo: readonly [string, string];
}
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
  espada: heroi(() => vestir(CONJUNTOS[0], COM_ESPADA.parado.pose(0)), 1.36, ['#1d3355', '#4c7aa8']),
  arco: heroi(() => vestir(CONJUNTOS[1], COM_ARCO.parado.pose(0)), 1.36, ['#1f3a2a', '#5a8a5c']),
  cajado: heroi(() => vestir(CONJUNTOS[2], COM_CAJADO.parado.pose(0)), 1.46, ['#33204f', '#7d5aa8']),
  rato: inimigo(() => rato('parado', 0), [0, 0.28, 0.35], ['#3c2a22', '#8a6440']),
  espantalho: inimigo(() => espantalho('parado', 0), [0, 1.66, 0], ['#3a2f1c', '#a8874a']),
  arqueiro: inimigo(() => desertor(DESERTOR.parado.pose(0)), [0, 1.36, 0], ['#2b2f38', '#77808c']),
  rezadeira: inimigo(() => rezadeira('parado', 0), [0, 1.34, 0.36], ['#2c2118', '#9a7a44']),
  lobo: inimigo(() => lobo('preparar', 1), [0, 0.7, 0.72], ['#232a22', '#6f7f62']),
  capitao: inimigo(() => capitao('parado', 0), [0, 1.8, 0], ['#2a2a30', '#8a7f6a']),
  sussurro: inimigo(() => sussurro('preparar', 1), [0, 1.02, 0], ['#1c1830', '#4c4470']),
  choro: inimigo(() => choro('preparar', 1), [0, 1.42, 0.25], ['#1a2030', '#56607c']),
  carrasco: inimigo(() => carrasco('parado', 0), [0, 2.62, 0.3], ['#3a2018', '#94683c']),
} satisfies Record<string, Ficha>;
export type Retratado = keyof typeof FICHAS;
export const RETRATADOS = Object.keys(FICHAS) as Retratado[];

/** Rosto de perto em uma moldura redonda: bronze para você, ferro para os inimigos. */
export function desenharRetrato(quem: Retratado): Int32Array {
  const { modelo, centro, giro, metal, fundo }: Ficha = FICHAS[quem];
  const meio = RETRATO / 2;
  const area = { largura: RETRATO, altura: RETRATO, ancoraX: meio, ancoraY: meio };
  const tons = METAIS[metal];
  const [escuro, claro] = fundo.map(hex) as [number, number];
  return desenhar(ampliar(modelo(), centro), giro, area).cores.map((cor, i) => {
    const [x, y] = [i % RETRATO, Math.floor(i / RETRATO)];
    const [u, v] = [x + 0.5 - meio, y + 0.5 - meio];
    if (Math.hypot(u, v) > MIOLO_DO_RETRATO) return aro(u, v, tons);
    return cor >= 0 ? cor : v + ruido(x / 7, y / 7, 4) * 14 < 4 ? claro : escuro;
  });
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
function ampliar(modelo: Modelo, centro: V3): Modelo {
  const k = AMPLIACAO;
  const maior = new Modelo();
  const ponto = (v: V3): V3 => vez(sub(v, centro), k);
  const eixos = (b: Base): Base => ({ ...b, o: ponto(b.o) });
  maior.grupos.splice(0, 1, ...modelo.grupos.map((maciez) => maciez * k));
  for (const p of modelo.pecas) maior.pecas.push({ ...ampliarPeca(p), centro: ponto(p.centro), raio: p.raio * k } as Peca);
  const dobrar = (linhas: readonly string[]) =>
    linhas.flatMap((linha) => new Array<string>(k).fill([...linha].map((c) => c.repeat(k)).join('')));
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
