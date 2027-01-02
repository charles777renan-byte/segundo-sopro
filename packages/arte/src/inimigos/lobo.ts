import { pisada, type Galope } from '../galope.ts';
import { hex, material, trocasDe, type Material } from '../material.ts';
import { Modelo } from '../modelo.ts';
import { base, dobrar, em, inclinar, mis, misV, mover, rumo, som, tombar, uni, vez, virar, type Base, type V3 } from '../vetores.ts';
import { poseDoLobo, type AnimacaoDoLobo, type PoseDoLobo } from './lobo.poses.ts';

/** Lobo da névoa: magro e alto, com o lombo e a cauda se desfazendo em fiapos. */
export const PELOS_DO_LOBO: readonly Material[] = [
  material('#14182a', '#252c43 #414c68 #6b7894 #9dabc0 #d3dce6'),
  material('#17131f', '#2a2336 #463b55 #6d6079 #9c8ea1 #d2c6cd'),
  material('#1f1713', '#352a24 #57483d #857261 #b3a08a #ded0b8'),
];
const PELO = PELOS_DO_LOBO[0]!;
export const TROCAS_DO_LOBO = trocasDe(PELO, PELOS_DO_LOBO.slice(1));
const NEVOA = material('#5b6484', '#8791b0 #b2bdd4 #dbe3f0 #f7faff', { leve: 0.7, luz: 0.08 });
const FOCINHO = material('#120f1a', '#1c1826 #322c3f #575066');
const GOELA = material('#2b0f1e', '#4d1a30 #7d2f45 #a94f5c');
const DENTE = material('#6b6880', '#dcdce6 #ffffff', { leve: 0.8 });
const CORES_DO_OLHO = { E: hex('#120f1a'), L: hex('#f4e27a'), W: hex('#fffbe0') };

const VOLTA = Math.PI * 2;

interface Ossos {
  centro: Base;
  peito: Base;
  anca: Base;
  cabeca: Base;
}

function montarLobo(p: PoseDoLobo): Ossos {
  const centro = inclinar(tombar(base([0, p.altura, 0]), p.rolado), p.inclinado);
  // O lombo dobra no meio: a frente e a anca giram para lados contrários
  const peito = mover(inclinar(centro, p.curva * 0.6), [0, 0.02, 0.29 * p.estica]);
  const anca = mover(inclinar(centro, -p.curva * 0.8), [0, 0.02, -0.33 * p.estica]);
  const nuca = virar(inclinar(peito, -0.95 + p.pescoco - p.inclinado * 0.5), p.olharDeLado);
  const cabeca = { ...nuca, o: em(peito, [0, 0.1, 0.1]) };
  const alto = mover(cabeca, [0, 0.03, 0.38]);
  return { centro, peito, anca, cabeca: inclinar(alto, 0.95 - p.pescoco * 0.75 + p.cabeca) };
}

export function lobo(animacao: AnimacaoDoLobo, quadro: number): Modelo {
  const p = poseDoLobo(animacao, quadro);
  const m = new Modelo();
  const { centro, peito, anca, cabeca } = montarLobo(p);

  // Peito fundo e barriga chupada
  m.grupo(0.1)
    .ovo(PELO, mover(peito, [0, -0.03, 0]), [0.145, 0.215, 0.24])
    .cone(PELO, em(peito, [0, 0.02, -0.1]), em(anca, [0, 0.03, 0.05]), 0.15, 0.105)
    .ovo(PELO, anca, [0.125, 0.15, 0.19]);
  // Costelas marcadas
  for (const s of [-1, 1]) {
    for (const k of [0, 1, 2]) {
      const z = -0.06 - k * 0.085;
      m.grupo(0.02).cone(PELO, em(peito, [s * 0.125, 0.07, z]), em(peito, [s * 0.1, -0.1 + k * 0.03, z + 0.035]), 0.022, 0.014, 0.13);
    }
  }
  juba(m, peito, cabeca, p);
  desenharCabeca(m, cabeca, p.boca);
  for (const s of [-1, 1] as const) {
    pataDaFrente(m, peito, s, p);
    pataDeTras(m, anca, s, p);
  }
  fiaposDoLombo(m, centro, peito, anca, p);
  cauda(m, anca, p);
  return m;
}

/** Pescoço grosso de pelo, em mechas que apontam para trás. */
function juba(m: Modelo, peito: Base, cabeca: Base, p: PoseDoLobo): void {
  const nuca = em(cabeca, [0, 0, -0.06]);
  m.grupo(0.06).cone(PELO, em(peito, [0, 0.03, 0.06]), nuca, 0.17, 0.105);
  m.grupo(0.03);
  for (let k = 0; k < 10; k++) {
    const a = (VOLTA * k) / 10 + 0.3;
    const volta: V3 = [Math.sin(a), Math.cos(a), 0];
    const raiz = som(misV(em(peito, [0, 0.03, 0.08]), nuca, 0.6), rumo(cabeca, vez(volta, 0.1)));
    const ponta = som(raiz, rumo(peito, [volta[0] * 0.09, volta[1] * 0.09 + 0.02, -0.2 - 0.05 * (k % 2)]));
    m.cone(PELO, raiz, ponta, 0.062, 0.008, 0.06);
  }
  // Topete da nuca: levanta quando ele ameaça
  m.grupo(0.02);
  for (const [z, x] of [[0.02, 0.03], [-0.06, -0.03], [-0.14, 0.02]] as const) {
    const raiz = em(cabeca, [x, 0.08, z - 0.03]);
    m.cone(PELO, raiz, som(raiz, rumo(peito, [x, 0.08 + 0.14 * p.ericado, -0.17])), 0.045, 0.006, 0.1);
  }
}

