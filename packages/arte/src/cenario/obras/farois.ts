import { acaso } from '../../material.ts';
import { som, type V3 } from '../../vetores.ts';
import { arcoDePontos, curva } from '../cobertura.ts';
import { caixa } from '../construcao.ts';
import { degrau, hera, lampiao, paredes } from '../fachada.ts';
import { liso, type Obra, type Pintor } from '../obra.ts';
import { capim, estandarte, labareda } from '../pecas.ts';
import { comRecortes, janela, pedras, porta, PY } from '../texturas.ts';
import * as T from '../tintas.ts';

// Os Faróis: torres dos Primevos, mais velhas que a cidade, com a luz que traz de volta quem caiu.

const pedra = (semente: number, luz = 0) => pedras(T.PEDRA_PRIMEVA, { fiada: 0.42, menor: 0.55, maior: 1, semente, luz, variacao: 0.13, junta: 0.17 });

/** Faixa de marcas acesas, igual à dos portais: um traço alto, um ponto, um traço baixo. */
const marcas = (v: number, passo = 0.3): Pintor => (u, h) => {
  const y = h - v;
  if (y < -0.24 || y > 0.24) return undefined;
  if (Math.abs(y) > 0.24 - 1.3 * PY) return { m: T.PEDRA_PRIMEVA, luz: y > 0 ? -0.12 : 0.16 };
  const casa = Math.floor(u / passo + 100);
  const x = u / passo + 100 - casa;
  const tipo = Math.floor(acaso(casa, 1, 77) * 4);
  const lado = Math.abs(x - 0.5) * passo;
  // Losango, três pontos, lua deitada e par de traços: nada que pareça letra
  const dentro = [
    Math.abs(lado + Math.abs(y) * 0.8 - 0.1) < 0.028,
    lado < 0.03 && Math.abs(((y + 0.15) / 0.1) % 1 - 0.5) < 0.32 && Math.abs(y) < 0.15,
    Math.abs(Math.hypot(lado, y - 0.05) - 0.1) < 0.028 && y < 0.05,
    Math.abs(lado - 0.055) < 0.022 && Math.abs(y) < 0.13,
  ][tipo];
  return dentro ? { m: T.LUZ_ANTIGA, aceso: true, luz: 0.72 } : { m: T.PEDRA_PRIMEVA, luz: -0.1 };
};

const sobre = (fundo: Pintor, ...acima: readonly Pintor[]): Pintor => (u, v, q) => {
  for (const pintor of acima) {
    const pingo = pintor(u, v, q);
    if (pingo) return pingo;
  }
  return fundo(u, v, q);
};

/** Anel deitado, de ouro. */
function aro(o: Obra, [x, y, z]: V3, r: number, grosso: number): void {
  const pontos = arcoDePontos(20, (f): V3 => [x + Math.sin(f * Math.PI * 2) * r, y, z + Math.cos(f * Math.PI * 2) * r]);
  o.junto(() => pontos.slice(1).forEach((p, i) => o.barra(pontos[i]!, p, grosso, liso(T.OURO, 0.04))));
}

/** As quatro garras de pedra que guardam a chama, com a ponta de ouro. */
function garras(o: Obra, y: number, r: number, alto: number, grosso: number): void {
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const em = (f: number): V3 => {
      const abre = r * (1 + 0.34 * Math.sin(f * Math.PI * 0.95) - 0.62 * f * f);
      return [Math.sin(a) * abre, y + f * alto, Math.cos(a) * abre];
    };
    curva(o, arcoDePontos(9, em), grosso, grosso * 0.36, liso(T.PEDRA_PRIMEVA, 0.02));
    const ponta = em(1);
    o.bola(som(ponta, [0, grosso * 0.3, 0]), [grosso * 0.62, grosso * 0.8, grosso * 0.62], liso(T.OURO, 0.1));
    o.bola(em(0.02), [grosso * 1.5, grosso * 1.1, grosso * 1.5], liso(T.PEDRA_PRIMEVA, 0.04));
  }
}

