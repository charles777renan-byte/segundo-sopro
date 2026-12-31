// Desenhos da amostra. Cada peça sai em pixels de arte e é ampliada junto com o jogo.
import { CIMA, desenhar, DIREITA, OLHO } from '../../../../packages/arte/src/desenhar.ts';
import { ACO, LATAO } from '../../../../packages/arte/src/heroi/materiais.ts';
import { Modelo } from '../../../../packages/arte/src/modelo.ts';
import { em, mover, vez, type Base, type V3 } from '../../../../packages/arte/src/vetores.ts';

export type Tela = HTMLCanvasElement;
export const hex = (c: string): number => Number.parseInt(c.slice(1), 16);
export const TINTA = '#1c1018';
export const VIDA = ['#4a0f2a', '#8f1c44', '#cf3560', '#ff7f98', '#ffd9de'];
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

const sorte = (x: number, y: number) => {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

// --- Lampião -------------------------------------------------------------
export const LAMPIAO = { largura: 72, altura: 104, vidroX: 14, vidroY: 27, vidroL: 44, vidroA: 54 };
const FRENTE: Base = { o: vez(OLHO, 4), x: DIREITA, y: CIMA, z: OLHO };

/** Metade da largura do vidro em cada linha: um barril, mais largo no meio. */
export const meiaDoVidro = (y: number): number => {
  const v = (y + 0.5) / LAMPIAO.vidroA;
  return 15.5 + 6.5 * Math.sin(Math.PI * v) ** 0.8;
};

export function armacao(): Tela {
  const { largura, altura } = LAMPIAO;
  const area = { largura, altura, ancoraX: largura / 2, ancoraY: 54 };
  const p = (x: number, y: number, z = 0): V3 => em(FRENTE, [x, y, z]);
  const m = new Modelo();
  // Telhado em camadas, com a chaminé e a argola
  const disco = (metal: typeof LATAO, y: number, raio: number, alto: number) =>
    m.grupo(0).ovo(metal, mover(FRENTE, [0, y, 0]), [raio, alto, raio * 0.8]);
  disco(LATAO, 1.0, 0.44, 0.17);
  disco(LATAO, 0.92, 0.7, 0.085);
  disco(ACO, 1.15, 0.27, 0.05);
  disco(LATAO, 1.21, 0.17, 0.1);
  for (let i = 0; i < 10; i++) {
    const [a, b] = [(i / 10) * Math.PI * 2, ((i + 1) / 10) * Math.PI * 2];
    m.grupo(0).cone(ACO, p(Math.sin(a) * 0.13, 1.41 + Math.cos(a) * 0.13), p(Math.sin(b) * 0.13, 1.4 + Math.cos(b) * 0.13), 0.034, 0.034);
  }
  // Base larga, em degraus
  disco(ACO, -0.8, 0.52, 0.05);
  disco(LATAO, -0.91, 0.64, 0.085);
  disco(LATAO, -1.05, 0.78, 0.1);
  // Quatro hastes que abraçam o vidro; as de dentro são finas, para a luz aparecer
  for (const [x, barriga, r] of [[-0.5, -0.71, 0.05], [0.5, 0.71, 0.05], [-0.17, -0.25, 0.022], [0.17, 0.25, 0.022]] as const) {
    m.grupo(0.01).cone(LATAO, p(x, -0.74, 0.2), p(barriga, 0, 0.2), r, r).cone(LATAO, p(barriga, 0, 0.2), p(x, 0.84, 0.2), r, r);
  }
  m.grupo(0).ovo(LATAO, mover(FRENTE, [0, -0.96, 0.55]), [0.12, 0.12, 0.08]);
  const { cores } = desenhar(m, 0, area);
  return telaDe(largura, altura, (x, y) => cores[y * largura + x]!);
}

/** O que está dentro do vidro: a luz sobe até o nível, com a superfície balançando. */
export function encherVidro(tela: Tela, tons: readonly string[], nivel: number, rastro: number, t: number, balanco: number): void {
  const { vidroL, vidroA } = LAMPIAO;
  const cores = tons.map(hex);
  const [fundo, fundoClaro, perdido] = ['#150d18', '#251a2a', '#f6e2b8'].map(hex) as [number, number, number];
  const altura = (quanto: number) => vidroA * (1 - quanto);
  preencher(tela, (x, y) => {
    const u = x + 0.5 - vidroL / 2;
    const meia = meiaDoVidro(y);
    if (Math.abs(u) > meia) return -1;
    const lado = u / meia;
    const onda = Math.sin(x * 0.28 + t * 3.1) * (0.9 + balanco) + Math.sin(x * 0.13 - t * 2.2) * (0.7 + balanco);
    const topo = altura(nivel) + (nivel > 0.02 && nivel < 0.995 ? onda : 0);
    // Reflexo do vidro, sempre no mesmo lugar
    if (lado > -0.72 && lado < -0.56 && y > 7 && y < 30) return cores[4]!;
    if (y < topo) {
      if (y > altura(rastro)) return perdido;
      return lado < -0.5 || (x + y) % 9 === 0 ? fundoClaro : fundo;
    }
    if (y < topo + 1.2) return cores[4]!;
    if (y < topo + 3) return cores[3]!;
    // Fiapos de luz que sobem
    const fio = Math.sin(x * 0.42 + Math.sin(y * 0.16 + t * 1.4) * 2.2) + Math.sin(y * 0.21 + t * 2.4 + x * 0.1);
    const luz = 1.05 - Math.abs(lado + 0.18) * 1.15 + fio * 0.28;
    const fagulha = sorte(x, Math.floor(y + t * 14)) > 0.992;
    return cores[fagulha ? 4 : luz > 0.95 ? 3 : luz > 0.35 ? 2 : luz > -0.15 ? 1 : 0]!;
  });
}

// --- Madeira, casas dos ícones e etiquetas --------------------------------
export function tabua(largura: number, altura: number): Tela {
  const tons = ['#21140f', '#3b271f', '#5f4230', '#7d5a3e', '#a57c52'].map(hex);
  const aco = ['#1f2746', '#667eab', '#a9c0de', '#e8f3ff'].map(hex);
  return telaDe(largura, altura, (x, y) => {
    if (y === 0 || y === altura - 1 || x === 0 || x === largura - 1) return tons[0]!;
    const daPonta = Math.min(x, largura - 1 - x);
    if (daPonta < 9) {
      if (daPonta === 8) return aco[0]!;
      if (Math.hypot(daPonta - 4.5, (y % 14) - 7) < 1.8) return aco[3]!;
      return aco[y < 3 ? 3 : y < altura * 0.55 ? 2 : 1]!;
    }
    if (y === 1) return tons[4]!;
    if (y === altura - 2) return tons[1]!;
    const veio = Math.sin(y * 1.7 + Math.sin(x * 0.045) * 2.4 + sorte(0, Math.floor(y / 3)) * 6);
    if (sorte(Math.floor(x / 7), y) > 0.93) return tons[1]!;
    return tons[veio > 0.55 ? 3 : veio > -0.65 ? 2 : 1]!;
  });
}

export function casa(lado: number, metal: 'aco' | 'latao'): Tela {
  const [linha, sombra, meio, luz] = (metal === 'aco' ? ['#1f2746', '#34436c', '#667eab', '#e8f3ff'] : ['#5b2b1b', '#8a4a22', '#cc8730', '#fff2ab']).map(hex) as [number, number, number, number];
  return telaDe(lado, lado, (x, y) => {
    const d = Math.min(x, y, lado - 1 - x, lado - 1 - y);
    if (d > 2) return -1;
    const canto = Math.min(x, lado - 1 - x) + Math.min(y, lado - 1 - y);
    if (canto === 0) return -1;
    if (d !== 1) return linha;
    if (canto < 5) return luz;
    return x + y < lado ? meio : sombra;
  });
}

const LETRAS: Record<string, string> = {
  '0': '0110 1001 1001 1001 1001 1001 0110', '1': '0010 0110 0010 0010 0010 0010 0111', '2': '0110 1001 0001 0010 0100 1000 1111',
  '3': '1110 0001 0001 0110 0001 0001 1110', '4': '1001 1001 1001 1111 0001 0001 0001', '5': '1111 1000 1110 0001 0001 1001 0110',
  '6': '0110 1000 1000 1110 1001 1001 0110', '7': '1111 0001 0001 0010 0010 0100 0100', '8': '0110 1001 1001 0110 1001 1001 0110',
  '9': '0110 1001 1001 0111 0001 0001 0110', Q: '0110 1001 1001 1001 1001 1010 0101', E: '1111 1000 1000 1110 1000 1000 1111',
  R: '1110 1001 1001 1110 1010 1001 1001', F: '1111 1000 1000 1110 1000 1000 1000', '+': '0000 0100 1110 0100 0000 0000 0000',
  // A barra de espaço
  _: '00000000000 00000000000 00000000000 10000000001 10000000001 11111111111 00000000000',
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

/** Etiqueta de papel com a tecla. */
export function etiqueta(tecla: string): Tela {
  const letra = texto(tecla, '#2a1a22');
  const tela = telaDe(letra.width + 4, 11, (x, y) => {
    const [l, a] = [letra.width + 4, 11];
    const [cx, cy] = [Math.min(x, l - 1 - x), Math.min(y, a - 1 - y)];
    if (cx + cy === 0) return -1;
    if (cx === 0 || cy === 0) return hex('#5f4230');
    return hex(y > 7 ? '#d6bd8c' : '#f3e4bf');
  });
  tela.getContext('2d')!.drawImage(letra, 2, 1);
  return tela;
}

const MOUSE = [
  '...#####...', '..#aa#bb#..', '.#aaa#bbb#.', '#aaaa#bbbb#', '#aaaa#bbbb#', '#aaaa#bbbb#', '###########',
  '#ooooooooo#', '#ooooooooo#', '#ooooooooo#', '.#ooooooo#.', '..#sssss#..', '...#####...',
];

/** Um mouse de papel com o botão da ação pintado. */
export function mouseCom(botao: '<' | '>'): Tela {
  const apertado = botao === '<' ? 'a' : 'b';
  return telaDe(11, 13, (x, y) => {
    const c = MOUSE[y]![x]!;
    if (c === '.') return -1;
    return hex(c === '#' ? '#2a1a22' : c === apertado ? '#cc8730' : c === 's' ? '#d6bd8c' : '#f3e4bf');
  });
}

export function apagada(imagem: Tela): Tela {
  const tela = telaDe(imagem.width, imagem.height);
  const pincel = tela.getContext('2d')!;
  pincel.filter = 'grayscale(1) brightness(0.5)';
  pincel.drawImage(imagem, 0, 0);
  return tela;
}
