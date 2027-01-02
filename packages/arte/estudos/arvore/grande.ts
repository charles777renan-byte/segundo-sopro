import { LIGACOES, REGIOES, type Regiao } from '@segundo-sopro/arvore';
import { acaso } from '../../src/material.ts';
import { nuvem, ruido } from '../../src/ruido.ts';
import { anguloDaRegiao, CENTROS, curvaDe, fechados, linhaEntre, lugaresDe, lugarNoGalho, lugarNoTronco, TAMANHOS, type XY } from './comum.ts';
import { entre, Pano, reduzir, tomDe, tons } from './pano.ts';

// A Grande Árvore: uma árvore de verdade, do tamanho de uma montanha, no fim da tarde. A copa é o tronco
// do design, as raízes são o galho da arma na mão.

const CEU = tons('#1b1f4b #2b2b63 #45377a #6b4488 #96548a #c26c86 #e48d7e #f6b37c #fdd790 #fff0b8');
const MADEIRA = tons('#21121f #3a2031 #573140 #7c4746 #a5654c #cd8f5c #ecc27d');
const MORTA = tons('#262641 #363654 #4b4a69 #64617d #827c92 #a29aa6');
const TERRA = tons('#150d19 #20131f #2e1b27 #412731 #57373b #714b44');
const FOLHAS: Record<Regiao, number[]> = {
  brasa: tons('#4a1b33 #762d3a #a84a35 #d67a35 #f3a944 #ffd974'),
  vendaval: tons('#4d3f31 #7f6a34 #b39a3f #dcc558 #f4e58a #fffac6'),
  raiz: tons('#172d33 #1f4a3f #2f6b45 #4f8f48 #85b452 #c8d972'),
  mare: tons('#2c2c4b #3a3a5c #4a4a6e #5d5b80'), veu: tons('#2c2947 #393457 #494269 #5b527b'), alvor: tons('#35314e #464160 #5a5474 #706988'),
};
const CHAO = 738;