export function farol(o: Obra): void {
  // Três degraus largos e o embasamento quadrado
  const [x, z] = [[-2.45, 2.45], [-2.45, 2.45]] as const;
  for (const [i, lado] of [6, 5.66, 5.32].entries()) caixa(o, [0, i * 0.15, 0], [lado, 0.15, lado], { topo: liso(T.PEDRA_PRIMEVA, 0.02), x: liso(T.PEDRA_PRIMEVA, -0.04), z: liso(T.PEDRA_PRIMEVA, -0.02) });
  const pe = 0.45;
  const { naX, naZ } = paredes(x, z, pe);
  const baixo = sobre(pedra(2), marcas(2.02));
  caixa(o, [0, pe, 0], [4.9, 2.4, 4.9], {
    z: comRecortes(baixo, [porta(1.8, 1.3, 1.62, { dupla: true, m: T.PANO_AZUL, batente: T.OURO, aro: 0.13 })]),
    x: comRecortes(baixo, [janela(0.75, 0.5, 0.66, 1.15, { arco: true, caixilho: T.OURO, vidros: [2, 3] }), janela(3.5, 0.5, 0.66, 1.15, { arco: true, caixilho: T.OURO, vidros: [2, 3] })]),
    topo: liso(T.PEDRA_PRIMEVA),
  });
  caixa(o, [0, pe + 2.4, 0], [5.2, 0.2, 5.2], liso(T.PEDRA_PRIMEVA, 0.06));
  // Contrafortes nas quinas, com ponta de ouro
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1]] as const) {
    caixa(o, [a * 2.36, pe, b * 2.36], [0.74, 2.75, 0.74], pedra(5));
    caixa(o, [a * 2.36, pe + 2.75, b * 2.36], [0.86, 0.14, 0.86], liso(T.PEDRA_PRIMEVA, 0.08));
    o.tronco([a * 2.36, pe + 2.89, b * 2.36], 0.85, 0.32, 0.03, liso(T.TELHA_AZUL, 0.04));
    o.bola([a * 2.36, pe + 3.8, b * 2.36], [0.1, 0.12, 0.1], liso(T.OURO, 0.1));
  }
  // O fuste, que afina em duas partes
  const y1 = pe + 2.6;
  const corpo1 = sobre(pedra(7), marcas(0.5, 0.34));
  const seteiras = (raio: number, alturas: readonly (readonly [giro: number, v: number])[], fundo: Pintor) =>
    comRecortes(fundo, alturas.map(([g, v]) => janela(g * raio - 0.25, v, 0.5, 1.05, { arco: true, caixilho: T.OURO, vidros: [1, 2] })));
  o.tronco([0, y1, 0], 0.3, 2.24, 2.1, liso(T.PEDRA_PRIMEVA, 0.06));
  o.tronco([0, y1 + 0.3, 0], 2.9, 1.95, 1.66, seteiras(1.95, [[1.35, 1.2]], corpo1));
  o.tronco([0, y1 + 3.2, 0], 0.2, 1.8, 1.8, liso(T.OURO, 0));
  o.disco([0, y1 + 3.4, 0], 1.8, liso(T.PEDRA_PRIMEVA, 0.08));
  o.tronco([0, y1 + 3.4, 0], 2.9, 1.56, 1.32, seteiras(1.56, [[0.25, 1], [1.3, 1]], sobre(pedra(9), marcas(2.5, 0.3))));
  // Estandarte na parte de baixo do fuste
  const g = 0.3;
  const noFuste = (r: number): V3 => [Math.sin(g) * r, 0, Math.cos(g) * r];
  const lado: V3 = [Math.cos(g), 0, -Math.sin(g)];
  const canto = som(noFuste(2.02), [-lado[0] * 0.5, y1 + 0.78, -lado[2] * 0.5]);
  o.placa(canto, lado, [0, 1, 0], [1, 2.05], estandarte(1, 2.05, T.PANO_AZUL, 1.3), { vazada: true });
  o.barra(som(canto, [-lado[0] * 0.1, 2.05, -lado[2] * 0.1]), som(canto, [lado[0] * 1.1, 2.05, lado[2] * 1.1]), 0.05, liso(T.OURO));
  // A sacada que segura a chama
  const y2 = y1 + 6.3;
  o.tronco([0, y2 - 0.35, 0], 0.5, 1.36, 2, (u, v) => ({ m: T.PEDRA_PRIMEVA, luz: v > 0.42 ? 0.1 : Math.abs(((u / 0.4) % 1 + 1) % 1 - 0.5) < 0.12 ? -0.16 : 0 }));
  o.tronco([0, y2 + 0.15, 0], 0.16, 2.04, 2.04, liso(T.OURO, 0.02));
  o.disco([0, y2 + 0.31, 0], 2.04, (u, v) => ({ m: T.PEDRA_PRIMEVA, luz: Math.hypot(u, v) > 1.94 ? 0.1 : 0.04 }));
  const guarda: Pintor = (u, v) => {
    const casa = (((u / 0.3) % 1) + 1) % 1;
    return v > 0.38 || v < 0.06 || casa < 0.3 ? { m: T.PEDRA_PRIMEVA, luz: v > 0.38 ? 0.12 : 0 } : undefined;
  };
  o.tronco([0, y2 + 0.31, 0], 0.48, 1.94, 1.94, guarda, { vazada: true });
  // A taça e a chama
  const y3 = y2 + 0.3;
  o.tronco([0, y3, 0], 0.5, 0.5, 0.95, liso(T.OURO));
  o.disco([0, y3 + 0.48, 0], 0.92, () => ({ m: T.FOGO, aceso: true, luz: 0.5 }));
  garras(o, y3, 1.45, 3.75, 0.24);
  aro(o, [0, y3 + 2.2, 0], 1.62, 0.07);
  labareda(o, [0, y3 + 0.42, 0], 1.7, 3.15, 0.12);
  labareda(o, [-0.28, y3 + 0.42, 0.42], 0.85, 1.9, 0.55);
  labareda(o, [0.5, y3 + 0.42, 0.05], 0.8, 1.6, 0.3);
  // Fagulhas que se soltam
  for (const [a, b, c] of [[-0.5, 3, 0.2], [0.42, 3.3, 0.1], [0.1, 3.62, 0], [-0.95, 2.3, 0.3], [0.95, 2.6, 0]] as const) {
    o.bola([a, y3 + b, c], [0.05, 0.05, 0.05], () => ({ m: T.FOGO, aceso: true, luz: 0.7 }));
  }
  degrau(o, { ...naZ, o: [naZ.o[0], 0, 2.66] }, 2.45, 1.9, 2);
  for (const u of [1.3, 3.6]) lampiao(o, naZ, u, 1.72);
  hera(o, naX, [[4.7, 0.3, 0.3], [4.75, 0.8, 0.3], [4.6, 1.35, 0.26]], 4);
  capim(o, [[3.02, 2.2], [3.02, -1.4], [-2.2, 3.02]], 4);
}

