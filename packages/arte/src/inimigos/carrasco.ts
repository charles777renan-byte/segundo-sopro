import { LADOS } from '../heroi/corpo.ts';
import type { Esqueleto } from '../heroi/esqueleto.ts';
import { aba } from '../heroi/panos.ts';
import type { Pose } from '../heroi/poses.ts';
import { hex, material } from '../material.ts';
import { Modelo } from '../modelo.ts';
import { dobrar, em, inclinar, misV, mover, rumo, som, sub, uni, vez, virar, type Base, type V3 } from '../vetores.ts';
import { CARRASCO, PEGADAS, type AnimacaoDoCarrasco } from './carrasco.poses.ts';
import { anel, argola, CANHAMO, cordaNoAr, direcaoFinal, forca } from './cordas.ts';
import { machado } from './machado.ts';
import { montarCom, type Medidas } from './ossos.ts';

/** Carrasco de Halmere: o executor que se recusou a continuar. Enorme, curvado e triste. */
const CORPO: Medidas = {
  escala: 1.7,
  quadril: 1.42,
  coxa: 0.73,
  canela: 0.68,
  tronco: 1.06,
  pescoco: 0.0,
  cabeca: 0.27,
  corcunda: 0.17,
  anca: 0.21,
  ombro: 0.5,
  braco: 0.68,
  antebraco: 0.64,
  tornozelo: 0.14,
  queixo: 0.34,
};

const PELE = material('#3c2630', '#6d4a4c #9c7267 #c79f86 #e6c8a8', { leve: 0.3 });
const CAPUZ = material('#120e18', '#221b29 #392f41 #57495c #7d6c7c');
const LINHA = material('#4a3a30', '#b39f7c #e9dcb4', { leve: 0.8 });
/** Linha velha da boca, mais apagada: clara demais, ela vira dentes. */
const COSTURA = material('#09060d', '#5e5046 #87755f #a8967a');
const CAMISA = material('#1d1a24', '#322d3b #4d4756 #6f6874 #958d92');
const AVENTAL = material('#2b1710', '#50301f #7e4f30 #ab774a #d3a470');
const MANCHA = material('#2b1710', '#40231b #5f3526 #7b4934');
const CALCA = material('#15131b', '#26222c #3c3742 #57505a');
const BOTA = material('#150f10', '#291d1c #453230 #67504a #8d736a');
const CORES_DO_ROSTO = { K: hex('#09060d'), W: hex('#f2ecd2'), C: hex('#a9a48f'), L: hex('#b3adc4') };

export function carrasco(animacao: AnimacaoDoCarrasco, quadro: number): Modelo {
  const daVez = CARRASCO[animacao].pose(quadro);
  const pegada = PEGADAS[animacao];
  const m = new Modelo();
  let c = montarCom(CORPO, daVez);
  const arma = virar(c.arma, pegada?.gume ?? 0);
  if (pegada?.esquerda !== undefined) c = segurar(c, em(arma, [0, pegada.esquerda, 0]));
  pernas(m, c);
  tronco(m, c);
  avental(m, c, daVez);
  cinto(m, c, daVez);
  for (const [L] of LADOS) braco(m, c, L);
  capuz(m, c, daVez);
  if (pegada) machado(m, arma, pegada.tras);
  if (animacao === 'cordas') cordasLancadas(m, c, quadro);
  return m;
}

/** Leva a mão esquerda até o cabo. */
function segurar(c: Esqueleto, alvo: V3): Esqueleto {
  const { meio, fim } = dobrar(c.ombE, alvo, CORPO.braco, CORPO.antebraco, rumo(c.peito, [0.75, -0.75, -0.7]));
  return { ...c, cotE: meio, maoE: fim };
}

