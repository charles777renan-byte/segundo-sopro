import { pisada, type Galope } from './galope.ts';
import { hex, material, trocasDe, type Material } from './material.ts';
import { Modelo } from './modelo.ts';
import {
  base,
  dobrar,
  em,
  inclinar,
  mis,
  mover,
  rumo,
  som,
  tombar,
  uni,
  vez,
  virar,
  type Base,
  type V3,
} from './vetores.ts';

export const ANIMACOES_DO_RATO = {
  parado: 4,
  correr: 12,
  preparar: 2,
  bote: 2,
  caido: 3,
} as const;
/** A pata vai pouco para trás e volta depressa pelo ar. */
export const GALOPE_DO_RATO: Galope = { metros: 1.8, apoio: 0.24, alto: 0.12 };
export type AnimacaoDoRato = keyof typeof ANIMACOES_DO_RATO;

const VOLTA = Math.PI * 2;

/** O primeiro é o da imagem; os outros são só trocas de cor, para o bando não parecer copiado. */
export const PELOS: readonly Material[] = [
  material('#1f1626', '#33263a #57425a #83687a #b4968e #dec7a8'),
  material('#141a26', '#232c3c #3b4a5c #5f7480 #93a49c #cfd2b4'),
  material('#24130f', '#3e211b #67392a #95593b #c48854 #ebc083'),
];
const PELO = PELOS[0]!;
const BARRIGA = material('#4a3642', '#80656c #b89a92 #e2cdb8');
const ROSADO = material('#4f2030', '#8a4353 #c97478 #f0a99c');
const DENTE = material('#6b6070', '#d6d0c8 #ffffff');
const CORES_DO_OLHO = { L: hex('#ffb03a'), W: hex('#fff2b0') };

export const TROCAS_DE_PELO = trocasDe(PELO, PELOS.slice(1));

interface Pose {
  /** Momento do galope, em voltas. */
  passo: number;
  /** 0 com as patas paradas, 1 no galope inteiro. */
  galope: number;
  altura: number;
  /** Positivo abaixa a frente do corpo. */
  inclinado: number;
  /** Comprimento do corpo: menor que 1 encolhe, maior estica. */
  estica: number;
  cabeca: number;
  boca: number;
  rabo: number;
  /** Rolado para o lado, em radianos: perto de 3 é de barriga para cima. */
  rolado: number;
  /** De 0 a 1: patas soltas, sem apoio. */
  solto: number;
}

function poseDo(animacao: AnimacaoDoRato, i: number): Pose {
  const f = i / ANIMACOES_DO_RATO[animacao];
  const s = Math.sin(VOLTA * f);
  const calma: Pose = {
    passo: 0,
    galope: 0,
    altura: 0.24,
    inclinado: 0,
    estica: 0.94,
    cabeca: 0.12,
    boca: 0,
    rabo: 0.1,
    rolado: 0,
    solto: 0,
  };
  switch (animacao) {
    case 'parado':
      // Fareja: a cabeça sobe e desce
      return { ...calma, passo: f, altura: 0.24 + 0.006 * s, cabeca: 0.1 - 0.12 * Math.max(0, s) };
    case 'correr':
      return {
        ...calma,
        passo: f,
        galope: 1,
        // Dois voos por ciclo: esticado, antes de a frente pousar, e encolhido, antes de a traseira pousar
        altura: 0.26 + 0.03 * Math.cos(2 * VOLTA * (f - 0.4)),
        inclinado: 0.2 * Math.sin(VOLTA * (f + 0.02)),
        estica: 1 + 0.14 * Math.cos(VOLTA * (f + 0.06)),
        cabeca: 0.25 - 0.24 * s,
      };
    case 'preparar':
      // Encolhe para trás e mostra os dentes: é o aviso do bote
      return {
        ...calma,
        altura: 0.2 - 0.02 * i,
        inclinado: -0.12 - 0.1 * i,
        estica: 0.8 - 0.05 * i,
        cabeca: 0.1,
        boca: 0.5 + 0.5 * i,
        rabo: 0.75 + 0.2 * i,
      };
    case 'bote':
      return {
        ...calma,
        passo: 0.05 + 0.05 * i,
        altura: 0.36 - 0.06 * i,
        inclinado: -0.18 + 0.3 * i,
        estica: 1.22,
        cabeca: -0.05,
        boca: 1,
        rabo: 0.2,
        solto: 0.6,
      };
    case 'caido': {
      const [rolado, altura, inclinado] = [[0.7, 0.3, -0.75], [2.2, 0.26, -0.25], [2.75, 0.19, 0.05]][i] as [number, number, number];
      return { ...calma, passo: 0.2 + i * 0.15, altura, inclinado, cabeca: -0.35, boca: 1, rabo: 0.5 - 0.3 * i, rolado, solto: 1 };
    }
  }
}

