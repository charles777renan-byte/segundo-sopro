import { hex, material, trocasDe, type Material } from '../material.ts';
import { Modelo } from '../modelo.ts';
import { apontar, base, dobrar, em, inclinar, mis, misV, mover, rumo, som, sub, tombar, uni, vez, type Base, type V3 } from '../vetores.ts';
import { fiapo, VOLTA } from './almas.ts';
import { poseDaRezadeira, type AnimacaoDaRezadeira, type PoseDaRezadeira } from './rezadeira.poses.ts';
import { contasNoChao, rosarioNoAr, rosarioPendurado, vela, velaCaida } from './rosario.ts';

/** Rezadeira de Brumal: velha curvada, de luto dos pés à cabeça, com a vela em uma mão e as contas na outra. */
export const MANTOS: readonly Material[] = [
  material('#150d1c', '#271a33 #41304f #614a6f #8a7094'),
  material('#0f1420', '#1b2436 #2e3a52 #485673 #6f7c98'),
  material('#1d110d', '#33201a #52362a #75513d #a07a5c'),
];
const MANTO = MANTOS[0]!;
export const TROCAS_DE_MANTO = trocasDe(MANTO, MANTOS.slice(1));
const VEU = material('#1b1622', '#342b3d #55495e #7f7186 #b0a4b2');
const RENDA = material('#463c48', '#9a8d97 #cfc4c9 #f4eeec');
const ESTOLA = material('#4a3a2e', '#94805f #cbb88e #efe3c0');
const PELE = material('#553a40', '#8e6c68 #c29d8b #e7ceb6 #faeedb', { leve: 0.55, luz: 0.06 });
const BORDADO = material('#2e0f1c', '#64203a #96405a #c97f8c');
const CORES_DO_ROSTO = { K: hex('#1c1018'), W: hex('#fff8dc'), R: hex('#8e6c68'), B: hex('#3a1420') };

interface Ossos {
  cintura: Base;
  peito: Base;
  cabeca: Base;
}

export function rezadeira(animacao: AnimacaoDaRezadeira, quadro: number): Modelo {
  if (animacao === 'caido' && quadro === 2) return monteDePano();
  const p = poseDaRezadeira(animacao, quadro);
  const m = new Modelo();
  const cintura = tombar(inclinar(base([0, p.altura, -0.05]), p.curva * 0.3), p.tombo);
  const peito = inclinar(mover(cintura, [0, 0.3, 0.03]), p.curva * 0.7);
  const cabeca = tombar(inclinar(mover(peito, [0, 0.27, 0.07]), p.queixo - p.curva * 0.85), -p.tombo * 0.6);
  const ossos = { cintura, peito, cabeca };
  saia(m, cintura, p);
  tronco(m, ossos, p);
  rosto(m, cabeca, p);
  veu(m, ossos, p);
  const daVela = braco(m, peito, p.maoDaVela, 1, p);
  const doRosario = braco(m, peito, p.maoDoRosario, -1, p);
  vela(m, daVela, p.chama, p.lado + (p.vento < 0 ? 1 : 0));
  if (p.noAr) rosarioNoAr(m, doRosario, daVela, p.onda);
  else rosarioPendurado(m, doRosario, -0.16 * p.lado, 0.62);
  return m;
}

