import { acaso, type Material } from '../material.ts';
import { ruido } from '../ruido.ts';
import type { Pingo, Pintor } from './obra.ts';
import { BREU, CANTARIA, FERRO, OURO, VIDRO, VIDRO_ESCURO, VIGA } from './tintas.ts';

// O que se pinta nas faces das construções. Tudo em metros, pensado para o tamanho do pixel:
// na parede, 1 pixel tem 1/24 de metro na largura e 1/29 na altura.

export const PX = 1 / 24;
export const PY = 1 / 29.4;

export interface Riscado {
  semente?: number;
  luz?: number;
}

export const reboco =
  (m: Material, { semente = 0, luz = 0 }: Riscado = {}): Pintor =>
  (u, v) => {
    const mancha = ruido(u * 1.3 + semente * 7, v * 1.6, semente + 11) * 0.65 + ruido(u * 5, v * 6 + semente, semente + 12) * 0.35;
    const umidade = v < 0.5 ? (0.5 - v) * 0.22 : 0;
    return { m, luz: luz + (mancha > 0.66 ? 0.07 : mancha < 0.3 ? -0.1 : 0) - umidade };
  };

/** Blocos de pedra em fiadas, com emendas desencontradas. */
export const pedras =
  (m: Material, { fiada = 0.34, menor = 0.42, maior = 0.85, junta = 0.24, semente = 0, luz = 0, variacao = 0.2, musgo }: Riscado & { fiada?: number; menor?: number; maior?: number; junta?: number; variacao?: number; musgo?: Material } = {}): Pintor =>
  (u, v) => {
    const linha = Math.floor(v / fiada);
    const daBase = v - linha * fiada;
    const passo = (menor + maior) / 2;
    const recuo = u / passo + acaso(linha, 3, semente) + (linha % 2) * 0.5;
    const casa = Math.floor(recuo);
    // A emenda de cada pedra anda um pouco: larguras diferentes sem perder a conta
    const emenda = (i: number) => i + ((acaso(i, linha, semente + 1) - 0.5) * (maior - menor)) / passo;
    const qual = recuo < emenda(casa) ? casa - 1 : recuo >= emenda(casa + 1) ? casa + 1 : casa;
    const daEsquerda = (recuo - emenda(qual)) * passo;
    const daDireita = (emenda(qual + 1) - recuo) * passo;
    const sorte = acaso(qual, linha, semente + 2);
    if (daEsquerda < PX || daBase < PY) {
      if (musgo && acaso(qual, linha, semente + 4) > 0.72) return { m: musgo, luz: -0.1 };
      return { m, luz: luz - junta };
    }
    const quina = daBase > fiada - 1.6 * PY ? 0.13 : daEsquerda < 2 * PX ? 0.07 : daDireita < PX || daBase < 2 * PY ? -0.08 : 0;
    const gasto = ruido(u * 4 + semente, v * 5, semente + 5) < 0.24 ? -0.08 : 0;
    return { m, luz: luz + (sorte - 0.5) * variacao + quina + gasto };
  };

/** Tábuas em pé ou deitadas. */
export const tabuas =
  (m: Material, { largura = 0.25, deitadas = false, semente = 0, luz = 0, pregos = 0 }: Riscado & { largura?: number; deitadas?: boolean; pregos?: number } = {}): Pintor =>
  (a, b) => {
    const [u, v] = deitadas ? [b, a] : [a, b];
    const i = Math.floor(u / largura);
    const dentro = u - i * largura;
    const fio = deitadas ? PY : PX;
    if (dentro < fio) return { m, luz: luz - 0.3 };
    if (pregos && Math.abs(v - pregos) < 0.035 && Math.abs(dentro - largura / 2) < 0.03) return { m, luz: luz - 0.35 };
    const veio = acaso(Math.floor(u / fio), Math.floor(v * 1.7 + acaso(i, 2, semente) * 9), semente + 3);
    return { m, luz: luz + (acaso(i, 1, semente) - 0.5) * 0.16 + (dentro < 2 * fio ? 0.08 : 0) + (veio > 0.78 ? -0.12 : veio < 0.14 ? 0.08 : 0) };
  };

/** Telhas de barro ou de lousa, com a ponta redonda. v desce pela água do telhado. */
export const telhas =
  (m: Material, { fiada = 0.27, largura = 0.25, semente = 0, luz = 0, musgo }: Riscado & { fiada?: number; largura?: number; musgo?: Material } = {}): Pintor =>
  (u, v) => {
    // A ponta redonda de cada fiada cai por cima da de baixo
    let linha = Math.floor(v / fiada);
    const daFiada = (k: number) => {
      const casa = u / largura + (((k % 2) + 2) % 2) * 0.5;
      const coluna = Math.floor(casa);
      const doMeio = casa - coluna - 0.5;
      return { coluna, doMeio, ponta: (k + 1) * fiada + 0.075 - 0.3 * doMeio * doMeio };
    };
    if (v < daFiada(linha - 1).ponta) linha--;
    const { coluna, doMeio, ponta } = daFiada(linha);
    const ateAPonta = ponta - v;
    const sorte = acaso(coluna, linha, semente);
    const daCima = daFiada(linha - 1).ponta;
    if (v - daCima < 0.045) return { m, luz: luz - 0.26 };
    const coberto = musgo && ruido(u * 0.9 + semente, v * 0.9, semente + 6) > 0.72 && sorte > 0.3;
    const volume = ateAPonta < 0.05 ? 0.12 : doMeio < -0.28 ? 0.05 : doMeio > 0.36 ? -0.12 : 0;
    const mancha = (ruido(u * 0.8 + 3, v * 0.7, semente + 7) - 0.5) * 0.16;
    return { m: coberto ? musgo : m, luz: luz + (sorte > 0.86 ? 0.14 : sorte < 0.16 ? -0.13 : (sorte - 0.5) * 0.08) + volume + mancha };
  };

