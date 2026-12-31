// Peças da amostra no estilo do WoW: pedra entalhada, bronze e retratos redondos. Arte toda nossa.
import { CONJUNTOS } from '@segundo-sopro/sim';
import { CIMA, desenhar, DIREITA, ESCALA } from '../../../../packages/arte/src/desenhar.ts';
import { DESERTOR, desertor } from '../../../../packages/arte/src/desertor.ts';
import { espantalho } from '../../../../packages/arte/src/espantalho.ts';
import { COM_ARCO } from '../../../../packages/arte/src/heroi/comArco.ts';
import { COM_CAJADO } from '../../../../packages/arte/src/heroi/comCajado.ts';
import { COM_ESPADA } from '../../../../packages/arte/src/heroi/comEspada.ts';
import { LATAO, SOPRO as LUZ_DO_SOPRO } from '../../../../packages/arte/src/heroi/materiais.ts';
import { vestir } from '../../../../packages/arte/src/heroi/roupa.ts';
import { material } from '../../../../packages/arte/src/material.ts';
import { Modelo, type Carimbo, type Peca } from '../../../../packages/arte/src/modelo.ts';
import { rato } from '../../../../packages/arte/src/rato.ts';
import { ruido } from '../../../../packages/arte/src/ruido.ts';
import { base, escalar, mover, sub, vez, type Base, type V3 } from '../../../../packages/arte/src/vetores.ts';

export type Tela = HTMLCanvasElement;
export const hex = (c: string): number => Number.parseInt(c.slice(1), 16);
export const TINTA = '#1c1018';
export const VIDA = ['#143a12', '#2c7a1e', '#4fb52b', '#9be24f', '#e2ffb0'];
export const VIDA_BAIXA = ['#4a0f2a', '#8f1c44', '#cf3560', '#ff7f98', '#ffd9de'];
export const SOPRO = ['#0b4a59', '#157c88', '#2bbcb4', '#7ef0d6', '#e4fff6'];

export function telaDe(largura: number, altura: number, corDe?: (x: number, y: number) => number): Tela {
  const tela = document.createElement('canvas');
  tela.width = largura;
  tela.height = altura;
  if (corDe) preencher(tela, corDe);
  return tela;
}

/** Cor em 0xRRGGBB por pixel; negativo é vazio. */
export function preencher(tela: Tela, corDe: (x: number, y: number) => number): void {
  const { width: l, height: a } = tela;
  const imagem = new ImageData(l, a);
  for (let i = 0; i < l * a; i++) {
    const cor = corDe(i % l, Math.floor(i / l));
    if (cor >= 0) imagem.data.set([cor >> 16, (cor >> 8) & 255, cor & 255, 255], i * 4);
  }
  tela.getContext('2d')!.putImageData(imagem, 0, 0);
}

const PEDRA = ['#121018', '#2a2833', '#444250', '#666372', '#8f8b97', '#c4bfc4'].map(hex);
const BRONZE = ['#24120c', '#5a3218', '#96602a', '#cf9a45', '#f6d88a', '#fffbe0'].map(hex);
const FERRO = ['#0e0d14', '#262631', '#434454', '#6b6e80', '#a3a8b6', '#e6eaf0'].map(hex);
const FUNDO = hex('#14121b');

// --- Retratos --------------------------------------------------------------
export const RETRATO = 58;
const MIOLO = 22;