export function rato(animacao: AnimacaoDoRato, quadro: number): Modelo {
  const pose = poseDo(animacao, quadro);
  const m = new Modelo();
  const centro = inclinar(tombar(base([0, pose.altura, 0]), pose.rolado), pose.inclinado);
  const anca = mover(centro, [0, -0.01, -0.19 * pose.estica]);
  const peito = mover(centro, [0, 0.01, 0.17 * pose.estica]);
  const cabeca = inclinar(mover(peito, [0, 0.074, 0.15]), pose.cabeca);

  m.grupo(0.12)
    .ovo(PELO, anca, [0.19, 0.2, 0.224])
    .ovo(PELO, peito, [0.158, 0.166, 0.184])
    .cone(PELO, em(peito, [0, 0.04, 0.05]), cabeca.o, 0.131, 0.112);
  m.grupo(0).ovo(BARRIGA, mover(centro, [0, -0.084, 0.02]), [0.132, 0.132, 0.28 * pose.estica]);
  desenharCabeca(m, cabeca, pose.boca);

  for (const s of [-1, 1]) {
    pata(m, peito, s, 0.02 * s, [0, 0, -1], pose);
    pata(m, anca, s, 0.42 + 0.03 * s, [0, 0, 1], pose);
  }
  rabo(m, em(anca, [0, 0.02, -0.19]), rumo(centro, [0, 0, -1]), pose);
  return m;
}

function desenharCabeca(m: Modelo, cabeca: Base, boca: number): void {
  const h = (x: number, y: number, z: number) => em(cabeca, [x, y, z]);
  m.grupo(0.05)
    .ovo(PELO, cabeca, [0.128, 0.119, 0.138])
    .cone(PELO, h(0, -0.02, 0.05), h(0, -0.045, 0.238), 0.092, 0.045);
  m.grupo(0).ovo(ROSADO, mover(cabeca, [0, -0.035, 0.288]), [0.036, 0.032, 0.03]);
  const queixo = h(0, -0.075, 0.05);
  const abertura = inclinar(cabeca, 0.25 + boca * 0.55);
  m.grupo(0.03).cone(BARRIGA, h(0, -0.07, 0.056), som(queixo, rumo(abertura, [0, 0, 0.24])), 0.052, 0.026);
  for (const s of [-1, 1]) {
    m.grupo(0).cone(DENTE, h(s * 0.013, -0.07, 0.248), h(s * 0.013, -0.125, 0.252), 0.012, 0.007);
    const orelha = virar(mover(cabeca, [s * 0.118, 0.125, -0.02]), s * 0.3);
    m.grupo(0)
      .ovo(PELO, orelha, [0.104, 0.116, 0.032])
      .ovo(ROSADO, mover(orelha, [0, 0.004, 0.02]), [0.072, 0.084, 0.026], 0.12);
    m.carimbo({
      p: h(s * 0.09, 0.035, 0.09),
      normal: uni(rumo(cabeca, [s * 0.9, 0.25, 0.55])),
      folga: 0.1,
      minimo: 0.12,
      cores: CORES_DO_OLHO,
      desenho: ['WL', 'LL'],
    });
  }
}

function pata(m: Modelo, tronco: Base, s: number, atraso: number, polo: V3, pose: Pose): void {
  const daFrente = polo[2] < 0;
  const raiz = em(tronco, [s * 0.1, -0.06, 0]);
  const t = pose.passo + atraso;
  const { y, z } = pisada(GALOPE_DO_RATO, t);
  // O ponto de apoio não segue o balanço do tronco
  const meio0 = pose.galope ? Math.sign(raiz[2]) * 0.18 : raiz[2];
  const noChao: V3 = [raiz[0] * 1.25, 0.035 + y * pose.galope, meio0 + 0.02 + z * pose.galope];
  // Sem apoio, as da frente se esticam para a frente e as de trás para trás
  const noAr = em(tronco, [s * 0.14, -0.2, daFrente ? 0.2 : -0.2]);
  const alvo = som(vez(noChao, 1 - pose.solto), vez(noAr, pose.solto));
  const { meio, fim } = dobrar(raiz, alvo, 0.17, 0.17, rumo(tronco, polo));
  m.grupo(0.04).cone(PELO, raiz, meio, 0.068, 0.045).cone(PELO, meio, fim, 0.042, 0.03);
  m.grupo(0).cone(ROSADO, fim, som(fim, rumo(tronco, [0, -0.01, 0.055])), 0.034, 0.026);
}

function rabo(m: Modelo, comeco: V3, atras: V3, pose: Pose): void {
  const partes = 8;
  m.grupo(0.02);
  let a = comeco;
  for (let i = 0; i < partes; i++) {
    const u = (i + 1) / partes;
    const onda = VOLTA * (pose.passo - u * 0.9);
    const alto = pose.rabo + 0.55 * u * u + 0.3 * Math.cos(onda) * u;
    let b = som(a, vez(uni(som(atras, [0.45 * Math.sin(onda), alto, 0])), 0.85 / partes));
    b = [b[0], Math.max(0.03, b[1]), b[2]];
    m.cone(ROSADO, a, b, mis(0.036, 0.01, i / partes), mis(0.036, 0.01, u));
    a = b;
  }
}
