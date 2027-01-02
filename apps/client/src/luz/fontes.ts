import { PREDIOS, type NomeDePredio } from '@segundo-sopro/arte/predios';
import { OBJETOS, type MapaPronto } from '@segundo-sopro/mapas';
import type { FolhaAnimada } from '../arte/carregar.ts';
import { acaso } from '../arte/cores.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA, PIXELS_POR_METRO_X, PIXELS_POR_METRO_Y } from '../projecao.ts';
import { emissaoDe, type Chama } from './emissao.ts';
import type { Tom } from './hora.ts';

/** Uma luz parada do mapa. Ilumina o chão em volta do pé dela, e tem um brilho em volta da chama. */
export interface Fonte {
  /** O pé da luz, em metros. */
  x: number;
  z: number;
  raio: number;
  cor: Readonly<Tom>;
  forca: number;
  /** De 0 a 1: quanto a chama treme. */
  tremor: number;
  /** Para onde a parede olha. Zero ilumina para todos os lados. */
  paraX: number;
  paraZ: number;
  /** O meio da chama, em pixels de arte, e o raio do brilho em volta dela. */
  telaX: number;
  telaY: number;
  brilho: number;
  /** De 0 a 1: quanto ela já aparece de dia. Os portais nunca apagam. */
  deDia: number;
  /** De 0 a 1: a ordem em que os lampiões acendem ao anoitecer. */
  vez: number;
}

type Receita = Pick<Fonte, 'raio' | 'forca' | 'tremor' | 'brilho'> & { cor: Readonly<Tom>; deDia?: number };

// Luz de fogo é âmbar, nunca o laranja-avermelhado dos avisos de perigo
const AMBAR: Tom = [1, 0.66, 0.3];
const VELA: Tom = [1, 0.7, 0.36];
const MEL: Tom = [1, 0.72, 0.38];
const DO_FAROL: Tom = [1, 0.8, 0.5];
const ROXO: Tom = [0.62, 0.4, 1];

const LAMPIAO: Receita = { raio: 6.2, cor: AMBAR, forca: 1.05, tremor: 0.35, brilho: 26 };
const FORJA: Receita = { raio: 8, cor: AMBAR, forca: 1.25, tremor: 1, brilho: 40, deDia: 0.3 };
const JANELA: Receita = { raio: 4.4, cor: MEL, forca: 0.62, tremor: 0, brilho: 15 };
/** Luz de alguns objetos, com a altura da chama em metros. */
const DE_OBJETO: Readonly<Record<string, Receita & { altura: number }>> = {
  vela: { altura: 0.4, raio: 3.6, cor: VELA, forca: 0.95, tremor: 0.8, brilho: 17 },
  fogueira: { altura: 0.55, raio: 7.5, cor: AMBAR, forca: 1.3, tremor: 1, brilho: 38 },
  poste: { altura: 2.1, raio: 6.5, cor: AMBAR, forca: 1.15, tremor: 0.35, brilho: 28 },
  portal: { altura: 1.5, raio: 5.5, cor: [0.95, 0.72, 0.85], forca: 0.8, tremor: 0.15, brilho: 44, deDia: 0.25 },
  portalZ: { altura: 1.5, raio: 5.5, cor: [0.95, 0.72, 0.85], forca: 0.8, tremor: 0.15, brilho: 44, deDia: 0.25 },
  fenda: { altura: 1.6, raio: 6.5, cor: ROXO, forca: 1, tremor: 0.25, brilho: 46, deDia: 0.35 },
};
/** As chamas do alto dos Faróis. O que acender acima desta altura é delas, e não conta como janela. */
const DE_FAROL: Readonly<Partial<Record<NomeDePredio, Receita & { altura: number; acima: number }>>> = {
  farol: { altura: 11.3, acima: 9, raio: 21, cor: DO_FAROL, forca: 0.55, tremor: 0.25, brilho: 92, deDia: 0.12 },
  farolPequeno: { altura: 3.3, acima: 2.2, raio: 12, cor: DO_FAROL, forca: 0.9, tremor: 0.3, brilho: 52, deDia: 0.12 },
};

/** Um pedaço aceso de um desenho, em pixels a partir do ponto do chão. */
export interface Mancha {
  x: number;
  y: number;
  area: number;
  chama: Chama;
}

const CASA = 4;
const MENOR_MANCHA = 9;
/** Fogo maior do que isto em uma parede é a forja, e não um lampião. */
const MAIOR_LAMPIAO = 200;