/** Aumenta o modelo em volta de um ponto: o rosto sai com pixels novos, e não com os do jogo esticados. */
function ampliar(modelo: Modelo, centro: V3, k: number): Modelo {
  const maior = new Modelo();
  const p = (v: V3): V3 => vez(sub(v, centro), k);
  const b = (v: Base): Base => ({ ...v, o: p(v.o) });
  maior.grupos.splice(0, 1, ...modelo.grupos.map((g) => g * k));
  for (const q of modelo.pecas) {
    const comum = { centro: p(q.centro), raio: q.raio * k };
    const nova: Peca =
      q.forma === 'cone'
        ? { ...q, ...comum, a: p(q.a), ra: q.ra * k, rb: q.rb * k, ate: vez(q.ate, k), l2: q.l2 * k * k, a2: q.a2 * k * k }
        : q.forma === 'ovo'
          ? { ...q, ...comum, base: b(q.base), raios: vez(q.raios, k) }
          : { ...q, ...comum, base: b(q.base), meia: vez(q.meia, k), quina: q.quina * k };
    maior.pecas.push(nova);
  }
  const dobrar = (d: readonly string[]) => d.flatMap((l) => Array<string>(k).fill([...l].map((c) => c.repeat(k)).join('')));
  for (const c of modelo.carimbos) {
    const { desenho } = c;
    const maiorDesenho: Carimbo['desenho'] = typeof desenho === 'function' ? (f, l) => dobrar(desenho(f, l)) : dobrar(desenho);
    maior.carimbo({ ...c, p: p(c.p), folga: (c.folga ?? 0.09) * k, desenho: maiorDesenho });
  }
  return maior;
}

const MODELOS: Record<string, { modelo: () => Modelo; centro: V3; k: number; giro: number; fundo: readonly [string, string] }> = {
  espada: { modelo: () => vestir(CONJUNTOS[0], COM_ESPADA.parado.pose(0)), centro: [0, 1.36, 0], k: 2, giro: 0.35, fundo: ['#1d3355', '#4c7aa8'] },
  arco: { modelo: () => vestir(CONJUNTOS[1], COM_ARCO.parado.pose(0)), centro: [0, 1.36, 0], k: 2, giro: 0.35, fundo: ['#1f3a2a', '#5a8a5c'] },
  cajado: { modelo: () => vestir(CONJUNTOS[2], COM_CAJADO.parado.pose(0)), centro: [0, 1.46, 0], k: 2, giro: 0.35, fundo: ['#33204f', '#7d5aa8'] },
  rato: { modelo: () => rato('parado', 0), centro: [0, 0.28, 0.35], k: 2, giro: 1.1, fundo: ['#3c2a22', '#8a6440'] },
  espantalho: { modelo: () => espantalho('parado', 0), centro: [0, 1.66, 0], k: 2, giro: 1.1, fundo: ['#3a2f1c', '#a8874a'] },
  arqueiro: { modelo: () => desertor(DESERTOR.parado.pose(0)), centro: [0, 1.36, 0], k: 2, giro: 1.1, fundo: ['#2b2f38', '#77808c'] },
};
export type Retratado = keyof typeof MODELOS;

/** Retrato redondo com moldura: bronze para você, ferro para os inimigos. */
export function retrato(quem: Retratado, metal: 'bronze' | 'ferro'): Tela {
  const { modelo, centro, k, giro, fundo } = MODELOS[quem]!;
  const meio = RETRATO / 2;
  const area = { largura: RETRATO, altura: RETRATO, ancoraX: meio, ancoraY: meio };
  // O giro é em volta do eixo vertical: o centro gira junto
  const { cores } = desenhar(ampliar(modelo(), centro, k), giro, area);
  const tons = metal === 'bronze' ? BRONZE : FERRO;
  const [escuro, claro] = fundo.map(hex) as [number, number];
  return telaDe(RETRATO, RETRATO, (x, y) => {
    const [u, v] = [x + 0.5 - meio, y + 0.5 - meio];
    const longe = Math.hypot(u, v);
    if (longe > 28.5) return -1;
    if (longe > 27.4 || (longe > MIOLO && longe < MIOLO + 1.2)) return tons[0]!;
    if (longe <= MIOLO) {
      const cor = cores[y * RETRATO + x]!;
      if (cor >= 0) return cor;
      return v + ruido(x / 7, y / 7, 4) * 14 < 4 ? claro : escuro;
    }
    // Aro abaulado, com luz do alto à esquerda, e quatro rebites
    const rebite = Math.hypot(Math.abs(u) - 17.7, Math.abs(v) - 17.7);
    if (rebite < 2.2) return tons[u + v < 0 || rebite < 1 ? 5 : 3]!;
    if (rebite < 3.2) return tons[0]!;
    const lado = (-u - v) / longe / 1.42;
    const curva = (longe - (MIOLO + 1.2)) / (27.4 - MIOLO - 1.2);
    const luz = lado * (curva - 0.35) * 2.2 + 0.5;
    return tons[luz > 1.05 ? 5 : luz > 0.72 ? 4 : luz > 0.42 ? 3 : luz > 0.05 ? 2 : 1]!;
  });
}