function desenharCabeca(m: Modelo, cabeca: Base, boca: number): void {
  const h = (x: number, y: number, z: number) => em(cabeca, [x, y, z]);
  m.grupo(0.04)
    .ovo(PELO, cabeca, [0.112, 0.1, 0.13])
    .cone(PELO, h(0, 0.0, 0.07), h(0, -0.035, 0.3), 0.078, 0.042);
  m.grupo(0).ovo(FOCINHO, mover(cabeca, [0, -0.012, 0.335]), [0.034, 0.028, 0.026]);
  // Bochechas pontudas, que alargam a cara
  for (const s of [-1, 1]) m.grupo(0.03).cone(PELO, h(s * 0.08, -0.03, 0.02), h(s * 0.17, -0.09, -0.09), 0.055, 0.008, 0.08);
  const abertura = inclinar(mover(cabeca, [0, -0.055, 0.03]), 0.12 + boca * 0.55);
  m.grupo(0.02).cone(PELO, abertura.o, em(abertura, [0, 0, 0.25]), 0.05, 0.024, -0.12);
  if (boca > 0.2) {
    m.grupo(0.01).cone(GOELA, em(abertura, [0, 0.03, 0.03]), em(abertura, [0, 0.024, 0.22]), 0.04, 0.02);
    for (const s of [-1, 1]) {
      m.grupo(0).cone(DENTE, h(s * 0.027, -0.06, 0.285), h(s * 0.027, -0.13, 0.285), 0.015, 0.005);
      m.grupo(0).cone(DENTE, em(abertura, [s * 0.022, 0.01, 0.23]), em(abertura, [s * 0.022, 0.065, 0.235]), 0.012, 0.005);
    }
  }
  for (const s of [-1, 1]) {
    const raiz = h(s * 0.07, 0.065, -0.03);
    m.grupo(0.015).cone(PELO, raiz, h(s * 0.115, 0.235, -0.08), 0.052, 0.008);
    m.grupo(0).cone(FOCINHO, h(s * 0.077, 0.085, 0.002), h(s * 0.108, 0.18, -0.045), 0.026, 0.008);
    m.carimbo({
      p: h(s * 0.066, 0.03, 0.1),
      normal: uni(rumo(cabeca, [s * 0.85, 0.3, 0.6])),
      folga: 0.09,
      minimo: 0.12,
      cores: CORES_DO_OLHO,
      // Olho rasgado, com a ponta de fora mais alta
      desenho: (frente, lado) => (frente < 0.45 ? ['LE'] : lado * s >= 0 ? ['.EE', 'WLE'] : ['EE.', 'ELW']),
    });
  }
}

export const GALOPE_DO_LOBO: Galope = { metros: 3.1, apoio: 0.2, alto: 0.24 };
/** O meio do passo das patas da frente e de trás, em metros: não segue o balanço do tronco. */
const PASSO = { frente: 0.36, tras: -0.42 };

function pataDaFrente(m: Modelo, peito: Base, s: 1 | -1, p: PoseDoLobo): void {
  const ombro = em(peito, [s * 0.09, -0.04, 0.05]);
  const { y, z } = pisada(GALOPE_DO_LOBO, p.passo + 0.045 * s);
  const parada = 0.06 * s;
  const noChao: V3 = p.galope ? [ombro[0] * 1.05, 0.045 + y, PASSO.frente + z] : [ombro[0] * 1.05, 0.045, ombro[2] + 0.02 + parada];
  const noAr = em(peito, [s * 0.1, p.frente[0] - 0.04 * s, p.frente[1] + 0.05 * s]);
  const alvo = misV(noChao, noAr, p.solto);
  const { meio, fim } = dobrar(ombro, alvo, 0.34, 0.37, rumo(peito, [0, 0, -1]));
  m.grupo(0.05).cone(PELO, ombro, meio, 0.088, 0.048).cone(PELO, meio, fim, 0.044, 0.03);
  // Tufo do cotovelo
  m.cone(PELO, meio, som(meio, rumo(peito, [0, 0.02, -0.12])), 0.036, 0.006);
  pe(m, fim, peito, p);
}