/** Palha em camadas: fios que descem e uma barra desfiada no fim de cada uma. */
export const colmo =
  (m: Material, { camada = 0.85, semente = 0, luz = 0, fim = Infinity }: Riscado & { camada?: number; fim?: number } = {}): Pintor =>
  (u, v) => {
    const fio = Math.floor(u / PX);
    const solto = acaso(fio, 1, semente) * 0.1 + ruido(u * 3, 0, semente + 1) * 0.1;
    if (v > fim - solto) return undefined;
    const naCamada = (v + solto) / camada;
    const daCamada = naCamada - Math.floor(naCamada);
    const risco = acaso(fio, Math.floor(v * 4.5 + acaso(fio, 2, semente) * 5), semente + 2);
    const borda = daCamada > 0.9 ? 0.1 : daCamada < 0.1 && v > 0.2 ? -0.26 : daCamada < 0.2 && v > 0.2 ? -0.1 : 0;
    return { m, luz: luz + borda + (risco > 0.8 ? 0.13 : risco < 0.25 ? -0.14 : 0) + (ruido(u * 0.9, v * 0.8, semente + 3) - 0.5) * 0.14 };
  };

/** Uma viga entre dois pontos da parede. */
export type Viga = readonly [u0: number, v0: number, u1: number, v1: number, largura?: number];

/** Madeira aparente por cima de outra pintura. */
export const enxaimel =
  (fundo: Pintor, vigas: readonly Viga[], m: Material = VIGA): Pintor =>
  (u, v, toque) => {
    let sombra = false;
    for (const [u0, v0, u1, v1, largura = 0.17] of vigas) {
      const [du, dv] = [u1 - u0, v1 - v0];
      const l2 = du * du + dv * dv;
      const s = ((u - u0) * du + (v - v0) * dv) / l2;
      const meia = largura / 2;
      const folga = meia / Math.sqrt(l2);
      if (s < -folga || s > 1 + folga) continue;
      // Positivo para o lado de baixo ou da direita, que fica sem luz
      const inteiro = Math.sqrt(l2);
      const cruz = ((u - u0) * dv - (v - v0) * du) / inteiro;
      const lado = Math.abs(dv) > Math.abs(du) ? cruz * Math.sign(dv) : -cruz * -Math.sign(du);
      if (Math.abs(cruz) <= meia) return { m, luz: lado > meia - PX ? -0.24 : lado < -meia + PX ? 0.12 : 0 };
      if (lado > 0 && lado < meia + 1.3 * PX) sombra = true;
    }
    const pingo = fundo(u, v, toque);
    return pingo && sombra ? { ...pingo, luz: (pingo.luz ?? 0) - 0.13 } : pingo;
  };

/** Um recorte na parede: janela, porta, placa. O canto de baixo, à esquerda, é (u, v). */
export interface Recorte {
  u: number;
  v: number;
  largura: number;
  altura: number;
  pintar: Pintor;
}

export const comRecortes =
  (fundo: Pintor, recortes: readonly Recorte[]): Pintor =>
  (u, v, toque) => {
    for (const r of recortes) {
      const [a, b] = [u - r.u, v - r.v];
      if (a < 0 || b < 0 || a > r.largura || b > r.altura) continue;
      const pingo = r.pintar(a, b, toque);
      if (pingo) return pingo;
    }
    return fundo(u, v, toque);
  };

export interface Janela {
  arco?: boolean;
  acesa?: boolean;
  venezianas?: Material;
  caixilho?: Material;
  /** Quantos vidros na largura e na altura. */
  vidros?: readonly [number, number];
  semente?: number;
}

/** Quanto falta até a borda de uma abertura, com ou sem arco em cima. Negativo é fora. */
function ateABorda(u: number, v: number, largura: number, altura: number, arco: boolean): number {
  const meio = largura / 2;
  const doLado = meio - Math.abs(u - meio);
  if (!arco) return Math.min(doLado, v, altura - v);
  const nasce = altura - meio;
  if (v < nasce) return Math.min(doLado, v);
  return meio - Math.hypot(u - meio, v - nasce);
}

