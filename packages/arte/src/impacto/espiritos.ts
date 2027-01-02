import type { Area } from '../desenhar.ts';
import { material, acaso, type Material } from '../material.ts';
import { Modelo } from '../modelo.ts';
import { apontar, base, em, inclinar, mis, mover, tombar, virar, type Base, type V3 } from '../vetores.ts';

// A direção "Espírito": cada poder é uma criatura enorme de Sopro, que aparece, golpeia e vai embora.

const VOLTA = Math.PI * 2;

/** As cores de uma criatura: corpo escuro, beirada acesa, e os olhos, que são o ponto mais claro. */
const criatura = (linha: string, corpo: string, acesa: string, olho: string) => ({
  corpo: material(linha, corpo, { leve: 0.15 }),
  acesa: material(linha, acesa, { leve: 0.5, luz: 0.12 }),
  olho: material(linha, olho, { leve: 1, luz: 0.5 }),
});
const VEU = criatura('#0c0618', '#1a0d30 #331558 #5c2590 #a04fd8', '#54237e #9140c2 #d17cf0 #fbdcff', '#fbdcff #ffffff #ffffff');
const RAIO = criatura('#12104a', '#23227c #3d40c0 #6c7cf8 #b8c8ff', '#6c7cf8 #a9b8ff #e2e9ff #ffffff', '#fff0a8 #ffffff #ffffff');
const LUZ = criatura('#1c1228', '#2c1f3e #46335c #6d527c #a98a8c', '#a8752a #e3b04a #ffe08a #ffffff', '#fffbe0 #ffffff #ffffff');

/** Uma pena comprida: larga perto do corpo e em ponta no fim. */
function pena(m: Modelo, cor: Material, ponta: Material, de: V3, ate: V3, grosso: number, curva: V3 = [0, 0, 0]): void {
  const no = (u: number): V3 => [0, 1, 2].map((k) => mis(de[k]!, ate[k]!, u) + curva[k]! * Math.sin(u * Math.PI)) as unknown as V3;
  m.cone(cor, no(0), no(0.38), grosso * 0.75, grosso);
  m.cone(cor, no(0.38), no(0.76), grosso, grosso * 0.66);
  m.cone(ponta, no(0.76), no(1), grosso * 0.66, 0.012);
}

// --- O corvo-rei -------------------------------------------------------------------------------------

export const AREA_DO_CORVO_REI: Area = { largura: 520, altura: 460, ancoraX: 260, ancoraY: 300 };
export const ANIMACOES_DO_CORVO_REI = { abrir: 5, pairar: 4 } as const;