// --- Pedra e metal ----------------------------------------------------------
/** Placa de pedra com filete de bronze, como a base da barra. */
export function placa(largura: number, altura: number): Tela {
  return telaDe(largura, altura, (x, y) => {
    const d = Math.min(x, y, largura - 1 - x, altura - 1 - y);
    const deCima = y === d || x === d;
    if (d === 0) return PEDRA[0]!;
    if (d === 1) return BRONZE[deCima ? 4 : 2]!;
    if (d === 2) return BRONZE[deCima ? 3 : 1]!;
    if (d === 3) return PEDRA[0]!;
    if (d === 4) return PEDRA[deCima ? 4 : 1]!;
    const mancha = ruido(x / 9, y / 5, 7) * 0.6 + ruido(x / 2.4, y / 2.4, 9) * 0.4;
    const rachadura = Math.abs(ruido(x / 13, y / 11, 15) - 0.5) < 0.012;
    return PEDRA[rachadura ? 1 : mancha > 0.62 ? 3 : mancha > 0.34 ? 2 : 1]!;
  });
}

/** Vão de um botão: beirada de metal, sombra por dentro e o ícone no fundo. */
export function casa(lado: number, metal: 'ferro' | 'bronze'): Tela {
  const tons = metal === 'ferro' ? FERRO : BRONZE;
  return telaDe(lado, lado, (x, y) => {
    const d = Math.min(x, y, lado - 1 - x, lado - 1 - y);
    const canto = Math.min(x, lado - 1 - x) + Math.min(y, lado - 1 - y);
    if (canto < 2) return -1;
    if (d > 2) return -1;
    if (d === 0 || canto === 2) return tons[0]!;
    if (d === 2) return tons[0]!;
    if (canto < 6) return tons[x + y < lado ? 5 : 4]!;
    return tons[x + y < lado ? 4 : 2]!;
  });
}

/** Moldura das barras de vida: faixa do nome em cima, um vão para cada barra embaixo. */
export function molduraDeBarras(largura: number, vaos: readonly { y: number; altura: number }[], altura: number, metal: 'ferro' | 'bronze'): Tela {
  const tons = metal === 'ferro' ? FERRO : BRONZE;
  return telaDe(largura, altura, (x, y) => {
    const d = Math.min(x, y, largura - 1 - x, altura - 1 - y);
    if (d === 0) return tons[0]!;
    if (d === 1) return tons[y === 1 || x === 1 ? 4 : 2]!;
    if (d === 2) return tons[0]!;
    if (vaos.some((v) => y >= v.y && y < v.y + v.altura)) return -1;
    if (y < vaos[0]!.y - 1) return FUNDO;
    return tons[0]!;
  });
}

const ROCHA = material('#121018', '#2a2833 #444250 #666372 #8f8b97 #c4bfc4', { grao: [0.16, 26, 26, 26] });
const ROCHA_ESCURA = material('#121018', '#211f29 #373542 #545160 #787481');

