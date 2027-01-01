import { material } from '../material.ts';
import type { Modelo } from '../modelo.ts';
import { base, mis, misV, som, vez, type V3 } from '../vetores.ts';
import { VOLTA } from './almas.ts';

// As duas coisas que a Rezadeira carrega: o rosário de contas grandes e a vela.

const CONTA = material('#3b2c22', '#8a7455 #c8b288 #f0e3be #fffdf0', { leve: 0.6 });
/** A cada quatro contas, uma vinho. */
const CONTA_MAIOR = material('#2e0f1c', '#64203a #96405a #c97f8c', { leve: 0.5 });
const CERA = material('#5c4a38', '#b9a480 #e3d4ae #fbf4da', { leve: 0.6 });
const CHAMA = material('#a06a14', '#eeb03c #ffdc6c #fff8d2', { leve: 1, luz: 0.25 });
const FUMACA = material('#4b4754', '#77727f #a09ba6 #c9c5cb', { leve: 0.8 });

function conta(m: Modelo, o: V3, k: number): void {
  const grande = k % 4 === 0;
  const raio = grande ? 0.058 : 0.044;
  m.grupo(0).ovo(grande ? CONTA_MAIOR : CONTA, base(o), [raio, raio, raio]);
}

/** A medalha é uma argola com uma conta no meio. */
function medalha(m: Modelo, o: V3): void {
  m.grupo(0);
  for (let k = 0; k < 8; k++) {
    const ponto = (j: number): V3 => som(o, [Math.sin((VOLTA * j) / 8) * 0.075, Math.cos((VOLTA * j) / 8) * 0.085, 0]);
    m.cone(CONTA, ponto(k), ponto(k + 1), 0.022, 0.022);
  }
}

/** Pende da mão em duas pernas que se juntam embaixo; o balanço atrasa a ponta. */
export function rosarioPendurado(m: Modelo, mao: V3, balanco: number, comprimento = 0.62): void {
  const contas = 13;
  for (let k = 0; k < contas; k++) {
    const a = (k / (contas - 1)) * Math.PI;
    const desce = Math.sin(a);
    const o = som(mao, [Math.cos(a) * 0.085 + balanco * desce * desce, -0.05 - desce * (comprimento - 0.1), 0.05 + 0.02 * desce]);
    conta(m, [o[0], Math.max(0.05, o[1]), o[2]], k);
  }
  const ponta = som(mao, [balanco * 1.25, -comprimento - 0.07, 0.07]);
  if (ponta[1] > 0.1) medalha(m, ponta);
}

/** Um arco de contas que sobe de uma mão à outra por cima da cabeça e corre devagar. */
export function rosarioNoAr(m: Modelo, de: V3, ate: V3, onda: number): void {
  const contas = 15;
  for (let k = 0; k < contas; k++) {
    const t = (k + (onda * 4) % 1) / contas;
    const alto = Math.sin(Math.PI * t) * 0.5;
    const treme = 0.03 * Math.sin(VOLTA * (onda + k * 0.3));
    conta(m, som(misV(de, ate, t), [0, 0.08 + alto + treme, -0.1 * Math.sin(Math.PI * t)]), k - Math.floor(onda * 4));
  }
}

export function contasNoChao(m: Modelo): void {
  for (let k = 0; k < 12; k++) {
    const a = -0.5 + k * 0.21;
    const longe = 0.5 + 0.1 * Math.sin(k * 2.4);
    conta(m, [Math.sin(a) * longe * 1.1 - 0.12, 0.045, Math.cos(a) * longe + 0.1], k);
  }
}

/** Vela grossa, com a cera escorrida. A chama pende para o lado do vento. */
export function vela(m: Modelo, mao: V3, chama: number, sopro: number): void {
  const [pe, topo] = [som(mao, [0, -0.1, 0.02]), som(mao, [0, 0.2, 0.02])];
  m.grupo(0.01).cone(CERA, pe, topo, 0.046, 0.042);
  for (const [x, z, y] of [[0.035, 0.02, 0.1], [-0.02, 0.035, 0.05], [-0.03, -0.02, 0.12]] as const) {
    m.cone(CERA, som(topo, [x, 0, z]), som(topo, [x * 1.15, -y, z * 1.15]), 0.018, 0.024, 0.08);
  }
  const pavio = som(topo, [0, 0.05, 0]);
  if (chama > 0) {
    const ponta = som(pavio, [sopro * 0.1, 0.15 * chama + 0.03, -Math.abs(sopro) * 0.03]);
    m.grupo(0.02).cone(CHAMA, som(pavio, [0, 0.015, 0]), ponta, 0.05 * Math.sqrt(chama), 0.008, 0.1);
    return;
  }
  fumaca(m, pavio);
}

export function velaCaida(m: Modelo, o: V3): void {
  m.grupo(0.01).cone(CERA, o, som(o, [0.26, 0, 0.14]), 0.046, 0.042);
  m.cone(CERA, som(o, [0.24, -0.02, 0.13]), som(o, [0.36, -0.035, 0.2]), 0.05, 0.02, 0.08);
  fumaca(m, som(o, [0.28, 0.04, 0.15]));
}

function fumaca(m: Modelo, o: V3): void {
  let a = o;
  m.grupo(0.01);
  for (let k = 0; k < 4; k++) {
    const b = som(a, vez([k % 2 ? -0.5 : 0.5, 1, 0], 0.07));
    m.cone(FUMACA, a, b, mis(0.014, 0.024, k / 4), mis(0.014, 0.024, (k + 1) / 4) * (k === 3 ? 0.3 : 1));
    a = b;
  }
}