/** Sino de pregas, que arrasta atrás. Ao andar, a barra segue o pé que avança. */
function saia(m: Modelo, cintura: Base, p: PoseDaRezadeira): void {
  const pregas = 13;
  const alto = cintura.o[1];
  m.grupo(0.1).cone(MANTO, em(cintura, [0, 0, 0]), [cintura.o[0] * 0.5, 0.26, -0.06], 0.2, 0.27);
  for (let k = 0; k < pregas; k++) {
    const a = (VOLTA * k) / pregas;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const passo = p.anda * 0.11 * Math.sin(VOLTA * p.passo) * Math.sign(x) * Math.max(0, z);
    const ondula = 0.03 * Math.sin(VOLTA * (p.onda + k * 0.31)) * (0.5 + p.anda);
    const arrasta = Math.max(0, -z) ** 1.5 * (0.18 + 0.1 * p.anda);
    const abre = mis(0.56, 0.37, Math.min(1, alto / 0.84));
    const meio: V3 = [x * 0.27 + cintura.o[0], alto * 0.48, z * 0.25 - 0.05];
    const barra: V3 = [x * (abre + ondula), 0.055 + (k % 2) * 0.015, z * (abre + ondula) - arrasta + passo - 0.04];
    const luz = k % 2 ? -0.07 : 0.05;
    m.grupo(0.035)
      .cone(MANTO, em(cintura, [x * 0.13, -0.02, z * 0.12]), meio, 0.085, 0.095, luz)
      .cone(MANTO, meio, barra, 0.095, 0.07, luz);
  }
  // Bico do sapato que aparece a cada passo
  for (const s of [-1, 1]) {
    const avanca = p.anda ? Math.sin(VOLTA * p.passo) * s : s > 0 ? 0.3 : -1;
    if (avanca > 0) m.grupo(0).cone(VEU, [s * 0.12, 0.05, 0.3], [s * 0.13, 0.05, 0.38 + 0.13 * avanca], 0.06, 0.045);
  }
}

function tronco(m: Modelo, { cintura, peito }: Ossos, p: PoseDaRezadeira): void {
  m.grupo(0.1)
    .cone(MANTO, em(cintura, [0, -0.02, 0]), em(peito, [0, 0, -0.02]), 0.19, 0.2)
    // A corcunda é o ponto mais alto das costas
    .ovo(MANTO, mover(peito, [0, 0.07, -0.08]), [0.225, 0.2, 0.19])
    .cone(MANTO, em(peito, [0.16, 0.13, 0]), em(peito, [-0.16, 0.13, 0]), 0.1, 0.1);
  // Estola cor de osso, com a marca bordada de Brumal nas pontas
  for (const s of [-1, 1]) {
    const gola = em(peito, [s * 0.09, 0.2, 0.1]);
    const ventre = som(em(cintura, [s * 0.1, 0.02, 0.0]), [0, 0, 0.2]);
    const fim: V3 = [ventre[0] * 1.35 + 0.05 * p.lado, Math.max(0.16, ventre[1] - 0.5), ventre[2] + 0.15];
    m.grupo(0.02).cone(ESTOLA, gola, ventre, 0.048, 0.052).cone(ESTOLA, ventre, fim, 0.052, 0.06);
    for (const t of [0.72, 0.94]) m.grupo(0).ovo(BORDADO, apontar(misV(ventre, fim, t), sub(fim, ventre), [1, 0, 0]), [0.072, 0.03, 0.07]);
  }
}

function rosto(m: Modelo, cabeca: Base, p: PoseDaRezadeira): void {
  const h = (x: number, y: number, z: number) => em(cabeca, [x, y, z]);
  m.grupo(0.03)
    .ovo(PELE, mover(cabeca, [0, 0, 0.015]), [0.135, 0.155, 0.14])
    .cone(PELE, h(0, -0.06, 0.06), h(0, -0.15, 0.1), 0.095, 0.045);
  // Nariz comprido e maçãs do rosto saltadas
  m.grupo(0.01).cone(PELE, h(0, 0.02, 0.14), h(0, -0.055, 0.2), 0.02, 0.027, 0.08);
  for (const s of [-1, 1]) {
    m.carimbo({
      p: h(s * 0.064, 0.0, 0.14),
      normal: uni(rumo(cabeca, [s * 0.5, 0, 1])),
      folga: 0.1,
      minimo: 0.15,
      cores: CORES_DO_ROSTO,
      // Em paz ela reza de olhos fechados; cantando, eles abrem sem pupila
      desenho: (frente) => {
        const aberto = p.boca && (p.noAr || p.vento < 0);
        if (frente < 0.55) return aberto ? ['KK', 'WW'] : ['..', 'KK'];
        const olho = aberto ? ['.KKK', 'KWW.', '.R..'] : ['....', 'KKK.', '..R.'];
        return s > 0 ? olho.map((l) => [...l].reverse().join('')) : olho;
      },
    });
  }
  m.carimbo({
    p: h(0, -0.115, 0.15),
    normal: rumo(cabeca, [0, 0, 1]),
    folga: 0.1,
    minimo: 0.3,
    cores: CORES_DO_ROSTO,
    desenho: p.boca ? (p.noAr || p.vento < 0 ? ['KKK', 'KBK', 'KBK'] : ['KKK', '.K.']) : ['RKR'],
  });
}