/** Do tamanho de uma casa, de frente, com as asas abertas em volta de quem o chamou. */
export function corvoRei(animacao: keyof typeof ANIMACOES_DO_CORVO_REI, i: number): Modelo {
  const m = new Modelo();
  const aberta = animacao === 'abrir' ? [0.12, 0.45, 1.12, 1.05, 1][i]! : 1;
  const bate = animacao === 'pairar' ? Math.sin((i / 4) * VOLTA) * 0.2 : 0;
  const sobe = animacao === 'abrir' ? [0.3, 1.2, 2, 2.1, 2.05][i]! : 2.05 + bate * 0.3;
  const corpo = inclinar(mover(base(), [0, sobe, 0]), -0.5);
  m.grupo(0.16)
    .ovo(VEU.corpo, mover(corpo, [0, 0, 0.1]), [0.5, 0.52, 0.8])
    .cone(VEU.corpo, em(corpo, [0, 0.2, 0.55]), em(corpo, [0, 0.62, 1.05]), 0.36, 0.26);
  // A cauda em leque e os farrapos que se desfazem embaixo
  for (let k = -3; k <= 3; k++) {
    m.grupo(0.02);
    pena(m, VEU.corpo, VEU.acesa, em(corpo, [k * 0.1, -0.05, -0.5]), em(corpo, [k * 0.34, -0.25 - 0.06 * Math.abs(k), -2 + 0.1 * Math.abs(k)]), 0.13);
  }
  for (const s of [-1, 1]) {
    const ombro = em(corpo, [s * 0.35, 0.18, 0.4]);
    const a = 0.5 * aberta + bate;
    const cotovelo: V3 = [ombro[0] + s * 1.15 * aberta, ombro[1] + 0.95 * a + 0.15, ombro[2] - 0.15];
    const mao: V3 = [cotovelo[0] + s * 1.15 * aberta, cotovelo[1] + 0.75 * a, cotovelo[2] - 0.3];
    m.grupo(0.1).cone(VEU.corpo, ombro, cotovelo, 0.24, 0.17).cone(VEU.acesa, cotovelo, mao, 0.17, 0.09);
    // As da mão abrem como dedos; as do braço caem como uma capa
    for (let k = 0; k < 9; k++) {
      const u = k / 8;
      const leque = mis(1.25, -1.25, u) * (0.45 + 0.55 * aberta);
      const longe = mis(1.75, 2.15, Math.sin(u * Math.PI));
      m.grupo(0.02);
      pena(m, VEU.corpo, VEU.acesa, mao, [mao[0] + s * Math.cos(leque) * longe * mis(0.35, 1, aberta), mao[1] + Math.sin(leque) * longe, mao[2] - 0.2 - u * 0.25], 0.13, [0, -0.12, 0.05]);
    }
    for (let k = 0; k < 8; k++) {
      const u = k / 7;
      const de: V3 = [mis(ombro[0], mao[0], u), mis(ombro[1], mao[1], u) - 0.03, mis(ombro[2], mao[2], u) - 0.05];
      m.grupo(0.02);
      pena(m, VEU.corpo, k % 2 ? VEU.acesa : VEU.corpo, de, [de[0] + s * 0.28 * u, de[1] - 1.55 - 0.25 * Math.sin(u * 5), de[2] - 0.35], 0.15, [0, 0, 0.1]);
    }
  }
  cabeca(m, tombar(inclinar(mover(corpo, [0, 0.95, 1.2]), 0.62), 0), 0.9, 0.3);
  return m;
}

/** Bico, crista e olhos. Serve ao corvo inteiro e à cabeça que desce sozinha. */
function cabeca(m: Modelo, b: Base, k: number, abre: number): void {
  const p = ([x, y, z]: V3): V3 => em(b, [x * k, y * k, z * k]);
  m.grupo(0.08 * k)
    .ovo(VEU.corpo, mover(b, [0, 0.05 * k, 0]), [0.34 * k, 0.33 * k, 0.44 * k])
    .ovo(VEU.corpo, mover(b, [0, -0.06 * k, -0.3 * k]), [0.34 * k, 0.34 * k, 0.4 * k]);
  // O bico abre em duas lâminas
  const [cima, baixo] = [0.1 * abre, 0.55 * abre];
  m.grupo(0.02).cone(VEU.acesa, p([0, 0.06, 0.36]), p([0, 0.1 + cima, 0.86]), 0.17 * k, 0.1 * k).cone(VEU.acesa, p([0, 0.1 + cima, 0.86]), p([0, -0.14 + cima, 1.2]), 0.1 * k, 0.012 * k);
  m.grupo(0.02).cone(VEU.acesa, p([0, -0.08, 0.34]), p([0, -0.16 - baixo, 1]), 0.13 * k, 0.015 * k, -0.15);
  for (const s of [-1, 1]) {
    m.grupo(0).ovo(VEU.olho, mover(b, [s * 0.27 * k, 0.15 * k, 0.24 * k]), [0.1 * k, 0.075 * k, 0.13 * k]);
    for (let j = 0; j < 4; j++) {
      m.grupo(0.01);
      pena(m, VEU.corpo, VEU.acesa, p([s * (0.08 + j * 0.06), 0.3 - j * 0.06, -0.1]), p([s * (0.12 + j * 0.16), 0.75 - j * 0.16, -0.75 - j * 0.07]), 0.075 * k);
    }
  }
}

export const AREA_DA_CABECA: Area = { largura: 320, altura: 320, ancoraX: 160, ancoraY: 190 };
export const ANIMACOES_DA_CABECA = { descer: 2, morder: 2, sumir: 2 } as const;