/** Coruja de pedra: guarda as pontas da barra. */
export function coruja(viradaPara: 'direita' | 'esquerda'): Tela {
  const [largura, altura] = [64, 72];
  const m = new Modelo();
  const o = base();
  const ovo = (mat: typeof ROCHA, p: V3, r: V3, luz = 0) => m.ovo(mat, mover(o, p), r, luz);
  m.grupo(0.02).caixa(ROCHA_ESCURA, mover(o, [0, 0.06, 0]), [0.42, 0.1, 0.36], 0.04);
  m.grupo(0).cone(LATAO, [-0.36, 0.19, 0.3], [0.36, 0.19, 0.3], 0.03, 0.03);
  m.grupo(0.1);
  ovo(ROCHA, [0, 0.62, 0], [0.33, 0.46, 0.3]);
  ovo(ROCHA, [0, 1.2, 0.03], [0.35, 0.28, 0.3]);
  // Penas do peito, em fileiras
  for (let fila = 0; fila < 4; fila++) {
    for (let i = -1; i <= 1; i++) {
      m.grupo(0);
      ovo(ROCHA, [i * 0.15 + (fila % 2 ? 0.075 : 0), 0.88 - fila * 0.14, 0.27 - Math.abs(i) * 0.05], [0.085, 0.1, 0.05], 0.05);
    }
  }
  // Asas abertas para trás, em três penas compridas
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      m.grupo(0.01).cone(ROCHA, [lado * 0.27, 0.95 - i * 0.12, -0.02], [lado * (0.62 - i * 0.05), 1.32 - i * 0.27, -0.16], 0.12, 0.05, -i * 0.04);
    }
    // Orelhas, discos do rosto e olhos
    m.grupo(0.03).cone(ROCHA, [lado * 0.2, 1.36, 0.02], [lado * 0.34, 1.62, 0], 0.1, 0.02);
    m.grupo(0);
    ovo(ROCHA, [lado * 0.145, 1.21, 0.27], [0.15, 0.16, 0.07], 0.12);
    ovo(ROCHA_ESCURA, [lado * 0.135, 1.21, 0.33], [0.09, 0.09, 0.04]);
    ovo(LUZ_DO_SOPRO, [lado * 0.13, 1.21, 0.36], [0.055, 0.055, 0.04], 0.25);
    m.grupo(0).cone(LATAO, [lado * 0.13, 0.2, 0.28], [lado * 0.15, 0.17, 0.38], 0.06, 0.03);
  }
  m.grupo(0).cone(LATAO, [0, 1.14, 0.33], [0, 1.02, 0.4], 0.05, 0.015);
  // A luz do jogo vem sempre da esquerda: cada lado é desenhado de novo, e não espelhado
  const { cores } = desenhar(m, viradaPara === 'direita' ? 1.25 : 0.32, { largura, altura, ancoraX: 32, ancoraY: 60 });
  return telaDe(largura, altura, (x, y) => cores[y * largura + x]!);
}

/** Aro do mapa redondo, com quatro pontas de bronze. */
export function aroDoMapa(raio: number): Tela {
  const lado = raio * 2 + 14;
  const meio = lado / 2;
  return telaDe(lado, lado, (x, y) => {
    const [u, v] = [x + 0.5 - meio, y + 0.5 - meio];
    const longe = Math.hypot(u, v);
    const [a, b] = [Math.min(Math.abs(u), Math.abs(v)), Math.max(Math.abs(u), Math.abs(v))];
    const ponta = b - raio + a * 1.5;
    if (longe > raio && b < raio + 7 && b > raio && a < (raio + 7 - b) * 0.9) return BRONZE[a > (raio + 6 - b) * 0.9 ? 0 : u + v < 0 ? 5 : 3]!;
    if (longe > raio + 4.5 || longe < raio - 0.5 || ponta < -999) return -1;
    if (longe > raio + 3.5 || longe < raio + 0.6) return BRONZE[0]!;
    const luz = (-u - v) / longe / 1.42;
    return BRONZE[luz > 0.55 ? 4 : luz > -0.2 ? 3 : 2]!;
  });
}