/** Véu pesado: cobre a cabeça, cai dos lados do rosto e arrasta nas costas, com barra de renda. */
function veu(m: Modelo, { peito, cabeca }: Ossos, p: PoseDaRezadeira): void {
  const h = (x: number, y: number, z: number) => em(cabeca, [x, y, z]);
  m.grupo(0.04)
    .ovo(VEU, mover(cabeca, [0, 0.05, -0.045]), [0.18, 0.175, 0.17])
    .cone(VEU, h(0, 0.17, -0.02), h(0, 0.24, -0.1), 0.09, 0.05);
  // Aro de renda em volta do rosto
  m.grupo(0.01);
  const aro = (a: number): V3 => h(Math.sin(a) * 0.165, 0.03 + Math.cos(a) * 0.165, 0.085 - 0.03 * Math.abs(Math.sin(a)));
  for (let k = -4; k < 4; k++) m.cone(RENDA, aro(k * 0.46), aro((k + 1) * 0.46), 0.024, 0.024);
  // Os das costas se fundem em um pano só, que se rasga na ponta; os da frente emolduram o rosto
  const costas = [[0.16, -0.1, 0.78, 0.2], [-0.16, -0.1, 0.78, 0.3], [0.1, -0.15, 0.92, 0.25], [-0.1, -0.15, 0.92, 0.35], [0, -0.17, 1.02, 0.3]] as const;
  m.grupo(0.09);
  const pontas = costas.map(([x, z, comprimento, fase]) => {
    // Passa por fora da corcunda antes de cair
    const ombro = em(peito, [x * 1.35, 0.17 - 0.45 * Math.abs(x), -0.24]);
    return pano(m, h(x, 0.01, z), ombro, [x * 1.1, 1], comprimento, fase, p);
  });
  m.grupo(0.05);
  for (const s of [1, -1]) {
    const comeco = h(s * 0.17, -0.02, 0.02);
    pontas.push(pano(m, comeco, som(comeco, [s * 0.06, -0.16, -0.05]), [s * 0.19, 0.35], 0.42, s * 0.25, p));
  }
  for (const ponta of pontas) m.grupo(0).ovo(RENDA, base(ponta), [0.04, 0.026, 0.04]);
}

/** Um pedaço do véu, da cabeça ao ombro e daí até a ponta solta. Devolve onde ela ficou. */
function pano(m: Modelo, comeco: V3, ombro: V3, [abre, atras]: readonly [number, number], comprimento: number, fase: number, p: PoseDaRezadeira): V3 {
  const sopro = Math.max(0, p.vento);
  m.cone(VEU, comeco, ombro, 0.1, 0.09);
  return fiapo(m, VEU, ombro, {
    direcao: [abre + 0.2 * p.lado, 0.25 * sopro - 1, (-0.25 - 0.75 * p.vento) * atras],
    comprimento,
    grosso: 0.095,
    fino: 0.038,
    onda: p.onda + fase,
    balanco: 0.35,
    partes: 5,
    sobe: -0.5 * sopro,
  });
}

