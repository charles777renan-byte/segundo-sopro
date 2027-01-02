import type { FolhaAnimada } from '../arte/carregar.ts';
import { pixelsDoQuadro } from '../arte/folha.ts';

export interface ComoDesenhar {
  /** De 0 a 7. Na tela, 0 olha para baixo à esquerda, 1 para quem joga, e as outras seguem a volta. */
  direcao: number;
  animacao?: string;
  /** O instante dá a volta sozinho. */
  quadro?: number;
  /** Pixels do canvas por pixel da arte. Sem ele, o maior número inteiro em que um personagem cabe. */
  zoom?: number;
}

/** Altura de um personagem alto, com chapéu, e a folga embaixo dos pés, em pixels de arte. */
const ALTURA = 92;
const EMBAIXO_DOS_PES = 14;

/** Desenha um quadro no canvas, com os pés sempre no mesmo lugar. O tamanho do canvas é de quem chama. */
export function desenharBoneco(
  canvas: HTMLCanvasElement,
  folha: FolhaAnimada,
  { direcao, animacao = 'parado', quadro = 0, zoom = Math.max(1, Math.floor(canvas.height / ALTURA)) }: ComoDesenhar,
): void {
  const contexto = canvas.getContext('2d')!;
  const [inicio, quantos] = (folha.animacoes[animacao] ?? folha.animacoes['parado'])!;
  const numero = (((direcao % folha.direcoes) + folha.direcoes) % folha.direcoes) * folha.porDirecao + inicio! + (Math.floor(quadro) % quantos!);

  const { larguraDoQuadro, alturaDoQuadro, ancoraX, ancoraY } = folha;
  const tela = new OffscreenCanvas(larguraDoQuadro, alturaDoQuadro);
  tela.getContext('2d')!.putImageData(new ImageData(pixelsDoQuadro(folha, numero), larguraDoQuadro, alturaDoQuadro), 0, 0);

  const x = Math.round(canvas.width / 2) - ancoraX * zoom;
  const y = canvas.height - (EMBAIXO_DOS_PES + ancoraY) * zoom;
  contexto.clearRect(0, 0, canvas.width, canvas.height);
  contexto.imageSmoothingEnabled = false;
  contexto.drawImage(tela, x, y, larguraDoQuadro * zoom, alturaDoQuadro * zoom);
}