/** Só a cabeça e o pescoço, que mergulham do alto em um inimigo. A âncora é onde o bico fecha. */
export function cabecaDoCorvo(animacao: keyof typeof ANIMACOES_DA_CABECA, i: number): Modelo {
  const m = new Modelo();
  const abre = animacao === 'descer' ? 1 - i * 0.1 : animacao === 'morder' ? 0.05 : 0.2;
  const recuo = animacao === 'descer' ? [1.5, 0.55][i]! : animacao === 'morder' ? i * 0.06 : 0.35 + i * 0.3;
  const b = inclinar(base([0, 1.25 + recuo * 0.9, -1.15 - recuo * 0.5]), 0.85);
  cabeca(m, b, 1.35, abre);
  // O pescoço acaba em penas soltas, e cada vez mais magro
  const magro = animacao === 'sumir' ? 0.6 - i * 0.3 : 1;
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * VOLTA;
    m.grupo(0.03);
    pena(m, VEU.corpo, k % 2 ? VEU.acesa : VEU.corpo, em(b, [Math.cos(a) * 0.3, Math.sin(a) * 0.3, -0.35]), em(b, [Math.cos(a) * 0.55 * magro, Math.sin(a) * 0.55 * magro + 0.15, -1.5 - 0.35 * acaso(k, 1, 3)]), 0.19 * magro);
  }
  return m;
}

// --- A serpente do raio ------------------------------------------------------------------------------

export const AREA_DA_SERPENTE: Area = { largura: 180, altura: 180, ancoraX: 90, ancoraY: 90 };
export const ANIMACOES_DA_SERPENTE = { boca: 3 } as const;

/** Cabeça de dragão-raio, com chifres em ziguezague e bigodes. A âncora é o meio da cabeça. */
export function cabecaDaSerpente(i: number): Modelo {
  const m = new Modelo();
  const abre = [0.05, 0.3, 0.6][i]!;
  const k = 1.15;
  const b = base();
  const p = ([x, y, z]: V3): V3 => em(b, [x * k, y * k, z * k]);
  m.grupo(0.08)
    .ovo(RAIO.corpo, base([0, 0.08, -0.05]), [0.36 * k, 0.28 * k, 0.45 * k])
    .cone(RAIO.corpo, p([0, 0.1, 0.25]), p([0, 0.08 + abre * 0.2, 0.9]), 0.25 * k, 0.15 * k)
    .cone(RAIO.corpo, p([0, 0.05, -0.2]), p([0, 0, -0.85]), 0.3 * k, 0.3 * k);
  m.grupo(0.03).cone(RAIO.corpo, p([0, -0.1, 0.1]), p([0, -0.16 - abre * 0.55, 0.78]), 0.17 * k, 0.09 * k, -0.2);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      m.grupo(0).cone(RAIO.olho, p([s * 0.11, 0.02 + abre * 0.16, 0.5 + j * 0.16]), p([s * 0.12, -0.16 + abre * 0.12, 0.52 + j * 0.16]), 0.045, 0.004);
    }
    m.grupo(0).ovo(RAIO.olho, mover(b, [s * 0.24 * k, 0.26 * k, 0.25 * k]), [0.1, 0.08, 0.15]);
    // Chifres que quebram como um raio
    const chifre: V3[] = [[s * 0.16, 0.3, -0.05], [s * 0.42, 0.62, -0.3], [s * 0.3, 0.72, -0.55], [s * 0.66, 1.1, -0.95]];
    m.grupo(0.01);
    for (let j = 1; j < chifre.length; j++) m.cone(RAIO.acesa, p(chifre[j - 1]!), p(chifre[j]!), 0.1 - j * 0.02, j === 3 ? 0.008 : 0.08 - j * 0.02);
    const bigode: V3[] = [[s * 0.14, 0.05, 0.85], [s * 0.5, 0.25, 0.75], [s * 0.72, -0.1, 0.3], [s * 1, 0.1, -0.1]];
    m.grupo(0.01);
    for (let j = 1; j < bigode.length; j++) m.cone(RAIO.acesa, p(bigode[j - 1]!), p(bigode[j]!), 0.045, j === 3 ? 0.006 : 0.04);
    for (let j = 0; j < 3; j++) m.grupo(0.01).cone(RAIO.acesa, p([s * 0.28, 0.12 - j * 0.1, -0.35]), p([s * (0.62 + j * 0.06), 0.3 - j * 0.22, -0.95]), 0.11, 0.008);
  }
  return m;
}

