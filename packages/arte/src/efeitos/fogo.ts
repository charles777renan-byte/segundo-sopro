import { RAIO_DA_EXPLOSAO } from '@segundo-sopro/sim';
import { ESCALA, type Area } from '../desenhar.ts';
import { acaso, hex } from '../material.ts';
import { nuvem } from '../ruido.ts';
import { mis, prender } from '../vetores.ts';
import { direcaoNaTela, Quadro } from './quadro.ts';

// O fogo de quem joga é âmbar: laranja-avermelhado é só do perigo.
const LINHA = hex('#7a3c10');
/** Da borda para o miolo: cada camada é a mesma chama, menor. */
const CAMADAS = [
  { cor: hex('#c26a16'), largura: 1, altura: 1 },
  { cor: hex('#f09a26'), largura: 0.78, altura: 0.84 },
  { cor: hex('#ffc84a'), largura: 0.54, altura: 0.62 },
  { cor: hex('#fff0a8'), largura: 0.28, altura: 0.38 },
];
const FUMACA = ['#3a2a36', '#5c4650', '#836a68'].map(hex);
const VOLTA = Math.PI * 2;

export const QUADROS_DA_LABAREDA = 8;
export const AREA_DA_LABAREDA: Area = { largura: 64, altura: 84, ancoraX: 32, ancoraY: 74 };
export const DIRECOES_DA_BOLA = 16;
export const QUADROS_DA_BOLA = 6;
export const AREA_DA_BOLA: Area = { largura: 150, altura: 150, ancoraX: 75, ancoraY: 75 };
export const QUADROS_DA_EXPLOSAO = 8;
export const AREA_DA_EXPLOSAO: Area = { largura: 190, altura: 160, ancoraX: 95, ancoraY: 104 };

/** Língua de fogo com a base redonda. O balanço corre da base para a ponta. */
interface Lingua {
  x: number;
  largura: number;
  altura: number;
  fase: number;
}

function naLingua({ x: cx, largura, altura, fase }: Lingua, camada: (typeof CAMADAS)[number], x: number, y: number): boolean {
  const meia = largura * camada.largura;
  if (y < 0) return Math.hypot((x - cx) / meia, y / (meia * 0.85)) <= 1;
  const v = y / (altura * camada.altura);
  if (v > 1) return false;
  const centro = cx + Math.sin(v * 4.2 - fase) * v * largura * 0.55;
  return Math.abs(x - centro) <= meia * (1 - v) ** 0.72 * (1 + 0.18 * Math.sin(v * 9 - fase * 2) * v);
}

/** Pinta as línguas juntas, camada por camada: elas se fundem em uma chama só. */
export function pintarFogo(quadro: Quadro, linguas: readonly Lingua[], doLugar: (x: number, y: number) => [number, number]): void {
  for (const camada of CAMADAS) {
    quadro.pintar((x, y) => {
      const [u, v] = doLugar(x, y);
      return linguas.some((l) => naLingua(l, camada, u, v)) ? camada.cor : undefined;
    });
  }
  quadro.contornar(LINHA);
}

const LABAREDAS = {
  /** Da Muralha de chamas: mais ou menos da altura do peito do herói. */
  alta: { linguas: [[-7, 6.5, 32], [6.5, 6, 27], [0, 8.5, 45]], fagulhas: 4 },
  /** Em quem está queimando. */
  baixa: { linguas: [[-4.5, 4, 14], [4.5, 4, 17], [0, 5, 24]], fagulhas: 2 },
} as const;
export type TipoDeLabareda = keyof typeof LABAREDAS;

/** Fogo em pé, preso ao chão pelo meio da base. */
export function desenharLabareda(tipo: TipoDeLabareda, i: number): Int32Array {
  const { linguas, fagulhas } = LABAREDAS[tipo];
  const fase = (i / QUADROS_DA_LABAREDA) * VOLTA;
  const quadro = new Quadro(AREA_DA_LABAREDA);
  const vivas = linguas.map(([x, largura, altura], k) => ({
    x,
    largura: largura * (1 + 0.08 * Math.sin(fase + k * 2.1)),
    altura: altura * (0.86 + 0.14 * Math.sin(fase + k * 2.1)),
    fase: fase + k * 1.7,
  }));
  const maior = linguas[2][2];
  pintarFogo(quadro, vivas, (x, y) => [x, -y - 3]);
  // Pingos de fogo que se soltam da ponta, sobem e somem
  for (let k = 0; k < fagulhas; k++) {
    const vida = (i / QUADROS_DA_LABAREDA + k / fagulhas) % 1;
    const [cx, cy] = [(acaso(k, 1, 31) - 0.5) * maior * 0.5 + Math.sin(vida * 5 + k) * 2, -maior * (0.62 + 0.62 * vida)];
    const raio = 1.8 * (1 - vida) + 0.4;
    quadro.pintar((x, y) => (Math.hypot(x - cx, (y - cy) * 0.75) <= raio ? CAMADAS[vida < 0.4 ? 2 : 1]!.cor : undefined));
  }
  return quadro.cores;
}

