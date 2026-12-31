import type { Area } from '../desenhar.ts';
import { acaso, hex } from '../material.ts';
import { direcaoNaTela, Quadro } from './quadro.ts';

export const DIRECOES_DA_FLECHA = 32;
export const AREA_DA_FLECHA: Area = { largura: 130, altura: 130, ancoraX: 65, ancoraY: 65 };
export const AREA_DA_CHUVA: Area = { largura: 40, altura: 80, ancoraX: 20, ancoraY: 70 };

const LINHA = hex('#2c1712');
const HASTE = ['#7c4a2a', '#dfb06c'].map(hex);
const ACO = ['#667eab', '#e8f3ff'].map(hex);

interface Tipo {
  /** Do mais escuro ao mais claro. O rastro usa os mesmos tons. */
  pena: readonly number[];
  comprimento: number;
  /** Metade da largura da ponta. */
  ponta: number;
  rastro: number;
}
const SOPRO = ['#157c88', '#2bbcb4', '#7ef0d6', '#e4fff6'].map(hex);
/** A cor do aviso no chão: quem a vê no ar sabe que precisa sair da frente. */
const PERIGO = ['#a32a26', '#ff5a36', '#ff9a72', '#ffe3cc'].map(hex);
export const FLECHAS = {
  inimiga: { pena: PERIGO, comprimento: 33, ponta: 2.4, rastro: 20 },
  jogador: { pena: SOPRO, comprimento: 33, ponta: 2.4, rastro: 26 },
  /** A que se abre em leque: mais grossa, para ser reconhecida antes de se dividir. */
  dividida: { pena: SOPRO, comprimento: 37, ponta: 3.8, rastro: 34 },
} satisfies Record<string, Tipo>;

/** Cor de um ponto da flecha: t vai do meio para a ponta e s é a distância até o eixo, em pixels. */
function corDaFlecha({ pena, ponta }: Tipo, meio: number, t: number, s: number): number | undefined {
  const lado = Math.abs(s);
  const daPonta = meio - t;
  const bico = ponta * 2.2;
  if (daPonta >= 0 && daPonta < bico && lado <= 0.5 + (daPonta / bico) * ponta) return ACO[s < 0 ? 1 : 0];
  const doFim = t + meio;
  if (doFim >= 0 && doFim < 8 && lado <= ponta * 0.95 && lado <= 1 + doFim * 0.9) return pena[lado < 0.6 ? 3 : s < 0 ? 2 : 1];
  if (Math.abs(t) <= meio && lado <= 0.75) return HASTE[s < 0 ? 1 : 0];
  return undefined;
}

export function desenharFlecha(nome: keyof typeof FLECHAS, giro: number): Int32Array {
  const tipo: Tipo = FLECHAS[nome];
  const { x: dx, y: dy, tamanho } = direcaoNaTela(giro);
  const meio = (tipo.comprimento * tamanho) / 2;
  const rastro = tipo.rastro * tamanho;
  const aoLongo = (x: number, y: number) => x * dx + y * dy;
  const aoLado = (x: number, y: number) => y * dx - x * dy;
  const quadro = new Quadro(AREA_DA_FLECHA)
    .pintar((x, y) => corDaFlecha(tipo, meio, aoLongo(x, y), aoLado(x, y)))
    .contornar(LINHA);
  const flecha = quadro.cores.slice();
  // O rastro afina e se parte em riscos. Fica por baixo e não tem contorno: é luz, não madeira
  quadro.pintar((x, y) => {
    const [t, s] = [aoLongo(x, y), Math.abs(aoLado(x, y))];
    const atras = (-meio - t) / rastro;
    if (atras < -0.25 || atras > 1 || s > tipo.ponta * 0.8 * (1 - atras)) return undefined;
    if (atras > 0.45 && Math.floor(atras * 9) % 2) return undefined;
    return tipo.pena[s < 0.7 && atras < 0.4 ? 3 : atras < 0.55 ? 2 : 1];
  });
  flecha.forEach((cor, i) => cor >= 0 && (quadro.cores[i] = cor));
  return quadro.cores;
}

/** As do Temporal: descem com um risco de luz e depois ficam fincadas, cada uma torta para um lado. */
export function desenharChuva(fincada: number | undefined): Int32Array {
  const tipo: Tipo = FLECHAS.jogador;
  const comprimento = 25;
  const torta = fincada === undefined ? 0 : [-0.3, 0.12, 0.34][fincada]!;
  // Fincada, a ponta some dentro da terra
  const enterrada = fincada === undefined ? 0 : 6;
  const [dx, dy] = [Math.sin(torta), Math.cos(torta)];
  const quadro = new Quadro(AREA_DA_CHUVA)
    .pintar((x, y) => {
      if (y > 0.5) return undefined;
      const t = x * dx + y * dy + comprimento / 2 - enterrada;
      return corDaFlecha(tipo, comprimento / 2, t, y * dx - x * dy);
    })
    .contornar(LINHA);
  const flecha = quadro.cores.slice();
  if (fincada === undefined) {
    quadro.pintar((x, y) => {
      const acima = (-y - comprimento) / 38;
      if (acima < -0.1 || acima > 1 || Math.abs(x) > 2.4 * (1 - acima)) return undefined;
      return tipo.pena[Math.abs(x) < 0.8 && acima < 0.5 ? 3 : acima < 0.5 ? 2 : 1];
    });
    flecha.forEach((cor, i) => cor >= 0 && (quadro.cores[i] = cor));
  } else {
    // Torrões levantados em volta do furo
    quadro.pintar((x, y) => {
      const longe = Math.hypot(x / 6, (y - 0.5) / 2.6);
      if (longe > 1 || acaso(Math.floor(x), Math.floor(y), fincada + 7) < longe * 0.75) return undefined;
      return y < 0 ? hex('#a5846a') : hex('#6e4d3c');
    });
  }
  return quadro.cores;
}
