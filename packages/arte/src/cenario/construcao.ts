import type { Material } from '../material.ts';
import { base, som, vez, type V3 } from '../vetores.ts';
import { liso, type Obra, type Pintor } from './obra.ts';
import { PX, PY, pedras, reboco, telhas } from './texturas.ts';
import { CANTARIA, VIGA } from './tintas.ts';

// As partes que se repetem nos prédios: corpo, telhado, chaminé, degrau.

export type Eixo = 'x' | 'z';

/** Meia água do telhado, do alto para a beira: distância da cumeeira e altura acima da beira. */
export type Perfil = readonly (readonly [longe: number, sobe: number])[];

/** Água que abre um pouco na beira: o telhado de conto de fadas de Halmere. */
export const aguaAberta = (meia: number, alto: number): Perfil => [[0, alto], [meia * 0.7, alto * 0.22], [meia, 0]];
export const aguaReta = (meia: number, alto: number): Perfil => [[0, alto], [meia, 0]];

export function alturaDoPerfil(perfil: Perfil, longe: number): number {
  for (let i = 1; i < perfil.length; i++) {
    const [[d0, h0], [d1, h1]] = [perfil[i - 1]!, perfil[i]!];
    if (longe <= d1) return h0 + ((h1 - h0) * (longe - d0)) / (d1 - d0);
  }
  return perfil.at(-1)![1];
}

export interface Telhado {
  centro: readonly [x: number, z: number];
  /** Direção da cumeeira. */
  eixo: Eixo;
  /** De ponta a ponta, com o que passa da parede. */
  comprimento: number;
  perfil: Perfil;
  /** Altura da beira. */
  y: number;
  /** Recebe o tamanho da água, do alto até a beira. */
  pintar: (agua: number) => Pintor;
  beira?: Material;
  /** Sem cumeeira, a emenda fica à mostra. */
  cumeeira?: Material | undefined;
  grossura?: number;
  /** Sem parede embaixo: a tábua da empena aparece só do lado da frente. */
  solto?: boolean;
  /** Onde o telhado não existe: outra parte do prédio ocupa o lugar. */
  falta?: (p: V3) => boolean;
}

const EIXOS: Record<Eixo, { ao: V3; fora: V3 }> = {
  x: { ao: [1, 0, 0], fora: [0, 0, 1] },
  z: { ao: [0, 0, 1], fora: [1, 0, 0] },
};
const SOBE: V3 = [0, 1, 0];

export function telhado(o: Obra, { centro: [cx, cz], eixo, comprimento, perfil, y, pintar, beira = VIGA, cumeeira, grossura = 0.15, solto = false, falta }: Telhado): void {
  const sobra = (pintura: Pintor): Pintor => (falta ? (u, v, q) => (falta(q.p) ? undefined : pintura(u, v, q)) : pintura);
  const furado = { vazada: falta !== undefined };
  const { ao, fora } = EIXOS[eixo];
  const ponta = (longe: number, sobe: number, s: number, fim: number): V3 =>
    som(som([cx, y + sobe, cz], vez(fora, longe * s)), vez(ao, (comprimento / 2) * fim));
  const trechos = perfil.slice(1).map((ate, i) => {
    const de = perfil[i]!;
    return { de, ate, tamanho: Math.hypot(ate[0] - de[0], ate[1] - de[1]) };
  });
  const agua = trechos.reduce((soma, t) => soma + t.tamanho, 0);
  const pintor = pintar(agua);
  o.junto(() => {
    for (const s of [-1, 1]) {
      let desceu = 0;
      for (const { de, ate, tamanho } of trechos) {
        const antes = desceu;
        const desce: V3 = vez(som(vez(fora, (ate[0] - de[0]) * s), [0, ate[1] - de[1], 0]), 1 / tamanho);
        o.placa(ponta(de[0], de[1], s, -1), ao, desce, [comprimento, tamanho], sobra((u, v, toque) => pintor(u + (s > 0 ? 0 : 31.7), v + antes, toque)), { vazada: true });
        desceu += tamanho;
      }
    }
  });
  const [largo] = perfil.at(-1)!;
  // A grossura do telhado: a testa na beira e a tábua que acompanha a empena
  o.junto(() => {
    o.placa(ponta(largo, -grossura, 1, -1), ao, SOBE, [comprimento, grossura], sobra((_, v) => ({ m: beira, luz: v > grossura - PY ? 0.14 : -0.06 })), furado);
    const meia = (s: number, desce: number) => perfil.map(([d, h]): [number, number] => [d * s, h - desce]);
    const baixo = grossura * 1.5;
    const atras = solto ? [] : meia(-1, 0).toReversed();
    const contorno = [...atras, ...meia(1, 0), ...meia(1, baixo).toReversed(), ...(solto ? [] : meia(-1, baixo))];
    o.placa(ponta(0, 0, 1, 1), fora, SOBE, contorno, sobra((d, v) => ({ m: beira, luz: alturaDoPerfil(perfil, Math.abs(d)) - v < 1.6 * PY ? 0.2 : 0.02 })), furado);
  });
  if (cumeeira) {
    const r = 0.1;
    o.barra(ponta(0, perfil[0]![1] - 0.02, 1, -1), ponta(0, perfil[0]![1] - 0.02, 1, 1), r, (u) => ({ m: cumeeira, luz: (u % 0.42) < PX ? -0.25 : (u % 0.42) < 3 * PX ? 0.12 : 0.02 }));
  }
}

