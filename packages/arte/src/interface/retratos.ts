import { CONJUNTOS } from '@segundo-sopro/sim';
import { DESERTOR, desertor } from '../desertor.ts';
import { espantalho } from '../espantalho.ts';
import { COM_ARCO } from '../heroi/comArco.ts';
import { COM_CAJADO } from '../heroi/comCajado.ts';
import { COM_ESPADA } from '../heroi/comEspada.ts';
import { vestir } from '../heroi/roupa.ts';
import type { Modelo } from '../modelo.ts';
import { capitao } from '../inimigos/capitao.ts';
import { carrasco } from '../inimigos/carrasco.ts';
import { choro } from '../inimigos/choro.ts';
import { lobo } from '../inimigos/lobo.ts';
import { rezadeira } from '../inimigos/rezadeira.ts';
import { sussurro } from '../inimigos/sussurro.ts';
import { rato } from '../rato.ts';
import type { V3 } from '../vetores.ts';
import { desenharFicha, FUNDOS, type Ficha } from './fichas.ts';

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

export const desenharRetrato = (quem: Retratado): Int32Array => desenharFicha(FICHAS[quem]);
