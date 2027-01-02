import { CORES_DA_CORRENTE } from '../correntes.ts';
import { desenhar, ESCALA, pontoDoPixel, type Area } from '../desenhar.ts';
import { LATAO, MADEIRA } from '../heroi/materiais.ts';
import { acaso, hex, material } from '../material.ts';
import { Modelo } from '../modelo.ts';
import { nuvem } from '../ruido.ts';
import { base, em, inclinar, mis, mover, prender, tombar, virar, type Base, type V3 } from '../vetores.ts';
import { Quadro } from './quadro.ts';

// O que os poderes deixam no mundo.

const VOLTA = Math.PI * 2;
const MARE = CORES_DA_CORRENTE.mare.map(hex);
const VEU = CORES_DA_CORRENTE.veu.map(hex);
const ALVOR = CORES_DA_CORRENTE.alvor.map(hex);
const BRASA = CORES_DA_CORRENTE.brasa.map(hex);

// --- Corvo -------------------------------------------------------------------------------------------

export const AREA_DO_CORVO: Area = { largura: 90, altura: 90, ancoraX: 45, ancoraY: 45 };
export const ANIMACOES_DO_CORVO = { voar: 6, descer: 2 } as const;
const PENA = material('#120a22', '#1f1236 #37215c #5b3a8c #9a6fd0', { leve: 0.2 });
const PENA_DA_PONTA = material('#120a22', '#2c1750 #5b2e92 #9a56d4 #e3b0ff', { leve: 0.4, luz: 0.06 });
const BICO = material('#2c1c08', '#54370f #a87a24 #e6b94e #fff0a8');
const OLHO_DO_CORVO = material('#54237e', '#d17cf0 #fbdcff #ffffff', { leve: 1, luz: 0.3 });

/** Um corvo de Véu. A âncora é o meio do corpo: quem o põe no mundo diz a altura. */
export function corvo(animacao: keyof typeof ANIMACOES_DO_CORVO, i: number): Modelo {
  const m = new Modelo();
  const descendo = animacao === 'descer';
  const corpo = inclinar(base(), descendo ? 0.55 : 0.05);
  const bate = descendo ? 0.95 + i * 0.12 : Math.sin((i / ANIMACOES_DO_CORVO.voar) * VOLTA) * 0.85;
  m.grupo(0.06)
    .cone(PENA, em(corpo, [0, 0, -0.2]), em(corpo, [0, 0.02, 0.12]), 0.07, 0.11)
    .ovo(PENA, mover(corpo, [0, 0.06, 0.25]), [0.09, 0.09, 0.1]);
  m.grupo(0.02);
  for (const s of [-1, 0, 1]) m.cone(PENA_DA_PONTA, em(corpo, [0, 0, -0.2]), em(corpo, [s * 0.1, 0.01, -0.46]), 0.05, 0.018);
  m.grupo(0).cone(BICO, em(corpo, [0, 0.05, 0.32]), em(corpo, [0, 0.01, 0.46]), 0.042, 0.006);
  for (const s of [-1, 1]) {
    m.grupo(0).ovo(OLHO_DO_CORVO, mover(corpo, [s * 0.065, 0.09, 0.29]), [0.026, 0.026, 0.026]);
    // A asa dobra no meio, e a mão atrasa em relação ao braço
    const ombro = em(corpo, [s * 0.07, 0.05, 0.06]);
    const [braco, mao] = descendo ? [0.5, -0.1] : [bate, bate * 0.6 - 0.35 * Math.cos((i / ANIMACOES_DO_CORVO.voar) * VOLTA)];
    const aberta = descendo ? 0.55 : 1;
    const cotovelo = em(corpo, [s * (0.07 + 0.27 * Math.cos(braco) * aberta), 0.05 + 0.27 * Math.sin(braco), descendo ? -0.1 : 0.08]);
    m.grupo(0.03).cone(PENA, ombro, cotovelo, 0.055, 0.045);
    for (let k = 0; k < 4; k++) {
      const leque = k / 3;
      const ponta = em(corpo, [
        s * (0.07 + (0.3 + 0.3 * (1 - leque * 0.55)) * Math.cos(mao) * aberta),
        0.05 + 0.27 * Math.sin(braco) + 0.3 * Math.sin(mao) * (1 - leque * 0.3),
        (descendo ? -0.3 : 0.1) - leque * 0.3,
      ]);
      m.cone(k ? PENA : PENA_DA_PONTA, cotovelo, ponta, 0.042, 0.016, -leque * 0.05);
    }
    m.cone(PENA, ombro, em(corpo, [s * 0.18, 0.04 + 0.1 * Math.sin(braco), -0.16]), 0.05, 0.03);
  }
  return m;
}