function pataDeTras(m: Modelo, anca: Base, s: 1 | -1, p: PoseDoLobo): void {
  const quadril = em(anca, [s * 0.08, -0.02, -0.03]);
  const { y, z } = pisada(GALOPE_DO_LOBO, p.passo + 0.5 + 0.045 * s);
  const parada = -0.07 * s;
  const noChao: V3 = p.galope ? [quadril[0] * 1.1, 0.045 + y, PASSO.tras + z] : [quadril[0] * 1.1, 0.045, quadril[2] - 0.1 + parada];
  const noAr = em(anca, [s * 0.09, p.tras[0] + 0.04 * s, p.tras[1] - 0.05 * s]);
  const alvo = misV(noChao, noAr, p.solto);
  // O jarrete fica atrás e acima do pé: é o que dá o desenho de lobo
  const jarrete = som(alvo, misV([0, 0.2, -0.13 - y * 0.6], rumo(anca, [0, 0.14, -0.15]), p.solto));
  const { meio, fim } = dobrar(quadril, jarrete, 0.3, 0.32, rumo(anca, [0, 0.1, 1]));
  m.grupo(0.06).cone(PELO, quadril, meio, 0.118, 0.062).cone(PELO, meio, fim, 0.058, 0.036).cone(PELO, fim, alvo, 0.036, 0.029);
  pe(m, alvo, anca, p);
}

function pe(m: Modelo, o: V3, tronco: Base, p: PoseDoLobo): void {
  const frente = p.solto > 0.5 ? rumo(tronco, [0, -0.05, 0.07]) : ([0, -0.012, 0.075] as V3);
  m.grupo(0.02).cone(PELO, o, som(o, frente), 0.04, 0.034, 0.08);
}

/** O pelo do lombo sai em pontas que viram névoa e se soltam. */
function fiaposDoLombo(m: Modelo, centro: Base, peito: Base, anca: Base, p: PoseDoLobo): void {
  const quantos = 9;
  for (let k = 0; k < quantos; k++) {
    const u = k / (quantos - 1);
    const espinha = u < 0.5 ? misV(em(peito, [0, 0.15, 0.06]), em(centro, [0, 0.13, 0]), u * 2) : misV(em(centro, [0, 0.13, 0]), em(anca, [0, 0.12, -0.1]), u * 2 - 1);
    const s = k % 2 ? 1 : -1;
    const onda = Math.sin(VOLTA * (p.onda - u * 1.4));
    const sobe = mis(0.2, 0.75, p.ericado) - 0.12 * p.vento + 0.08 * onda;
    const comprido = 0.24 + 0.06 * ((k * 7) % 3) + 0.05 * onda + 0.14 * p.desfeito;
    const direcao = uni(rumo(centro, [s * 0.28, sobe, -0.55 - 0.35 * p.vento]));
    const raiz = som(espinha, rumo(centro, [s * 0.035, -0.02, 0]));
    const meio = som(raiz, vez(direcao, comprido * 0.55));
    const ponta = som(som(raiz, vez(direcao, comprido)), rumo(centro, [0, 0.05 + 0.03 * onda, 0]));
    m.grupo(0.03).cone(PELO, raiz, meio, 0.06, 0.034, 0.08);
    m.grupo(0.02).cone(NEVOA, meio, ponta, 0.036, 0.008);
    if (k % 3 === 1 || p.desfeito > 0.3) floco(m, som(ponta, vez(direcao, 0.08 + 0.05 * p.desfeito)), 0.026 + 0.014 * p.desfeito);
  }
}

function floco(m: Modelo, o: V3, raio: number): void {
  m.grupo(0).ovo(NEVOA, base(o), [raio, raio, raio]);
}

function cauda(m: Modelo, anca: Base, p: PoseDoLobo): void {
  const partes = 7;
  let a = em(anca, [0, 0.07, -0.15]);
  for (let i = 0; i < partes; i++) {
    const u = (i + 1) / partes;
    const onda = VOLTA * (p.onda - u * 0.8);
    const desce = mis(-1.5, 0.1, Math.min(1, p.cauda)) + Math.max(0, p.cauda - 1) * 1.6 + 0.6 * u * u;
    const direcao = uni(rumo(anca, [0.38 * u * Math.sin(onda), desce + 0.22 * u * Math.cos(onda), -1]));
    let b = som(a, vez(direcao, 0.125));
    b = [b[0], Math.max(0.05, b[1]), b[2]];
    const grosso = (t: number) => 0.045 + 0.06 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.06)) ** 0.8;
    const nevoa = i >= 4 - p.desfeito * 2;
    m.grupo(0.03).cone(nevoa ? NEVOA : PELO, a, b, grosso((i + 0.1) / partes), i === partes - 1 ? 0.012 : grosso(u));
    // Mechas que escapam da cauda, uma de cada lado
    const s = i % 2 ? 1 : -1;
    if (i > 0) {
      const ponta = som(b, rumo(anca, [s * 0.13, 0.1 + 0.04 * Math.sin(onda), -0.13]));
      m.cone(i >= 2 ? NEVOA : PELO, a, ponta, grosso(u) * 0.62, 0.007);
      if (i > 3) floco(m, som(ponta, rumo(anca, [s * 0.05, 0.06, -0.08])), 0.024);
    }
    a = b;
  }
}
