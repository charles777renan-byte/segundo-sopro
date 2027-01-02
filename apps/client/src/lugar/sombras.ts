import { PREDIOS } from '@segundo-sopro/arte/predios';
import { BEIRADA, OBJETOS, type MapaPronto } from '@segundo-sopro/mapas';
import type { Sombras } from './chao.ts';

const POR_METRO = 4;
/** A luz vem da esquerda da tela: quanto a sombra anda para cada metro de altura. */
const PARA = { x: 0.4, z: -0.16 };
/** Metros de altura de quem não é prédio, e o raio da copa de quem tem uma. */
const ALTOS: Readonly<Record<string, number>> = {
  arvore: 3, pinheiro: 3, morta: 2, rocha: 0.8, poco: 2, banca: 2, tenda: 1.6, carroca: 1.2, carrocaQuebrada: 1, pilar: 3, fonte: 1, bandeira: 2,
  muralhaX: 3, muralhaZ: 3, muralhaCanto: 3, muroX: 0.9, muroZ: 0.9, cercaX: 0.6, cercaZ: 0.6, portalFechado: 1, portalFechadoZ: 1, toco: 0.4, barril: 0.8, caixote: 0.8,
};
const COPAS: Readonly<Record<string, number>> = { arvore: 1.5, pinheiro: 1.1, morta: 0.5, arbusto: 0.6, rocha: 0.9 };
/** As paredes e os muros da fenda já dizem onde o chão acaba. */
const PEDACOS = /^(muralha|cerca|muro)/;

/** Onde o chão fica na sombra. É feita uma vez, quando o mapa abre. */
export function sombrear({ largura, fundo, tipos, objetos }: MapaPronto): Sombras {
  const [x0, z0] = [-largura / 2 - BEIRADA, -fundo / 2 - BEIRADA];
  const [colunas, linhas] = [(largura + 2 * BEIRADA) * POR_METRO, (fundo + 2 * BEIRADA) * POR_METRO];
  const casas = new Uint8Array(colunas * linhas);
  const pintar = (x: number, z: number, a: number, b: number, redondo: boolean) => {
    const [c0, c1] = [x - a, x + a].map((v) => Math.round((v - x0) * POR_METRO)) as [number, number];
    const [l0, l1] = [z - b, z + b].map((v) => Math.round((v - z0) * POR_METRO)) as [number, number];
    for (let l = Math.max(0, l0); l < Math.min(linhas, l1); l++) {
      for (let c = Math.max(0, c0); c < Math.min(colunas, c1); c++) {
        if (redondo && Math.hypot((c + 0.5 - (c0 + c1) / 2) / ((c1 - c0) / 2), (l + 0.5 - (l0 + l1) / 2) / ((l1 - l0) / 2)) > 1) continue;
        casas[l * colunas + c] = 255;
      }
    }
  };
  for (const [qual, , x, z] of objetos) {
    const tipo = tipos[qual]!;
    const { largura: l, fundo: f, predio } = OBJETOS[tipo]!;
    const copa = COPAS[tipo];
    const alto = predio ? PREDIOS[predio].alto * 0.8 : (ALTOS[tipo] ?? 0);
    if (copa) {
      pintar(x + PARA.x * alto * 0.5, z + PARA.z * alto * 0.5, copa, copa, true);
      continue;
    }
    if (alto === 0 && l === 0) continue;
    const [a, b] = PEDACOS.test(tipo) ? [0.5, 0.5] : [l / 2 + 0.1, f / 2 + 0.1];
    const passos = Math.max(1, Math.ceil(alto * 2));
    for (let i = 0; i <= passos; i++) pintar(x + (PARA.x * alto * i) / passos, z + (PARA.z * alto * i) / passos, a, b, false);
  }
  return { x: x0, z: z0, colunas, linhas, porMetro: POR_METRO, casas };
}