const BOLAS = { brasa: { raio: 5.5, cauda: 26 }, esfera: { raio: 12, cauda: 40 } } as const;
export type TipoDeBola = keyof typeof BOLAS;

/** Bola de fogo com a cauda para trás. A âncora é o meio da bola, e não o chão. */
export function desenharBola(tipo: TipoDeBola, i: number, giro: number): Int32Array {
  const { raio, cauda } = BOLAS[tipo];
  const { x: dx, y: dy, tamanho } = direcaoNaTela(giro);
  const fase = (i / QUADROS_DA_BOLA) * VOLTA;
  const comprida = raio + cauda * (0.45 + 0.55 * tamanho);
  const linguas = [-0.5, 0.5, 0].map((lado, k) => ({
    x: lado * raio,
    largura: raio * (lado ? 0.52 : 1),
    altura: comprida * (lado ? 0.62 : 1) * (0.88 + 0.12 * Math.sin(fase + k * 2.3)),
    fase: fase + k * 1.9,
  }));
  const quadro = new Quadro(AREA_DA_BOLA);
  // Deitada: a altura da língua corre para trás da direção do voo
  pintarFogo(quadro, linguas, (x, y) => [y * dx - x * dy, -(x * dx + y * dy)]);
  // Um risco claro gira na frente da bola, para ela parecer rolar
  quadro.pintar((x, y) => {
    const longe = Math.hypot(x, y) / raio;
    const volta = Math.cos(Math.atan2(y, x) - fase);
    return longe > 0.55 && longe < 0.78 && volta > 0.8 ? CAMADAS[3]!.cor : undefined;
  });
  return quadro.cores;
}

/** Nuvens de fogo que enchem o raio do golpe, viram fumaça e se desfazem em pedaços, sem esmaecer. */
export function desenharExplosao(i: number): Int32Array {
  const t = i / QUADROS_DA_EXPLOSAO;
  const alcance = RAIO_DA_EXPLOSAO * ESCALA;
  const abre = 1 - (1 - prender(t * 2 + 0.3, 0, 1)) ** 3;
  // Três voltas de nuvens: a de fora rente ao chão, as de dentro mais altas
  const bolas = [13, 8, 4].flatMap((quantas, volta) =>
    Array.from({ length: quantas }, (_, k) => {
      const sorte = (n: number) => acaso(k, n, volta + 5);
      const angulo = ((k + 0.6 * sorte(1)) / quantas) * VOLTA;
      const raio = [14, 19, 21][volta]! * (0.8 + 0.4 * sorte(2)) * mis(0.75, 1, abre);
      const longe = [alcance - raio, alcance * 0.5, alcance * 0.16][volta]! * abre * (volta ? 1 : 0.92 + 0.08 * sorte(3));
      const subida = [3, 13, 30][volta]! * abre * (0.7 + 0.6 * sorte(4)) + t * 14;
      const fundo = Math.cos(angulo) * longe * 0.5;
      return { x: Math.sin(angulo) * longe, y: fundo - subida, fundo, raio };
    }),
  );
  // As da frente cobrem as de trás
  bolas.sort((a, b) => a.fundo - b.fundo);
  const roido = prender((t - 0.4) / 0.5, 0, 1);
  return new Quadro(AREA_DA_EXPLOSAO)
    .pintar((x, y) => {
      let luz: number | undefined;
      for (const bola of bolas) {
        const [dx, dy] = [(x - bola.x) / bola.raio, (y - bola.y) / bola.raio];
        const longe = dx * dx + dy * dy;
        // O sol vem do alto, à esquerda; o fogo ilumina por baixo
        if (longe < 1) luz = 0.55 * Math.sqrt(1 - longe) - 0.35 * dx - 0.5 * dy;
      }
      if (luz === undefined) return undefined;
      const mancha = nuvem(x / 11, y / 11 + t * 4, 17);
      if (mancha < roido * 0.85) return undefined;
      const doMeio = 1 - Math.hypot(x / alcance, (y + 18) / (alcance * 0.62));
      const quente = 0.62 + luz * 0.55 + (mancha - 0.5) * 0.9 + doMeio * 0.45 - t * 1.9;
      if (quente > 0.78) return CAMADAS[3]!.cor;
      if (quente > 0.42) return CAMADAS[2]!.cor;
      if (quente > 0.1) return CAMADAS[1]!.cor;
      if (quente > -0.16) return CAMADAS[0]!.cor;
      return FUMACA[luz > 0.55 ? 2 : luz > 0.05 ? 1 : 0];
    })
    .contornar(t < 0.45 ? LINHA : FUMACA[0]!).cores;
}