/** Manga larga de luto; devolve onde a mão ficou. */
function braco(m: Modelo, peito: Base, mao: V3, s: 1 | -1, p: PoseDaRezadeira): V3 {
  const ombro = em(peito, [s * 0.2, 0.12, 0]);
  const meioDosOmbros = em(peito, [0, 0.12, 0]);
  const { meio, fim } = dobrar(ombro, som(meioDosOmbros, mao), 0.31, 0.33, [s * 0.8, -0.8, -0.2]);
  const ao = uni(sub(fim, meio));
  const boca = misV(meio, fim, 0.6);
  m.grupo(0.05).cone(MANTO, ombro, meio, 0.098, 0.09).cone(MANTO, meio, boca, 0.09, 0.115);
  // A manga pende do punho
  m.grupo(0.04);
  for (const t of [0.25, 0.55]) {
    fiapo(m, MANTO, misV(meio, fim, t), { direcao: [0.3 * p.lado, -1, -0.5 * p.vento], comprimento: 0.3, grosso: 0.085, fino: 0.035, onda: p.onda + t, partes: 3, balanco: 0.25, luz: -0.05 });
  }
  m.grupo(0).ovo(RENDA, apontar(misV(meio, fim, 0.8), ao, [1, 0, 0]), [0.122, 0.028, 0.122]);
  m.grupo(0.02).cone(PELE, boca, som(fim, vez(ao, 0.03)), 0.042, 0.042).ovo(PELE, base(som(fim, vez(ao, 0.04))), [0.06, 0.06, 0.06], 0.06);
  for (const k of [-1, 0, 1]) m.cone(PELE, fim, som(fim, som(vez(ao, 0.12), [k * 0.035, 0.03, 0])), 0.028, 0.016, 0.06);
  return fim;
}

/** O que fica no chão: o pano murcho, o véu por cima, as contas soltas e a vela fumegando. */
function monteDePano(): Modelo {
  const m = new Modelo();
  m.grupo(0.07)
    .ovo(MANTO, base([0, 0.1, -0.05]), [0.46, 0.13, 0.4])
    .ovo(MANTO, base([-0.06, 0.2, -0.12]), [0.27, 0.13, 0.24]);
  for (let k = 0; k < 11; k++) {
    const a = (VOLTA * k) / 11 + 0.2;
    const longe = 0.54 + 0.1 * ((k * 5) % 3) * 0.5;
    m.cone(MANTO, [Math.sin(a) * 0.3, 0.12, Math.cos(a) * 0.28 - 0.05], [Math.sin(a) * longe, 0.045, Math.cos(a) * longe - 0.05], 0.085, 0.04, k % 2 ? -0.07 : 0.05);
  }
  const cabeca = tombar(inclinar(base([0.1, 0.22, 0.28]), 0.9), 0.5);
  m.grupo(0.04).ovo(VEU, cabeca, [0.18, 0.15, 0.17]).ovo(VEU, base([0, 0.27, -0.04]), [0.24, 0.07, 0.24]);
  for (const [x, z, fundo] of [[-0.34, -0.3, 0.05], [0.05, -0.52, 0.05], [0.4, -0.22, 0.05], [-0.28, 0.16, 0.06]] as const) {
    m.grupo(0.04).cone(VEU, [x * 0.3, 0.27, z * 0.3], [x, fundo + 0.05, z], 0.1, 0.06);
    m.grupo(0).ovo(RENDA, base([x * 1.08, fundo + 0.03, z * 1.08]), [0.07, 0.035, 0.07]);
  }
  m.grupo(0.02).cone(ESTOLA, [0.2, 0.17, 0.1], [0.5, 0.06, 0.28], 0.055, 0.055);
  m.grupo(0).cone(BORDADO, [0.47, 0.07, 0.262], [0.49, 0.065, 0.274], 0.066, 0.066);
  m.grupo(0.02).cone(PELE, [-0.2, 0.1, 0.3], [-0.32, 0.055, 0.46], 0.045, 0.04).cone(PELE, [-0.32, 0.055, 0.46], [-0.36, 0.045, 0.54], 0.04, 0.02);
  contasNoChao(m);
  velaCaida(m, [0.38, 0.06, 0.5]);
  return m;
}