// --- Semente e espinhos ------------------------------------------------------------------------------

export const AREA_DA_SEMENTE: Area = { largura: 60, altura: 60, ancoraX: 30, ancoraY: 40 };
export const QUADROS_DA_SEMENTE = 6;
const CASCA = material('#22160c', '#3d2916 #6b4824 #9c6f38 #d0a260', { grao: [0.16, 22, 30, 22] });
const SEIVA = material('#3f6e2a', '#b9dc62 #e2f59a #ffffff', { leve: 1, luz: 0.25 });
const SARCA = material('#14240f', '#22401a #35602a #4f8a38 #86bd55', { grao: [0.14, 16, 26, 16] });
const PONTA = material('#2f4a1e', '#8fb050 #c9de86 #f2fbc0 #ffffff', { leve: 0.4, luz: 0.05 });
const BROTO = material('#1f3a1c', '#2f5a24 #55892f #8fc24a #d6f08a', { leve: 0.3 });

/** Uma boca de casca meio enterrada, que respira: dentro dela a seiva brilha. */
export function semente(i: number): Modelo {
  const m = new Modelo();
  const abre = 0.5 + 0.5 * Math.sin((i / QUADROS_DA_SEMENTE) * VOLTA);
  m.grupo(0).ovo(SEIVA, base([0, 0.1, 0]), [0.13, 0.1 + 0.05 * abre, 0.13]);
  for (let k = 0; k < 6; k++) {
    const gomo = virar(base(), (k / 6) * VOLTA);
    const fora = 0.2 + 0.05 * abre;
    m.grupo(0.03)
      .cone(CASCA, em(gomo, [0, 0, 0.16]), em(gomo, [0, 0.16, fora]), 0.085, 0.06)
      .cone(CASCA, em(gomo, [0, 0.16, fora]), em(gomo, [0, 0.3, 0.09 + 0.1 * abre]), 0.06, 0.008);
  }
  for (let k = 0; k < 3; k++) {
    const raiz = virar(base(), (k / 3) * VOLTA + 0.4);
    m.grupo(0.02).cone(BROTO, em(raiz, [0, 0.02, 0.2]), em(raiz, [0.06, 0.03, 0.42]), 0.035, 0.01);
  }
  return m;
}

export const AREA_DOS_ESPINHOS: Area = { largura: 240, altura: 190, ancoraX: 120, ancoraY: 122 };
export const QUADROS_DOS_ESPINHOS = 10;
const TAMANHO_DO_ESPINHO = [0.3, 0.85, 1.12, 1, 1, 1, 0.97, 0.75, 0.45, 0.18];

