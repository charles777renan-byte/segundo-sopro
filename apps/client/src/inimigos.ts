import { Group } from 'three';
import { DURACAO_DA_PROVOCACAO, FICHAS, type Evento, type Inimigo, type Mundo, type TipoDeInimigo } from '@segundo-sopro/sim';
import { ARQUEIRO, COLUNAS_DO_ARQUEIRO, desenharArqueiro, DIRECOES_DO_ARQUEIRO } from './arte/arqueiro.ts';
import { desenharBarras, QUADROS_DA_BARRA } from './arte/barra.ts';
import { cor } from './arte/cores.ts';
import { desenharEstados, ESTADOS } from './arte/efeitos.ts';
import {
  COLUNAS_DO_ESPANTALHO,
  desenharEspantalho,
  DIRECOES_DO_ESPANTALHO,
  ESPANTALHO,
} from './arte/espantalho.ts';
import { desenharFogo, QUADROS_DO_FOGO } from './arte/fogo.ts';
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
import type { Marcas } from './marcas.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from './projecao.ts';
import { CAMADA_DAS_SOMBRAS, CAMADA_DOS_NUMEROS, LoteDeSprites } from './sprites.ts';

/** Vivos e caídos juntos. */
const CAPACIDADE = 500;
const DURACAO_DA_QUEDA = 0.7;
/** O sinal de provocado aparece só no começo, para não cobrir a luta. */
const TEMPO_DO_SINAL = 0.8;
/** Quanto o inimigo clareia ao levar um golpe. */
const FORCA_DO_CLARAO = 0.6;
/** Perto do fim, o caído pisca antes de sumir. */
const COMECO_DO_PISCAR = 0.4;
const OURO = cor('#ffc23d');
/** Tempo em que o espantalho fica com os braços no chão depois de bater. */
const DURACAO_DO_BATER = 0.45;

interface Aparencia {
  /** Em metros: onde ficam a barra de vida e os sinais. */
  altura: number;
  lote: LoteDeSprites;
  sombra: LoteDeSprites;
  direcoes: number;
  colunas: number;
  caido: number;
  /** Qual quadro mostrar para o que ele está fazendo. */
  coluna(inimigo: Inimigo, relogio: number): number;
}

interface Caido {
  tipo: TipoDeInimigo;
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
  atualizar(mundo: Mundo, fracao: number, segundos: number, marcas: Marcas): void;
}