function pernas(m: Modelo, c: Esqueleto): void {
  for (const [L] of LADOS) {
    const [coxa, joelho, tornozelo, pe] = [c[`qua${L}`], c[`joe${L}`], c[`tor${L}`], c[`pe${L}`]];
    m.grupo(0.08).cone(CALCA, coxa, joelho, 0.24, 0.155).cone(CALCA, joelho, misV(joelho, tornozelo, 0.5), 0.155, 0.15);
    m.grupo(0.08)
      .cone(BOTA, misV(joelho, tornozelo, 0.42), tornozelo, 0.15, 0.13)
      .cone(BOTA, em(pe, [0, -0.02, -0.06]), em(pe, [0, -0.05, 0.26]), 0.135, 0.105);
    // Corda enrolada no cano da bota
    for (const t of [0.44, 0.72]) anel(m, joelho, tornozelo, t, 0.178);
  }
}

/** Barriga larga, costas em corcova. */
function tronco(m: Modelo, { quadril, lombar, peito, ombE, ombD }: Esqueleto): void {
  m.grupo(0.2)
    .ovo(CAMISA, mover(quadril, [0, 0.06, 0]), [0.36, 0.28, 0.29])
    .ovo(CAMISA, mover(lombar, [0, 0.36, 0.04]), [0.41, 0.36, 0.34])
    .ovo(CAMISA, mover(peito, [0, 0.2, -0.05]), [0.46, 0.38, 0.33])
    .cone(CAMISA, misV(ombE, ombD, 0.12), misV(ombE, ombD, 0.88), 0.22, 0.22);
  // Alças do avental cruzadas nas costas
  for (const s of [-1, 1]) {
    const meio = em(peito, [s * 0.03, 0.12, -0.36]);
    m.grupo(0).cone(AVENTAL, em(peito, [s * 0.27, 0.44, -0.2]), meio, 0.05, 0.05).cone(AVENTAL, meio, em(lombar, [s * -0.26, 0.2, -0.27]), 0.05, 0.05);
  }
}

/** Couro grosso do peito à canela, remendado e manchado. */
function avental(m: Modelo, c: Esqueleto, daVez: Pose): void {
  const { quadril, lombar, peito } = c;
  m.grupo(0.06)
    .ovo(AVENTAL, mover(peito, [0, 0.14, 0.16]), [0.33, 0.33, 0.24])
    .ovo(AVENTAL, mover(lombar, [0, 0.3, 0.19]), [0.385, 0.36, 0.25])
    .ovo(AVENTAL, mover(quadril, [0, 0.06, 0.15]), [0.37, 0.27, 0.22]);
  for (const s of [-1, 1]) m.grupo(0).cone(AVENTAL, em(peito, [s * 0.2, 0.36, 0.2]), em(peito, [s * 0.27, 0.46, -0.02]), 0.05, 0.05, 0.08);
  // De joelhos, a barra para no chão
  const comprimento = Math.max(0.2, Math.min(0.88, quadril.o[1] - 0.06));
  m.grupo(0.02);
  const saia = mover(quadril, [0, 0, 0.4]);
  aba(m, AVENTAL, saia, [0.74, 0.86], comprimento, 4, daVez, { grosso: 0.045, solta: 0.3 });
  m.grupo(0);
  // Um remendo com pontos claros, e as manchas antigas que não saem
  const remendo = mover(lombar, [0.16, 0.26, 0.4]);
  m.caixa(MANCHA, inclinar(remendo, 0.1), [0.1, 0.1, 0.03], 0.02, 0.1);
  for (const [x, y] of [[-0.1, 0.06], [0.1, 0.05], [0.04, -0.1], [-0.05, 0.11]] as const) {
    m.grupo(0).cone(LINHA, em(remendo, [x - 0.025, y, 0.03]), em(remendo, [x + 0.025, y, 0.03]), 0.014, 0.014);
  }
}

