import { RAIO_DO_MAPA } from '@segundo-sopro/arte/interface';
import { decodificar, OBJETOS, TERRENOS, type MapaPronto, type Terreno } from '@segundo-sopro/mapas';
import type { Arena, TipoDeObstaculo } from '@segundo-sopro/sim';
import type { FolhaAnimada } from '../arte/carregar.ts';
import { pixelsDoQuadro } from '../arte/folha.ts';
import { paraChao, paraTela } from '../projecao.ts';
import type { Vista } from '../rede/vista.ts';
import { criarMedida } from './pecas.ts';

/** Um pixel do mapa vale isto em pixels do jogo. Com 14, ele alcança um pouco mais do que a tela mostra. */
export const REDUCAO = 14;
/** Quantos pixels de cada lado entram na média de um pixel do mapa. */
const AMOSTRAS = 4;
/** Dez vezes por segundo bastam, e sobra computador para a horda. */
const INTERVALO = 0.1;
const LADO = RAIO_DO_MAPA * 2;
/** Carmim, e não o laranja-avermelhado dos avisos de perigo. */
const INIMIGO = '#d81f3c';
/** A cor do Sopro. */
const OUTRO_JOGADOR = '#7fe0d4';
const CONTORNO = '#120e16';
const CORES: Partial<Record<TipoDeObstaculo, string>> = {
  parede: '#8a5a48', cerca: '#6b4226', feno: '#e8c264', porta: '#6b4226', pilar: '#c4bfc4',
};
const MURO_DA_ARENA = '#c4bfc4';
/** Uma cerca de meio metro sumiria no mapa. */
const MENOR_METADE = 0.6;
/** Pixels de fora do mapa que também são desenhados, para a beirada não parecer o fim do mundo. */
const FOLGA = 12;

/** Um lugar visto de longe, com o ponto dele que fica no centro do mundo. */
export interface MapaPintado {
  desenho: HTMLCanvasElement;
  centroX: number;
  centroY: number;
  reducao: number;
  fora: string;
}

/** Algo que aparece por cima do mapa. Com `sempre`, encosta na beirada quando está longe. */
export interface Marco {
  x: number;
  z: number;
  cor: string;
  tamanho: number;
  sempre?: boolean;
}

export interface MapaRedondo {
  usar(mapa: MapaPintado): void;
  atualizar(vista: Vista, marcos: readonly Marco[], segundos: number): void;
}

