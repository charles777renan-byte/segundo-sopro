import { Group } from 'three';
import { DURACAO_DA_PROVOCACAO, FICHAS, type Evento, type Inimigo, type Mundo, type TipoDeInimigo } from '@segundo-sopro/sim';
import { ARQUEIRO, COLUNAS_DO_ARQUEIRO, desenharArqueiro, DIRECOES_DO_ARQUEIRO } from './arte/arqueiro.ts';
import { desenharBarras, QUADROS_DA_BARRA } from './arte/barra.ts';
import type { FolhaAnimada } from './arte/carregar.ts';
import { cor } from './arte/cores.ts';
import { desenharEstados, ESTADOS } from './arte/efeitos.ts';
import {
  COLUNAS_DO_ESPANTALHO,
  desenharEspantalho,
  DIRECOES_DO_ESPANTALHO,
  ESPANTALHO,
} from './arte/espantalho.ts';
import { desenharFogo, QUADROS_DO_FOGO } from './arte/fogo.ts';
import { desenharSombra } from './arte/sombra.ts';
import { linhaDaDirecao } from './direcao.ts';
import type { Marcas } from './marcas.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from './projecao.ts';
import { colunaDoRato, DIRECOES, quadroDoRatoCaido } from './quadros.ts';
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
  /** Quantas cores diferentes há no bando. */
  variantes: number;
  /** Quadro de quem caiu há tantos segundos. */
  caido(tempo: number): number;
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
  variante: number;
  tempo: number;
}

export interface DesenhoDosInimigos {
  grupo: Group;
  ouvir(evento: Evento): void;
  limpar(): void;
  atualizar(mundo: Mundo, fracao: number, segundos: number, marcas: Marcas): void;
}

export function criarInimigos(rato: FolhaAnimada): DesenhoDosInimigos {
  const criarSombra = (raio: number) => new LoteDeSprites(desenharSombra(raio), CAPACIDADE, { transparente: true });
  const aparencias: Record<TipoDeInimigo, Aparencia> = {
    rato: {
      altura: 1.1,
      lote: new LoteDeSprites(rato, CAPACIDADE),
      sombra: criarSombra(16),
      direcoes: DIRECOES,
      colunas: rato.porDirecao,
      variantes: rato.paletas.length,
      caido: quadroDoRatoCaido,
      coluna: colunaDoRato,
    },
    espantalho: {
      altura: 2.6,
      lote: new LoteDeSprites(desenharEspantalho(), CAPACIDADE),
      sombra: criarSombra(24),
      direcoes: DIRECOES_DO_ESPANTALHO,
      colunas: COLUNAS_DO_ESPANTALHO,
      variantes: 1,
      caido: () => ESPANTALHO.caido,
      coluna(espantalho, relogio) {
        if (espantalho.estado === 'preparando') return ESPANTALHO.preparando;
        if (espantalho.estado === 'recuperando' && espantalho.tempo < DURACAO_DO_BATER) return ESPANTALHO.batendo;
        return andar(espantalho, relogio, ESPANTALHO.andando, 8);
      },
    },
    arqueiro: {
      altura: 1.95,
      lote: new LoteDeSprites(desenharArqueiro(), CAPACIDADE),
      sombra: criarSombra(16),
      direcoes: DIRECOES_DO_ARQUEIRO,
      colunas: COLUNAS_DO_ARQUEIRO,
      variantes: 1,
      caido: () => ARQUEIRO.caido,
      coluna(arqueiro, relogio) {
        if (arqueiro.estado === 'preparando') return ARQUEIRO.preparando;
        if (arqueiro.estado === 'recuperando') return ARQUEIRO.soltando;
        return andar(arqueiro, relogio, ARQUEIRO.andando, 11);
      },
    },
  };
  const chamas = new LoteDeSprites(desenharFogo(12, 18), CAPACIDADE);
  const estados = new LoteDeSprites(desenharEstados(), CAPACIDADE, { porCima: 5 });
  const barras = new LoteDeSprites(desenharBarras(), CAPACIDADE, { porCima: 5 });
  const lotes = [...Object.values(aparencias).flatMap((a) => [a.lote, a.sombra]), chamas, estados, barras];
  const grupo = new Group();
  grupo.add(...lotes.map((l) => l.malha));

  let caidos: Caido[] = [];
  /** Onde cada um foi desenhado por último: o aviso de que alguém caiu não diz a cor dele. */
  let vistos: { tipo: TipoDeInimigo; x: number; z: number; variante: number }[] = [];
  let relogio = 0;

  function varianteDeQuemCaiu(tipo: TipoDeInimigo, x: number, z: number): number {
    let [perto, variante] = [Infinity, 0];
    for (const visto of vistos) {
      const distancia = Math.hypot(visto.x - x, visto.z - z);
      if (visto.tipo === tipo && distancia < perto) [perto, variante] = [distancia, visto.variante];
    }
    return variante;
  }

  function por(
    aparencia: Aparencia,
    { x, z, linha, variante }: Pick<Caido, 'x' | 'z' | 'linha' | 'variante'>,
    coluna: number,
    clarao: number,
    altura = 0,
  ) {
    const tela = paraTela(x, z);
    const subida = altura * PIXELS_POR_METRO_DE_ALTURA;
    aparencia.lote.por(tela.x, tela.y - subida, linha * aparencia.colunas + coluna, tela.y, clarao, variante);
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
      const variante = varianteDeQuemCaiu(tipo, x, z);
      caidos.push({ tipo, x, z, velX: dirX * empurrao, velZ: dirZ * empurrao, linha, variante, tempo: 0 });
    },
    limpar: () => (caidos = []),
    atualizar(mundo, fracao, segundos, marcas) {
      relogio += segundos;
      for (const lote of lotes) lote.limpar();
      vistos = [];

      for (const inimigo of mundo.inimigos) {
        const aparencia = aparencias[inimigo.tipo];
        const x = inimigo.xAnterior + (inimigo.x - inimigo.xAnterior) * fracao;
        const z = inimigo.zAnterior + (inimigo.z - inimigo.zAnterior) * fracao;
        const linha = linhaDaDirecao(inimigo.olharX, inimigo.olharZ, aparencia.direcoes);
        const variante = inimigo.id % aparencia.variantes;
        vistos.push({ tipo: inimigo.tipo, x, z, variante });
        const clarao = inimigo.clarao > 0 ? FORCA_DO_CLARAO : 0;
        const tela = por(aparencia, { x, z, linha, variante }, aparencia.coluna(inimigo, relogio), clarao);
        if (inimigo.queimando > 0) {
          chamas.por(tela.x, tela.y + 1, Math.floor(relogio * 14 + inimigo.id) % QUADROS_DO_FOGO, tela.y + 0.5);
        }
        const topo = tela.y - aparencia.altura * PIXELS_POR_METRO_DE_ALTURA;
        if (inimigo.marcado > 0) {
          marcas.anel(x, z, inimigo.raio + 0.35, 0.07, 0.95, OURO);
          estados.por(tela.x, topo - 9 + Math.sin(relogio * 6) * 2, ESTADOS.marcado, CAMADA_DOS_NUMEROS - 1);
        } else if (inimigo.provocado > DURACAO_DA_PROVOCACAO - TEMPO_DO_SINAL) {
          estados.por(tela.x, topo - 8, ESTADOS.provocado, CAMADA_DOS_NUMEROS - 2);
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
        por(aparencia, caido, aparencia.caido(caido.tempo), caido.tempo < 0.06 ? FORCA_DO_CLARAO : 0, altura);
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
