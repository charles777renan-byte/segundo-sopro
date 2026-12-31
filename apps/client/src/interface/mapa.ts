import { RAIO_DO_MAPA } from '@segundo-sopro/arte/interface';
import type { Arena, TipoDeObstaculo } from '@segundo-sopro/sim';
import type { FolhaAnimada } from '../arte/carregar.ts';
import { paraTela } from '../projecao.ts';
import type { Vista } from '../rede/vista.ts';
import { criarMedida } from './pecas.ts';

/** Um pixel do mapa vale isto em pixels do jogo. Com 14, ele alcança um pouco mais do que a tela mostra. */
const REDUCAO = 14;
/** Quantos pixels de cada lado entram na média de um pixel do mapa. */
const AMOSTRAS = 4;
/** Dez vezes por segundo bastam, e sobra computador para a horda. */
const INTERVALO = 0.1;
const LADO = RAIO_DO_MAPA * 2;
const FORA_DO_TERRENO = '#7d5a32';
/** Carmim, e não o laranja-avermelhado dos avisos de perigo. */
const INIMIGO = '#d81f3c';
/** A cor do Sopro. */
const OUTRO_JOGADOR = '#7fe0d4';
const CORES: Record<TipoDeObstaculo, string> = { parede: '#c4bfc4', cerca: '#6b4226', feno: '#e8c264' };
/** Uma cerca de meio metro sumiria no mapa. */
const MENOR_METADE = 0.6;

/** Mapa redondo: o chão, os muros, os inimigos e para onde você olha. */
export function criarMapa(elemento: HTMLElement, chao: FolhaAnimada, arena: Arena) {
  const tela = elemento.querySelector('canvas')!;
  tela.width = tela.height = LADO;
  const pincel = tela.getContext('2d')!;
  pincel.arc(RAIO_DO_MAPA, RAIO_DO_MAPA, RAIO_DO_MAPA, 0, Math.PI * 2);
  pincel.clip();
  const virar = criarMedida(elemento.querySelector<HTMLElement>('.seta')!, '--giro');
  const terreno = pintarTerreno(chao, arena);
  let falta = 0;

  return {
    atualizar({ inimigos, jogador, outros }: Vista, segundos: number) {
      const olhar = paraTela(jogador.olharX, jogador.olharZ);
      virar(Math.round((Math.atan2(olhar.y, olhar.x) * 180) / Math.PI));
      if ((falta -= segundos) > 0) return;
      falta = INTERVALO;

      const aqui = paraTela(jogador.x, jogador.z);
      const noMapa = (doJogo: number) => Math.round(RAIO_DO_MAPA + doJogo / REDUCAO);
      pincel.fillStyle = FORA_DO_TERRENO;
      pincel.fillRect(0, 0, LADO, LADO);
      pincel.drawImage(terreno, noMapa(-aqui.x - chao.ancoraX), noMapa(-aqui.y - chao.ancoraY));
      pincel.fillStyle = INIMIGO;
      for (const { tipo, x, z } of inimigos) {
        const ali = paraTela(x, z);
        const tamanho = tipo === 'rato' ? 1 : 2;
        pincel.fillRect(noMapa(ali.x - aqui.x), noMapa(ali.y - aqui.y), tamanho, tamanho);
      }
      pincel.fillStyle = OUTRO_JOGADOR;
      for (const { x, z, vida } of outros) {
        if (vida <= 0) continue;
        const ali = paraTela(x, z);
        pincel.fillRect(noMapa(ali.x - aqui.x) - 1, noMapa(ali.y - aqui.y) - 1, 3, 3);
      }
    },
  };
}

function pintarTerreno(chao: FolhaAnimada, { obstaculos }: Arena): HTMLCanvasElement {
  const terreno = document.createElement('canvas');
  const { largura, altura, pixels } = reduzir(chao, REDUCAO);
  terreno.width = largura;
  terreno.height = altura;
  const pincel = terreno.getContext('2d')!;
  pincel.putImageData(new ImageData(pixels, largura, altura), 0, 0);
  for (const { tipo, x, z, meiaLargura, meiaProfundidade } of obstaculos) {
    const [a, b] = [Math.max(MENOR_METADE, meiaLargura), Math.max(MENOR_METADE, meiaProfundidade)];
    pincel.fillStyle = CORES[tipo];
    pincel.beginPath();
    for (const [dx, dz] of [[-a, -b], [a, -b], [a, b], [-a, b]] as const) {
      const canto = paraTela(x + dx, z + dz);
      pincel.lineTo((canto.x + chao.ancoraX) / REDUCAO, (canto.y + chao.ancoraY) / REDUCAO);
    }
    pincel.fill();
  }
  return terreno;
}

/** Encolhe a imagem pela média das cores, sem pintá-la inteira: o chão tem seis milhões de pixels. */
export function reduzir(
  folha: Pick<FolhaAnimada, 'largura' | 'larguraDoQuadro' | 'alturaDoQuadro' | 'indices' | 'paletas'>,
  vezes: number,
): { largura: number; altura: number; pixels: Uint8ClampedArray<ArrayBuffer> } {
  const largura = Math.floor(folha.larguraDoQuadro / vezes);
  const altura = Math.floor(folha.alturaDoQuadro / vezes);
  const pixels = new Uint8ClampedArray(largura * altura * 4);
  const paleta = folha.paletas[0]!;
  for (let i = 0; i < largura * altura; i++) {
    const soma = [0, 0, 0] as [number, number, number];
    for (let a = 0; a < AMOSTRAS * AMOSTRAS; a++) {
      const x = Math.floor(((i % largura) + ((a % AMOSTRAS) + 0.5) / AMOSTRAS) * vezes);
      const y = Math.floor((Math.floor(i / largura) + (Math.floor(a / AMOSTRAS) + 0.5) / AMOSTRAS) * vezes);
      const cor = paleta[folha.indices[y * folha.largura + x]!]!;
      soma[0] += cor >> 16;
      soma[1] += (cor >> 8) & 255;
      soma[2] += cor & 255;
    }
    pixels.set([...soma.map((s) => s / (AMOSTRAS * AMOSTRAS)), 255], i * 4);
  }
  return { largura, altura, pixels };
}
