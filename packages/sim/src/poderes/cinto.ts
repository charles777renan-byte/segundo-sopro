import type { TipoDeArma } from '../armas.ts';
import { HABILIDADES, habilidadeDoBotao, type Botao, type IdDeHabilidade } from '../equipamento.ts';
import type { Jogador } from '../jogador.ts';
import { fichaDoPoder, PODERES, type IdDePoder } from './fichas.ts';

// O que fica em cada botão. Quatro são livres, e o grande só aceita os de recarga longa.

export type BotaoDePoder = Exclude<Botao, 'botas'>;
/** A ordem dos bits de `comandos.presos` e das fotos. */
export const BOTOES_DE_PODER = ['principal', 'suprema', 'peito', 'elmo', 'quarto'] as const satisfies readonly BotaoDePoder[];
export const BOTAO_GRANDE = 'suprema' satisfies BotaoDePoder;

export type Escolha = IdDePoder | IdDeHabilidade;
/** Os cinco botões de um conjunto. */
export type Cinto = Readonly<Partial<Record<BotaoDePoder, Escolha>>>;
/** Os das teclas 1, 2 e 3: cada arma tem os poderes dela. */
export type Cintos = readonly [Cinto, Cinto, Cinto];
export const SEM_CINTO: Cinto = {};
export const SEM_CINTOS: Cintos = [SEM_CINTO, SEM_CINTO, SEM_CINTO];

export const ehPoder = (id: string): id is IdDePoder => Object.hasOwn(PODERES, id);
export const ehHabilidade = (id: string): id is IdDeHabilidade => Object.hasOwn(HABILIDADES, id);

/** Quem está com esta arma pode usar este poder? */
export function combina(id: Escolha, arma: TipoDeArma): boolean {
  if (ehHabilidade(id)) return true;
  const { armas } = fichaDoPoder(id);
  return !armas || armas.includes(arma);
}

/** O que sai deste botão agora: o que foi escolhido ou, sem nada, a habilidade da peça. */
export function noBotao({ cinto, equipamento }: Pick<Jogador, 'cinto' | 'equipamento'>, botao: Botao): Escolha | undefined {
  if (botao === 'botas') return habilidadeDoBotao(equipamento, botao);
  return cinto[botao] ?? (botao === 'quarto' ? undefined : habilidadeDoBotao(equipamento, botao));
}

export const nomeDaEscolha = (id: Escolha): string => (ehHabilidade(id) ? HABILIDADES[id].nome : PODERES[id].nome);