/** Três voltas de espinhos curvos que rasgam a terra de dentro para fora e murcham de fora para dentro. */
export function espinhos(i: number): Modelo {
  const m = new Modelo();
  for (const [volta, quantos] of [6, 11, 17].entries()) {
    const quadro = prender(i < 4 ? i - volta * 0.6 : i + volta * 0.5, 0, QUADROS_DOS_ESPINHOS - 1);
    const cheio = mis(TAMANHO_DO_ESPINHO[Math.floor(quadro)]!, TAMANHO_DO_ESPINHO[Math.ceil(quadro)]!, quadro % 1);
    if (i < volta * 0.5) continue;
    for (let k = 0; k < quantos; k++) {
      const sorte = (n: number) => acaso(k, n, volta + 71);
      const daqui = virar(base(), ((k + sorte(1) * 0.7) / quantos) * VOLTA);
      const longe = [0.3, 1.15, 2.05][volta]! * (0.85 + 0.3 * sorte(2));
      const altura = [1.75, 1.3, 0.85][volta]! * (0.65 + 0.6 * sorte(3)) * cheio;
      const grosso = [0.125, 0.1, 0.075][volta]! * (0.5 + 0.5 * cheio);
      const torto = (sorte(4) - 0.5) * 0.9;
      // Uma garra: sai para fora e se fecha para dentro
      const curva = [0.5, 0.42, 0.3][volta]! * cheio;
      const p = (u: number): V3 => em(daqui, [torto * u * u * cheio, altura * (u - 0.12 * u * u) * 1.13 - 0.05, longe + curva * Math.sin(u * Math.PI * 0.8) - 0.25 * u * u * cheio]);
      m.grupo(0.03);
      for (let j = 0; j < 4; j++) m.cone(SARCA, p(j * 0.18), p((j + 1) * 0.18), grosso * (1 - j * 0.16), grosso * (0.84 - j * 0.16));
      m.cone(PONTA, p(0.72), p(1), grosso * 0.4, 0.004);
      for (const [onde, lado] of [[0.3, 1], [0.5, -1]] as const) {
        const [x, y, z] = p(onde);
        const farpa = em({ ...daqui, o: [x, y, z] }, [lado * 0.15 * cheio, 0.1 * cheio, 0.02]);
        m.grupo(0).cone(PONTA, [x, y, z], farpa, grosso * 0.42, 0.004);
      }
      m.grupo(0).ovo(CASCA, mover(daqui, [0, 0, longe]), [grosso * 2, 0.06, grosso * 2]);
    }
  }
  return m;
}

// --- Sino --------------------------------------------------------------------------------------------

export const AREA_DO_SINO: Area = { largura: 130, altura: 200, ancoraX: 65, ancoraY: 122 };
export const ANIMACOES_DO_SINO = { chegar: 5, parado: 1, tocar: 8 } as const;
const PEDRA = material('#2a2534', '#4a4458 #6f6880 #9a94aa #ccc8d6', { grao: [0.1, 14, 18, 14] });
const OURO = material('#4d2f10', '#8a5a1c #c9983a #f4d06a #fff6cf', { metal: 0.9, luz: 0.05 });
const LUZ_DO_SINO = material('#c9983a', '#fff0b4 #ffffff', { leve: 1, luz: 0.4 });

/** Dois pilares de pedra, uma viga e um sino maior do que se espera. */
export function sino(animacao: keyof typeof ANIMACOES_DO_SINO, i: number): Modelo {
  const m = new Modelo();
  const sobe = animacao === 'chegar' ? [-1.9, -1.1, -0.35, 0.12, 0][i]! : 0;
  const balanco = animacao === 'tocar' ? Math.cos((i / ANIMACOES_DO_SINO.tocar) * VOLTA * 1.25) * 0.55 * (1 - i / 9) : 0;
  const pe = mover(base(), [0, sobe, 0]);
  const aoLado = virar(pe, -Math.PI / 4 + Math.PI / 2);
  for (const s of [-1, 1]) {
    m.grupo(0)
      .caixa(PEDRA, mover(aoLado, [s * 0.62, 0.1, 0]), [0.2, 0.16, 0.24], 0.04)
      .caixa(PEDRA, mover(aoLado, [s * 0.62, 0.85, 0]), [0.12, 0.72, 0.13], 0.03)
      .caixa(PEDRA, mover(aoLado, [s * 0.62, 1.6, 0]), [0.17, 0.08, 0.18], 0.03);
    m.grupo(0).caixa(LUZ_DO_SINO, mover(aoLado, [s * 0.62, 0.9, 0.13]), [0.03, 0.3, 0.02], 0.01);
  }
  m.grupo(0).cone(MADEIRA, em(aoLado, [-0.85, 1.76, 0]), em(aoLado, [0.85, 1.76, 0]), 0.1, 0.1);
  m.grupo(0).cone(LATAO, em(aoLado, [0, 1.92, 0]), em(aoLado, [0, 2.25, 0]), 0.06, 0.01);
  // O sino pende da viga e balança em volta dela
  const eixo = inclinar(mover(aoLado, [0, 1.72, 0]), balanco);
  m.grupo(0.05)
    .ovo(OURO, mover(eixo, [0, -0.3, 0]), [0.24, 0.24, 0.24])
    .cone(OURO, em(eixo, [0, -0.35, 0]), em(eixo, [0, -0.72, 0]), 0.235, 0.33)
    .cone(OURO, em(eixo, [0, -0.06, 0]), em(eixo, [0, -0.16, 0]), 0.05, 0.08);
  m.grupo(0);
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * VOLTA;
    m.ovo(k % 2 ? OURO : LATAO, mover(eixo, [Math.sin(a) * 0.35, -0.78, Math.cos(a) * 0.35]), [0.075, 0.06, 0.075]);
  }
  m.grupo(0).ovo(animacao === 'tocar' && i < 4 ? LUZ_DO_SINO : LATAO, mover(inclinar(eixo, -balanco * 0.7), [0, -0.95, 0]), [0.1, 0.11, 0.1]);
  return m;
}

