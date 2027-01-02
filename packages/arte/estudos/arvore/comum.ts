import { ABERTAS, CAMINHOS, COMECOS, PONTOS, REGIOES, type Regiao, type TipoDePonto } from '@segundo-sopro/arvore';

// O que o gerador e a página das amostras usam juntos: onde cada ponto fica em cada visual e por onde
// passa a linha entre dois pontos. Não depende do Node nem do navegador.

export type Amostra = 'grande' | 'mesa' | 'ilhas';
export type XY = readonly [x: number, y: number];
export const TAMANHOS: Record<Amostra, { largura: number; altura: number }> = {
  grande: { largura: 1920, altura: 1080 },
  mesa: { largura: 1920, altura: 1080 },
  ilhas: { largura: 1920, altura: 1080 },
};
const GRAUS = Math.PI / 180;

/** Meio do tronco e começo do galho, em pixels de arte. */
export const CENTROS: Record<Amostra, { tronco: XY; galho: XY }> = {
  grande: { tronco: [960, 590], galho: [960, 742] },
  mesa: { tronco: [640, 530], galho: [1374, 890] },
  ilhas: { tronco: [900, 400], galho: [1236, 850] },
};

export function anguloDaRegiao(amostra: Amostra, regiao: Regiao): number {
  const i = REGIOES.indexOf(regiao);
  if (amostra === 'grande') return (-90 + [-37, 0, 37, 71, -98, -70][i]!) * GRAUS;
  return (-150 + i * 60) * GRAUS;
}

export function lugarNoTronco(amostra: Amostra, regiao: Regiao, longe: number, lado: number): XY {
  const [cx, cy] = CENTROS[amostra].tronco;
  const a = anguloDaRegiao(amostra, regiao);
  const [u, v] = [[Math.cos(a), Math.sin(a)], [-Math.sin(a), Math.cos(a)]] as const;
  const fechada = !(ABERTAS as readonly Regiao[]).includes(regiao);
  const passo = amostra === 'grande' ? (fechada ? 47 : 57) : amostra === 'mesa' ? 52 : 76;
  const aperta = amostra === 'grande' ? 0.8 : 1;
  const x = (longe * u[0]! + lado * aperta * v[0]!) * passo;
  const y = (longe * u[1]! + lado * aperta * v[1]!) * passo;
  return [Math.round(cx + x), Math.round(cy + y * (amostra === 'ilhas' ? 0.5 : 1))];
}

export function lugarNoGalho(amostra: Amostra, caminho: number, longe: number, lado: number): XY {
  const [cx, cy] = CENTROS[amostra].galho;
  const qual = caminho - 1;
  if (amostra === 'grande') {
    const a = (90 - qual * 46) * GRAUS;
    const r = longe * 36;
    return [Math.round(cx + Math.cos(a) * r * 1.15 - Math.sin(a) * lado * -36), Math.round(cy + Math.sin(a) * r * (qual ? 1.02 : 0.98) + Math.cos(a) * lado * -36)];
  }
  if (amostra === 'mesa') {
    const abre = Math.min(1, longe / 2.1);
    return [Math.round(cx + qual * 136 * abre + lado * 42), Math.round(cy - 20 - longe * 92 + (longe < 1.2 && !qual ? 0 : 0))];
  }
  const [x, z] = [longe * 74, qual * 2.5 * Math.min(1, longe / 2.1) * 74 + lado * 62];
  return [Math.round(cx + x), Math.round(cy + z * 0.5)];
}

/** Todos os pontos de uma parte, com o começo. */
export function lugaresDe(amostra: Amostra): Map<string, XY> {
  const mapa = new Map<string, XY>([[COMECOS.tronco, CENTROS[amostra].tronco]]);
  for (const arma of ['espada', 'arco', 'cajado'] as const) mapa.set(COMECOS[arma], CENTROS[amostra].galho);
  for (const p of PONTOS) {
    if (p.parte === 'tronco') mapa.set(p.id, lugarNoTronco(amostra, p.ramo as Regiao, p.longe, p.lado));
    else mapa.set(p.id, lugarNoGalho(amostra, CAMINHOS.indexOf(p.ramo as (typeof CAMINHOS)[number]), p.longe, p.lado));
  }
  return mapa;
}

/** Os pontos das regiões fechadas, para mostrar o tamanho que a árvore terá. */
export function fechados(amostra: Amostra): { regiao: Regiao; tipo: TipoDePonto; lugar: XY; id: string }[] {
  const modelo = PONTOS.filter((p) => p.parte === 'tronco' && p.ramo === 'brasa');
  return REGIOES.filter((r) => !(ABERTAS as readonly Regiao[]).includes(r)).flatMap((regiao) =>
    modelo.map((p) => ({ regiao, tipo: p.tipo, id: p.id.replace('brasa', regiao), lugar: lugarNoTronco(amostra, regiao, p.longe, p.lado) })),
  );
}

export interface PixelDaLinha {
  x: number;
  y: number;
  /** De 0, no começo, a 1, no fim. */
  t: number;
  /** Distância ao meio da linha, com sinal: negativo em cima. */
  d: number;
}

/** Os pixels de uma linha um pouco curva entre dois lugares, com meia largura em pixels. */
export function linhaEntre([x0, y0]: XY, [x1, y1]: XY, meia: number, curva = 0): PixelDaLinha[] {
  const n = Math.hypot(x1 - x0, y1 - y0);
  if (n < 1) return [];
  const [mx, my] = [(x0 + x1) / 2 - ((y1 - y0) / n) * curva * n, (y0 + y1) / 2 + ((x1 - x0) / n) * curva * n];
  const achados = new Map<number, PixelDaLinha>();
  const passos = Math.ceil(n * 1.5);
  for (let i = 0; i <= passos; i++) {
    const t = i / passos;
    const px = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1;
    const py = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1;
    for (let b = -Math.ceil(meia); b <= Math.ceil(meia); b++) {
      for (let a = -Math.ceil(meia); a <= Math.ceil(meia); a++) {
        const [x, y] = [Math.floor(px + a), Math.floor(py + b)];
        const longe = Math.hypot(x + 0.5 - px, y + 0.5 - py);
        if (longe > meia) continue;
        const chave = y * 4096 + x;
        const sinal = y + 0.5 - py + (x + 0.5 - px) * 0.5 < 0 ? -1 : 1;
        const antes = achados.get(chave);
        if (!antes || Math.abs(antes.d) > longe) achados.set(chave, { x, y, t, d: longe * sinal });
      }
    }
  }
  return [...achados.values()];
}

/** Quanto cada linha se curva: galho de árvore entorta, sulco na pedra não. */
export function curvaDe(amostra: Amostra, a: string, b: string): number {
  if (amostra === 'mesa') return 0;
  let n = 0;
  for (const letra of a + b) n = (n * 31 + letra.charCodeAt(0)) % 997;
  return ((n % 9) - 4) * (amostra === 'grande' ? 0.035 : 0.018);
}
