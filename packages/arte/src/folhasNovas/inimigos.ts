import { desenhar, type Area } from '../desenhar.ts';
import type { Folha } from '../folhas.ts';
import type { Movimentos } from '../heroi/poses.ts';
import { ALMA, desfazer } from '../inimigos/almas.ts';
import { CAPITAO } from '../inimigos/capitao.poses.ts';
import { capitao } from '../inimigos/capitao.ts';
import { CARRASCO, type AnimacaoDoCarrasco } from '../inimigos/carrasco.poses.ts';
import { carrasco } from '../inimigos/carrasco.ts';
import { ANIMACOES_DO_CHORO, choro, type AnimacaoDoChoro } from '../inimigos/choro.ts';
import { AREA_DA_LAGRIMA, desenharLagrima, QUADROS_DA_LAGRIMA } from '../inimigos/lagrima.ts';
import { ANIMACOES_DO_LOBO, type AnimacaoDoLobo } from '../inimigos/lobo.poses.ts';
import { lobo, TROCAS_DO_LOBO } from '../inimigos/lobo.ts';
import { ANIMACOES_DA_REZADEIRA, type AnimacaoDaRezadeira } from '../inimigos/rezadeira.poses.ts';
import { rezadeira, TROCAS_DE_MANTO } from '../inimigos/rezadeira.ts';
import { ANIMACOES_DO_SUSSURRO, sussurro, TROCAS_DO_SUSSURRO, type AnimacaoDoSussurro } from '../inimigos/sussurro.ts';
import type { Modelo } from '../modelo.ts';

const DIRECOES = 8;

/** Folha de um inimigo: o modelo de cada quadro, girado para as oito direções. */
function doModelo<Nome extends string>(
  area: Area,
  animacoes: Readonly<Record<Nome, number>>,
  modelo: (animacao: Nome, quadro: number) => Modelo,
  variacoes?: Folha['variacoes'],
): Folha {
  return {
    area,
    animacoes,
    direcoes: DIRECOES,
    desenhar: (nome, quadro, giro) => desenhar(modelo(nome as Nome, quadro), giro, area).cores,
    ...(variacoes && { variacoes }),
  };
}

const quantosEm = <Nome extends string>(movimentos: Movimentos & Readonly<Record<Nome, unknown>>) =>
  Object.fromEntries(Object.entries(movimentos).map(([nome, { quadros }]) => [nome, quadros])) as Record<Nome, number>;

/** As almas, ao cair, somem em pedaços em vez de ficar no chao. */
const PEDACOS = [0.16, 0.32, 0.47];
function queSeDesfaz(folha: Folha): Folha {
  return {
    ...folha,
    desenhar: (nome, quadro, giro) =>
      desfazer(folha.desenhar(nome, quadro, giro), folha.area, nome === 'caido' ? PEDACOS[quadro]! : 0, ALMA.tons[3]!),
  };
}

const REZADEIRA: Area = { largura: 150, altura: 160, ancoraX: 75, ancoraY: 112 };
const LOBO: Area = { largura: 180, altura: 150, ancoraX: 90, ancoraY: 90 };
const DO_CARRASCO: Area = { largura: 420, altura: 340, ancoraX: 210, ancoraY: 220 };
const DO_CAPITAO: Area = { largura: 260, altura: 210, ancoraX: 130, ancoraY: 140 };
const SUSSURRO: Area = { largura: 120, altura: 110, ancoraX: 60, ancoraY: 76 };
const CHORO: Area = { largura: 150, altura: 140, ancoraX: 75, ancoraY: 96 };

/** Os inimigos da fase 4A. */
export const FOLHAS_DE_INIMIGOS: Readonly<Record<string, Folha>> = {
  rezadeira: doModelo<AnimacaoDaRezadeira>(REZADEIRA, ANIMACOES_DA_REZADEIRA, rezadeira, TROCAS_DE_MANTO),
  lobo: doModelo<AnimacaoDoLobo>(LOBO, ANIMACOES_DO_LOBO, lobo, TROCAS_DO_LOBO),
  capitao: doModelo<keyof typeof CAPITAO>(DO_CAPITAO, quantosEm(CAPITAO), capitao),
  carrasco: doModelo<AnimacaoDoCarrasco>(DO_CARRASCO, quantosEm(CARRASCO), carrasco),
  sussurro: queSeDesfaz(doModelo<AnimacaoDoSussurro>(SUSSURRO, ANIMACOES_DO_SUSSURRO, sussurro, TROCAS_DO_SUSSURRO)),
  choro: queSeDesfaz(doModelo<AnimacaoDoChoro>(CHORO, ANIMACOES_DO_CHORO, choro)),
  lagrima: {
    area: AREA_DA_LAGRIMA,
    animacoes: { voando: QUADROS_DA_LAGRIMA },
    direcoes: 1,
    desenhar: (_, i) => desenharLagrima(i),
  },
};
