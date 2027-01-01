import { material } from '../material.ts';
import { Modelo } from '../modelo.ts';
import { base, dobrar, em, inclinar, mis, misV, mover, rumo, som, sub, tombar, uni, vez, type Base, type V3 } from '../vetores.ts';
import { ALMA, COR_DO_VAZIO, fiapo, gota, LAGRIMA, MORTALHA, VOLTA } from './almas.ts';

/** Choro distante: alma alta e curvada, com o rosto nas maos. */
export const ANIMACOES_DO_CHORO = {
  flutuar: 6,
  /** Tira as maos do rosto e a lagrima cresce entre elas. */
  preparar: 3,
  /** A lagrima ja saiu: quem a desenha e o projetil. */
  soltar: 2,
  caido: 3,
} as const;
export type AnimacaoDoChoro = keyof typeof ANIMACOES_DO_CHORO;

const CABELO = material('#17142a', '#26223f #3d385e #5d5882 #8884ad');

interface Pose {
  altura: number;
  /** Quanto as costas se curvam para a frente. */
  curva: number;
  tombo: number;
  queixo: number;
  /** Mao esquerda em relacao ao rosto; a direita e o espelho. */
  mao: V3;
  /** 1 com as palmas no rosto, 0 com os dedos soltos. */
  cobre: number;
  boca: number;
  /** Raio da lagrima que cresce diante do rosto. */
  lagrima: number;
  /** Gotas que caem entre os dedos: momento da queda, em voltas; negativo nao tem. */
  pinga: number;
  arrasto: number;
  /** Quanto o cabelo vai para tras em vez de cair diante do rosto. */
  sopro: number;
  onda: number;
}

function poseDo(animacao: AnimacaoDoChoro, i: number): Pose {
  const f = i / ANIMACOES_DO_CHORO[animacao];
  const s = Math.sin(VOLTA * f);
  const c = Math.cos(VOLTA * f);
  const calma: Pose = {
    altura: 1.02,
    curva: 0.8,
    tombo: 0,
    queixo: -0.3,
    mao: [0.062, 0.0, 0.185],
    cobre: 1,
    boca: 0,
    lagrima: 0,
    pinga: f,
    arrasto: 0.35,
    sopro: 0,
    onda: f,
  };
  switch (animacao) {
    case 'flutuar': {
      // Solucos: os ombros sobem duas vezes por volta
      const soluco = 0.05 * Math.max(0, Math.sin(VOLTA * 2 * f));
      return { ...calma, altura: 1.02 + 0.045 * s, curva: 0.8 - soluco, tombo: 0.05 * c, queixo: -0.3 + 2 * soluco };
    }
    case 'preparar':
      return {
        ...calma,
        altura: 1.04 + 0.03 * i,
        curva: [0.6, 0.4, 0.28][i]!,
        queixo: [-0.3, -0.35, -0.38][i]!,
        mao: [[0.17, -0.12, 0.27], [0.3, -0.2, 0.36], [0.36, -0.2, 0.34]][i] as unknown as V3,
        cobre: [0.6, 0.15, 0][i]!,
        boca: [0.4, 0.8, 1][i]!,
        lagrima: [0.07, 0.14, 0.215][i]!,
        pinga: -1,
        sopro: [0.2, 0.45, 0.6][i]!,
        onda: 0.2 * i,
      };
    case 'soltar':
      return {
        ...calma,
        altura: 0.98,
        curva: [0.72, 0.66][i]!,
        queixo: [-0.62, -0.4][i]!,
        mao: [[0.2, -0.1, 0.56], [0.26, -0.26, 0.42]][i] as unknown as V3,
        cobre: 0,
        boca: 1,
        pinga: -1,
        arrasto: 0.8,
        sopro: [1, 0.6][i]!,
        onda: 0.3 * i,
      };
    case 'caido':
      return {
        ...calma,
        altura: 1.04 - 0.12 * i,
        curva: [0.1, 0.6, 1.0][i]!,
        tombo: 0.12 * i,
        queixo: [-0.7, 0, 0.3][i]!,
        mao: [[0.3, 0.1, 0.2], [0.24, -0.25, 0.25], [0.2, -0.4, 0.2]][i] as unknown as V3,
        cobre: 0,
        boca: 1,
        pinga: -1,
        arrasto: -0.2,
        sopro: [0.9, 0.5, 0.2][i]!,
        onda: 0.25 * i,
      };
  }
}

