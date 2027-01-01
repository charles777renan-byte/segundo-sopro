import type { Area } from '../desenhar.ts';
import { material } from '../material.ts';
import type { Modelo } from '../modelo.ts';
import { ruido } from '../ruido.ts';
import { base, mis, som, uni, vez, type V3 } from '../vetores.ts';

// O que as almas expulsas tem em comum: cor de luto frio, corpo que acaba em fiapos e o fim em pedacos.

export const VOLTA = Math.PI * 2;

/** Branco-lilas. O azul-esverdeado e so do Sopro de quem joga. */
export const ALMA = material('#4b456b', '#7f7ba6 #aeabd0 #d8d5ee #f6f3ff', { leve: 0.55, luz: 0.06 });
/** Pano de mortalha, um pouco mais escuro que a pele. */
export const MORTALHA = material('#38345a', '#57547f #7e7ba8 #a9a6cc #d2cfe8', { leve: 0.4 });
export const LAGRIMA = material('#4a4a92', '#8a8ed6 #b9c0f2 #e2e6ff #ffffff', { leve: 0.8, luz: 0.12 });
export const COR_DO_VAZIO = 0x1a1330;
/** Olhos e boca abertos no nada. */
export const VAZIO = material('#0f0a1c', '#1a1330 #2b2244', { leve: 1 });

/** Um fiapo que serpenteia a partir de um ponto e afina ate sumir. */
export function fiapo(
  m: Modelo,
  material: Parameters<Modelo['cone']>[0],
  comeco: V3,
  { direcao, comprimento, grosso, fino = 0.008, onda, partes = 4, balanco = 0.35, sobe = 0, luz = 0 }: {
    direcao: V3;
    comprimento: number;
    grosso: number;
    /** Raio da ponta. */
    fino?: number;
    /** Momento da onda, em voltas. */
    onda: number;
    partes?: number;
    balanco?: number;
    /** Quanto a ponta se curva para cima. */
    sobe?: number;
    luz?: number;
  },
): V3 {
  const reta = uni(direcao);
  const lado = uni([reta[2] || 0.01, 0, -reta[0]] as V3);
  let a = comeco;
  for (let i = 0; i < partes; i++) {
    const u = (i + 1) / partes;
    const s = Math.sin(VOLTA * (onda - u * 0.7)) * balanco * u;
    const d = uni(som(som(reta, vez(lado, s)), [0, sobe * u, 0]));
    const b = som(a, vez(d, comprimento / partes));
    m.cone(material, a, b, mis(grosso, fino, i / partes), mis(grosso, fino, u), luz);
    a = b;
  }
  return a;
}

export function gota(m: Modelo, o: V3, raio: number): void {
  m.grupo(0.01)
    .ovo(LAGRIMA, base(o), [raio, raio, raio])
    .cone(LAGRIMA, som(o, [0, raio * 0.3, 0]), som(o, [0, raio * 2.1, 0]), raio * 0.75, 0.004);
}

/** Come o desenho em manchas, sem esmaecer: `quanto` vai de 0, inteiro, a 1, sumido. */
export function desfazer(cores: Int32Array, { largura, ancoraY }: Area, quanto: number, clara: number): Int32Array {
  if (quanto <= 0) return cores;
  const fica = cores.map((cor, i) => {
    if (cor < 0) return -1;
    const [x, y] = [i % largura, Math.floor(i / largura)];
    // Some primeiro embaixo: a alma sobe enquanto se desfaz
    const baixo = Math.max(0, 1 - (ancoraY - y) / 34) * 0.35;
    return ruido(x / 3.2, y / 4.4, 23) < quanto + baixo * quanto ? -1 : cor;
  });
  return fica.map((cor, i) => {
    if (cor < 0) return -1;
    const roida = [i - 1, i + 1, i - largura, i + largura].some((j) => fica[j] === -1 && (cores[j] ?? -1) >= 0);
    return roida ? clara : cor;
  });
}
