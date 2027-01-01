import { acaso } from '../arte/cores.ts';
import { horaEm, novoTom, type Tom, type TomDaCena } from './hora.ts';

/** Tudo de 0 a 1. */
export interface Clima {
  /** Sombras de nuvem passando no chão, com sol entre elas. */
  nuvens: number;
  /** Céu fechado: menos cor e menos sombra. */
  cinza: number;
  chuva: number;
  nevoa: number;
  vento: number;
}

export const CLIMAS = {
  limpo: { nuvens: 0.75, cinza: 0, chuva: 0, nevoa: 0, vento: 0.35 },
  nublado: { nuvens: 0.5, cinza: 0.75, chuva: 0, nevoa: 0, vento: 0.7 },
  chuva: { nuvens: 0, cinza: 1, chuva: 1, nevoa: 0.12, vento: 0.9 },
  nevoa: { nuvens: 0, cinza: 0.35, chuva: 0, nevoa: 1, vento: 0.12 },
} as const satisfies Record<string, Clima>;
export type NomeDoClima = keyof typeof CLIMAS;

/** Milissegundos de cada clima, e os que ele leva para dar lugar ao seguinte. */
export const DURACAO_DO_CLIMA = 6 * 60_000;
const DURACAO_DA_MUDANCA = 75_000;

/** Quantas partes do tempo cada clima toma em cada lugar. Somam 1. */
const COSTUMES: Readonly<Record<string, { semente: number; partes: Record<NomeDoClima, number>; orvalho: number }>> = {
  halmere: { semente: 11, partes: { limpo: 0.62, nublado: 0.2, chuva: 0.18, nevoa: 0 }, orvalho: 0.3 },
  trigais: { semente: 23, partes: { limpo: 0.66, nublado: 0.2, chuva: 0.14, nevoa: 0 }, orvalho: 0.35 },
  moinhos: { semente: 37, partes: { limpo: 0.52, nublado: 0.24, chuva: 0.16, nevoa: 0.08 }, orvalho: 0.5 },
  bosque: { semente: 53, partes: { limpo: 0.46, nublado: 0.14, chuva: 0.16, nevoa: 0.24 }, orvalho: 0.8 },
};

function climaDoPeriodo(lugar: string, periodo: number): Clima {
  const { semente, partes } = COSTUMES[lugar] ?? COSTUMES['halmere']!;
  let sorte = acaso(periodo, semente, 97);
  for (const nome of Object.keys(partes) as NomeDoClima[]) if ((sorte -= partes[nome]) < 0) return CLIMAS[nome];
  return CLIMAS.limpo;
}

const suave = (de: number, ate: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - de) / (ate - de)));
  return t * t * (3 - 2 * t);
};
const PARTES = ['nuvens', 'cinza', 'chuva', 'nevoa', 'vento'] as const;
export const novoClima = (): Clima => ({ ...CLIMAS.limpo });

/** A névoa do fim da madrugada, que o sol desfaz. */
export const orvalhoDa = (hora: number): number => suave(3.5, 5.2, hora) * (1 - suave(6.6, 8.2, hora));

/** O clima de um mapa neste instante. Também sai do relógio: ninguém combina nada com ninguém. */
export function climaEm(lugar: string, agora: number, destino: Clima = novoClima(), hora = horaEm(agora)): Clima {
  const periodo = Math.floor(agora / DURACAO_DO_CLIMA);
  const [antes, este] = [climaDoPeriodo(lugar, periodo - 1), climaDoPeriodo(lugar, periodo)];
  const t = suave(0, DURACAO_DA_MUDANCA, agora - periodo * DURACAO_DO_CLIMA);
  for (const parte of PARTES) destino[parte] = antes[parte] + (este[parte] - antes[parte]) * t;
  const { orvalho } = COSTUMES[lugar] ?? COSTUMES['halmere']!;
  destino.nevoa = Math.max(destino.nevoa, orvalho * orvalhoDa(hora) * (1 - destino.chuva));
  return destino;
}

const CINZA: Tom = [0.84, 0.88, 0.95];
/** Com o céu fechado o sol perde a cor e as sombras somem; quem está na sombra perde menos. */
export function tomDoClima(tom: TomDaCena, { cinza, chuva }: Clima, destino: TomDaCena = novoTom()): TomDaCena {
  // À noite já não há sol para tapar
  const quanto = cinza * (1 - tom.aceso * 0.7);
  for (let i = 0; i < 3; i++) {
    destino.claro[i] = tom.claro[i]! * (1 - quanto * (1 - CINZA[i]! * (1 - 0.07 * chuva)));
    destino.escuro[i] = tom.escuro[i]! * (1 - quanto * 0.5 * (1 - CINZA[i]!));
  }
  // De dia, a chuva forte já pede um lampião aceso
  destino.aceso = Math.max(tom.aceso, chuva * 0.45);
  destino.sol = tom.sol * (1 - cinza * 0.7);
  return destino;
}

/**
 * O que se pede no endereço, para testar:
 *   ?hora=22      a hora do jogo, de 0 a 24, parada
 *   ?clima=chuva  um destes: limpo, nublado, chuva, nevoa
 * Os dois valem também na arena (?mapa=arena&hora=22), que sem eles fica como sempre foi.
 */
export function climaPedido(endereco: URLSearchParams): { hora?: number; clima?: NomeDoClima } {
  const dita = endereco.get('hora')?.trim().replace(',', '.');
  const hora = dita ? Number(dita) : NaN;
  const clima = endereco.get('clima') ?? '';
  return {
    ...(hora >= 0 && hora <= 24 && { hora }),
    ...(Object.hasOwn(CLIMAS, clima) && { clima: clima as NomeDoClima }),
  };
}