export function choro(animacao: AnimacaoDoChoro, quadro: number): Modelo {
  const p = poseDo(animacao, quadro);
  const m = new Modelo();
  // Costas em gancho: a cintura quase reta, os ombros ja caidos para a frente
  const cintura = tombar(inclinar(base([0, p.altura, -0.12]), p.curva * 0.35), p.tombo);
  const peito = inclinar(mover(cintura, [0, 0.26, 0.02]), p.curva * 0.65);
  const cabeca = inclinar(mover(peito, [0, 0.27, 0.08]), p.queixo - p.curva * 0.35);
  corpo(m, cintura, peito, cabeca, p);
  rosto(m, cabeca, p);
  for (const s of [1, -1] as const) braco(m, peito, cabeca, s, p);
  if (p.pinga >= 0) pingos(m, cabeca, p.pinga);
  if (p.lagrima) gota(m, em({ ...base(), o: cabeca.o }, [0, -0.24 - p.lagrima * 0.4, 0.42]), p.lagrima);
  return m;
}

/** A mortalha desce em tiras compridas e nao chega ao chao. */
function corpo(m: Modelo, cintura: Base, peito: Base, cabeca: Base, p: Pose): void {
  m.grupo(0.08)
    .cone(MORTALHA, em(peito, [0.15, 0.13, -0.02]), em(peito, [-0.15, 0.13, -0.02]), 0.085, 0.085)
    .ovo(MORTALHA, mover(peito, [0, 0.03, -0.03]), [0.17, 0.2, 0.14])
    .cone(MORTALHA, em(peito, [0, -0.02, 0]), em(cintura, [0, -0.12, 0]), 0.14, 0.115);
  m.grupo(0).cone(ALMA, em(peito, [0, 0.16, 0.03]), cabeca.o, 0.055, 0.05);
  // Vertebras que aparecem no pano
  for (let k = 0; k < 4; k++) m.grupo(0.02).ovo(MORTALHA, mover(peito, [0, 0.16 - k * 0.09, -0.155 - 0.012 * Math.sin(k)]), [0.028, 0.026, 0.03], 0.18);
  const tiras = 8;
  for (let k = 0; k < tiras; k++) {
    const a = (VOLTA * k) / tiras + 0.2;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const comprimento = 0.6 + 0.2 * ((k * 5) % 3) * 0.5 + (z < 0 ? 0.14 : 0);
    m.grupo(0.035);
    fiapo(m, MORTALHA, em(cintura, [x * 0.075, -0.1, z * 0.065]), {
      direcao: [x * 0.24, -1, z * 0.2 - p.arrasto * 0.75],
      comprimento,
      grosso: 0.085,
      onda: p.onda + k * 0.13,
      balanco: 0.4,
      partes: 5,
      luz: k % 2 ? -0.08 : 0.03,
    });
  }
}

function rosto(m: Modelo, cabeca: Base, p: Pose): void {
  const h = (x: number, y: number, z: number) => em(cabeca, [x, y, z]);
  m.grupo(0.04)
    .ovo(ALMA, mover(cabeca, [0, 0.01, 0.01]), [0.125, 0.15, 0.13])
    .cone(ALMA, h(0, -0.05, 0.05), h(0, -0.15 - 0.045 * p.boca, 0.07), 0.095, 0.05);
  // Cabelo comprido e pesado, que cai como cortina dos dois lados
  m.grupo(0.03).ovo(CABELO, mover(cabeca, [0, 0.055, -0.035]), [0.152, 0.15, 0.142]);
  const mechas = [
    [0.125, 0.07, 0.05, 0.62, 0], [-0.125, 0.07, 0.05, 0.66, 0.5], [0.14, 0.03, -0.03, 0.74, 0.2], [-0.14, 0.03, -0.03, 0.7, 0.7],
    [0.08, 0.04, -0.12, 0.6, 0.35], [-0.08, 0.04, -0.12, 0.64, 0.85], [0, 0.06, -0.14, 0.7, 0.1],
  ] as const;
  for (const [x, y, z, comprimento, fase] of mechas) {
    const cai: V3 = [x * 1.6, -1, z < 0 ? -0.3 : 0.02];
    const voa: V3 = [x * 2.5, 0.12, -1];
    fiapo(m, CABELO, h(x, y, z), { direcao: misV(cai, voa, p.sopro), comprimento, grosso: 0.056, onda: p.onda + fase, balanco: 0.3, partes: 5, sobe: 0.25 * p.sopro });
  }
  if (p.cobre > 0.8) return void dedosNoRosto(m, cabeca);
  m.carimbo({
    p: h(0, -0.045, 0.14),
    normal: rumo(cabeca, [0, 0, 1]),
    folga: 0.12,
    minimo: 0.1,
    cores: { K: COR_DO_VAZIO, L: LAGRIMA.tons[2]!, G: LAGRIMA.tons[0]! },
    desenho: (frente, lado) => {
      if (frente < 0.6) {
        const perfil = ['KKK', '.KL', '..L', 'KKL', 'KK.'];
        return lado > 0 ? perfil : perfil.map((l) => [...l].reverse().join(''));
      }
      return p.boca > 0.6 ? ['.KK.KK.', 'KK...KK', '.L...L.', '.LKKKL.', '.GKKKG.', '..KKK..'] : ['.KK.KK.', 'KK...KK', '.L...L.', '.L.K.L.', '.GKKKG.'];
    },
  });
}