// --- Gelo --------------------------------------------------------------------------------------------

export const AREA_DO_GELO: Area = { largura: 90, altura: 110, ancoraX: 45, ancoraY: 82 };
export const QUADROS_DO_GELO = 5;
const GELO = material('#16306b', '#3f86d6 #7fbdf2 #c2e6ff #ffffff', { metal: 0.9, leve: 0.5, luz: 0.06 });

/** Cristais que sobem em volta de quem congelou. Pelo meio, o inimigo continua à vista. */
export function gelo(i: number): Modelo {
  const m = new Modelo();
  const cresce = [0.35, 0.8, 1.1, 1, 1][i]!;
  for (let k = 0; k < 11; k++) {
    const sorte = (n: number) => acaso(k, n, 91);
    const volta = ((k + sorte(1) * 0.5) / 11) * VOLTA;
    const daqui = virar(base(), volta);
    const frente = Math.cos(volta - Math.PI / 4);
    // Os da frente são baixos; os de trás, altos
    const altura = mis(1.35, 0.5, (frente + 1) / 2) * (0.75 + 0.5 * sorte(2)) * cresce;
    const cristal: Base = tombar(inclinar(mover(daqui, [0, 0, 0.46]), 0.3 + 0.25 * sorte(3)), (sorte(4) - 0.5) * 0.5);
    const grosso = 0.1 + 0.05 * sorte(5);
    m.grupo(0)
      .caixa(GELO, virar(mover(cristal, [0, altura * 0.38, 0]), 0.6), [grosso, altura * 0.42, grosso], 0.01)
      .cone(GELO, em(cristal, [0, altura * 0.78, 0]), em(cristal, [0, altura * 1.08, 0]), grosso * 1.05, 0.006, 0.06);
  }
  return m;
}

// --- Lua ---------------------------------------------------------------------------------------------

export const AREA_DA_LUA: Area = { largura: 64, altura: 48, ancoraX: 32, ancoraY: 24 };
export const QUADROS_DA_LUA = 12;

/** Uma lua crescente deitada, que gira depressa. A âncora é o meio dela. */
export function desenharLua(i: number): Int32Array {
  const a = (i / QUADROS_DA_LUA) * VOLTA;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const raio = 22;
  return new Quadro(AREA_DA_LUA)
    .pintar((x, y0) => {
      const y = y0 * 1.55;
      const [u, v] = [x * c + y * s, y * c - x * s];
      if (Math.hypot(u, v) > raio || Math.hypot(u - 8.5, v) < 18.5) return undefined;
      const fundo = raio - Math.hypot(u, v);
      const ponta = Math.abs(v) / raio;
      return VEU[fundo < 1.6 ? 4 : fundo < 4.5 - ponta * 2 ? 3 : 2];
    })
    .contornar(VEU[0]!).cores;
}

// --- Poço e jorro ------------------------------------------------------------------------------------

const RAIO_DO_POCO = 4.6;
export const AREA_DO_POCO: Area = { largura: 360, altura: 184, ancoraX: 180, ancoraY: 92 };
export const QUADROS_DO_POCO = 12;