export function farolPequeno(o: Obra): void {
  for (const [i, lado] of [2, 1.74].entries()) caixa(o, [0, i * 0.14, 0], [lado, 0.14, lado], liso(T.PEDRA_PRIMEVA, 0));
  const corpo = sobre(pedra(3), marcas(1.15, 0.28));
  caixa(o, [0, 0.28, 0], [1.34, 0.52, 1.34], pedra(4));
  caixa(o, [0, 0.8, 0], [1.48, 0.1, 1.48], liso(T.PEDRA_PRIMEVA, 0.07));
  o.tronco([0, 0.9, 0], 1.55, 0.56, 0.42, corpo);
  o.tronco([0, 2.4, 0], 0.26, 0.42, 0.78, liso(T.PEDRA_PRIMEVA, 0.02));
  o.tronco([0, 2.66, 0], 0.1, 0.8, 0.8, liso(T.OURO));
  o.disco([0, 2.76, 0], 0.8, (u, v) => (Math.hypot(u, v) < 0.5 ? { m: T.FOGO, aceso: true, luz: 0.5 } : { m: T.PEDRA_PRIMEVA, luz: 0.08 }));
  garras(o, 2.74, 0.6, 1.6, 0.12);
  aro(o, [0, 3.66, 0], 0.68, 0.042);
  labareda(o, [0, 2.78, 0], 0.72, 1.3, 0.2);
  const lado: V3 = [1, 0, 0];
  o.placa([-0.25, 0.98, 0.6], lado, [0, 1, 0], [0.5, 1.15], estandarte(0.5, 1.15, T.PANO_AZUL, 0.72), { vazada: true });
  capim(o, [[1.03, 0.6], [0.4, 1.03], [-0.8, 1.03]], 6);
}