function galho(pano: Pano, a: XY, b: XY, ra: number, rb: number, cores: readonly number[], semente: number, torto = 0.12): void {
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, ny] = [-(b[1] - a[1]) / n, (b[0] - a[0]) / n];
  const meio: XY = [(a[0] + b[0]) / 2 + nx * n * torto, (a[1] + b[1]) / 2 + ny * n * torto];
  const pontos: [number, number, number, number, number][] = [];
  const passos = Math.ceil(n / 2);
  for (let i = 0; i <= passos; i++) {
    const t = i / passos;
    const onda = (ruido(t * n / 34, semente, 41) - 0.5) * 12 * Math.sin(t * Math.PI);
    pontos.push([
      (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * meio[0] + t * t * b[0] + nx * onda,
      (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * meio[1] + t * t * b[1] + ny * onda,
      (ra + (rb - ra) * t ** 0.75) * (0.92 + 0.2 * ruido(t * n / 20, semente, 43)), t * n, t,
    ]);
  }
  const achado = new Map<number, [number, number, number]>();
  for (const [px, py, r, s] of pontos) {
    for (let y = Math.floor(py - r - 1); y <= py + r + 1; y++) {
      for (let x = Math.floor(px - r - 1); x <= px + r + 1; x++) {
        if (x < 0 || y < 0 || x >= pano.largura || y >= pano.altura) continue;
        const d = Math.hypot(x + 0.5 - px, y + 0.5 - py) / (r + 1);
        const o = y * pano.largura + x;
        if (d <= 1 && d < (achado.get(o)?.[0] ?? 2)) achado.set(o, [d, ((x + 0.5 - px) * nx + (y + 0.5 - py) * ny) / (r + 1), s]);
      }
    }
  }
  for (const [o, [d, v, s]] of achado) {
    const [x, y] = [o % pano.largura, Math.floor(o / pano.largura)];
    const rr = ra > 9 ? 0.93 : 0.8;
    // Onde um galho nasce de outro não há linha: a madeira é uma só
    if (d > rr && s < ra * 1.5 && cores.includes(pano.cores[o]!)) continue;
    if (d > rr) {
      pano.ponto(x, y, cores[0]!);
      continue;
    }
    // A luz vem do alto, à esquerda
    const luz = -(v * (nx * 0.55 + ny * 0.83)) ;
    const casca = ruido(v * (ra > 9 ? 7 : 3), s / 15, semente + 3) * 0.34 + acaso(Math.floor(v * 9), Math.floor(s / 7), semente) * 0.1;
    pano.ponto(x, y, tomDe(cores.slice(1), 0.42 + luz * 0.55 * Math.sqrt(1 - d * d * 0.4) + casca - 0.22, x, y));
  }
}

/** Uma massa de folhas: bolas juntas, com tufos na beirada e luz do alto. */
function copa(pano: Pano, bolas: readonly (readonly [number, number, number])[], cores: readonly number[], semente: number, escuro = 0): void {
  const x0 = Math.min(...bolas.map(([x, , r]) => x - r * 1.3));
  const x1 = Math.max(...bolas.map(([x, , r]) => x + r * 1.3));
  const y0 = Math.min(...bolas.map(([, y, r]) => y - r * 1.3));
  const y1 = Math.max(...bolas.map(([, y, r]) => y + r * 1.3));
  const altura = (x: number, y: number): number => {
    let h = -1;
    for (const [bx, by, r] of bolas) h = Math.max(h, 1 - Math.hypot(x - bx, (y - by) * 1.12) / r);
    return h;
  };
  pano.pintar((x, y) => {
    // Cada tufo é uma escama de folhas: o lugar dele decide a luz, e a beirada dele fica escura
    const [cx, cy] = [9, 7];
    const fila = Math.floor(y / cy);
    let melhor: [number, number, number, number] | undefined;
    for (let f = fila + 1; f >= fila - 1; f--) {
      const desvio = (f & 1) * cx * 0.5;
      const coluna = Math.floor((x - desvio) / cx);
      for (let c = coluna - 1; c <= coluna + 1; c++) {
        const tx = (c + 0.5) * cx + desvio + (acaso(c, f, semente) - 0.5) * 6;
        const ty = (f + 0.35) * cy + (acaso(c, f, semente + 1) - 0.5) * 5;
        const r = 6.5 + acaso(c, f, semente + 2) * 2.5;
        const d = Math.hypot(x - tx, (y - ty) * 1.25) / r;
        if (d < 1 && (!melhor || ty > melhor[1])) melhor = [tx, ty, d, acaso(c, f, semente + 3)];
      }
    }
    if (!melhor) return undefined;
    const [tx, ty, d, sorte] = melhor;
    const h = altura(tx, ty) + (sorte - 0.5) * 0.12;
    if (h < 0.06) return undefined;
    if (d > 0.84) return cores[escuro ? 0 : h > 0.3 ? 1 : 0];
    const luz = (altura(tx - 5, ty - 7) < h ? 0.18 : -0.08) + (ruido(tx / 46, ty / 40, semente + 9) - 0.5) * 0.5;
    const noTufo = (ty - y) / 16 + (tx - x) / 30;
    return tomDe(cores.slice(1), Math.min(0.97, 0.42 + luz + noTufo + (sorte - 0.5) * 0.24 - escuro - Math.max(0, 0.25 - h) * 0.3), x, y, 0.3);
  }, [x0, y0, x1, y1]);
}

export function pintarGrande(): Pano {
  const { largura, altura } = TAMANHOS.grande;
  const pano = new Pano(largura, altura);
  const [cx, cy] = CENTROS.grande.tronco;
  const lugares = lugaresDe('grande');

  // Céu de fim de tarde, com o sol atrás da árvore
  pano.pintar((x, y) => {
    const v = (y / CHAO) ** 1.25;
    const sol = Math.max(0, 1 - Math.hypot((x - cx) / 620, (y - 690) / 330)) * 0.3;
    return tomDe(CEU, v * 0.82 + sol + (ruido(x / 160, y / 22, 3) - 0.5) * 0.07, x, y, 0.9);
  }, [0, 0, largura, CHAO + 20]);
  for (let i = 0; i < 280; i++) {
    const [x, y] = [Math.floor(acaso(i, 1, 5) * largura), Math.floor(acaso(i, 2, 5) ** 1.6 * 330)];
    const cor = [0xfff0b8, 0xcfd2ff, 0x9a93cf][Math.floor(acaso(i, 3, 5) * 3)]!;
    pano.ponto(x, y, cor);
    if (i % 17 === 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) pano.ponto(x + a, y + b, 0x8a84c4);
  }
  // Nuvens compridas
  const NUVENS = tons('#7a4b8c #a05c90 #cf7f8c #f0a987 #ffd79a');
  for (const [nx, ny, comprimento, alto, semente] of [[300, 400, 300, 26, 1], [1500, 330, 300, 28, 2], [560, 560, 260, 20, 3], [1340, 590, 260, 20, 4], [1700, 480, 240, 20, 6], [150, 200, 220, 18, 7], [1760, 130, 200, 16, 8]] as const) {
    pano.pintar((x, y) => {
      const u = (x - nx) / comprimento;
      const w = (y - ny) / alto;
      const corpo = 1 - u * u - w * w * (w > 0 ? 5 : 1) + (nuvem(x / 30, y / 12, semente * 11) - 0.5) * 1.5;
      return corpo < 0.35 ? undefined : tomDe(NUVENS, 0.5 - w * 0.42 + (corpo - 0.6) * 0.25, x, y, 0.5);
    }, [nx - comprimento, ny - alto * 1.5, nx + comprimento, ny + alto]);
  }
  // Morros ao longe, com Halmere e o Farol
  for (const [base, sobe, escala, cor, semente] of [[690, 70, 190, '#7d5184 #8d5a87', 20], [716, 52, 120, '#54406f #614878', 22], [738, 34, 80, '#37325c #423a66', 24]] as const) {
    const cores = tons(cor);
    pano.pintar((x, y) => {
      const topo = base - ruido(x / escala, 0, semente) * sobe;
      return y > topo ? cores[y < topo + 3 ? 1 : 0] : undefined;
    }, [0, base - sobe - 2, largura, CHAO + 10]);
  }
  const TORRE = tons('#2c2950 #47406f #6c5e8d');
  const casa = (x: number, l: number, h: number, y = 716) => pano.pintar((a, b) => (b >= y - h - Math.max(0, l / 2 - Math.abs(a - x)) ? TORRE[a < x ? 1 : 0] : undefined), [x - l / 2, y - h - l, x + l / 2, y + 12]);
  for (const [x, l, h] of [[176, 14, 12], [194, 12, 17], [210, 16, 11], [226, 10, 20], [252, 16, 13], [270, 12, 10], [158, 12, 9]] as const) casa(x + 1290, l, h);
  pano.pintar((x, y) => (Math.abs(x - 1528) <= 5 - (716 - y) / 26 ? TORRE[x < 1528 ? 2 : 1] : undefined), [1520, 640, 1537, 726]);
  pano.pintar((x, y) => (Math.hypot(x - 1528, (y - 636) * 1.1) < 6 ? (Math.hypot(x - 1528, y - 636) < 3.5 ? 0xfffbe2 : 0xffc65a) : undefined), [1518, 626, 1538, 646]);
  for (let i = 0; i < 9; i++) pano.ponto(1450 + i * 13 + (i % 3), 712 - (i % 4) * 2, 0xffc65a);

  // A terra cortada, com as raízes dentro
  pano.pintar((x, y) => {
    const topo = CHAO + (ruido(x / 60, 1, 30) - 0.5) * 16 - Math.max(0, 1 - Math.abs(x - cx) / 210) * 20;
    if (y < topo) return undefined;
    const fundo = y - topo;
    if (fundo < 3 + acaso(x, 0, 31) * 5) return tons('#85b452 #4f8f48')[fundo < 2 ? 0 : 1];
    if (fundo < 9 + acaso(x >> 1, 1, 31) * 7) return tons('#2f6b45 #1f4a3f')[fundo < 9 ? 0 : 1];
    const camada = (fundo + (ruido(x / 90, 2, 33) - 0.5) * 30) / 340;
    const perto = Math.max(0, 1 - Math.hypot((x - cx) / 470, (y - 880) / 220)) * 0.26;
    return tomDe(TERRA, 0.62 - camada * 0.62 + perto + (nuvem(x / 26, y / 17, 35) - 0.5) * 0.5, x, y, 0.7);
  }, [0, CHAO - 40, largura, altura]);
  for (let i = 0; i < 120; i++) {
    const [x, y, r] = [acaso(i, 1, 51) * largura, CHAO + 40 + acaso(i, 2, 51) * 300, 3 + acaso(i, 3, 51) * 9];
    pano.pintar((a, b) => {
      const d = Math.hypot((a - x) / r, (b - y) / (r * 0.7)) + (ruido(a / 4, b / 4, i) - 0.5) * 0.3;
      return d > 1 ? undefined : d > 0.78 ? TERRA[0] : tomDe(tons('#3c3550 #565070 #787292'), 0.5 - (a - x + (b - y) * 1.6) / r / 3, a, b);
    }, [x - r - 2, y - r, x + r + 2, y + r]);
  }

  const centroDa = (r: Regiao): XY => lugarNoTronco('grande', r, 5.6, 0);
  // Folhas de trás, escuras, e depois a madeira
  for (const [i, regiao] of (['veu', 'alvor', 'mare', 'brasa', 'raiz', 'vendaval'] as const).entries()) {
    const aberta = ['brasa', 'vendaval', 'raiz'].includes(regiao);
    const bolas = ([[3.4, 0, 88], [5, -1.5, 104], [5, 1.5, 104], [6.8, -2.3, 92], [6.8, 2.3, 92], [7.4, 0, 112], [8.4, -1.1, 74], [8.4, 1.1, 74]] as const).map(
      ([l, v, r]) => [...lugarNoTronco('grande', regiao, l, v), aberta ? r : r * 0.62] as const,
    );
    if (aberta) copa(pano, bolas, FOLHAS[regiao], 60 + i * 7, 0.24);
    else copa(pano, bolas.filter((_, n) => n % 2 === 1), FOLHAS[regiao], 60 + i * 7, 0.02);
  }
  for (const regiao of ['veu', 'mare', 'alvor'] as const) {
    const fim = lugarNoTronco('grande', regiao, 8, 0);
    galho(pano, [cx, cy + 6], fim, 20, 4, MORTA, REGIOES.indexOf(regiao) + 70, 0.06);
  }
  for (const { regiao, lugar, tipo, id } of fechados('grande')) {
    if (id.endsWith('b1')) continue;
    const perto = lugarNoTronco('grande', regiao, tipo === 'broto' ? 4 : 5, 0);
    if (acaso(lugar[0], lugar[1], 4) < 0.45) galho(pano, perto, lugar, 4, 1.6, MORTA, lugar[0], 0.1);
  }
  // O corpo da árvore
  for (const [dx, r] of [[-120, 15], [118, 15], [-70, 18], [74, 18]] as const) galho(pano, [cx + dx * 0.16, CHAO - 50], [cx + dx * 1.35, CHAO + 10], r, 5, MADEIRA, dx, dx > 0 ? -0.16 : 0.16);
  galho(pano, [cx + 2, CHAO - 34], [cx, cy - 2], 58, 40, MADEIRA, 11, 0.02);
  for (const [regiao, torto] of [['brasa', -0.05], ['raiz', 0.05], ['vendaval', 0.02]] as const) {
    galho(pano, [cx, cy + 12], lugarNoTronco('grande', regiao, 3.1, 0), 31, 15, MADEIRA, REGIOES.indexOf(regiao) + 80, torto);
  }
  // As raízes, uma para cada caminho da arma
  const [gx, gy] = CENTROS.grande.galho;
  for (const c of [0, 1, 2]) {
    galho(pano, [gx + (c - 1) * 18, gy - 24], lugarNoGalho('grande', c, 3.1, 0), 22, 10, MADEIRA, 90 + c, (c - 1) * -0.05);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const de = lugarNoGalho('grande', c, 2 + i * 1.7, 0.3 * s);
      const ate = lugarNoGalho('grande', c, 3.4 + i * 1.8, (1.7 + acaso(i, c, s + 5)) * s);
      galho(pano, de, ate, 3.4, 1, MADEIRA, i * 9 + c + s, 0.2 * s);
    }
  }
  // Os ramos entre os pontos: por eles o Sopro corre
  for (const [a, b] of LIGACOES) {
    if (a.startsWith('arco') || a.startsWith('cajado')) continue;
    const [de, para] = [lugares.get(a)!, lugares.get(b)!];
    const grosso = a.includes('comeco') || a.endsWith('b1') || a.endsWith('b2') ? 9 : 6;
    for (const { x, y, d } of linhaEntre(de, para, grosso, curvaDe('grande', a, b))) {
      pano.ponto(x, y, Math.abs(d) > grosso - 1.4 ? MADEIRA[0]! : tomDe(MADEIRA.slice(1), 0.5 - d / grosso / 2.3 + (ruido(x / 4, y / 9, 9) - 0.5) * 0.3, x, y));
    }
  }
  // Folhas da frente, só nas bordas e entre os ramos: nunca por cima de um ponto
  const todos = [...lugares.entries()].filter(([id]) => id.startsWith('tronco')).map(([, l]) => l);
  for (const regiao of ['brasa', 'vendaval', 'raiz'] as const) {
    for (let i = 0; i < 90; i++) {
      const [x, y] = lugarNoTronco('grande', regiao, 3.6 + acaso(i, 1, 77) * 5.9, (acaso(i, 2, 77) - 0.5) * 7.4);
      const livre = Math.min(...todos.map(([a, b]) => Math.hypot(a - x, b - y)));
      const fora = Math.abs(Math.atan2(y - cy, x - cx) - anguloDaRegiao('grande', regiao));
      if (livre > 33 && fora < 0.36) copa(pano, [[x, y, Math.min(30, livre - 12)], [x + 9, y + 5, Math.min(20, livre - 18)]], FOLHAS[regiao], i * 3 + REGIOES.indexOf(regiao), 0.02);
    }
  }
  // Uma névoa leve separa as regiões que ainda vão abrir
  for (const regiao of ['veu', 'alvor', 'mare'] as const) {
    const [x0, y0] = centroDa(regiao);
    pano.pintar((x, y, antes) => {
      const d = Math.hypot((x - x0) / 230, (y - y0) / 190);
      const fio = nuvem(x / 70, y / 16, 95) - d * 0.35;
      return fio > 0.38 && (x + y) % 2 === 0 ? entre(antes, 0xa88bb0, 0.5) : undefined;
    }, [x0 - 230, y0 - 190, x0 + 230, Math.min(CHAO - 12, y0 + 190)]);
  }
  return reduzir(pano);
}
