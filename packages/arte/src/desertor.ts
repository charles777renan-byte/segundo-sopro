import { arcoLongo } from './heroi/armas.ts';
import { COM_ARCO, trotar } from './heroi/comArco.ts';
import { calca, LADOS } from './heroi/corpo.ts';
import { CORPO, montar, type Esqueleto } from './heroi/esqueleto.ts';
import { COURO, LATAO, PELE } from './heroi/materiais.ts';
import { aba } from './heroi/panos.ts';
import { pose, type Movimentos, type Pose } from './heroi/poses.ts';
import { hex, material, trocasDe } from './material.ts';
import { Modelo } from './modelo.ts';
import { em, inclinar, misV, mover, rumo, som, sub, uni, vez, virar, type V3 } from './vetores.ts';

/** Desertor arqueiro: farda velha, chapéu de ferro amassado e um pano no rosto. */
export const FARDAS = [
  material('#26121a', '#3d1f2a #63343d #8a5150 #b27c68'),
  material('#1c1c14', '#2f2e1e #4e4c2e #726d42 #9c9560'),
  material('#1a1920', '#2b2a36 #484653 #6b6872 #969296'),
];
const FARDA = FARDAS[0]!;
export const TROCAS_DE_FARDA = trocasDe(FARDA, FARDAS.slice(1));
const FERRO = material('#1a1c24', '#2f333f #4f5562 #7b838c #b3bab8', { metal: 0.35 });
const PANO = material('#2a2119', '#4d3d2c #7a6446 #a58d64');
const PENA = material('#1b1a20', '#34323c #57545f #85818a');
const CORES_DO_ROSTO = { E: hex('#23122b'), W: hex('#f0e8d8'), P: hex('#5a3a22') };

const CAINDO: readonly Pose[] = [
  pose({
    quadril: [0, -0.1, -0.1],
    inclinacao: -0.4,
    queixo: 0.4,
    peE: [0.14, 0.2, 0.36, -0.4],
    peD: [-0.14, 0.05, 0.1, -0.2],
    maoE: [0.42, 0.1, 0.3],
    maoD: [-0.42, 0.14, 0.2],
    cambalhota: -0.45,
    movimento: Math.PI,
    vento: 0.7,
  }),
  pose({
    quadril: [0, -0.16, 0],
    inclinacao: 0.1,
    queixo: 0.2,
    peE: [0.18, 0.24, 0.3, -0.3],
    peD: [-0.14, 0.1, 0.16, -0.2],
    maoE: [0.46, 0.14, 0.05],
    maoD: [-0.4, 0.22, 0.05],
    cambalhota: -1.2,
    movimento: Math.PI,
    vento: 0.4,
  }),
  pose({
    quadril: [0, -0.04, 0],
    inclinacao: -0.05,
    queixo: 0.1,
    peE: [0.24, 0.04, 0.1, -0.2],
    peD: [-0.13, 0.12, 0.16, -0.2],
    maoE: [0.5, 0.06, -0.05],
    maoD: [-0.44, 0.24, -0.05],
    arma: [0.3, 0.95, 0],
    frente: [0.95, -0.3, 0],
    cambalhota: -1.55,
    vento: 0,
  }),
];

const doArco = (nome: keyof typeof COM_ARCO, quais: readonly number[]) => ({
  quadros: quais.length,
  pose: (i: number) => COM_ARCO[nome].pose(quais[i]!),
});

export const DESERTOR = {
  parado: doArco('parado', [0, 2, 4, 6]),
  correr: { quadros: 12, pose: (i) => trotar(i / 12) },
  /** Encaixa e puxa. No último, a mira já travou. */
  mirar: doArco('tiro', [0, 1]),
  soltar: doArco('tiro', [2, 3, 4]),
  ferido: {
    quadros: 1,
    pose: () =>
      pose({
        quadril: [0, -0.14, -0.12],
        inclinacao: -0.3,
        tombo: 0.1,
        giroDoPeito: 0.35,
        queixo: 0.35,
        peE: [0.14, 0.04, 0.3, -0.35],
        peD: [-0.18, 0, -0.26, 0.1],
        maoE: [0.4, -0.05, 0.3],
        maoD: [-0.36, 0.02, 0.26],
        arma: [0.4, 0.8, 0.4],
        movimento: Math.PI,
        vento: 0.8,
      }),
  },
  caido: { quadros: CAINDO.length, pose: (i) => CAINDO[i]! },
} satisfies Movimentos;

export function desertor(daVez: Pose): Modelo {
  const m = new Modelo();
  const c = montar(daVez);
  calca(m, c);
  botas(m, c);
  farda(m, c, daVez);
  rosto(m, c);
  chapeuDeFerro(m, c);
  arcoLongo(m, c, daVez, PENA);
  return m;
}

function botas(m: Modelo, c: Esqueleto): void {
  for (const [L] of LADOS) {
    const [joelho, tornozelo, pe] = [c[`joe${L}`], c[`tor${L}`], c[`pe${L}`]];
    m.grupo(0.05)
      .cone(COURO, misV(joelho, tornozelo, 0.45), tornozelo, 0.074, 0.056)
      .cone(COURO, em(pe, [0, -0.02, -0.02]), em(pe, [0, -0.045, 0.13]), 0.056, 0.044);
    // Faixas de pano enroladas na canela
    m.grupo(0).cone(PANO, misV(joelho, tornozelo, 0.22), misV(joelho, tornozelo, 0.48), 0.07, 0.072);
  }
}

