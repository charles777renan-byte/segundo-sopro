import { Group } from 'three';
import type { Evento, Inimigo, Mundo } from '@segundo-sopro/sim';
import {
  COLUNAS_DO_RATO,
  desenharRato,
  DIRECOES_DO_RATO,
  QUADRO_CAIDO,
  QUADRO_DO_BOTE,
  QUADRO_PREPARANDO,
  QUADROS_CORRENDO,
} from './arte/rato.ts';
import { desenharSombra } from './arte/sombra.ts';
import { linhaDaDirecao } from './direcao.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from './projecao.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from './sprites.ts';

const CAPACIDADE = 400;
const QUADROS_POR_SEGUNDO = 15;
const DURACAO_DA_QUEDA = 0.7;
/** Perto do fim, o caído pisca antes de sumir. */
const COMECO_DO_PISCAR = 0.4;

interface Caido {
  x: number;
  z: number;
  velX: number;
  velZ: number;
  linha: number;
  tempo: number;
}

export interface DesenhoDosInimigos {
  grupo: Group;
  ouvir(evento: Evento): void;
  limpar(): void;
  atualizar(mundo: Mundo, fracao: number, segundos: number): void;
}

export function criarInimigos(): DesenhoDosInimigos {
  const ratos = new LoteDeSprites(desenharRato(), CAPACIDADE);
  const sombras = new LoteDeSprites(desenharSombra(12), CAPACIDADE, { transparente: true });
  const grupo = new Group();
  grupo.add(ratos.malha, sombras.malha);
  let caidos: Caido[] = [];
  let relogio = 0;

  function por(x: number, z: number, linha: number, coluna: number, clarao: number, altura = 0): void {
    const tela = paraTela(x, z);
    const subida = altura * PIXELS_POR_METRO_DE_ALTURA;
    ratos.por(tela.x, tela.y - subida, linha * COLUNAS_DO_RATO + coluna, tela.y, clarao);
    sombras.por(tela.x, tela.y, 0, CAMADA_DAS_SOMBRAS);
  }

  return {
    grupo,
    ouvir(evento) {
      if (evento.tipo !== 'abate') return;
      const { x, z, dirX, dirZ, olharX, olharZ } = evento;
      const linha = linhaDaDirecao(olharX, olharZ, DIRECOES_DO_RATO);
      caidos.push({ x, z, velX: dirX * 5, velZ: dirZ * 5, linha, tempo: 0 });
    },
    limpar: () => (caidos = []),
    atualizar(mundo, fracao, segundos) {
      relogio += segundos;
      ratos.limpar();
      sombras.limpar();
      for (const inimigo of mundo.inimigos) {
        const x = inimigo.xAnterior + (inimigo.x - inimigo.xAnterior) * fracao;
        const z = inimigo.zAnterior + (inimigo.z - inimigo.zAnterior) * fracao;
        const linha = linhaDaDirecao(inimigo.olharX, inimigo.olharZ, DIRECOES_DO_RATO);
        por(x, z, linha, colunaDoRato(inimigo, relogio), inimigo.atordoado > 0.1 ? 1 : 0);
      }

      for (const caido of caidos) {
        caido.tempo += segundos;
        const freio = Math.exp(-5 * segundos);
        caido.x += caido.velX * segundos;
        caido.z += caido.velZ * segundos;
        caido.velX *= freio;
        caido.velZ *= freio;
        if (caido.tempo > COMECO_DO_PISCAR && Math.floor(caido.tempo * 24) % 2) continue;
        // Um pulinho no ar antes de cair de costas
        const altura = Math.max(0, Math.sin(Math.min(1, caido.tempo / 0.25) * Math.PI)) * 0.5;
        por(caido.x, caido.z, caido.linha, QUADRO_CAIDO, caido.tempo < 0.06 ? 1 : 0, altura);
      }
      caidos = caidos.filter((c) => c.tempo < DURACAO_DA_QUEDA);
      ratos.enviar();
      sombras.enviar();
    },
  };
}

function colunaDoRato(inimigo: Inimigo, relogio: number): number {
  if (inimigo.estado === 'preparando') return QUADRO_PREPARANDO;
  if (inimigo.estado === 'atacando') return QUADRO_DO_BOTE;
  if (Math.hypot(inimigo.velX, inimigo.velZ) < 0.6) return 0;
  // O id desencontra as passadas, para o bando não correr todo igual
  return Math.floor(relogio * QUADROS_POR_SEGUNDO + inimigo.id * 1.7) % QUADROS_CORRENDO;
}
