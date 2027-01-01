import type { MapaPronto } from '@segundo-sopro/mapas';
import { acaso } from '../arte/cores.ts';
import type { FolhaComPaleta } from '../arte/folha.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from '../projecao.ts';
import { LoteDeSprites } from '../sprites.ts';
import type { Fonte } from './fontes.ts';

// Lanternas penduradas no que já existe no mapa: bancas, poços e placas. Sem elas, a feira e os caminhos do campo
// não teriam luz nenhuma à noite. São só desenho: não ocupam lugar, e as regras não sabem delas.

const DESENHO = [
  '...ff...',
  '..f..f..',
  '..ffff..',
  '.ffffff.',
  '.fabbaf.',
  '.fbccbf.',
  '.fbccbf.',
  '.fabbaf.',
  '.ffffff.',
  '..ffff..',
];
// As cores da chama são as da arte, e por isso acendem sozinhas
const TINTAS = { f: 0x2c2d3a, a: 0xf6b545, b: 0xffd56c, c: 0xffedab };

/** Onde cada objeto segura a lanterna: metros a partir do meio dele, e a altura da chama. */
const GANCHOS: Readonly<Record<string, readonly { x: number; z: number; altura: number }[]>> = {
  banca: [{ x: 1.42, z: 1.05, altura: 1.62 }, { x: -1.42, z: 1.05, altura: 1.62 }],
  poco: [{ x: 0.15, z: 0.15, altura: 1.32 }],
  placa: [{ x: 0.42, z: 0.3, altura: 1.05 }],
};
const LUZ_DA_LANTERNA = { raio: 5.2, cor: [1, 0.66, 0.3], forca: 0.95, tremor: 0.35, brilho: 24, deDia: 0 } as const;

function desenharLanterna(): FolhaComPaleta {
  const [largura, altura] = [DESENHO[0]!.length, DESENHO.length];
  const letras = Object.keys(TINTAS);
  const indices = new Uint8Array(largura * altura);
  DESENHO.forEach((linha, y) => [...linha].forEach((letra, x) => (indices[y * largura + x] = letras.indexOf(letra) + 1)));
  return { indices, paletas: [[0, ...Object.values(TINTAS)]], largura, altura, larguraDoQuadro: largura, alturaDoQuadro: altura, colunas: 1, linhas: 1, ancoraX: largura / 2, ancoraY: 6 };
}

export function lanternasDoMapa({ tipos, objetos }: Pick<MapaPronto, 'tipos' | 'objetos'>): Fonte[] {
  return objetos.flatMap(([qual, , x, z]) =>
    (GANCHOS[tipos[qual]!] ?? []).map((gancho) => {
      const pe = paraTela(x + gancho.x, z + gancho.z);
      return {
        ...LUZ_DA_LANTERNA,
        x: x + gancho.x, z: z + gancho.z, paraX: 0, paraZ: 0,
        telaX: pe.x, telaY: pe.y - gancho.altura * PIXELS_POR_METRO_DE_ALTURA,
        vez: acaso(Math.round(x * 2), Math.round(z * 2) + gancho.x * 9, 71),
      };
    }));
}

/** Um lote para o jogo inteiro: nenhum mapa tem mais lanternas do que isto. */
export const MAXIMO_DE_LANTERNAS = 64;
export function criarLanternas(): { lote: LoteDeSprites; pendurar(lanternas: readonly Fonte[]): void } {
  const lote = new LoteDeSprites(desenharLanterna(), MAXIMO_DE_LANTERNAS, { luz: 'cenario' });
  return {
    lote,
    pendurar(lanternas) {
      lote.limpar();
      for (const { x, z, telaX, telaY } of lanternas) {
        lote.por(telaX, telaY, 0, paraTela(x, z).y + 1);
      }
      lote.enviar();
    },
  };
}