/** Sombra que gira como um ponteiro enquanto a habilidade recarrega. */
export function relogio(tela: Tela, falta: number): void {
  const pincel = tela.getContext('2d')!;
  const { width: l } = tela;
  const imagem = new ImageData(l, l);
  const limite = (1 - falta) * Math.PI * 2;
  for (let i = 0; i < l * l; i++) {
    const [u, v] = [(i % l) + 0.5 - l / 2, Math.floor(i / l) + 0.5 - l / 2];
    const angulo = (Math.atan2(u, -v) + Math.PI * 2) % (Math.PI * 2);
    if (angulo < limite) continue;
    const ponteiro = (angulo - limite) * Math.hypot(u, v) < 1;
    imagem.data.set(ponteiro ? [246, 216, 138, 230] : [10, 8, 16, 175], i * 4);
  }
  pincel.putImageData(imagem, 0, 0);
}

/** Onde um ponto do mundo em metros cai na tela isométrica, só para conferência dos retratos. */
export const naTela = (p: V3): { x: number; y: number } => ({ x: escalar(p, DIREITA) * ESCALA, y: -escalar(p, CIMA) * ESCALA });

const LETRAS: Record<string, string> = {
  '0': '0110 1001 1001 1001 1001 1001 0110', '1': '0010 0110 0010 0010 0010 0010 0111', '2': '0110 1001 0001 0010 0100 1000 1111',
  '3': '1110 0001 0001 0110 0001 0001 1110', '4': '1001 1001 1001 1111 0001 0001 0001', '5': '1111 1000 1110 0001 0001 1001 0110',
  '6': '0110 1000 1000 1110 1001 1001 0110', '7': '1111 0001 0001 0010 0010 0100 0100', '8': '0110 1001 1001 0110 1001 1001 0110',
  '9': '0110 1001 1001 0111 0001 0001 0110', Q: '0110 1001 1001 1001 1001 1010 0101', E: '1111 1000 1000 1110 1000 1000 1111',
  R: '1110 1001 1001 1110 1010 1001 1001', F: '1111 1000 1000 1110 1000 1000 1000', '+': '0000 0100 1110 0100 0000 0000 0000',
  '/': '001 001 010 010 010 100 100',
  // A barra de espaço
  _: '0000000 0000000 0000000 1000001 1000001 1111111 0000000',
};
const prontas = new Map<string, Tela>();

/** Texto em pixels, com contorno quando ele fica solto por cima do jogo. */
export function texto(frase: string, cor: string, contorno?: string): Tela {
  const chave = `${frase} ${cor} ${contorno}`;
  let tela = prontas.get(chave);
  if (tela) return tela;
  const letras = [...frase].map((c) => LETRAS[c]!.split(' '));
  const linhas = Array.from({ length: 7 }, (_, y) => letras.map((l) => l[y]!).join('0'));
  const aceso = (x: number, y: number) => linhas[y - 1]?.[x - 1] === '1';
  const [cheio, borda] = [hex(cor), contorno ? hex(contorno) : -1];
  tela = telaDe(linhas[0]!.length + 2, 9, (x, y) => {
    if (aceso(x, y)) return cheio;
    return [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => aceso(x + a, y + b))) ? borda : -1;
  });
  prontas.set(chave, tela);
  return tela;
}

const MOUSE = ['..#####..', '.#aa#bb#.', '#aaa#bbb#', '#aaa#bbb#', '#########', '#ooooooo#', '#ooooooo#', '#ooooooo#', '.#ooooo#.', '..#####..'];

/** Um mouse pequeno com o botão da ação em dourado. */
export function mouseCom(botao: '<' | '>'): Tela {
  const apertado = botao === '<' ? 'a' : 'b';
  return telaDe(9, 10, (x, y) => {
    const c = MOUSE[y]![x]!;
    return c === '.' ? -1 : hex(c === '#' ? TINTA : c === apertado ? '#ffc23d' : '#f2ead8');
  });
}

export function apagada(imagem: Tela): Tela {
  const tela = telaDe(imagem.width, imagem.height);
  const pincel = tela.getContext('2d')!;
  pincel.filter = 'grayscale(1) brightness(0.5)';
  pincel.drawImage(imagem, 0, 0);
  return tela;
}