export interface Corpo {
  x: readonly [de: number, ate: number];
  z: readonly [de: number, ate: number];
  y?: number;
  /** Altura das paredes até a beira. */
  alto: number;
  /** Paredes das pontas sobem até o telhado. */
  empena?: { eixo: Eixo; perfil: Perfil; y: number };
  faceX: Pintor;
  faceZ: Pintor;
}

/** Quatro paredes. Na face de +x, u vai da esquerda para a direita de quem olha, ou seja, de z maior para menor. */
export function corpo(o: Obra, { x: [x0, x1], z: [z0, z1], y = 0, alto, empena, faceX, faceZ }: Corpo): void {
  const [largura, fundo] = [x1 - x0, z1 - z0];
  const subir = (tamanho: number): [number, number][] => {
    const meia = tamanho / 2;
    const e = empena!;
    const em = (longe: number): number => e.y + alturaDoPerfil(e.perfil, longe) - y - 0.04;
    const quebras = e.perfil.map(([d]) => d).filter((d) => d > 0 && d < meia);
    return [
      [0, 0],
      [tamanho, 0],
      [tamanho, em(meia)],
      ...quebras.toReversed().map((d): [number, number] => [meia + d, em(d)]),
      [meia, em(0)],
      ...quebras.map((d): [number, number] => [meia - d, em(d)]),
      [0, em(meia)],
    ];
  };
  const formaX = empena?.eixo === 'x' ? subir(fundo) : ([fundo, alto] as const);
  const formaZ = empena?.eixo === 'z' ? subir(largura) : ([largura, alto] as const);
  o.junto(() => {
    o.placa([x0, y, z1], [1, 0, 0], SOBE, formaZ, faceZ);
    o.placa([x1, y, z1], [0, 0, -1], SOBE, formaX, faceX);
    o.placa([x0, y, z0], [1, 0, 0], SOBE, formaZ, liso(CANTARIA));
    o.placa([x0, y, z1], [0, 0, -1], SOBE, formaX, liso(CANTARIA));
    o.placa([x0, y + alto, z0], [1, 0, 0], [0, 0, 1], [largura, fundo], liso(CANTARIA));
  });
}

/** Caixa reta, dita pelo meio do pé e pelo tamanho inteiro. */
export function caixa(o: Obra, [x, y, z]: V3, [lx, ly, lz]: V3, faces: Parameters<Obra['bloco']>[2]): void {
  o.bloco(base([x, y + ly / 2, z]), [lx / 2, ly / 2, lz / 2], faces);
}

export function chamine(o: Obra, x: number, z: number, y0: number, y1: number, m: Material = CANTARIA, lado = 0.62): void {
  caixa(o, [x, y0, z], [lado, y1 - y0, lado], pedras(m, { fiada: 0.2, menor: 0.22, maior: 0.4, semente: 5 }));
  caixa(o, [x, y1, z], [lado + 0.2, 0.13, lado + 0.2], liso(m, 0.08));
  for (const s of [-1, 1]) caixa(o, [x + s * 0.14, y1 + 0.13, z - s * 0.02], [0.18, 0.22, 0.18], liso(VIGA, 0.12));
}

/** Água-furtada: uma casinha no telhado, com a janela voltada para a beira. */
export function aguaFurtada(
  o: Obra,
  { x, y, z, para, largura = 1.3, alto = 1, fundo = 1.9, m, rosto }: { x: number; y: number; z: number; para: Eixo; largura?: number; alto?: number; fundo?: number; m: Material; rosto: Pintor },
): void {
  const eixo = para;
  const perfil = aguaReta(largura / 2 + 0.2, largura * 0.62);
  const ry = y + alto - 0.1;
  const lado = reboco(VIGA, { luz: 0.05 });
  const [mx, mz] = para === 'z' ? [x, z - fundo / 2] : [x - fundo / 2, z];
  const [lx, lz] = para === 'z' ? [largura, fundo] : [fundo, largura];
  corpo(o, {
    x: [mx - lx / 2, mx + lx / 2],
    z: [mz - lz / 2, mz + lz / 2],
    y,
    alto,
    empena: { eixo, perfil, y: ry },
    faceX: para === 'x' ? rosto : lado,
    faceZ: para === 'z' ? rosto : lado,
  });
  telhado(o, {
    centro: para === 'z' ? [mx, mz + 0.12] : [mx + 0.12, mz],
    eixo,
    comprimento: fundo + 0.24,
    perfil,
    y: ry,
    pintar: () => telhas(m, { semente: 3 }),
    cumeeira: m,
    grossura: 0.1,
  });
}
