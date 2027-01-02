import { NUMEROS, SEM_EXTRAS, type Extras, type Quando, type Soma } from './build.ts';
import type { Inimigo } from './inimigos.ts';
import { soproMaximo, vidaMaxima, type Jogador } from './jogador.ts';
import type { Mundo } from './mundo.ts';

// Os números da árvore que só valem em certa hora. Uns dependem só de quem joga: entram na força do golpe
// e no que ele gasta. Outros dependem de um inimigo ou de quantos há por perto: são vistos no golpe.

const Q = NUMEROS.quando;
const DE_QUEM_JOGA: Partial<Record<Quando, (jogador: Jogador) => boolean>> = {
  parado: ({ parado }) => parado > 0,
  correndo: ({ correndo }) => correndo > 0,
  vidaBaixa: (j) => j.vida < vidaMaxima(j) * Q.parte,
  vidaCheia: (j) => j.vida >= vidaMaxima(j) - 0.01,
  semDano: ({ semDano }) => semDano >= Q.semDano,
  soproCheio: (j) => j.sopro > soproMaximo(j) * Q.soproCheio,
  soproBaixo: (j) => j.sopro < soproMaximo(j) * Q.soproBaixo,
  depoisDasBotas: ({ aposBotas }) => aposBotas > 0,
  depoisDaSuprema: ({ aposSuprema }) => aposSuprema > 0,
};

/** Quem está sendo golpeado, e de onde. */
export interface Alvo {
  inimigo: Inimigo;
  dirX: number;
  dirZ: number;
  distancia: number;
}
/** Meio de lado também conta: o golpe entra por trás do ombro. */
const COSTAS = 0.35;
const perto = ({ inimigos }: Mundo, { x, z }: Jogador, raio: number): number =>
  inimigos.reduce((n, i) => n + Number(i.estado !== 'rendido' && Math.hypot(i.x - x, i.z - z) <= raio + i.raio), 0);
const DO_ALVO: Partial<Record<Quando, (alvo: Alvo) => boolean>> = {
  alvoQueimando: ({ inimigo }) => inimigo.queimando > 0,
  alvoAbalado: ({ inimigo }) => inimigo.abalado > 0,
  alvoPreso: ({ inimigo }) => inimigo.preso > 0,
  alvoCheio: ({ inimigo }) => inimigo.vida >= inimigo.vidaMaxima,
  alvoFraco: ({ inimigo }) => inimigo.vida < inimigo.vidaMaxima * Q.parte,
  alvoForte: ({ inimigo }) => inimigo.elite || inimigo.tipo === 'capitao' || inimigo.tipo === 'carrasco',
  alvoLonge: ({ distancia }) => distancia !== Infinity && distancia > Q.longe,
  pelasCostas: ({ inimigo, dirX, dirZ }) => dirX * inimigo.olharX + dirZ * inimigo.olharZ > COSTAS,
};

/** Com um inimigo só por perto, e com mais de um: o Um só nome olha para os dois. */
export const quantosPerto = (mundo: Mundo, jogador: Jogador): number => perto(mundo, jogador, Q.raioDoSozinho);

function valeNoGolpe(quando: Quando, mundo: Mundo, jogador: Jogador, alvo: Alvo | undefined): boolean {
  if (quando === 'cercado') return perto(mundo, jogador, Q.raioDoCercado) >= Q.cercado;
  if (quando === 'sozinho') return quantosPerto(mundo, jogador) === 1;
  return alvo !== undefined && DO_ALVO[quando]!(alvo);
}

/** O que um número vale a mais agora, sem olhar para nenhum inimigo: as horas e o que os gatilhos deram. */
export function extra(jogador: Jogador, soma: Soma): number {
  const { daHora, gatilhos } = jogador.ficha;
  let total = 0;
  for (const hora of daHora) if (hora.soma === soma && DE_QUEM_JOGA[hora.quando]!(jogador)) total += hora.valor;
  for (const i in jogador.gatilhos) {
    const { resta, vezes } = jogador.gatilhos[i]!;
    const acontece = gatilhos[i]?.acontece;
    if (resta > 0 && acontece && 'soma' in acontece && acontece.soma === soma) total += acontece.valor * vezes;
  }
  return total;
}

/** Tudo o que vale a mais agora, para guardar na força de um golpe. */
export function extrasDe(jogador: Jogador): Extras {
  const { daHora, gatilhos } = jogador.ficha;
  if (daHora.length === 0 && gatilhos.length === 0) return SEM_EXTRAS;
  const extras: Partial<Record<Soma, number>> = {};
  for (const { soma } of daHora) extras[soma] ??= extra(jogador, soma);
  for (const i in jogador.gatilhos) {
    const acontece = gatilhos[i]?.acontece;
    if (acontece && 'soma' in acontece) extras[acontece.soma] ??= extra(jogador, acontece.soma);
  }
  return extras;
}

/** O que um número vale a mais por causa de quem está na frente ou em volta. */
export function extraNoGolpe(mundo: Mundo, jogador: Jogador, soma: Soma, alvo?: Alvo): number {
  let total = 0;
  for (const hora of jogador.ficha.doGolpe) if (hora.soma === soma && valeNoGolpe(hora.quando, mundo, jogador, alvo)) total += hora.valor;
  return total;
}
