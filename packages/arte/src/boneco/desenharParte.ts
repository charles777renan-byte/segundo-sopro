import type { TipoDeArma } from '@segundo-sopro/sim';
import { desenhar, ESCALA, type Area } from '../desenhar.ts';
import { COM_ARCO } from '../heroi/comArco.ts';
import { COM_CAJADO } from '../heroi/comCajado.ts';
import { COM_ESPADA } from '../heroi/comEspada.ts';
import { montar } from '../heroi/esqueleto.ts';
import type { Movimentos, Pose } from '../heroi/poses.ts';
import { Modelo } from '../modelo.ts';
import { escalar, type V3 } from '../vetores.ts';
import type { ImagemDaParte, ParteDesenhada } from './arquivo.ts';
import type { Parte } from './camadas.ts';
import { cameraDe, centrar, diferenca, lugarDe, PASSO, prenderAosPixels, type Camera, type Lugar } from './encaixe.ts';
import { numerar, PALETA } from './paleta.ts';

export const MOVIMENTOS: Readonly<Record<TipoDeArma, Movimentos>> = { espada: COM_ESPADA, arco: COM_ARCO, cajado: COM_CAJADO };
export const DIRECOES = 8;

/** Até onde uma forma pode mudar, em metros, e ainda usar o mesmo desenho: menos de meio pixel. */
const TOLERANCIA = 0.013;
/** O que só faz sombra pode mudar mais: ninguém vê de onde a sombra veio. */
const TOLERANCIA_DA_SOMBRA = 0.06;
/** Passos que os olhos ficam à frente do rosto: aparecem por cima da franja, mas não de um elmo. */
const OLHOS_A_FRENTE = 5;

/** As poses de um movimento, na ordem dos quadros da folha. */
export function posesDe(arma: TipoDeArma): Pose[] {
  return Object.values(MOVIMENTOS[arma]).flatMap(({ quadros, pose }) => Array.from({ length: quadros }, (_, i) => pose(i)));
}

interface Forma {
  modelo: Modelo;
  sombras: Modelo | undefined;
}

/** Desenha uma parte em todos os quadros de uma direção, uma vez para cada forma diferente. */
export function desenharParte({ ancora, desenhar: vestir, sombras }: Parte, poses: readonly Pose[], direcao: number): ParteDesenhada {
  const giro = (direcao * Math.PI * 2) / DIRECOES;
  const camera = cameraDe(giro);
  const formas: Forma[] = [];
  const quadros = poses.map((pose) => {
    const corpo = prenderAosPixels(montar(pose), camera);
    const origem: V3 = ancora === 'chao' ? [0, 0, 0] : corpo[ancora].o;
    const cheio = new Modelo();
    vestir(cheio, corpo, pose);
    let doEscuro: Modelo | undefined;
    if (sombras) {
      doEscuro = new Modelo();
      sombras(doEscuro, corpo, pose);
      doEscuro = centrar(doEscuro, origem);
    }
    const forma = { modelo: centrar(cheio, origem), sombras: doEscuro };
    return { imagem: numeroDa(forma, formas), ...lugarDe(origem, camera) };
  });
  const imagens = formas.map((forma) => desenharForma(forma, giro, camera));
  // Uma parte toda escondida não vira imagem vazia
  return { imagens: imagens.map((i) => i ?? VAZIA), quadros };
}

const VAZIA: ImagemDaParte = { largura: 1, altura: 1, x: 0, y: 0, cores: new Uint8Array(1), profundidades: new Int8Array(1) };

/** A forma conhecida mais parecida, ou uma nova. */
function numeroDa(forma: Forma, formas: Forma[]): number {
  let melhor = { i: -1, distancia: TOLERANCIA };
  formas.forEach((f, i) => {
    const distancia = diferenca(f.modelo, forma.modelo, melhor.distancia);
    if (distancia >= melhor.distancia) return;
    if (f.sombras && diferenca(f.sombras, forma.sombras!, TOLERANCIA_DA_SOMBRA) > TOLERANCIA_DA_SOMBRA) return;
    melhor = { i, distancia };
  });
  return melhor.i >= 0 ? melhor.i : formas.push(forma) - 1;
}

/** A menor área em que o modelo cabe, com a âncora no ponto zero. */
function areaDe({ pecas }: Modelo, { direita, cima }: Camera): Area {
  const caixa = { x0: 0, y0: 0, x1: 0, y1: 0 };
  for (const { centro, raio } of pecas) {
    const [x, y, r] = [escalar(centro, direita) * ESCALA, -escalar(centro, cima) * ESCALA, raio * ESCALA + 2];
    caixa.x0 = Math.min(caixa.x0, x - r);
    caixa.x1 = Math.max(caixa.x1, x + r);
    caixa.y0 = Math.min(caixa.y0, y - r);
    caixa.y1 = Math.max(caixa.y1, y + r);
  }
  const [ancoraX, ancoraY] = [Math.ceil(-caixa.x0), Math.ceil(-caixa.y0)];
  return { largura: ancoraX + Math.ceil(caixa.x1), altura: ancoraY + Math.ceil(caixa.y1), ancoraX, ancoraY };
}

function desenharForma({ modelo, sombras }: Forma, giro: number, camera: Camera): ImagemDaParte | undefined {
  const area = areaDe(modelo, camera);
  const comNumeros = new Modelo();
  const { pecas, carimbos } = numerar(modelo);
  comNumeros.pecas.push(...pecas);
  comNumeros.carimbos.push(...carimbos);
  comNumeros.grupos.splice(0, 1, ...modelo.grupos);
  const { cores, perto } = desenhar(comNumeros, giro, area, { contorno: false, sombreadores: sombras });

  let [x0, y0, x1, y1] = [area.largura, area.altura, -1, -1];
  cores.forEach((cor, o) => {
    if (cor < 0) return;
    const [x, y] = [o % area.largura, Math.floor(o / area.largura)];
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  });
  if (x1 < 0) return undefined;
  const [largura, altura] = [x1 - x0 + 1, y1 - y0 + 1];
  const imagem: ImagemDaParte = {
    largura,
    altura,
    x: x0 - area.ancoraX,
    y: y0 - area.ancoraY,
    cores: new Uint8Array(largura * altura),
    profundidades: new Int8Array(largura * altura),
  };
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const de = (y0 + y) * area.largura + x0 + x;
      const cor = cores[de]!;
      if (cor < 0) continue;
      const doRosto = cor >= PALETA.rosto[0] && cor <= PALETA.rosto[1];
      imagem.cores[y * largura + x] = cor;
      imagem.profundidades[y * largura + x] = Math.round(perto[de]! / PASSO) + (doRosto ? OLHOS_A_FRENTE : 0);
    }
  }
  return imagem;
}

/** Cola as direções uma depois da outra, como na folha. */
export function emendarDirecoes(direcoes: readonly ParteDesenhada[]): ParteDesenhada {
  const imagens: ImagemDaParte[] = [];
  const quadros: (Lugar & { imagem: number | undefined })[] = [];
  for (const d of direcoes) {
    const antes = imagens.length;
    imagens.push(...d.imagens);
    quadros.push(...d.quadros.map((q) => ({ ...q, imagem: q.imagem === undefined ? undefined : q.imagem + antes })));
  }
  return { imagens, quadros };
}