/** Mapa redondo: o chão, os muros, os inimigos e para onde você olha. */
export function criarMapa(elemento: HTMLElement): MapaRedondo {
  const tela = elemento.querySelector('canvas')!;
  tela.width = tela.height = LADO;
  const pincel = tela.getContext('2d')!;
  pincel.arc(RAIO_DO_MAPA, RAIO_DO_MAPA, RAIO_DO_MAPA, 0, Math.PI * 2);
  pincel.clip();
  const virar = criarMedida(elemento.querySelector<HTMLElement>('.seta')!, '--giro');
  let mapa: MapaPintado | undefined;
  let falta = 0;

  return {
    usar(novo) {
      mapa = novo;
      falta = 0;
    },
    atualizar({ inimigos, jogador, outros }, marcos, segundos) {
      const olhar = paraTela(jogador.olharX, jogador.olharZ);
      virar(Math.round((Math.atan2(olhar.y, olhar.x) * 180) / Math.PI));
      if ((falta -= segundos) > 0 || !mapa) return;
      falta = INTERVALO;

      const aqui = paraTela(jogador.x, jogador.z);
      const noMapa = (doJogo: number) => Math.round(RAIO_DO_MAPA + doJogo / REDUCAO);
      pincel.fillStyle = mapa.fora;
      pincel.fillRect(0, 0, LADO, LADO);
      pincel.drawImage(mapa.desenho, noMapa(-aqui.x) - mapa.centroX, noMapa(-aqui.y) - mapa.centroY);
      for (const { x, z, cor, tamanho, sempre } of marcos) {
        const ali = paraTela(x, z);
        let [dx, dy] = [(ali.x - aqui.x) / REDUCAO, (ali.y - aqui.y) / REDUCAO];
        const longe = Math.hypot(dx, dy);
        const ate = RAIO_DO_MAPA - 4;
        if (longe > ate) {
          if (!sempre) continue;
          [dx, dy] = [(dx / longe) * ate, (dy / longe) * ate];
        }
        const [px, py] = [Math.round(RAIO_DO_MAPA + dx - tamanho / 2), Math.round(RAIO_DO_MAPA + dy - tamanho / 2)];
        pincel.fillStyle = CONTORNO;
        pincel.fillRect(px - 1, py - 1, tamanho + 2, tamanho + 2);
        pincel.fillStyle = cor;
        pincel.fillRect(px, py, tamanho, tamanho);
      }
      pincel.fillStyle = INIMIGO;
      for (const { tipo, x, z, elite } of inimigos) {
        const ali = paraTela(x, z);
        const tamanho = elite || tipo === 'capitao' || tipo === 'carrasco' ? 4 : tipo === 'rato' || tipo === 'sussurro' ? 1 : 2;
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

function preencher(pincel: CanvasRenderingContext2D, x: number, z: number, a: number, b: number, naImagem: (x: number, z: number) => { x: number; y: number }): void {
  pincel.beginPath();
  for (const [dx, dz] of [[-a, -b], [a, -b], [a, b], [-a, b]] as const) {
    const canto = naImagem(x + dx, z + dz);
    pincel.lineTo(canto.x, canto.y);
  }
  pincel.fill();
}

/** A arena de testes: o chão desenhado inteiro, encolhido. */
export function pintarArena(chao: FolhaAnimada, { obstaculos }: Arena): MapaPintado {
  const desenho = document.createElement('canvas');
  const { largura, altura, pixels } = reduzir(chao, REDUCAO);
  desenho.width = largura;
  desenho.height = altura;
  const pincel = desenho.getContext('2d')!;
  pincel.putImageData(new ImageData(pixels, largura, altura), 0, 0);
  const [centroX, centroY] = [chao.ancoraX / REDUCAO, chao.ancoraY / REDUCAO];
  for (const { tipo, x, z, meiaLargura, meiaProfundidade } of obstaculos) {
    pincel.fillStyle = tipo === 'parede' ? MURO_DA_ARENA : (CORES[tipo] ?? MURO_DA_ARENA);
    preencher(pincel, x, z, Math.max(MENOR_METADE, meiaLargura), Math.max(MENOR_METADE, meiaProfundidade), (a, b) => {
      const ponto = paraTela(a, b);
      return { x: ponto.x / REDUCAO + centroX, y: ponto.y / REDUCAO + centroY };
    });
  }
  return { desenho, centroX, centroY, reducao: REDUCAO, fora: '#7d5a32' };
}

/** De longe, o trigo esconde a terra em que nasce. */
const TRIGO = 0xc2923a;
/** Quanto escurece o que fica fora do mapa, onde ninguém chega. */
const FORA = 0.62;

/** A cor de longe de cada terreno: a média do desenho dele. */
export function coresDosTerrenos(folha: FolhaAnimada): number[] {
  return TERRENOS.map((terreno) => {
    if (terreno === 'trigal') return TRIGO;
    const pixels = pixelsDoQuadro(folha, folha.animacoes[terreno]![0]!);
    const soma = [0, 0, 0];
    for (let i = 0; i < pixels.length; i += 4) for (let c = 0; c < 3; c++) soma[c]! += pixels[i + c]!;
    return soma.reduce((cor, s) => cor * 256 + Math.round(s / (pixels.length / 4)), 0);
  });
}

const escurecer = (cor: number) => [16, 8, 0].reduce((nova, casa) => nova | (Math.round(((cor >> casa) & 255) * FORA) << casa), 0);
const escrita = (cor: number) => `#${cor.toString(16).padStart(6, '0')}`;
const ARVORES = new Set(['arvore', 'pinheiro', 'morta']);

/** Um mapa grande visto de longe, feito do terreno de cada metro e do que há em cima. */
export function pintarMapa(mapa: MapaPronto, cores: readonly number[], reducao: number): MapaPintado {
  const { largura, fundo, tipos, objetos, obstaculos } = mapa;
  const casas = decodificar(mapa.chao, largura * fundo);
  const fora = escurecer(cores[TERRENOS.indexOf(mapa.fora as Terreno)]!);
  const desenho = document.createElement('canvas');
  const [centroX, centroY] = [Math.ceil(((largura + fundo) * 12) / reducao) + FOLGA, Math.ceil(((largura + fundo) * 6) / reducao) + FOLGA];
  desenho.width = centroX * 2;
  desenho.height = centroY * 2;
  const pincel = desenho.getContext('2d')!;
  const imagem = pincel.createImageData(desenho.width, desenho.height);
  for (let i = 0; i < desenho.width * desenho.height; i++) {
    const { x, z } = paraChao(((i % desenho.width) + 0.5 - centroX) * reducao, (Math.floor(i / desenho.width) + 0.5 - centroY) * reducao);
    const [c, l] = [Math.floor(x + largura / 2), Math.floor(z + fundo / 2)];
    const dentro = c >= 0 && l >= 0 && c < largura && l < fundo;
    const cor = dentro ? cores[casas[l * largura + c]!]! : fora;
    imagem.data.set([cor >> 16, (cor >> 8) & 255, cor & 255, 255], i * 4);
  }
  pincel.putImageData(imagem, 0, 0);
  const naImagem = (x: number, z: number) => {
    const ponto = paraTela(x, z);
    return { x: ponto.x / reducao + centroX, y: ponto.y / reducao + centroY };
  };
  for (const [qual, , x, z] of objetos) {
    const tipo = tipos[qual]!;
    if (ARVORES.has(tipo)) {
      const { x: px, y: py } = naImagem(x, z);
      const lado = Math.max(1, Math.round(26 / reducao));
      pincel.fillStyle = mapa.fora === 'mata' ? '#33502f' : '#4d6b34';
      pincel.fillRect(Math.round(px - lado / 2), Math.round(py - lado), lado, lado);
    } else if (tipo.startsWith('muralha') || tipo.startsWith('muro')) {
      pincel.fillStyle = '#b9b2ae';
      preencher(pincel, x, z, 0.8, 0.8, naImagem);
    } else if (OBJETOS[tipo]!.predio) {
      const { largura: a, fundo: b } = OBJETOS[tipo]!;
      pincel.fillStyle = tipo.startsWith('farol') ? '#f2ead8' : '#8a4f45';
      preencher(pincel, x, z, a / 2, b / 2, naImagem);
    }
  }
  for (const [tipo, x, z, a, b] of obstaculos) {
    if (tipo !== 'cerca' && tipo !== 'pilar') continue;
    pincel.fillStyle = CORES[tipo]!;
    preencher(pincel, x, z, Math.max(MENOR_METADE, a), Math.max(MENOR_METADE, b), naImagem);
  }
  return { desenho, centroX, centroY, reducao, fora: escrita(fora) };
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