export function criarInimigos(): DesenhoDosInimigos {
  const criarSombra = (raio: number) => new LoteDeSprites(desenharSombra(raio), CAPACIDADE, { transparente: true });
  const aparencias: Record<TipoDeInimigo, Aparencia> = {
    rato: {
      altura: 1.1,
      lote: new LoteDeSprites(desenharRato(), CAPACIDADE),
      sombra: criarSombra(12),
      direcoes: DIRECOES_DO_RATO,
      colunas: COLUNAS_DO_RATO,
      caido: QUADRO_CAIDO,
      coluna(rato, relogio) {
        if (rato.estado === 'preparando') return QUADRO_PREPARANDO;
        if (rato.estado === 'atacando') return QUADRO_DO_BOTE;
        return andar(rato, relogio, QUADROS_CORRENDO, 15);
      },
    },
    espantalho: {
      altura: 2.6,
      lote: new LoteDeSprites(desenharEspantalho(), CAPACIDADE),
      sombra: criarSombra(16),
      direcoes: DIRECOES_DO_ESPANTALHO,
      colunas: COLUNAS_DO_ESPANTALHO,
      caido: ESPANTALHO.caido,
      coluna(espantalho, relogio) {
        if (espantalho.estado === 'preparando') return ESPANTALHO.preparando;
        if (espantalho.estado === 'recuperando' && espantalho.tempo < DURACAO_DO_BATER) return ESPANTALHO.batendo;
        return andar(espantalho, relogio, ESPANTALHO.andando, 8);
      },
    },
    arqueiro: {
      altura: 1.95,
      lote: new LoteDeSprites(desenharArqueiro(), CAPACIDADE),
      sombra: criarSombra(11),
      direcoes: DIRECOES_DO_ARQUEIRO,
      colunas: COLUNAS_DO_ARQUEIRO,
      caido: ARQUEIRO.caido,
      coluna(arqueiro, relogio) {
        if (arqueiro.estado === 'preparando') return ARQUEIRO.preparando;
        if (arqueiro.estado === 'recuperando') return ARQUEIRO.soltando;
        return andar(arqueiro, relogio, ARQUEIRO.andando, 11);
      },
    },
  };
  const chamas = new LoteDeSprites(desenharFogo(12, 18), CAPACIDADE);
  const estados = new LoteDeSprites(desenharEstados(), CAPACIDADE);
  const barras = new LoteDeSprites(desenharBarras(), CAPACIDADE);
  const lotes = [...Object.values(aparencias).flatMap((a) => [a.lote, a.sombra]), chamas, estados, barras];
  const grupo = new Group();
  grupo.add(...lotes.map((l) => l.malha));

  let caidos: Caido[] = [];
  let relogio = 0;

  function por(aparencia: Aparencia, x: number, z: number, linha: number, coluna: number, clarao: number, altura = 0) {
    const tela = paraTela(x, z);
    const subida = altura * PIXELS_POR_METRO_DE_ALTURA;
    aparencia.lote.por(tela.x, tela.y - subida, linha * aparencia.colunas + coluna, tela.y, clarao);
    aparencia.sombra.por(tela.x, tela.y, 0, CAMADA_DAS_SOMBRAS);
    return tela;
  }

  return {
    grupo,
    ouvir(evento) {
      if (evento.tipo !== 'abate') return;
      const { inimigo: tipo, x, z, dirX, dirZ, olharX, olharZ } = evento;
      const linha = linhaDaDirecao(olharX, olharZ, aparencias[tipo].direcoes);
      const empurrao = 5 / FICHAS[tipo].peso;
      caidos.push({ tipo, x, z, velX: dirX * empurrao, velZ: dirZ * empurrao, linha, tempo: 0 });
    },
    limpar: () => (caidos = []),
    atualizar(mundo, fracao, segundos, marcas) {
      relogio += segundos;
      for (const lote of lotes) lote.limpar();

      for (const inimigo of mundo.inimigos) {
        const aparencia = aparencias[inimigo.tipo];
        const x = inimigo.xAnterior + (inimigo.x - inimigo.xAnterior) * fracao;
        const z = inimigo.zAnterior + (inimigo.z - inimigo.zAnterior) * fracao;
        const linha = linhaDaDirecao(inimigo.olharX, inimigo.olharZ, aparencia.direcoes);
        const tela = por(aparencia, x, z, linha, aparencia.coluna(inimigo, relogio), inimigo.clarao > 0 ? FORCA_DO_CLARAO : 0);
        if (inimigo.queimando > 0) {
          chamas.por(tela.x, tela.y + 1, Math.floor(relogio * 14 + inimigo.id) % QUADROS_DO_FOGO, tela.y + 0.5);
        }
        const topo = tela.y - aparencia.altura * PIXELS_POR_METRO_DE_ALTURA;
        if (inimigo.marcado > 0) {
          marcas.anel(x, z, inimigo.raio + 0.35, 0.07, 0.95, OURO);
          estados.por(tela.x, topo - 6 + Math.sin(relogio * 6) * 1.5, ESTADOS.marcado, CAMADA_DOS_NUMEROS - 1);
        } else if (inimigo.provocado > DURACAO_DA_PROVOCACAO - TEMPO_DO_SINAL) {
          estados.por(tela.x, topo - 5, ESTADOS.provocado, CAMADA_DOS_NUMEROS - 2);
        }
        const { vida } = FICHAS[inimigo.tipo];
        if (inimigo.tipo !== 'espantalho' || inimigo.vida >= vida) continue;
        const cheio = Math.ceil((inimigo.vida / vida) * (QUADROS_DA_BARRA - 1));
        barras.por(tela.x, topo, cheio, CAMADA_DOS_NUMEROS - 1);
      }

      for (const caido of caidos) {
        caido.tempo += segundos;
        const freio = Math.exp(-5 * segundos);
        caido.x += caido.velX * segundos;
        caido.z += caido.velZ * segundos;
        caido.velX *= freio;
        caido.velZ *= freio;
        if (caido.tempo > COMECO_DO_PISCAR && Math.floor(caido.tempo * 24) % 2) continue;
        // Um pulinho no ar antes de cair
        const altura = Math.max(0, Math.sin(Math.min(1, caido.tempo / 0.25) * Math.PI)) * 0.5;
        const aparencia = aparencias[caido.tipo];
        por(aparencia, caido.x, caido.z, caido.linha, aparencia.caido, caido.tempo < 0.06 ? FORCA_DO_CLARAO : 0, altura);
      }
      caidos = caidos.filter((c) => c.tempo < DURACAO_DA_QUEDA);

      for (const lote of lotes) lote.enviar();
    },
  };
}

function andar(inimigo: Inimigo, relogio: number, quadros: number, porSegundo: number): number {
  if (Math.hypot(inimigo.velX, inimigo.velZ) < 0.5) return 0;
  // O id desencontra as passadas, para o bando não andar todo igual
  return Math.floor(relogio * porSegundo + inimigo.id * 1.7) % quadros;
}
