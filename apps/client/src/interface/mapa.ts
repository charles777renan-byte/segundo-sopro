import { RAIO_DO_MAPA } from '@segundo-sopro/arte/interface';
import type { Arena, Mundo, TipoDeObstaculo } from '@segundo-sopro/sim';
import type { FolhaAnimada } from '../arte/carregar.ts';
import { paraTela } from '../projecao.ts';
import { criarMedida, pintarQuadro } from './pecas.ts';

/** Um pixel do mapa vale isto em pixels do jogo. */
const REDUCAO = 11;
/** Dez vezes por segundo bastam, e sobra computador para a horda. */
const INTERVALO = 0.1;
const LADO = RAIO_DO_MAPA * 2;
const FORA_DO_TERRENO = '#7d5a32';
/** Carmim, e não o laranja-avermelhado dos avisos de perigo. */
const INIMIGO = '#d81f3c';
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
    atualizar({ inimigos, jogador }: Mundo, segundos: number) {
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
    },
  };
}

function pintarTerreno(chao: FolhaAnimada, { obstaculos }: Arena): HTMLCanvasElement {
  const terreno = document.createElement('canvas');
  terreno.width = Math.ceil(chao.larguraDoQuadro / REDUCAO);
  terreno.height = Math.ceil(chao.alturaDoQuadro / REDUCAO);
  const pincel = terreno.getContext('2d')!;
  pincel.imageSmoothingQuality = 'high';
  pincel.drawImage(pintarQuadro(chao, 'chao'), 0, 0, terreno.width, terreno.height);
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
