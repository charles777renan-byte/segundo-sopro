import type { Material } from '../material.ts';
import type { Modelo } from '../modelo.ts';
import { apontar, mis, rumo, som, uni, vez, type Base, type V3 } from '../vetores.ts';
import type { Pose } from './poses.ts';

const VOLTA = Math.PI * 2;

/** O que mexe um pano. Serve para qualquer personagem, não só para o herói. */
export type Ar = Pick<Pose, 'movimento' | 'vento' | 'lado' | 'onda'> & Partial<Pick<Pose, 'pulo'>>;

/** Quanto a ponta de um pano fica acima ou abaixo de onde estaria: ela segue o corpo com atraso, e mais longe, mais. */
export function peso({ pulo }: Partial<Pick<Pose, 'pulo'>>, k: number): number {
  if (!pulo) return 0;
  const [forca, momento] = pulo;
  return 0.2 * forca * k * (Math.cos(VOLTA * (momento - 0.28 * k)) - Math.cos(VOLTA * momento));
}

/** Para onde o ar leva o pano e o lado dele. Nunca para dentro do corpo quando se anda de costas. */
export function ventoDe({ movimento }: Pick<Ar, 'movimento'>, maisParaFrente: number): { atras: V3; lado: V3 } {
  const [x, z] = [-Math.sin(movimento), -Math.cos(movimento)];
  const atras: V3 = [x, 0, Math.min(z, maisParaFrente)];
  return { atras, lado: [-atras[2] || 0.3, 0, atras[0]] };
}

interface Opcoes {
  fase?: number;
  luz?: number;
}

/** Tira comprida, como a ponta de um cachecol. */
export function fita(
  modelo: Modelo,
  material: Material,
  comeco: V3,
  comprimento: number,
  partes: number,
  [grosso, fino]: readonly [number, number],
  pose: Ar,
  { fase = 0, luz = 0 }: Opcoes = {},
): void {
  const { atras, lado } = ventoDe(pose, 0.2);
  const recuo = Math.max(0, -Math.cos(pose.movimento));
  let a = comeco;
  for (let i = 0; i < partes; i++) {
    const k = (i + 1) / partes;
    const onda = VOLTA * (pose.onda - k * 0.75 + fase);
    const forca = Math.min(1, pose.vento * (0.75 + 0.35 * k));
    const deLado = pose.lado * 0.5 * k + 0.35 * k * Math.sin(onda) + recuo * 0.5;
    const deAltura = -(1.05 - forca) + 0.32 * k * Math.cos(onda) * (0.3 + forca) + peso(pose, k);
    const direcao = uni(som(som(vez(atras, 0.15 + forca), vez(lado, deLado)), [0, deAltura, 0]));
    const b = som(a, vez(direcao, comprimento / partes));
    modelo.cone(material, a, b, mis(grosso, fino, i / partes), mis(grosso, fino, k), luz);
    a = b;
  }
}

/** Pano largo, como a aba de um casaco. Vai de uma largura a outra. */
export function aba(
  modelo: Modelo,
  material: Material,
  comeco: Base,
  [larga, larga2]: readonly [number, number],
  comprimento: number,
  partes: number,
  pose: Ar,
  { fase = 0, abre = 0, grosso = 0.016, solta = 1 }: { fase?: number; abre?: number; grosso?: number; solta?: number } = {},
): void {
  const { atras, lado } = ventoDe(pose, 0);
  const passo = comprimento / partes;
  let o = comeco.o;
  for (let i = 0; i < partes; i++) {
    const k = (i + 1) / partes;
    const onda = VOLTA * (pose.onda - k * 0.6 + fase);
    const forca = Math.min(1.15, pose.vento * solta * (0.55 + 0.5 * k)) * Math.hypot(...atras);
    const deLado = pose.lado * 0.35 * k;
    const direcao = uni(
      som(
        som(rumo(comeco, [abre, 0, 0]), vez(lado, deLado)),
        som(vez(uni(atras), 0.1 + forca * 0.95 + 0.16 * k * Math.cos(onda)), [
          0,
          -(1.12 - forca) + 0.22 * k * Math.sin(onda) * (0.25 + forca) + peso(pose, k) * 1.3,
          0,
        ]),
      ),
    );
    const fim = som(o, vez(direcao, passo));
    const meio = vez(som(o, fim), 0.5);
    const largura = mis(larga, larga2, k) / 2;
    modelo.caixa(material, apontar(meio, vez(direcao, -1), comeco.x), [largura, passo * 0.62, grosso], grosso * 0.9);
    o = fim;
  }
}