export const AREA_DO_GOMO: Area = { largura: 90, altura: 90, ancoraX: 45, ancoraY: 45 };

/** Um pedaço do corpo: a barriga clara, as costas escuras e uma crista de raios. */
export function gomoDaSerpente(): Modelo {
  const m = new Modelo();
  m.grupo(0.06).cone(RAIO.corpo, [0, 0, -0.35], [0, 0, 0.35], 0.34, 0.34);
  m.grupo(0.04).cone(RAIO.acesa, [0, -0.13, -0.3], [0, -0.13, 0.3], 0.26, 0.26);
  m.grupo(0.01).cone(RAIO.acesa, [0, 0.26, 0.1], [0, 0.78, -0.35], 0.14, 0.006);
  for (const s of [-1, 1]) m.grupo(0.01).cone(RAIO.acesa, [s * 0.26, 0.05, 0.1], [s * 0.66, 0.14, -0.35], 0.1, 0.006);
  return m;
}

// --- A mariposa da lua -------------------------------------------------------------------------------

export const AREA_DA_MARIPOSA: Area = { largura: 260, altura: 240, ancoraX: 130, ancoraY: 125 };
export const QUADROS_DA_MARIPOSA = 6;

/** As asas de cima são dois crescentes; as de baixo acabam em fitas. A âncora é o meio do corpo. */
export function mariposa(i: number): Modelo {
  const m = new Modelo();
  const bate = [0.1, 0.45, 0.8, 0.45, 0, -0.25][i]!;
  m.grupo(0.05)
    .ovo(VEU.corpo, base([0, 0, 0.12]), [0.17, 0.17, 0.3])
    .cone(VEU.acesa, [0, 0, -0.1], [0, -0.05, -0.65], 0.14, 0.04)
    .ovo(VEU.acesa, base([0, 0.06, 0.42]), [0.14, 0.13, 0.14]);
  for (const s of [-1, 1]) {
    const asa = tombar(base(), -s * bate);
    const p = (x: number, y: number, z: number): V3 => em(asa, [s * x, y, z]);
    m.grupo(0).ovo(VEU.olho, base([s * 0.1, 0.09, 0.5]), [0.055, 0.05, 0.06]);
    m.grupo(0.01).cone(VEU.acesa, [s * 0.05, 0.12, 0.5], [s * 0.3, 0.3, 0.86], 0.03, 0.03).cone(VEU.acesa, [s * 0.3, 0.3, 0.86], [s * 0.52, 0.28, 0.9], 0.035, 0.005);
    // A asa de cima é um crescente chato, largo no meio e em ponta dos dois lados
    const GOMOS = 13;
    m.grupo(0.07);
    for (let k = 0; k < GOMOS; k++) {
      const u = k / (GOMOS - 1);
      const a = mis(2.25, -0.85, u);
      const largo = 0.05 + 0.3 * Math.sin(u * Math.PI) ** 0.85;
      const r = 1.28 - largo * 0.8;
      m.ovo(VEU.acesa, { ...asa, o: p(0.62 + Math.cos(a) * r, 0.02, 0.12 + Math.sin(a) * r) }, [largo, 0.045, largo]);
    }
    for (const [u, longe] of [[2.25, 0.5], [-0.85, 0.6]] as const) {
      const [x, z] = [0.62 + Math.cos(u) * 1.24, 0.12 + Math.sin(u) * 1.24];
      const volta = u + (u > 0 ? 1.5 : -1.5);
      m.grupo(0.02).cone(VEU.acesa, p(x, 0.02, z), p(x + Math.cos(volta) * longe, 0.02, z + Math.sin(volta) * longe), 0.07, 0.006);
    }
    // A membrana escura por dentro dele, com um olho pintado
    m.grupo(0.05)
      .ovo(VEU.corpo, { ...asa, o: p(0.72, -0.04, 0.22) }, [0.72, 0.03, 0.66])
      .ovo(VEU.corpo, { ...virar(asa, s * 0.5), o: p(0.56, -0.05, -0.62) }, [0.5, 0.03, 0.5]);
    m.grupo(0).ovo(VEU.acesa, { ...asa, o: p(0.78, 0, 0.18) }, [0.26, 0.03, 0.26]);
    m.grupo(0).ovo(VEU.olho, { ...asa, o: p(0.8, 0.03, 0.18) }, [0.13, 0.03, 0.13]);
    for (let k = 0; k < 2; k++) {
      m.grupo(0.02);
      pena(m, VEU.corpo, VEU.acesa, p(0.4 + k * 0.34, -0.05, -0.95), p(0.42 + k * 0.62, -0.1, -2.05 + k * 0.35), 0.12, [s * 0.14, 0, 0]);
    }
  }
  return m;
}