/** Janela com vidro aceso ou escuro. As venezianas abertas ocupam 0,3 m de cada lado. */
export function janela(u: number, v: number, largura: number, altura: number, { arco = false, acesa = true, venezianas, caixilho = VIGA, vidros = [2, 2], semente = 0 }: Janela = {}): Recorte {
  const aba = venezianas ? 0.3 : 0;
  return {
    u: u - aba,
    v,
    largura: largura + 2 * aba,
    altura,
    pintar(a, b) {
      const w = a - aba;
      if (venezianas && (w < 0 || w > largura)) {
        const daAba = w < 0 ? a : w - largura;
        if (arco && b > altura - 0.12) return undefined;
        if (daAba < PX || daAba > aba - PX || b < PY || b > altura - PY * (arco ? 5 : 1)) return { m: venezianas, luz: -0.22 };
        const ripa = (b / 0.105) % 1;
        return { m: venezianas, luz: ripa < 0.36 ? -0.16 : ripa > 0.7 ? 0.1 : 0 };
      }
      const borda = ateABorda(w, b, largura, altura, arco);
      if (borda < 0) return undefined;
      if (borda < 0.085) return { m: caixilho, luz: borda < PX ? -0.2 : 0.08 };
      const [colunas, linhas] = vidros;
      const [cu, cv] = [(w / largura) * colunas, (b / altura) * linhas];
      const [du, dv] = [Math.abs(cu - Math.round(cu)) * (largura / colunas), Math.abs(cv - Math.round(cv)) * (altura / linhas)];
      if (du < PX * 0.55 && Math.round(cu) % colunas !== 0) return { m: caixilho, luz: 0.04 };
      if (dv < PY * 0.55 && Math.round(cv) % linhas !== 0) return { m: caixilho, luz: 0.04 };
      if (!acesa) return { m: VIDRO_ESCURO, aceso: true, luz: (w + b * 1.2 + semente * 0.3) % 0.8 < 0.18 ? 0.8 : 0.2 + b / altura * 0.35 };
      // Mais claro no meio, onde está a lamparina; o alto fica na penumbra
      const claro = 0.86 - Math.hypot((w / largura - 0.5) * 0.8, b / altura - 0.42) * 0.95;
      return { m: VIDRO, aceso: true, luz: borda < 0.085 + PX ? claro - 0.22 : claro };
    },
  };
}

export interface Porta {
  arco?: boolean;
  m?: Material;
  batente?: Material;
  ferragens?: boolean;
  dupla?: boolean;
  /** Espessura do batente. */
  aro?: number;
}

export function porta(u: number, largura: number, altura: number, { arco = true, m = VIGA, batente = CANTARIA, ferragens = true, dupla = false, aro = 0.17 }: Porta = {}, v = 0): Recorte {
  const [L, A] = [largura + 2 * aro, altura + aro];
  const pranchas = tabuas(m, { largura: 0.21, semente: Math.round(u * 10) });
  return {
    u: u - aro,
    v,
    largura: L,
    altura: A,
    pintar(a, b, toque) {
      const fora = Math.min(ateABorda(a, b + 1, L, A + 1, arco));
      if (fora < 0) return undefined;
      const dentro = ateABorda(a - aro, b + 1, largura, altura + 1, arco);
      if (dentro < 0) {
        // Batente em pedaços, como pedra talhada
        const alto = b > altura - largura / 2 && arco ? Math.atan2(b - altura + largura / 2, a - L / 2) * 2.2 : b / 0.36;
        const emenda = alto - Math.floor(alto) < 0.1;
        return { m: batente, luz: emenda ? -0.2 : fora < PX ? -0.12 : fora < 2 * PX ? 0.14 : 0.04 };
      }
      if (dentro < 1.5 * PX || (dupla && Math.abs(a - L / 2) < PX * 0.6)) return { m: BREU, luz: 0 };
      if (ferragens) {
        for (const h of [0.32, altura - (arco ? largura * 0.45 : 0.4)]) {
          if (Math.abs(b - h) < 0.045) return { m: FERRO, luz: ((a * 5) % 1) < 0.25 ? 0.25 : 0 };
        }
      }
      const macaneta = dupla ? [L / 2 - 0.13, L / 2 + 0.13] : [L - aro - 0.17];
      if (macaneta.some((onde) => Math.abs(a - onde) < 0.045) && Math.abs(b - 0.98) < 0.06) return { m: OURO, luz: 0.3 };
      const pingo = pranchas(a, b, toque)!;
      return { ...pingo, luz: (pingo.luz ?? 0) - (altura - b < 0.35 ? 0.1 : 0) };
    },
  };
}

/** Desenho feito à mão, com `passo` metros por letra. Ponto é vazio. */
export function letreiro(u: number, v: number, linhas: readonly string[], cores: Readonly<Record<string, Pingo>>, passoU = PX, passoV = PY): Recorte {
  return {
    u,
    v,
    largura: linhas[0]!.length * passoU,
    altura: linhas.length * passoV,
    pintar: (a, b) => cores[linhas[linhas.length - 1 - Math.floor(b / passoV)]?.[Math.floor(a / passoU)] ?? '.'],
  };
}
