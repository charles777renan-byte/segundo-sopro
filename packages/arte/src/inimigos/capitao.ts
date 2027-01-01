import { LADOS } from '../heroi/corpo.ts';
import type { Esqueleto } from '../heroi/esqueleto.ts';
import { aba } from '../heroi/panos.ts';
import type { Pose } from '../heroi/poses.ts';
import { hex, material } from '../material.ts';
import { Modelo } from '../modelo.ts';
import { apontar, em, inclinar, misV, mover, rumo, som, sub, tombar, uni, vez, virar, type Base, type V3 } from '../vetores.ts';
import { CAPITAO } from './capitao.poses.ts';
import { montarCom, type Medidas } from './ossos.ts';

/** Capitão sem bandeira: casacão rasgado, uma ombreira amassada, sabre pesado e o mastro partido nas costas. */
const CORPO: Medidas = {
  escala: 1.22,
  quadril: 1.0,
  coxa: 0.5,
  canela: 0.48,
  tronco: 0.58,
  pescoco: 0.05,
  cabeca: 0.205,
  corcunda: 0.05,
  anca: 0.125,
  ombro: 0.29,
  braco: 0.36,
  antebraco: 0.34,
  tornozelo: 0.095,
  queixo: 0.2,
};

const CASACAO = material('#200d18', '#3a1626 #612436 #8c3c48 #b96a62');
const FORRO = material('#2c2016', '#4a3826 #76603f #a8906a');
const DEBRUM = material('#4a2c12', '#7d5220 #b98632 #e6bf5e #fff0b4', { metal: 0.25 });
const CAMISA = material('#4a4038', '#857869 #b9ab95 #e0d6c0 #faf4e4');
const CALCA = material('#16141f', '#25222f #3c3847 #5a5566');
const BOTA = material('#170f10', '#2a1c1b #48322c #6e5042 #9b7860');
const PELE = material('#5e2c2c', '#95523f #c98560 #eab58a #fbdcb8', { leve: 0.6, luz: 0.08 });
const BARBA = material('#2e2a30', '#4c474e #78727a #a8a3a8 #d6d2d2');
const FERRO = material('#1b1d27', '#333845 #57606f #8a94a0 #c8d0d2 #f4f6f2', { metal: 0.45 });
const MADEIRA = material('#26150e', '#45291a #70472b #a07147 #cba070');
const LASCA = material('#6e4a2a', '#b98c58 #e6c48c #fbe8be');
const CHIFRE = material('#3f2b1e', '#6f4f36 #a98761 #dcc196 #fbf0d2');
const CORES_DO_ROSTO = { E: hex('#1c1018'), W: hex('#fff6e0'), B: hex('#4c474e'), C: hex('#a04a44') };

export function capitao(animacao: keyof typeof CAPITAO, quadro: number): Modelo {
  const daVez = CAPITAO[animacao].pose(quadro);
  const m = new Modelo();
  const c = montarCom(CORPO, daVez);
  pernas(m, c);
  casacao(m, c, daVez);
  bracos(m, c);
  cabeca(m, c, daVez);
  mastro(m, c.peito);
  sabre(m, c.arma);
  if (animacao === 'trompa') trompaNaBoca(m, c);
  else trompa(m, mover(c.quadril, [0.2, -0.02, 0.12]), rumo(c.quadril, [0.35, -0.75, -0.6]), rumo(c.quadril, [0, 0.3, -1]));
  return m;
}

function pernas(m: Modelo, c: Esqueleto): void {
  for (const [L] of LADOS) {
    const [coxa, joelho, tornozelo, pe] = [c[`qua${L}`], c[`joe${L}`], c[`tor${L}`], c[`pe${L}`]];
    m.grupo(0.05).cone(CALCA, coxa, joelho, 0.125, 0.09);
    // Bota alta, com o cano virado
    m.grupo(0.05)
      .cone(BOTA, misV(joelho, tornozelo, 0.1), tornozelo, 0.1, 0.072)
      .cone(BOTA, em(pe, [0, -0.02, -0.03]), em(pe, [0, -0.045, 0.17]), 0.072, 0.056);
    m.grupo(0).cone(BOTA, misV(joelho, tornozelo, 0.02), misV(joelho, tornozelo, 0.2), 0.125, 0.112, 0.12);
  }
}

