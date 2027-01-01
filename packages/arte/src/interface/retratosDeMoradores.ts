import { antigo } from '../moradores/antigo.ts';
import { montarMorador, rostoDe, type Morador } from '../moradores/gente.ts';
import { MORADORES, type IdDeMorador } from '../moradores/todos.ts';
import { som } from '../vetores.ts';
import { desenharFicha, FUNDOS, type Ficha } from './fichas.ts';

type Fundo = keyof typeof FUNDOS;

/** Cor do fundo e quanto o meio do retrato sobe em relação ao rosto: quem usa chapéu precisa de espaço em cima. */
const ENQUADRAMENTO = {
  odalia: ['azul', -0.02],
  lia: ['verde', -0.02],
  corva: ['cinza', -0.05],
  bento: ['palha', 0.05],
  isaure: ['roxo', 0.06],
  mariel: ['verde', -0.03],
  ontem: ['terra', -0.06],
  tobias: ['roxo', 0.08],
  dalia: ['cinza', 0.1],
  gorete: ['terra', -0.03],
  pilar: ['azul', -0.02],
  anselmo: ['palha', -0.04],
  zita: ['verde', 0.05],
  pipa: ['palha', 0.06],
  antigo: ['noite', -0.05],
} as const satisfies Record<IdDeMorador | 'antigo', readonly [Fundo, number]>;

export type MoradorRetratado = keyof typeof ENQUADRAMENTO;
export const MORADORES_RETRATADOS = Object.keys(ENQUADRAMENTO) as MoradorRetratado[];

/** Na moldura de bronze, como quem joga: aqui ninguém é inimigo. */
export function desenharRetratoDeMorador(quem: MoradorRetratado): Int32Array {
  const [fundo, sobe] = ENQUADRAMENTO[quem];
  const morador: Morador = quem === 'antigo' ? antigo : MORADORES[quem];
  const ficha: Ficha = {
    modelo: () => montarMorador(morador, 0),
    centro: som(rostoDe(morador), [0, sobe, 0]),
    giro: 0.35,
    metal: 'bronze',
    fundo: FUNDOS[fundo],
    ...(quem === 'antigo' && { transparente: 0.25 }),
  };
  return desenharFicha(ficha);
}