/** Acha o que está aceso em quadros vizinhos, lidos como um desenho só. */
export function acharAcesos(
  folha: Pick<FolhaAnimada, 'indices' | 'paletas' | 'largura' | 'larguraDoQuadro' | 'alturaDoQuadro' | 'colunas' | 'ancoraX' | 'ancoraY'>,
  inicio: number,
  quantos = 1,
  xDoPrimeiro = -folha.ancoraX,
): Mancha[] {
  const { indices, largura, larguraDoQuadro: l, alturaDoQuadro: a, colunas, ancoraY } = folha;
  const acende = emissaoDe(folha.paletas[0]!);
  const [cl, ca] = [Math.ceil((l * quantos) / CASA), Math.ceil(a / CASA)];
  // Casas de 4 pixels: as travessas da janela não a dividem em quatro luzes
  const somas = Array.from({ length: cl * ca }, () => ({ n: 0, x: 0, y: 0, fogo: 0, visto: false, chama: 'janela' as Chama }));
  for (let q = 0; q < quantos; q++) {
    const [x0, y0] = [((inicio + q) % colunas) * l, Math.floor((inicio + q) / colunas) * a];
    for (let y = 0; y < a; y++) {
      for (let x = 0; x < l; x++) {
        const luz = acende[indices[(y0 + y) * largura + x0 + x]!];
        if (!luz || luz.forca < 0.8) continue;
        const px = q * l + x;
        const casa = somas[Math.floor(y / CASA) * cl + Math.floor(px / CASA)]!;
        casa.n++;
        casa.x += px + 0.5;
        casa.y += y + 0.5;
        casa.chama = luz.chama;
        if (luz.chama === 'fogo') casa.fogo++;
      }
    }
  }
  const manchas: Mancha[] = [];
  somas.forEach((semente, i) => {
    if (semente.visto || semente.n === 0) return;
    semente.visto = true;
    const fila = [i];
    let [area, x, y, fogo] = [0, 0, 0, 0];
    for (let k = 0; k < fila.length; k++) {
      const casa = somas[fila[k]!]!;
      area += casa.n;
      x += casa.x;
      y += casa.y;
      fogo += casa.fogo;
      const [c, r] = [fila[k]! % cl, Math.floor(fila[k]! / cl)];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const [nc, nr] = [c + dc, r + dr];
          const vizinha = nc < 0 || nr < 0 || nc >= cl || nr >= ca ? undefined : somas[nr * cl + nc];
          if (!vizinha || vizinha.visto || vizinha.n === 0) continue;
          vizinha.visto = true;
          fila.push(nr * cl + nc);
        }
      }
    }
    if (area < MENOR_MANCHA) return;
    manchas.push({ x: x / area + xDoPrimeiro, y: y / area - ancoraY, area, chama: fogo > area / 2 ? 'fogo' : semente.chama });
  });
  return manchas;
}

/** O ponto da parede, no chão, embaixo de um pixel de um prédio, e para onde ela olha. Metros a partir do centro. */
export function paredeDe(predio: NomeDePredio, px: number): { x: number; z: number; paraX: number; paraZ: number } {
  const { largura, fundo } = PREDIOS[predio];
  const [a, b] = [largura / 2, fundo / 2];
  const lado = Math.max(-a - b, Math.min(a + b, px / PIXELS_POR_METRO_X));
  return lado <= a - b ? { x: lado + b, z: b, paraX: 0, paraZ: 1 } : { x: a, z: a - lado, paraX: 1, paraZ: 0 };
}

/** Quanto a luz fica à frente da parede, em metros. */
const SAI_DA_PAREDE = 0.35;