function casacao(m: Modelo, c: Esqueleto, daVez: Pose): void {
  const { quadril, lombar, peito } = c;
  m.grupo(0.1)
    .ovo(CASACAO, mover(quadril, [0, 0.03, 0]), [0.2, 0.16, 0.16])
    .ovo(CASACAO, mover(peito, [0, 0.07, 0]), [0.27, 0.27, 0.19])
    .cone(CASACAO, c.ombE, c.ombD, 0.12, 0.12);
  // Camisa aberta no peito, entre as lapelas
  m.grupo(0.02).ovo(CAMISA, mover(peito, [0, 0.08, 0.125]), [0.085, 0.2, 0.085]);
  for (const s of [-1, 1]) {
    m.grupo(0.01).cone(FORRO, em(peito, [s * 0.14, 0.27, 0.12]), em(lombar, [s * 0.05, 0.14, 0.185]), 0.055, 0.03);
    for (const y of [0.1, -0.03]) m.grupo(0).ovo(DEBRUM, mover(peito, [s * 0.155, y, 0.168]), [0.024, 0.024, 0.016]);
  }
  // Gola alta, mais alta atrás
  for (let k = -3; k <= 3; k++) {
    const volta = virar(mover(peito, [0, 0.3, 0.0]), Math.PI + k * 0.52);
    const alto = 0.15 - 0.018 * Math.abs(k);
    m.grupo(0.03).cone(CASACAO, em(volta, [0, -0.02, 0.15]), em(volta, [0, alto, 0.2]), 0.05, 0.032, 0.05);
  }
  m.grupo(0)
    .ovo(BOTA, mover(lombar, [0, 0.06, 0]), [0.222, 0.05, 0.182])
    .caixa(DEBRUM, mover(lombar, [0, 0.06, 0.18]), [0.046, 0.042, 0.016], 0.012);
  // Correia do mastro, cruzada no peito
  m.grupo(0).cone(BOTA, em(peito, [0.2, 0.26, 0.13]), em(lombar, [-0.17, 0.1, 0.13]), 0.028, 0.028, 0.1);

  // Abas até a canela, rasgadas em comprimentos diferentes, abertas na frente
  const tiras = [[0.7, 0.5, 0.22], [1.4, 0.66, 0.27], [2.1, 0.58, 0.26], [2.75, 0.74, 0.26], [3.5, 0.62, 0.26], [4.2, 0.72, 0.26], [4.9, 0.54, 0.27], [5.58, 0.64, 0.22]] as const;
  tiras.forEach(([volta, comprimento, largura], k) => {
    // As da frente e dos lados saem por fora das coxas e quase não voam: senão entram nas pernas
    const [x, z] = [Math.sin(volta), Math.cos(volta)];
    const comeco = virar(mover(quadril, [x * 0.235, 0.05, z * 0.17]), volta);
    const solta = z < -0.3 ? 0.75 : 0.28;
    const abre = z < -0.3 ? 0 : x * z * 0.3;
    m.grupo(0.03);
    aba(m, CASACAO, comeco, [largura, largura * 0.66], comprimento, 4, daVez, { fase: k * 0.13, grosso: 0.024, solta, abre });
  });
}

function bracos(m: Modelo, c: Esqueleto): void {
  const { peito } = c;
  for (const [L, s] of LADOS) {
    const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
    const no = (t: number) => misV(cotovelo, mao, t);
    m.grupo(0.06).cone(CASACAO, ombro, cotovelo, 0.118, 0.092).cone(CASACAO, cotovelo, no(0.5), 0.092, 0.088);
    // Punho largo virado, com debrum
    m.grupo(0).cone(FORRO, no(0.5), no(0.78), 0.098, 0.108);
    m.grupo(0).cone(DEBRUM, no(0.49), no(0.53), 0.104, 0.104);
    m.grupo(0.02).cone(BOTA, no(0.75), mao, 0.062, 0.066).ovo(BOTA, { ...peito, o: mao }, [0.07, 0.072, 0.07], 0.08);
    if (s > 0) ombreira(m, peito, ombro);
    else dragona(m, peito, ombro);
  }
}

/** Três lâminas de ferro, a de cima torta de pancada. */
function ombreira(m: Modelo, peito: Base, ombro: V3): void {
  const b = tombar({ ...peito, o: ombro }, -0.35);
  m.grupo(0)
    .ovo(FERRO, mover(b, [0.07, -0.1, 0]), [0.135, 0.08, 0.15])
    .ovo(FERRO, mover(b, [0.045, -0.02, 0]), [0.16, 0.09, 0.172])
    .ovo(FERRO, tombar(mover(b, [0.01, 0.07, 0.01]), 0.28), [0.165, 0.095, 0.18]);
  m.grupo(0).ovo(BOTA, mover(b, [0.06, 0.125, 0.1]), [0.045, 0.03, 0.05]);
  m.grupo(0).cone(FERRO, em(b, [-0.08, 0.1, 0]), em(b, [-0.13, 0.27, 0.01]), 0.05, 0.02);
}

