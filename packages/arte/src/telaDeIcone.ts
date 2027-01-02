import { CIMA, desenhar, DIREITA, OLHO, type Area } from './desenhar.ts';
import { Quadro } from './efeitos/quadro.ts';
import { hex } from './material.ts';
import { Modelo } from './modelo.ts';
import { em, mover, tombar, vez, type Base, type V3 } from './vetores.ts';

/** Cada pixel aparece em dobro, como no jogo em 1080p. */
export const LADO = 30;
export const AREA_DO_ICONE: Area = { largura: LADO, altura: LADO, ancoraX: LADO / 2, ancoraY: LADO / 2 };

// Do canto para o meio. A cor diz de que conjunto vem a peça.
const FUNDOS = {
  guardiao: ['#0f1530', '#18214a', '#233168', '#304488'],
  cacador: ['#0d1f1b', '#15312a', '#1f473b', '#2c5f4d'],
  arcanista: ['#190f33', '#28194f', '#3a266e', '#4e358e'],
  pocao: ['#1f1a16', '#33291f', '#4a3a2a', '#624d36'],
  bolsa: ['#1b1622', '#2c2434', '#41364a', '#5a4c62'],
};
export const TONS_DO_SOPRO = ['#157c88', '#2bbcb4', '#7ef0d6', '#e4fff6'].map(hex);
export const TONS_DE_OURO = ['#8a4a22', '#cc8730', '#f6c44e', '#fff2ab'].map(hex);
export const TONS_DE_ROSA = ['#8a3a72', '#c95f9c', '#f58ac0', '#ffd6ea'].map(hex);
export const BRANCO = hex('#ffffff');
export const ESCURO = hex('#14101c');

/** De frente para quem olha: x para a direita, y para cima e z para fora da tela. */
export const FRENTE: Base = { o: vez(OLHO, 4), x: DIREITA, y: CIMA, z: OLHO };
export const em2 = (x: number, y: number, z = 0): V3 => em(FRENTE, [x, y, z]);
/** Base de um objeto comprido, com a ponta para um ângulo em graus: 0 é a direita e 90 é para cima. */
export const deitar = (x: number, y: number, graus: number): Base =>
  tombar(mover(FRENTE, [x, y, 0]), ((graus - 90) * Math.PI) / 180);

export class Tela extends Quadro {
  constructor(fundo: keyof typeof FUNDOS) {
    super(AREA_DO_ICONE);
    const tons = FUNDOS[fundo].map(hex);
    this.pintar((x, y) => {
      if (Math.max(Math.abs(x), Math.abs(y)) > LADO / 2 - 1) return tons[0];
      // A luz vem do alto, à esquerda. Entre dois tons, um xadrez
      const longe = Math.hypot(x + 3, y + 4) / 7.5;
      const xadrez = (Math.floor(x) + Math.floor(y)) % 2 ? 0.22 : -0.22;
      return tons[Math.max(0, Math.min(3, Math.round(3.4 - longe + xadrez)))];
    });
  }

  modelo(montar: (m: Modelo) => void): this {
    const m = new Modelo();
    montar(m);
    return this.colar(desenhar(m, 0, AREA_DO_ICONE).cores);
  }

  colar(cores: ArrayLike<number>): this {
    for (let i = 0; i < cores.length; i++) if (cores[i]! >= 0) this.cores[i] = cores[i]!;
    return this;
  }

  /** Pinta à parte, com contorno, e cola por cima. */
  recorte(pintar: (q: Quadro) => void, linha = ESCURO): this {
    const q = new Quadro(AREA_DO_ICONE);
    pintar(q);
    return this.colar(q.contornar(linha).cores);
  }

  /** Meia-lua de luz: fina no começo, larga perto do fim. Os ângulos são em graus, e crescem no sentido anti-horário. */
  corte(raio: number, de: number, ate: number, largura: number, tons = TONS_DO_SOPRO, cx = 0, cy = 0, achatado = 1): this {
    return this.pintar((x, y) => {
      const [a, b] = [x - cx, -(y - cy) / achatado];
      const volta = ate > de ? 1 : -1;
      const angulo = (((Math.atan2(b, a) * 180) / Math.PI - de) * volta + 720) % 360;
      const onde = angulo / Math.abs(ate - de);
      if (onde > 1) return undefined;
      const grossura = largura * Math.sin(Math.PI * onde ** 1.6) ** 0.7;
      const fundo = raio - Math.hypot(a, b);
      if (fundo < 0 || fundo > grossura) return undefined;
      return tons[fundo < grossura * 0.35 ? 3 : fundo < grossura * 0.7 ? 2 : 1];
    });
  }

  /** Brilho de quatro pontas. */
  brilho(cx: number, cy: number, raio: number, tons = TONS_DO_SOPRO): this {
    return this.pintar((x, y) => {
      const [a, b] = [Math.abs(x - cx), Math.abs(y - cy)];
      const perto = Math.sqrt(a / raio) + Math.sqrt(b / raio);
      return perto > 1.08 ? undefined : perto < 0.8 ? BRANCO : tons[2];
    });
  }

  /** Riscos de velocidade: começo, comprimento e altura de cada um. */
  riscos(lista: readonly (readonly [x: number, y: number, comprimento: number])[], tons = TONS_DO_SOPRO): this {
    return this.pintar((x, y) => {
      for (const [x0, y0, n] of lista) {
        if (Math.abs(y - y0) < 0.6 && x > x0 && x < x0 + n) return tons[x > x0 + n * 0.6 ? 3 : x > x0 + n * 0.25 ? 2 : 1];
      }
      return undefined;
    });
  }
}