// --- A vigia da aurora -------------------------------------------------------------------------------

export const AREA_DA_VIGIA: Area = { largura: 520, altura: 480, ancoraX: 260, ancoraY: 340 };
export const ANIMACOES_DA_VIGIA = { mirar: 2, lancar: 3 } as const;

/** Uma guerreira de luz, da cintura para cima, que arremessa a lança por cima de quem a chamou. */
export function vigia(animacao: keyof typeof ANIMACOES_DA_VIGIA, i: number): Modelo {
  const m = new Modelo();
  const mira = animacao === 'mirar';
  // Ela se torce para trás, e solta o corpo inteiro no arremesso
  const torce = mira ? 0.55 + i * 0.1 : [-0.25, -0.6, -0.5][i]!;
  const tronco = inclinar(virar(mover(base(), [0, 1.9, -1.2]), torce), mira ? -0.12 : 0.28);
  m.grupo(0.16)
    .cone(LUZ.corpo, em(tronco, [0, -0.5, 0]), em(tronco, [0, 0.3, 0]), 0.26, 0.42)
    .ovo(LUZ.corpo, mover(tronco, [0, 0.72, 0.02]), [0.82, 0.5, 0.46]);
  // O peitoral dourado e o cinto
  for (const s of [-1, 1]) {
    m.grupo(0.03).cone(LUZ.acesa, em(tronco, [0, 0.12, 0.4]), em(tronco, [s * 0.62, 0.98, 0.36]), 0.09, 0.13).cone(LUZ.acesa, em(tronco, [0, 0.1, 0.4]), em(tronco, [s * 0.34, 0.42, 0.42]), 0.08, 0.02);
    m.grupo(0.02).cone(LUZ.acesa, em(tronco, [0, -0.42, 0.28]), em(tronco, [s * 0.34, -0.38, 0]), 0.09, 0.07);
  }
  // A saia de luz se desfaz antes de tocar o chão
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * VOLTA;
    m.grupo(0.03);
    pena(m, LUZ.corpo, LUZ.acesa, em(tronco, [Math.sin(a) * 0.25, -0.45, Math.cos(a) * 0.25]), em(tronco, [Math.sin(a) * 1.15, -1.8 - 0.3 * acaso(k, 2, 5), Math.cos(a) * 1.15 - (mira ? 0 : 0.5)]), 0.24, [0, 0, -0.12]);
  }
  // Ombreiras em três lâminas
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) m.grupo(0.02).cone(LUZ.acesa, em(tronco, [s * (0.55 + k * 0.06), 0.95 - k * 0.1, 0]), em(tronco, [s * (1.4 + k * 0.05), 1.6 - k * 0.42, -0.15]), 0.27, 0.015);
  const rosto = inclinar(virar(mover(tronco, [0, 1.55, 0.1]), -torce * 0.8), mira ? 0.1 : 0);
  m.grupo(0.05).ovo(LUZ.acesa, mover(rosto, [0, 0.05, 0]), [0.34, 0.4, 0.35]).cone(LUZ.corpo, em(tronco, [0, 1, 0]), em(rosto, [0, -0.2, 0]), 0.19, 0.16);
  m.grupo(0).caixa(LUZ.olho, mover(rosto, [0, 0.02, 0.27]), [0.26, 0.05, 0.1], 0.01);
  // O elmo com asas e a auréola de raios
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    m.grupo(0.01);
    pena(m, LUZ.corpo, LUZ.acesa, em(rosto, [s * 0.24, 0.16 - k * 0.08, -0.05]), em(rosto, [s * (0.55 + k * 0.16), 0.95 - k * 0.26, -0.55]), 0.1);
  }
  for (let k = 0; k < 15; k++) {
    const a = mis(-2.2, 2.2, k / 14);
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const longe = k % 2 ? 1.2 : 1.6;
    m.grupo(0).cone(LUZ.olho, em(rosto, [s * 0.86, 0.1 + c * 0.86, -0.4]), em(rosto, [s * longe, 0.1 + c * longe, -0.42]), 0.075, 0.006);
  }
  // Braço da lança e o outro, que aponta
  const ombro = em(tronco, [-0.72, 0.9, 0]);
  const mao: V3 = mira ? [-1.15, 3.35, -1.85 - i * 0.12] : ([[-0.4, 3.35, 0.35], [-0.1, 2.5, 1.15], [-0.05, 2.3, 1.05]] as const)[i]!;
  const cotovelo: V3 = mira ? [-1.6, 2.85, -1.1] : [(ombro[0] + mao[0]) / 2 - 0.25, (ombro[1] + mao[1]) / 2 + 0.25, (ombro[2] + mao[2]) / 2];
  m.grupo(0.08).cone(LUZ.corpo, ombro, cotovelo, 0.24, 0.19).cone(LUZ.acesa, cotovelo, mao, 0.21, 0.16).ovo(LUZ.acesa, base(mao), [0.2, 0.2, 0.2]);
  const outro = em(tronco, [0.72, 0.9, 0]);
  const aponta: V3 = mira ? [0.75, 2.7, 0.85] : [1.35, 2.2, -1.5];
  m.grupo(0.08).cone(LUZ.corpo, outro, [(outro[0] + aponta[0]) / 2 + 0.2, (outro[1] + aponta[1]) / 2 - 0.1, (outro[2] + aponta[2]) / 2], 0.24, 0.18).cone(LUZ.acesa, [(outro[0] + aponta[0]) / 2 + 0.2, (outro[1] + aponta[1]) / 2 - 0.1, (outro[2] + aponta[2]) / 2], aponta, 0.2, 0.12);
  if (mira) {
    const haste = apontar(mao, [0.1, -0.32, 1], [1, 0, 0]);
    const q = (x: number, y: number, z = 0): V3 => em(haste, [x, y, z]);
    m.grupo(0).cone(LUZ.acesa, q(0, -1.5), q(0, 1.9), 0.07, 0.09);
    m.grupo(0.01).cone(LUZ.olho, q(0, 1.75), q(0, 3), 0.24, 0.01);
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) m.grupo(0.01).cone(LUZ.acesa, q(s * 0.06, 1.75 - k * 0.3), q(s * (0.55 - k * 0.1), 1.35 - k * 0.45), 0.11, 0.008);
  }
  return m;
}

// --- Pedras ------------------------------------------------------------------------------------------

export const AREA_DA_PEDRA: Area = { largura: 40, altura: 40, ancoraX: 20, ancoraY: 20 };
const PEDRA = material('#2a1c14', '#4c3624 #76573a #a37f55 #cfae7c', { grao: [0.12, 16, 20, 16] });

/** Um torrão que o golpe arranca do chão. */
export function pedra(jeito: number, i: number): Modelo {
  const m = new Modelo();
  const b = tombar(inclinar(base(), i * 1.57 + jeito), i * 0.7);
  const t = 0.09 + 0.055 * (jeito % 3);
  m.grupo(0.03).caixa(PEDRA, b, [t, t * 0.75, t * 0.85], 0.04).caixa(PEDRA, mover(virar(b, 0.7), [t * 0.4, t * 0.35, 0]), [t * 0.6, t * 0.55, t * 0.6], 0.03);
  return m;
}