/** O que sobrou do posto: uma dragona dourada com franja. */
function dragona(m: Modelo, peito: Base, ombro: V3): void {
  const b: Base = { ...peito, o: ombro };
  m.grupo(0).ovo(DEBRUM, mover(b, [-0.02, 0.095, 0]), [0.12, 0.035, 0.105]);
  for (const z of [-0.07, 0, 0.07]) m.grupo(0).cone(DEBRUM, em(b, [-0.11, 0.08, z]), em(b, [-0.16, -0.04, z * 1.15]), 0.025, 0.016, -0.1);
}

function cabeca(m: Modelo, { peito, pescoco, cabeca: c }: Esqueleto, daVez: Pose): void {
  const r = CORPO.cabeca;
  const h = (x: number, y: number, z: number): V3 => em(c, [x * r, y * r, z * r]);
  m.grupo(0).cone(PELE, em(peito, [0, 0.27, 0.02]), pescoco, 0.085, 0.085);
  m.grupo(0.05)
    .ovo(PELE, mover(c, [0, r * 0.06, 0]), [r * 0.86, r * 0.92, r * 0.9])
    .cone(PELE, h(0, -0.25, 0.25), h(0, -0.65, 0.42), r * 0.62, r * 0.38);
  m.grupo(0.01).cone(PELE, h(0, 0.0, 0.85), h(0, -0.28, 1.08), r * 0.13, r * 0.17, 0.1);
  // Barba em pontas e bigode caído
  m.grupo(0.03);
  for (const [x, y, z, g] of [[0, -1.75, 0.95, 0.42], [-0.4, -1.5, 0.8, 0.36], [0.4, -1.55, 0.8, 0.36], [-0.75, -1.1, 0.4, 0.32], [0.75, -1.15, 0.4, 0.32]] as const) {
    m.cone(BARBA, h(x * 0.8, -0.55, 0.5 - Math.abs(x) * 0.35), h(x, y, z), r * g, r * 0.06);
  }
  for (const s of [-1, 1]) m.grupo(0.01).cone(BARBA, h(s * 0.08, -0.38, 0.95), h(s * 0.55, -0.72, 0.85), r * 0.17, r * 0.05, 0.14);
  // Cabelo grisalho puxado para trás, comprido e mal cortado
  const sopro = daVez.vento * 0.5 * Math.cos(daVez.movimento);
  m.grupo(0.03).ovo(BARBA, mover(c, [0, r * 0.3, -r * 0.16]), [r * 1.02, r * 0.86, r * 0.98]);
  const mechas = [
    [[-0.3, 0.95, 0.45], [-0.95, 1.0, -0.5], 0.3], [[0.3, 0.95, 0.45], [0.85, 1.15, -0.55], 0.32], [[0, 1, 0.4], [0.05, 1.3, -0.8], 0.34],
    [[-0.85, 0.3, 0.05], [-1.3, -0.75, -0.45], 0.3], [[0.85, 0.3, 0.05], [1.25, -0.8, -0.5], 0.3],
    [[-0.5, 0.2, -0.7], [-0.75, -1.0, -1.25], 0.36], [[0.5, 0.2, -0.7], [0.7, -1.1, -1.3], 0.36], [[0, 0.3, -0.8], [0, -1.25, -1.5], 0.4],
  ] as const;
  for (const [raiz, [x, y, z], g] of mechas) m.cone(BARBA, h(...raiz), h(x, y + sopro * 0.5, z - sopro), r * g, r * 0.05);

  // Tapa-olho do lado esquerdo e uma cicatriz que sai dele
  m.grupo(0).cone(BOTA, h(0.12, 0.42, 0.9), h(0.95, -0.1, 0.1), r * 0.07, r * 0.07);
  for (const s of [-1, 1]) {
    m.carimbo({
      p: h(s * 0.4, -0.04, 0.84),
      normal: uni(rumo(c, [s * 0.55, -0.05, 1])),
      folga: 0.12,
      minimo: 0.15,
      cores: CORES_DO_ROSTO,
      desenho: (frente) => (s > 0 ? (frente < 0.6 ? ['EE', 'EE', '.C'] : ['EEE', 'EEE', '.EC']) : frente < 0.6 ? ['BB', 'EW'] : ['BB.', '.BB', 'WEW']),
    });
  }
}