function farda(m: Modelo, c: Esqueleto, daVez: Pose): void {
  const { quadril, lombar, peito } = c;
  m.grupo(0.09)
    .ovo(FARDA, mover(quadril, [0, 0.02, 0]), [0.145, 0.12, 0.115])
    .ovo(FARDA, mover(peito, [0, 0.05, 0.005]), [0.18, 0.185, 0.125]);
  // Saiote rasgado, com um lado mais curto
  for (const [s, comprimento] of [[-1, 0.2], [1, 0.32]] as const) {
    const deTras = virar(mover(quadril, [s * 0.075, 0.0, -0.085]), s * 0.3);
    m.grupo(0.03);
    aba(m, FARDA, deTras, [0.17, 0.12], comprimento, 3, daVez, { fase: s * 0.1, abre: s * 0.15 });
    m.grupo(0.03);
    const daFrente = mover(quadril, [s * 0.085, 0.0, 0.065]);
    aba(m, FARDA, daFrente, [0.14, 0.1], 0.36 - comprimento * 0.5, 3, daVez, { fase: s * 0.1, abre: s * 0.2, solta: 0.4 });
  }
  // Colete de couro com placas, cinto e correia
  m.grupo(0.03).caixa(COURO, mover(peito, [0, 0.02, 0.085]), [0.115, 0.13, 0.045], 0.04);
  m.grupo(0)
    .ovo(COURO, mover(lombar, [0, 0.05, 0]), [0.156, 0.034, 0.126])
    .caixa(LATAO, mover(lombar, [0, 0.05, 0.126]), [0.026, 0.026, 0.012], 0.01);
  m.grupo(0).cone(PANO, em(peito, [-0.14, 0.17, 0.09]), em(lombar, [0.12, 0.08, 0.1]), 0.02, 0.02);

  for (const [L, s] of LADOS) {
    const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
    const no = (t: number) => misV(cotovelo, mao, t);
    m.grupo(0.05).cone(FARDA, ombro, cotovelo, 0.076, 0.06).cone(FARDA, cotovelo, no(0.45), 0.06, 0.06);
    m.grupo(0).cone(PANO, no(0.45), no(0.82), 0.052, 0.046);
    m.grupo(0).ovo(PELE, { ...peito, o: mao }, [0.047, 0.052, 0.047]);
    // Só sobrou uma das ombreiras
    if (s > 0) m.grupo(0).ovo(FERRO, { ...peito, o: som(ombro, rumo(peito, [0.02, 0.03, 0])) }, [0.092, 0.06, 0.098]);
  }
  aljava(m, c);
}

function aljava(m: Modelo, { peito, lombar }: Esqueleto): void {
  const [boca, fundo] = [em(peito, [-0.12, 0.17, -0.18]), em(lombar, [0.08, 0.02, -0.18])];
  const paraCima = sub(boca, fundo);
  m.grupo(0.02).cone(COURO, fundo, boca, 0.048, 0.062);
  for (const [x, z] of [[-0.028, 0.02], [0.026, 0], [0, -0.03]] as const) {
    const pe = som(boca, rumo(peito, [x, 0, z]));
    m.grupo(0).cone(PENA, som(pe, vez(paraCima, 0.12)), som(pe, vez(paraCima, 0.46)), 0.02, 0.03);
  }
}

function rosto(m: Modelo, { peito, pescoco, cabeca: c }: Esqueleto): void {
  const r = CORPO.cabeca;
  const h = (x: number, y: number, z: number): V3 => em(c, [x * r, y * r, z * r]);
  m.grupo(0).cone(PELE, em(peito, [0, 0.2, 0]), pescoco, 0.055, 0.055);
  m.grupo(0.05)
    .ovo(PELE, mover(c, [0, r * 0.08, 0]), [r * 0.86, r * 0.92, r * 0.9])
    .cone(PELE, h(0, -0.28, 0.22), h(0, -0.7, 0.44), r * 0.6, r * 0.24);
  // Pano que cobre do nariz ao pescoço, com o nó atrás
  m.grupo(0.05)
    .ovo(PANO, mover(c, [0, -r * 0.54, r * 0.14]), [r * 0.92, r * 0.42, r * 0.88])
    .ovo(PANO, inclinar(mover(peito, [0, 0.215, 0.02]), 0.15), [0.13, 0.055, 0.12]);
  m.grupo(0).cone(PANO, h(0.1, -0.45, -0.75), h(0.45, -1.1, -1.15), r * 0.2, r * 0.08);
  for (const s of [-1, 1]) {
    m.carimbo({
      p: h(s * 0.4, -0.08, 0.84),
      normal: uni(rumo(c, [s * 0.55, -0.05, 1])),
      folga: 0.12,
      minimo: 0.15,
      cores: CORES_DO_ROSTO,
      desenho: (frente, lado) => (frente <= 0.6 ? ['EE', 'PE'] : lado * s > 0 ? ['PPE', 'WPE'] : ['EPP', 'EPW']),
    });
  }
}

/** Aba larga de ferro: visto de cima, não se confunde com o capuz do Caçador. */
function chapeuDeFerro(m: Modelo, { cabeca: c }: Esqueleto): void {
  const r = CORPO.cabeca;
  const aro = inclinar(mover(c, [0, r * 0.62, -r * 0.08]), -0.2);
  m.grupo(0.015).ovo(FERRO, aro, [r * 1.42, r * 0.12, r * 1.36]);
  m.grupo(0.04).ovo(FERRO, mover(aro, [0, r * 0.14, 0]), [r * 1.0, r * 0.66, r * 1.0]);
  m.grupo(0).ovo(COURO, mover(aro, [0, r * 0.17, 0]), [r * 1.05, r * 0.1, r * 1.05]);
}
