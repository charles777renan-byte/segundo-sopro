/** Cor como multiplicador: 1 não muda nada. */
export type Tom = [vermelho: number, verde: number, azul: number];

/**
 * Como o mundo é tingido. São duas cores, e não uma: o que é claro na arte recebe a cor da luz, e o que é
 * escuro recebe a cor da sombra. Com uma só, a noite seria um vidro azul na frente da tela.
 */
export interface TomDaCena {
  claro: Tom;
  escuro: Tom;
  /** De 0 a 1: quanto lampiões, janelas e fogo iluminam. */
  aceso: number;
  /** De 0 a 1: força das sombras que o sol faz no chão. */
  sol: number;
}

/** Milissegundos de verdade para um dia inteiro do jogo. */
export const DURACAO_DO_DIA = 30 * 60_000;

/** Quantos minutos de verdade dura cada trecho do dia. Somam 30: o dia é comprido, e a noite é curta. */
const TRECHOS = [
  { ate: 5, minutos: 3.5 },
  { ate: 7.5, minutos: 3 },
  { ate: 16.5, minutos: 15.5 },
  { ate: 20, minutos: 5 },
  { ate: 24, minutos: 3 },
] as const;

/** A hora do jogo, de 0 a 24. Sai do relógio do computador: todos veem a mesma, sem o servidor saber. */
export function horaEm(agora: number): number {
  let minutos = (((agora % DURACAO_DO_DIA) + DURACAO_DO_DIA) % DURACAO_DO_DIA) / 60_000;
  let de = 0;
  for (const { ate, minutos: dura } of TRECHOS) {
    if (minutos < dura) return de + ((ate - de) * minutos) / dura;
    minutos -= dura;
    de = ate;
  }
  return 0;
}

/** A tarde da arte, como ela foi desenhada. É a referência: nada muda. */
export const TOM_DE_DIA: Readonly<TomDaCena> = { claro: [1, 1, 1], escuro: [1, 1, 1], aceso: 0, sol: 1 };

const NOITE: TomDaCena = { claro: [0.51, 0.61, 0.93], escuro: [0.3, 0.35, 0.65], aceso: 1, sol: 0.42 };

/** As cores de cada hora. Entre duas, vale a mistura. */
const HORAS: readonly (readonly [hora: number, tom: Readonly<TomDaCena>])[] = [
  [0, NOITE],
  [4.6, NOITE],
  // O céu rosa antes do sol, e a primeira luz
  [5.9, { claro: [0.88, 0.75, 0.99], escuro: [0.55, 0.5, 0.86], aceso: 0.7, sol: 0.45 }],
  [6.7, { claro: [1.06, 0.92, 0.95], escuro: [0.8, 0.75, 1.02], aceso: 0.2, sol: 0.75 }],
  [7.8, { claro: [1.04, 0.99, 0.93], escuro: [0.94, 0.93, 1], aceso: 0, sol: 1 }],
  [8.6, TOM_DE_DIA],
  [15.8, TOM_DE_DIA],
  // A tarde dourada: luz de mel e sombra violeta
  [17.4, { claro: [1.14, 0.95, 0.7], escuro: [0.9, 0.74, 0.86], aceso: 0.2, sol: 1 }],
  [18.5, { claro: [1.12, 0.89, 0.66], escuro: [0.75, 0.6, 0.82], aceso: 0.7, sol: 0.8 }],
  [19.3, { claro: [0.8, 0.64, 0.86], escuro: [0.48, 0.42, 0.78], aceso: 1, sol: 0.5 }],
  [20.3, NOITE],
  [24, NOITE],
];

const entre = (a: number, b: number, t: number) => a + (b - a) * t;

/** Mistura duas cores. Com destino, escreve nele e não cria nada: roda a cada quadro. */
export function misturar(a: Readonly<Tom>, b: Readonly<Tom>, t: number, destino: Tom = [0, 0, 0]): Tom {
  for (let i = 0; i < 3; i++) destino[i] = entre(a[i]!, b[i]!, t);
  return destino;
}

export const novoTom = (): TomDaCena => ({ claro: [1, 1, 1], escuro: [1, 1, 1], aceso: 0, sol: 1 });

export function tomDaHora(hora: number, destino: TomDaCena = novoTom()): TomDaCena {
  const depois = Math.max(1, HORAS.findIndex(([h]) => h >= hora));
  const [[h0, a], [h1, b]] = [HORAS[depois - 1]!, HORAS[depois]!];
  const t = Math.min(1, Math.max(0, (hora - h0) / (h1 - h0)));
  misturar(a.claro, b.claro, t, destino.claro);
  misturar(a.escuro, b.escuro, t, destino.escuro);
  destino.aceso = entre(a.aceso, b.aceso, t);
  destino.sol = entre(a.sol, b.sol, t);
  return destino;
}

/** O brilho que o olho sente em uma cor: o verde pesa mais que o azul. */
export const brilhoDe = ([r, g, b]: Readonly<Tom>): number => r * 0.2126 + g * 0.7152 + b * 0.0722;