/** Passa por cima do ombro esquerdo. Da bandeira só ficaram a argola e um nó de corda. */
function mastro(m: Modelo, peito: Base): void {
  const [pe, ponta] = [em(peito, [-0.34, -0.5, -0.26]), em(peito, [0.62, 1.0, -0.27])];
  const eixo = uni(sub(ponta, pe));
  m.grupo(0).cone(MADEIRA, pe, ponta, 0.045, 0.042);
  for (const [x, z, alto] of [[0.045, 0, 0.19], [-0.04, 0.02, 0.1], [0.005, -0.03, 0.05]] as const) {
    const raiz = som(ponta, rumo(peito, [x, 0, z]));
    m.grupo(0).cone(LASCA, som(raiz, vez(eixo, -0.05)), som(som(raiz, vez(eixo, alto)), rumo(peito, [x * 1.2, 0, 0])), 0.03, 0.004);
  }
  const no = (t: number) => misV(pe, ponta, t);
  m.grupo(0).cone(FERRO, no(0.8), no(0.83), 0.06, 0.06);
  m.grupo(0).cone(CAMISA, no(0.7), no(0.75), 0.06, 0.06).cone(CAMISA, no(0.72), som(no(0.72), rumo(peito, [0.1, -0.22, -0.05])), 0.026, 0.012);
}

/** Lâmina larga e curva, mais pesada na ponta e com dentes de tanto uso. */
function sabre(m: Modelo, arma: Base): void {
  m.grupo(0).cone(BOTA, em(arma, [0, -0.13, 0]), em(arma, [0, 0.07, 0]), 0.03, 0.03);
  m.grupo(0).ovo(DEBRUM, mover(arma, [0, -0.15, 0]), [0.045, 0.04, 0.045]).ovo(DEBRUM, mover(arma, [0, 0.085, 0]), [0.06, 0.028, 0.105]);
  m.grupo(0.01).cone(DEBRUM, em(arma, [0, 0.08, 0.09]), em(arma, [0, -0.04, 0.12]), 0.02, 0.02).cone(DEBRUM, em(arma, [0, -0.04, 0.12]), em(arma, [0, -0.14, 0.03]), 0.02, 0.02);
  const partes = 6;
  let b = mover(arma, [0, 0.1, 0]);
  m.grupo(0.01);
  for (let i = 0; i < partes; i++) {
    const largo = 0.062 + 0.008 * i - (i === partes - 1 ? 0.03 : 0);
    m.caixa(FERRO, mover(b, [0, 0.11, 0]), [0.027, 0.125, largo], 0.018, i === 2 ? -0.08 : 0);
    b = inclinar(mover(b, [0, 0.2, 0]), -0.11);
  }
  m.cone(FERRO, em(b, [0, 0, -0.02]), em(b, [0, 0.12, -0.05]), 0.05, 0.006);
}

/** Chifre curvo: sai fino do bocal e abre até a boca. */
function trompa(m: Modelo, bocal: Base, direcao: V3, curva: V3): void {
  let a = bocal.o;
  let d = uni(direcao);
  const partes = 5;
  const raio = (k: number) => 0.026 + 0.082 * (k / partes) ** 1.4;
  for (let i = 0; i < partes; i++) {
    const b = som(a, vez(d, 0.1));
    m.grupo(0.015).cone(CHIFRE, a, b, raio(i), raio(i + 1));
    if (i === 0 || i === 3) m.grupo(0).cone(DEBRUM, misV(a, b, 0.45), misV(a, b, 0.65), raio(i + 0.5) + 0.014, raio(i + 0.6) + 0.014);
    a = b;
    d = uni(som(d, vez(uni(curva), 0.3)));
  }
  const fundo = apontar(som(a, vez(d, 0.065)), d, [1, 0, 0]);
  m.grupo(0).ovo(BOTA, fundo, [0.088, 0.05, 0.088], -0.1);
}

function trompaNaBoca(m: Modelo, c: Esqueleto): void {
  const labios = em(c.cabeca, [0, -0.1, CORPO.cabeca * 1.05]);
  trompa(m, { ...c.cabeca, o: labios }, rumo(c.cabeca, [0.25, -0.12, 1]), rumo(c.cabeca, [0.1, 0.95, 0.2]));
}