/** Corda grossa de cinto com forcas penduradas: o que sobrou do ofício. */
function cinto(m: Modelo, { quadril }: Esqueleto, daVez: Pose): void {
  m.grupo(0).ovo(CANHAMO, mover(quadril, [0, 0.1, 0.02]), [0.405, 0.052, 0.36]);
  const balanco = 0.22 * daVez.lado - 0.35 * (daVez.vento > 0.5 ? daVez.vento : 0);
  const penduradas = [[1.25, 0.24, 0.16], [1.85, 0.36, 0.17], [-1.25, 0.34, 0.17], [-1.9, 0.22, 0.16], [2.9, 0.34, 0.17]] as const;
  for (const [volta, comprimento, raio] of penduradas) {
    const fora = virar(quadril, volta);
    const comeco = em(fora, [0, 0.08, 0.4 + 0.2 * Math.max(0, Math.cos(volta))]);
    // Sem altura para pender, a forca se deita no chão para o lado de fora
    const livre = Math.min(1, Math.max(0, comeco[1] - 0.06) / (comprimento + raio * 2 + 0.2));
    const [fx, , fz] = uni(rumo(fora, [0, 0, 1]));
    const deita = 0.12 + 1.5 * (1 - livre);
    const cai: V3 = [fx * deita + balanco * 0.4, -livre, fz * deita + balanco * 0.6];
    forca(m, comeco, cai, comprimento, raio, fora.x);
  }
}

function braco(m: Modelo, c: Esqueleto, L: 'E' | 'D'): void {
  const [ombro, cotovelo, mao] = [c[`omb${L}`], c[`cot${L}`], c[`mao${L}`]];
  const no = (t: number) => misV(cotovelo, mao, t);
  m.grupo(0.1)
    .ovo(PELE, { ...c.peito, o: ombro }, [0.22, 0.21, 0.22])
    .cone(PELE, misV(ombro, cotovelo, 0.2), misV(ombro, cotovelo, 0.75), 0.18, 0.17)
    .cone(PELE, misV(ombro, cotovelo, 0.75), cotovelo, 0.16, 0.125)
    .cone(PELE, no(0.15), no(0.9), 0.15, 0.1);
  // Manga arrancada
  m.grupo(0.03).cone(CAMISA, misV(ombro, cotovelo, -0.05), misV(ombro, cotovelo, 0.2), 0.235, 0.215);
  // Braçadeira de couro amarrada com corda
  m.grupo(0).cone(BOTA, no(0.42), no(0.84), 0.15, 0.125, 0.06);
  for (const t of [0.44, 0.6, 0.78]) anel(m, cotovelo, mao, t, 0.17);
  m.grupo(0.05).ovo(PELE, { ...c.peito, o: mao }, [0.125, 0.12, 0.125]);
  const ao = uni(sub(mao, cotovelo));
  const lado = rumo(c.peito, [1, 0, 0]);
  for (const k of [-1, 0, 1]) {
    const dedo = som(mao, som(vez(ao, 0.08), vez(lado, k * 0.065)));
    m.cone(PELE, dedo, som(dedo, vez(ao, 0.09)), 0.052, 0.042);
  }
}

/** Saco de couro costurado, com a ponta caída para trás e a barra rasgada sobre os ombros. */
function capuz(m: Modelo, { peito, cabeca: c }: Esqueleto, daVez: Pose): void {
  const r = CORPO.cabeca;
  const h = (x: number, y: number, z: number): V3 => em(c, [x * r, y * r, z * r]);
  const tomba = 0.25 * daVez.lado;
  m.grupo(0.09)
    .ovo(CAPUZ, c, [r * 0.98, r * 1.08, r * 1.0])
    .cone(CAPUZ, h(0, -0.3, 0.3), h(0, -0.95, 0.4), r * 0.82, r * 0.66)
    .cone(CAPUZ, h(0, 0.55, -0.2), h(0.25 + tomba, 1.25, -0.85), r * 0.72, r * 0.38)
    .cone(CAPUZ, h(0.25 + tomba, 1.25, -0.85), h(0.5 + tomba * 2, 0.95, -1.65), r * 0.36, r * 0.1);
  // Pelerine: cada tira termina em uma altura
  const gola = mover(peito, [0, 0.52, 0.05]);
  for (let k = 0; k < 11; k++) {
    const b = virar(gola, (Math.PI * 2 * k) / 11);
    const comprido = [0.34, 0.24, 0.3, 0.2][k % 4]!;
    const fora: V3 = em(b, [0, -0.16 - comprido * 0.55, 0.3 + comprido * 0.5]);
    m.grupo(0.05).cone(CAPUZ, em(b, [0, 0.02, 0.12]), em(b, [0, -0.1, 0.3]), 0.14, 0.11).cone(CAPUZ, em(b, [0, -0.1, 0.3]), fora, 0.105, 0.02);
  }
  costuras(m, c, h);
  olhos(m, c, h);
}