function doPredio(predio: NomeDePredio, folha: FolhaAnimada, x: number, z: number, vez: number): Fonte[] {
  const { primeira, colunas } = PREDIOS[predio];
  const centro = paraTela(x, z);
  const fontes: Fonte[] = [];
  const farol = DE_FAROL[predio];
  if (farol) {
    const { altura, acima: _, ...receita } = farol;
    fontes.push({ deDia: 0, ...receita, x, z, paraX: 0, paraZ: 0, telaX: centro.x, telaY: centro.y - altura * PIXELS_POR_METRO_DE_ALTURA, vez: 0 });
  }
  for (const mancha of acesosDe(folha, folha.animacoes['fatias']![0]!, colunas, primeira)) {
    const parede = paredeDe(predio, mancha.x);
    const altura = ((parede.x + parede.z) * PIXELS_POR_METRO_Y - mancha.y) / PIXELS_POR_METRO_DE_ALTURA;
    if (farol && altura > farol.acima) continue;
    // As letras acesas dos Primevos são enfeite: brilham, mas não clareiam a rua
    if (mancha.chama === 'antiga') continue;
    const receita = mancha.chama !== 'fogo' ? JANELA : mancha.area > MAIOR_LAMPIAO ? FORJA : LAMPIAO;
    // A janela do sótão quase não chega ao chão
    const chega = Math.max(0.15, 1 - Math.max(0, altura - 1.9) / 4);
    fontes.push({
      deDia: 0,
      ...receita,
      forca: receita.forca * chega * (receita === JANELA ? Math.min(1, 0.55 + mancha.area / 260) : 1),
      x: x + parede.x + parede.paraX * SAI_DA_PAREDE,
      z: z + parede.z + parede.paraZ * SAI_DA_PAREDE,
      paraX: parede.paraX,
      paraZ: parede.paraZ,
      telaX: centro.x + mancha.x,
      telaY: centro.y + mancha.y,
      vez,
    });
  }
  return fontes;
}

const guardados = new WeakMap<object, Map<string, Mancha[]>>();
/** A mesma casa aparece muitas vezes em uma cidade: cada desenho é lido uma vez só. */
function acesosDe(folha: FolhaAnimada, inicio: number, quantos?: number, primeira?: number): Mancha[] {
  const daFolha = guardados.get(folha) ?? new Map<string, Mancha[]>();
  guardados.set(folha, daFolha);
  const chave = `${inicio} ${quantos}`;
  const manchas = daFolha.get(chave) ?? acharAcesos(folha, inicio, quantos, primeira);
  daFolha.set(chave, manchas);
  return manchas;
}

/** Todas as luzes paradas de um mapa, achadas pelos objetos dele. */
export function fontesDoMapa({ tipos, objetos }: Pick<MapaPronto, 'tipos' | 'objetos'>, folhaDe: (nome: string) => FolhaAnimada): Fonte[] {
  const fontes: Fonte[] = [];
  objetos.forEach(([qual, quadro, x, z]) => {
    const tipo = tipos[qual]!;
    const { folha, animacao, predio, mexe } = OBJETOS[tipo]!;
    const vez = acaso(Math.round(x * 2), Math.round(z * 2), 71);
    if (predio) return void fontes.push(...doPredio(predio, folhaDe(folha), x, z, vez));
    const conhecido = DE_OBJETO[tipo];
    if (conhecido) return void fontes.push(luzDeObjeto(conhecido, x, z, vez));
    if (mexe || (folha !== 'pedacos' && folha !== 'coisas')) return;
    // Tochas nas paredes da fenda, e as velas que já fazem parte de um túmulo, um altar ou uma mesa
    const desenho = folhaDe(folha);
    const centro = paraTela(x, z);
    for (const mancha of acesosDe(desenho, desenho.animacoes[animacao]![0]! + quadro)) {
      if (mancha.chama !== 'fogo') continue;
      if (folha === 'coisas') {
        fontes.push({ deDia: 0, ...DE_OBJETO['vela']!, x, z, paraX: 0, paraZ: 0, telaX: centro.x + mancha.x, telaY: centro.y + mancha.y, vez });
        continue;
      }
      const paraX = tipo === 'paredeZ' ? 1 : 0;
      const paraZ = tipo === 'paredeX' ? 1 : 0;
      fontes.push({ deDia: 0, ...LAMPIAO, x: x + paraX * 0.9, z: z + paraZ * 0.9, paraX, paraZ, telaX: centro.x + mancha.x, telaY: centro.y + mancha.y, vez });
    }
  });
  return fontes;
}

export function luzDeObjeto({ altura, ...receita }: Receita & { altura: number }, x: number, z: number, vez: number): Fonte {
  const tela = paraTela(x, z);
  return { deDia: 0, ...receita, x, z, paraX: 0, paraZ: 0, telaX: tela.x, telaY: tela.y - altura * PIXELS_POR_METRO_DE_ALTURA, vez };
}

/** Os postes da arena de testes ficam no desenho dela, e não em um mapa. */
export const fontesDaArena = (postes: readonly (readonly [x: number, z: number])[]): Fonte[] =>
  postes.map(([x, z]) => luzDeObjeto(DE_OBJETO['poste']!, x, z, acaso(x * 2, z * 2, 71)));
