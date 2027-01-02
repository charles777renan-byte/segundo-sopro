import { CONJUNTOS, PODERES, PODERES_EM_ORDEM, type IdDePoder } from '@segundo-sopro/sim';
import { CORES_DA_CORRENTE } from './correntes.ts';
import { corvo, semente, sino } from './efeitos/poderes.ts';
import { COM_ESPADA } from './heroi/comEspada.ts';
import { vestir } from './heroi/roupa.ts';
import { hex } from './material.ts';
import { desenhar } from './desenhar.ts';
import { LADO, Tela } from './telaDeIcone.ts';
import type { Modelo } from './modelo.ts';
import { lobo } from './inimigos/lobo.ts';

// O desenho de cada poder na barra: o que ele faz, em trinta pixels, com o fundo da corrente dele.

export type IconeDePoder = IdDePoder;
export const ICONES_DE_PODER: readonly IconeDePoder[] = PODERES_EM_ORDEM;

const tons = (id: IdDePoder) => CORES_DA_CORRENTE[PODERES[id].corrente].map(hex) as [number, number, number, number, number];
const misturar = (a: number, b: number, t: number): number =>
  [16, 8, 0].reduce((cor, s) => cor | (Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s), 0);

class Selo extends Tela {
  constructor(id: IdDePoder) {
    super('pocao');
    const [fundo, meio] = tons(id);
    this.pintar((x, y) => {
      if (Math.max(Math.abs(x), Math.abs(y)) > LADO / 2 - 1) return misturar(fundo, 0x0a0812, 0.65);
      const xadrez = (Math.floor(x) + Math.floor(y)) % 2 ? 0.05 : -0.05;
      const luz = Math.max(0, 0.95 - Math.hypot(x + 3, y + 4) / 19 + xadrez);
      return misturar(misturar(fundo, 0x0a0812, 0.45), meio, Math.round(luz * 5) / 7);
    });
  }

  /** O recorte de alguém em uma cor só. */
  vulto(modelo: Modelo, giro: number, x: number, y: number, cor: number): this {
    const antes = this.cores.slice();
    this.objeto(modelo, giro, 0.46, x, y);
    antes.forEach((era, i) => (this.cores[i] = this.cores[i] === era ? era : cor));
    return this;
  }

  /** Um objeto do jogo, do jeito que aparece no mundo, maior ou menor. */
  objeto(modelo: Modelo, giro: number, zoom: number, x = 0, y = 0): this {
    const lado = Math.ceil(LADO / zoom);
    const area = { largura: lado * 3, altura: lado * 3, ancoraX: lado * 1.5, ancoraY: lado * 1.5 };
    const { cores } = desenhar(modelo, giro, area);
    return this.pintar((px, py) => {
      const [a, b] = [Math.floor((px - x) / zoom + lado * 1.5), Math.floor((py - y) / zoom + lado * 1.5)];
      if (Math.max(Math.abs(px), Math.abs(py)) > LADO / 2 - 1) return undefined;
      const cor = cores[b * area.largura + a] ?? -1;
      return cor >= 0 ? cor : undefined;
    });
  }
}

