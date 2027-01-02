import { armaDe, TIPOS_DE_ARMA, type TipoDeArma } from '../armas.ts';
import { ARMA_DA_HABILIDADE, DAS_ARMAS_GRANDES, DAS_BOTAS_TODAS, HABILIDADES, habilidadeDoBotao, type Botao, type Equipamento, type IdDeHabilidade } from '../equipamento.ts';
import type { Jogador } from '../jogador.ts';
import { fichaDoPoder, PODERES, type IdDePoder } from './fichas.ts';

/**
 * A chave que volta ao jeito antigo. Com `true`, um botão sem escolha usa a habilidade da peça, como antes,
 * e a armadura deixa de dar defesa e efeito. O que cada um já achou continua guardado.
 */
export const HABILIDADES_VEM_DA_PECA: boolean = false;

// O que fica em cada botão. Quatro são livres, e o grande só aceita os de recarga longa.

export type BotaoDePoder = Exclude<Botao, 'botas'>;
/** A ordem dos bits de `comandos.presos` e das fotos. */
export const BOTOES_DE_PODER = ['principal', 'suprema', 'peito', 'elmo', 'quarto'] as const satisfies readonly BotaoDePoder[];
export const BOTAO_GRANDE = 'suprema' satisfies BotaoDePoder;

export type Escolha = IdDePoder | IdDeHabilidade;
/** Os cinco botões de uma arma. `null` é vazio de verdade; sem nada escrito, vale a habilidade da peça. */
export type Cinto = Readonly<Partial<Record<BotaoDePoder, Escolha | null>>>;
/** O da arma da mão e o da reserva: cada uma tem os poderes dela. */
export type Cintos = readonly [Cinto, Cinto];
export const SEM_CINTO: Cinto = {};
export const SEM_CINTOS: Cintos = [SEM_CINTO, SEM_CINTO];

export const ehPoder = (id: string): id is IdDePoder => Object.hasOwn(PODERES, id);
/** As que se acham e se escolhem, na ordem em que aparecem. As das botas ficam de fora. */
export const HABILIDADES_DE_ACHAR: readonly IdDeHabilidade[] = (Object.keys(HABILIDADES) as IdDeHabilidade[]).filter((id) => !DAS_BOTAS_TODAS.includes(id));
/** Um poder grande só cabe no botão grande, e só ele cabe lá. */
export const ehGrande = (id: Escolha): boolean => (ehPoder(id) ? fichaDoPoder(id).grande === true : DAS_ARMAS_GRANDES.includes(id));

export const ehHabilidade = (id: string): id is IdDeHabilidade => Object.hasOwn(HABILIDADES, id);

/** Quem está com esta arma pode usar este poder? */
export function combina(id: Escolha, arma: TipoDeArma): boolean {
  if (ehHabilidade(id)) return (ARMA_DA_HABILIDADE[id] ?? arma) === arma;
  const { pede } = fichaDoPoder(id);
  return !pede || armaDe(arma).tracos.includes(pede);
}
/** As armas em que ele serve, ou nada se ele serve em todas. */
export function armasDe(id: Escolha): TipoDeArma[] | undefined {
  const servem = TIPOS_DE_ARMA.filter((arma) => combina(id, arma));
  return servem.length === TIPOS_DE_ARMA.length ? undefined : servem;
}

/** O que sai deste botão agora: o que foi escolhido ou, sem nada, a habilidade da peça. */
export function noBotao({ cinto, equipamento }: Pick<Jogador, 'cinto' | 'equipamento'>, botao: Botao): Escolha | undefined {
  if (botao === 'botas') return habilidadeDoBotao(equipamento, botao);
  const escolhido = cinto[botao];
  if (escolhido !== undefined) return escolhido ?? undefined;
  return botao === 'quarto' ? undefined : habilidadeDoBotao(equipamento, botao);
}

/** O que estas peças punham em cada botão quando as habilidades vinham delas. */
export const cintoDasPecas = (roupa: Equipamento): Cinto =>
  Object.fromEntries((['principal', 'suprema', 'peito', 'elmo'] as const).flatMap((botao) => {
    const id = habilidadeDoBotao(roupa, botao);
    return id ? [[botao, id]] : [];
  }));

/** Como o que foi escolhido chega à luta: o botão sem nada fica vazio, e não com a habilidade da peça. */
export function cintosDaLuta(cintos: Cintos): Cintos {
  if (HABILIDADES_VEM_DA_PECA) return cintos;
  const um = (cinto: Cinto): Cinto => Object.fromEntries(BOTOES_DE_PODER.map((botao) => [botao, cinto[botao] ?? null]));
  return [um(cintos[0]), um(cintos[1])];
}

export const nomeDaEscolha = (id: Escolha): string => (ehHabilidade(id) ? HABILIDADES[id].nome : PODERES[id].nome);