function costuras(m: Modelo, c: Base, h: (x: number, y: number, z: number) => V3): void {
  const ponto = (x: number, y: number, z: number, torto: number) =>
    m.grupo(0).cone(LINHA, h(x - 0.17, y - torto, z), h(x + 0.17, y + torto, z), 0.019, 0.019);
  // Uma costura desce do meio da testa; outra fecha a boca
  ponto(0.02, 0.72, 0.74, 0.08);
  ponto(0.02, 0.42, 0.95, -0.06);
  m.carimbo({
    p: h(0, -0.68, 1.12),
    normal: rumo(c, [0, 0, 1]),
    folga: 0.14,
    minimo: 0.3,
    cores: { K: CORES_DO_ROSTO.K, P: COSTURA.tons[1]!, Q: COSTURA.tons[0]! },
    // A boca cai nos cantos, e a linha passa por cima dela
    desenho: (frente) => (frente < 0.7 ? ['..P..', '.KPKP', 'KQ.QK', '..P..'] : ['..P.P..', '.KPKPK.', 'KQ.Q.QK', 'P.P.P.P']),
  });
  for (const y of [0.5, 0.15, -0.2]) m.grupo(0).cone(LINHA, em(c, [0.27, y * 0.27, 0]), em(c, [0.262, y * 0.27 - 0.02, 0.09]), 0.016, 0.016);
}

/** Buracos caídos nas pontas de fora. De um deles desce uma marca de choro. */
function olhos(m: Modelo, c: Base, h: (x: number, y: number, z: number) => V3): void {
  for (const s of [-1, 1]) {
    m.carimbo({
      p: h(s * 0.42, -0.06, 0.94),
      normal: uni(rumo(c, [s * 0.55, 0, 1])),
      folga: 0.14,
      minimo: 0.14,
      cores: CORES_DO_ROSTO,
      desenho: (frente) => {
        const choro = s > 0 ? '..L.' : '....';
        if (frente < 0.55) return ['KK', 'KK', 'WK', s > 0 ? 'L.' : '..', s > 0 ? 'L.' : '..'];
        const esquerdo = ['KK..', 'KKKK', 'KWCK', '.KKK', choro, choro, choro];
        return s > 0 ? esquerdo : esquerdo.map((l) => [...l].reverse().join(''));
      },
    });
  }
}

/** Três forcas saem da mão esquerda e se abrem em leque. */
function cordasLancadas(m: Modelo, c: Esqueleto, quadro: number): void {
  const mao = c.maoE;
  if (quadro === 0) {
    // Os laços giram por cima da cabeça, prontos para voar
    for (const k of [0, 1, 2]) argola(m, som(mao, [-0.3 - 0.06 * k, 0.16 + 0.1 * k, 0.12]), [0.1 * (k - 1), 0.12, 1], [1, 0, 0], 0.5 + 0.08 * k, 0.036);
    argola(m, som(mao, [0, -0.26, 0]), [0, 1, 0], [1, 0, 0], 0.22, 0.036);
    return;
  }
  const [longe, alto, barriga] = quadro === 1 ? [1.15, 1.75, 0.16] : [1.75, 0.55, 0.3];
  for (const k of [-1, 0, 1]) {
    const fim: V3 = [mao[0] + k * longe * 0.55, alto + 0.1 * (1 - Math.abs(k)), mao[2] + longe * (k ? 0.85 : 1)];
    cordaNoAr(m, mao, fim, barriga);
    forca(m, fim, direcaoFinal(mao, fim, barriga * 0.5), 0.02, 0.2, [0, 0, 1], 0.036);
  }
}