const DESENHOS: Record<IdDePoder, (t: [number, number, number, number, number]) => Selo> = {
  corvos: (t) => new Selo('corvos').objeto(corvo('voar', 4), 5.5, 0.5, 9, -9).objeto(corvo('voar', 1), 0, 0.5, -9, -8).objeto(corvo('voar', 1), 0.8, 1, 0, 5).brilho(-10, 10, 3, t.slice(1)),
  semente: (t) => new Selo('semente').objeto(semente(1), 0.3, 1.15, 0, 8).brilho(0, -7, 5, t.slice(1)),
  sino: (t) =>
    new Selo('sino')
      .corte(13, 150, 210, 1.6, t.slice(1))
      .corte(13, -30, 30, 1.6, t.slice(1))
      .objeto(sino('tocar', 0), 0, 0.52, 0, 14),
  forno: (t) =>
    new Selo('forno').recorte((q) =>
      q.pintar((x, y) => {
        const [u, v] = [(x - y) * 0.707 + 12, (x + y) * 0.707];
        const meia = 1.5 + u * 0.42 + Math.sin(u * 0.9 + v) * 1.1;
        if (u < 0 || u > 23 + Math.sin(v * 1.3) * 2.5 || Math.abs(v) > meia) return undefined;
        const quente = Math.abs(v) / meia + u / 30;
        return t[quente < 0.45 ? 4 : quente < 0.8 ? 3 : quente < 1.15 ? 2 : 1];
      }),
    ),
  aurora: (t) =>
    new Selo('aurora')
      .pintar((x, y) => {
        const [u, v] = [(x - y) * 0.707, (x + y) * 0.707];
        const meia = 3.4 * Math.max(0, 1 - Math.max(0, u - 5) / 13);
        return Math.abs(v) > meia || u < -16 ? undefined : t[Math.abs(v) < meia * 0.4 ? 4 : Math.abs(v) < meia * 0.72 ? 3 : 2];
      })
      .brilho(-6, 6, 8, t.slice(1)),
  pele: () => new Selo('pele').objeto(lobo('parado', 0), 0.35, 0.68, 1, 10),
  poco: (t) =>
    new Selo('poco').recorte((q) =>
      q.pintar((x, y0) => {
        const y = (y0 - 1) * 1.45;
        const longe = Math.hypot(x, y) / 13;
        if (longe > 1) return undefined;
        const braco = (((Math.atan2(y, x) / 6.283 + Math.log(longe + 0.1) * 0.5) * 2) % 1 + 1) % 1;
        return longe < 0.16 ? t[0] : t[braco < 0.2 ? 4 : braco < 0.42 ? 3 : braco < 0.72 ? 2 : 1];
      }),
    ),
  lua: (t) =>
    new Selo('lua')
      .recorte((q) =>
        q.pintar((x, y) => {
          const fundo = 10.5 - Math.hypot(x + 1, y - 1);
          if (fundo < 0 || Math.hypot(x - 3.5, y + 2.5) < 8.6) return undefined;
          return t[fundo < 1.2 ? 4 : fundo < 3.4 ? 3 : 2];
        }),
      )
      .riscos([[2, -9, 9], [5, -5, 8], [7, 9, 6]], t.slice(1)),
  fio: (t) =>
    new Selo('fio').recorte((q) => {
      const pontos = [[-11, -10], [-3, -4], [-7, 2], [4, 1], [0, 8], [11, 11]] as const;
      q.pintar((x, y) => {
        let perto = 99;
        for (let k = 0; k < pontos.length - 1; k++) {
          const [[ax, ay], [bx, by]] = [pontos[k]!, pontos[k + 1]!];
          const onde = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
          perto = Math.min(perto, Math.hypot(x - ax - (bx - ax) * onde, y - ay - (by - ay) * onde));
        }
        for (const [a, b] of [pontos[1]!, pontos[3]!, pontos[5]!]) if (Math.hypot(x - a, y - b) < 2.9) return t[Math.hypot(x - a, y - b) < 1.7 ? 4 : 3];
        return perto > 1.7 ? undefined : t[perto < 0.8 ? 4 : 2];
      });
    }),
  inverno: (t) =>
    new Selo('inverno').recorte((q) =>
      q.pintar((x, y) => {
        const longe = Math.hypot(x, y);
        // Um sexto do floco, repetido em volta
        const a = Math.abs((((Math.atan2(y, x) + Math.PI / 6) / (Math.PI / 3)) % 1 + 1) % 1 - 0.5) * (Math.PI / 3);
        const [u, v] = [longe * Math.cos(a), longe * Math.sin(a)];
        if (u > 12.5) return undefined;
        const galho = (onde: number, ate: number) => v < ate && Math.abs(u - onde - v * 0.7) < 1;
        if (v < 1.1 || galho(4.5, 4) || galho(8.5, 3)) return t[u < 3 ? 4 : v < 0.6 ? 4 : 3];
        return undefined;
      }),
    ),
  sombra: (t) => {
    const quem = vestir(CONJUNTOS[0], COM_ESPADA['correr']!.pose(2));
    return new Selo('sombra').vulto(quem, 0.7, -7, 12, t[1]).vulto(quem, 0.7, -1, 12, t[2]).vulto(quem, 0.7, 5, 12, t[4]);
  },
  troca: (t) =>
    new Selo('troca')
      .corte(11, 20, 165, 4.5, t.slice(1))
      .corte(11, 200, 345, 4.5, t.slice(1))
      .pintar((x, y) => {
        for (const s of [-1, 1]) {
          const [a, b] = [x * s + 10.5, y * s - 1];
          if (b > -4 && b < 3 && Math.abs(a) < (3 - b) * 0.75) return t[b < 0 ? 4 : 3];
        }
        return undefined;
      })
      .brilho(0, 0, 5, t.slice(1)),
};

export const desenharIconeDePoder = (id: IconeDePoder): Int32Array => DESENHOS[id](tons(id)).cores;