/** De perto da tela so cabem riscos: quatro dedos de cada mao, juntos no meio do rosto. */
function dedosNoRosto(m: Modelo, cabeca: Base): void {
  m.carimbo({
    p: em(cabeca, [0, 0.0, 0.26]),
    normal: rumo(cabeca, [0, 0, 1]),
    folga: 0.09,
    minimo: 0.35,
    cores: { W: ALMA.tons[3]!, M: ALMA.tons[1]!, K: COR_DO_VAZIO, l: ALMA.linha },
    desenho: (frente) => (frente < 0.7 ? ['WMWMW', 'WMWMW', 'WMWlW', 'WWWlW'] : ['.W.W.W.W.', 'WMWMKMWMW', 'WMWMlMWMW', 'WMWMlMWMW', 'WWWWlWWWW', '.WWWlWWW.']),
  });
}

/** Mangas largas e dedos compridos demais, por cima dos olhos. */
function braco(m: Modelo, peito: Base, cabeca: Base, s: 1 | -1, p: Pose): void {
  const ombro = em(peito, [s * 0.17, 0.12, 0]);
  const reta: Base = { ...base(), o: cabeca.o };
  const [x, y, z] = p.mao;
  // Cobrindo o rosto, a mao segue a cabeca; solta, ela segue o mundo
  const alvo = misV(em(reta, [s * x, y, z]), em(cabeca, [s * x, y - 0.06, z]), p.cobre);
  const { meio, fim } = dobrar(ombro, alvo, 0.36, 0.38, rumo(peito, [s * 0.75, -0.5, 0.35]));
  m.grupo(0.05).cone(MORTALHA, ombro, meio, 0.082, 0.074).cone(MORTALHA, meio, misV(meio, fim, 0.62), 0.074, 0.088);
  m.grupo(0.03);
  for (const [t, comprimento] of [[0.05, 0.26], [0.32, 0.36], [0.58, 0.3]] as const) {
    fiapo(m, MORTALHA, misV(meio, fim, t), { direcao: [0, -1, -0.5 * p.arrasto], comprimento, grosso: 0.068, onda: p.onda + t + s * 0.15, partes: 4, balanco: 0.3, luz: -0.04 });
  }
  m.grupo(0.02).cone(ALMA, misV(meio, fim, 0.5), fim, 0.036, 0.034);
  const cima = p.cobre > 0.5 ? rumo(cabeca, [0, 1, 0]) : uni(som(sub(fim, meio), [0, 0.12, 0]));
  const lado = p.cobre > 0.5 ? rumo(cabeca, [1, 0, 0]) : rumo(peito, [1, 0, 0]);
  m.grupo(0.012).ovo(ALMA, base(som(fim, vez(cima, 0.02))), [0.054, 0.054, 0.045], 0.12);
  for (const k of [-1.5, -0.5, 0.5, 1.5]) {
    const abre = mis(0.05, 0.03, p.cobre);
    const no = som(som(fim, vez(cima, 0.085)), vez(lado, k * abre));
    const ponta = som(som(no, vez(cima, 0.1)), vez(lado, k * abre * 0.35));
    m.cone(ALMA, fim, no, 0.026, 0.02, 0.14).cone(ALMA, no, ponta, 0.02, 0.01, 0.2);
  }
}

/** Gotas grandes que passam entre os dedos e caem ate o chao. */
function pingos(m: Modelo, cabeca: Base, momento: number): void {
  for (const [x, fase] of [[0.06, 0], [-0.07, 0.5]] as const) {
    const t = (momento + fase) % 1;
    const comeco = em(cabeca, [x, -0.2, 0.2]);
    gota(m, [comeco[0], mis(comeco[1], 0.12, t * t), comeco[2] + 0.1], t < 0.15 ? 0.045 : 0.062);
  }
}