/** Água deitada que gira em espiral e afunda. Três braços, e a volta fecha em um terço de giro. */
export function desenharPoco(i: number): Int32Array {
  const fase = i / QUADROS_DO_POCO;
  const raio = RAIO_DO_POCO * ESCALA;
  return new Quadro(AREA_DO_POCO).pintar((x, y0) => {
    const y = y0 * 2;
    const longe = Math.hypot(x, y) / raio;
    const angulo = Math.atan2(y, x) / VOLTA;
    const onda = nuvem(Math.cos(angulo * VOLTA) * 3 + 9, Math.sin(angulo * VOLTA) * 3 + 9, 5);
    if (longe > 0.93 + onda * 0.1) return undefined;
    // Mais perto do meio, mais voltas
    const braco = (((angulo + fase / 3 + Math.log(longe + 0.08) * 0.42) * 3) % 1 + 1) % 1;
    const mancha = nuvem(x / 16 + 40, y / 16 + 40, 8) * 0.28;
    if (longe < 0.13) return MARE[0];
    if (longe > 0.88) return braco < 0.5 ? MARE[4] : MARE[2];
    const valor = braco + mancha - (1 - longe) * 0.12;
    if (valor < 0.14) return MARE[4];
    if (valor < 0.3) return MARE[3];
    if (valor < 0.58) return MARE[2];
    return valor < 0.92 || longe < 0.35 ? MARE[1] : MARE[2];
  }).cores;
}

export const AREA_DO_JORRO: Area = { largura: 260, altura: 270, ancoraX: 130, ancoraY: 205 };
export const QUADROS_DO_JORRO = 10;

/** A água estoura em coroa: jatos finos que sobem, se curvam para fora e caem em gotas. */
export function desenharJorro(i: number): Int32Array {
  const t = (i + 0.6) / QUADROS_DO_JORRO;
  const jatos: { a: number; longe: number; alto: number; grosso: number; fundo: number }[] = [];
  for (const [volta, quantos] of [5, 9, 15].entries()) {
    for (let k = 0; k < quantos; k++) {
      const sorte = (n: number) => acaso(k, n, volta + 15);
      const a = ((k + sorte(1) * 0.7) / quantos) * VOLTA;
      const longe = [14, 52, 92][volta]! * (0.8 + 0.4 * sorte(2));
      jatos.push({ a, longe, alto: [150, 104, 52][volta]! * (0.7 + 0.5 * sorte(3)), grosso: [9, 7.5, 5.5][volta]!, fundo: Math.cos(a) * longe * 0.5 });
    }
  }
  jatos.sort((p, q) => p.fundo - q.fundo);
  // Cada jato é o rastro de uma parábola: a cabeça já foi, a cauda ainda vem
  const cabeca = Math.min(1, t * 1.5);
  const cauda = prender(t * 1.55 - 0.55, 0, 1);
  const gotas: { x: number; y: number; raio: number }[] = [];
  for (const { a, longe, alto, grosso } of jatos) {
    for (let k = 0; k <= 26; k++) {
      const u = mis(cauda, cabeca, k / 26);
      const nele = k / 26;
      // Grosso no pé, fino na ponta; no fim do voo ele se parte em gotas
      const raio = grosso * (0.2 + 0.8 * (1 - nele) ** 0.7) * (1 - t * 0.5);
      if (t > 0.5 && (k * 7 + Math.floor(a * 9)) % 5 < (t - 0.5) * 9) continue;
      gotas.push({ x: Math.sin(a) * longe * (0.16 + 0.84 * u), y: Math.cos(a) * longe * 0.5 * (0.16 + 0.84 * u) - alto * 4 * u * (1 - u * 0.98) * 0.98, raio });
    }
  }
  // O anel de espuma que corre no chão
  const anel = 30 + 92 * (1 - (1 - t) ** 2);
  return new Quadro(AREA_DO_JORRO)
    .pintar((x, y) => {
      const longe = Math.hypot(x, y * 2) + nuvem(x / 9 + 50, y / 5 + 50, 31) * 16;
      const espuma = Math.abs(longe - anel);
      return espuma < 8 * (1 - t) ? MARE[espuma < 3 * (1 - t) ? 4 : 3] : undefined;
    })
    .pintar((x, y) => {
      let luz: number | undefined;
      for (const g of gotas) {
        const [dx, dy] = [(x - g.x) / g.raio, (y - g.y) / g.raio];
        const d = dx * dx + dy * dy;
        if (d < 1) luz = 0.5 * Math.sqrt(1 - d) - 0.5 * dx - 0.15 * dy + (g.raio > 4 ? 0 : 0.18);
      }
      if (luz === undefined) return undefined;
      const valor = luz * 0.8 + nuvem(x / 5, y / 30 + t * 6, 23) * 0.45;
      return MARE[valor > 0.72 ? 4 : valor > 0.44 ? 3 : valor > 0.16 ? 2 : 1];
    })
    .contornar(MARE[0]!).cores;
}

// --- Bafo do forno -----------------------------------------------------------------------------------

export const AREA_DO_BAFO: Area = { largura: 100, altura: 100, ancoraX: 50, ancoraY: 50 };
export const QUADROS_DO_BAFO = 9;
const FUMACA = ['#3a2a36', '#5c4650', '#836a68'].map(hex);

/** Um rolo de fogo que incha, escurece e se rasga. Três jeitos, para o bafo não repetir. */
export function desenharBafo(jeito: number, i: number): Int32Array {
  const t = i / QUADROS_DO_BAFO;
  const raio = 7 + 23 * t ** 0.7;
  const bolas = Array.from({ length: 7 }, (_, k) => {
    const a = (k / 6) * VOLTA + jeito + t * 1.4;
    const longe = k === 6 ? 0 : raio * 0.5;
    return { x: Math.cos(a) * longe, y: Math.sin(a) * longe * 0.9, raio: raio * (0.5 + 0.2 * acaso(k, jeito, 44)) };
  });
  const roido = prender((t - 0.45) / 0.55, 0, 1);
  return new Quadro(AREA_DO_BAFO).pintar((x, y) => {
    let luz: number | undefined;
    for (const b of bolas) {
      const [dx, dy] = [(x - b.x) / b.raio, (y - b.y) / b.raio];
      const d = dx * dx + dy * dy;
      if (d < 1) luz = Math.max(luz ?? -9, 0.8 * Math.sqrt(1 - d) - 0.3 * dx - 0.3 * dy);
    }
    if (luz === undefined) return undefined;
    const mancha = nuvem(x / 8 + jeito * 30, y / 8 + t * 3, 61);
    if (mancha < roido * 0.8) return undefined;
    const quente = 1.05 + luz * 0.45 + (mancha - 0.5) * 0.8 - t * 1.75;
    if (quente > 1) return BRASA[4];
    if (quente > 0.68) return BRASA[3];
    if (quente > 0.34) return BRASA[2];
    if (quente > 0.06) return BRASA[1];
    return FUMACA[luz > 0.5 ? 2 : luz > 0.1 ? 1 : 0];
  }).cores;
}

// --- Brilho da lança ---------------------------------------------------------------------------------

export const AREA_DO_CLARAO: Area = { largura: 80, altura: 80, ancoraX: 40, ancoraY: 40 };
export const QUADROS_DO_CLARAO = 6;

/** Uma estrela de muitas pontas, para a lança que carrega e para onde ela bate. */
export function desenharClarao(i: number): Int32Array {
  const t = i / QUADROS_DO_CLARAO;
  const raio = [14, 30, 38, 34, 26, 16][i]!;
  return new Quadro(AREA_DO_CLARAO).pintar((x, y) => {
    const a = Math.atan2(y, x);
    const longe = Math.hypot(x, y);
    const ponta = (1 - Math.abs(Math.sin(a * 2))) ** 3.2 * (Math.abs(Math.cos(a * 2)) > 0.7 ? 1 : 0.6);
    const ate = raio * (0.22 + 0.78 * Math.min(1, ponta));
    if (longe > ate || longe < raio * (t - 0.35) * 0.9) return undefined;
    return ALVOR[longe < ate * 0.45 ? 4 : longe < ate * 0.75 ? 3 : 2];
  }).cores;
}

/** Os modelos já desenhados. */
export const doModelo = (modelo: Modelo, giro: number, area: Area): Int32Array => desenhar(modelo, giro, area).cores;

/** O que sai da terra: a parte que ainda está embaixo dela não aparece. */
export function daTerra(modelo: Modelo, area: Area): Int32Array {
  const { cores, perto } = desenhar(modelo, 0, area);
  const { largura } = area;
  const fora = (i: number) => perto[i]! > -Infinity && pontoDoPixel(i % largura, Math.floor(i / largura), perto[i]!, area)[1] < -0.03;
  const dentro = (i: number) => (perto[i] ?? -Infinity) > -Infinity && !fora(i);
  return cores.map((cor, i) => (cor < 0 || fora(i) || (perto[i] === -Infinity && ![i - 1, i + 1, i - largura, i + largura].some(dentro)) ? -1 : cor));
}
