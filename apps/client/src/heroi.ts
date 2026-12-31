import { Group, type Mesh } from 'three';
import { CONJUNTOS, type Equipamento, type Evento, type Jogador } from '@segundo-sopro/sim';
import type { FolhaAnimada } from './arte/carregar.ts';
import {
  COLUNA_DO_ATAQUE,
  COLUNA_DO_ROLAMENTO,
  COLUNAS_DO_HEROI,
  desenharHeroi,
  DIRECOES_DO_HEROI,
  QUADROS_ANDANDO,
  QUADROS_DO_ATAQUE,
  QUADROS_DO_ROLAMENTO,
  QUADROS_PARADO,
} from './arte/heroi.ts';
import { desenharSombra } from './arte/sombra.ts';
import { linhaDaDirecao } from './direcao.ts';
import { criarMira } from './mira.ts';
import { paraTela } from './projecao.ts';
import { animarGuardiao } from './quadros.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from './sprites.ts';

const DURACAO_DO_CLARAO = 0.12;
const INTERVALO_DOS_VULTOS = 0.03;
const DURACAO_DO_VULTO = 0.28;
const COR_DO_SOPRO = '#7fe0d4';

export interface Heroi {
  grupo: Group;
  /** Onde ele foi desenhado neste quadro, em pixels de arte. */
  readonly lugar: { x: number; y: number };
  ouvir(evento: Evento, jogador: Jogador): void;
  /** Fração de 0 a 1 entre o passo anterior e o atual da simulação. */
  atualizar(jogador: Jogador, fracao: number, segundos: number): void;
}

interface Roupa {
  /** Escolhe o quadro. Chamar uma vez por quadro desenhado. */
  animar(jogador: Jogador, segundos: number): number;
  corpo: LoteDeSprites;
  vultos: LoteDeSprites;
  silhueta: Mesh;
}

interface Vulto {
  roupa: Roupa;
  x: number;
  y: number;
  quadro: number;
  tempo: number;
}

export function criarHeroi(guardiao: FolhaAnimada): Heroi {
  const sombra = new LoteDeSprites(desenharSombra(11), 1, { transparente: true });
  const mira = criarMira();
  const grupo = new Group();
  grupo.add(sombra.malha, mira.malha);

  const roupas = new Map<string, Roupa>();
  /** Cada combinação de peças é desenhada uma vez e guardada. */
  function vestir(equipamento: Equipamento): Roupa {
    const { arma, peito, elmo, botas } = equipamento;
    const chave = `${arma} ${peito} ${elmo} ${botas}`;
    let roupa = roupas.get(chave);
    if (!roupa) {
      // Só o Guardião completo já tem a arte nova; as outras combinações usam a provisória
      const nova = arma === 'espada' && peito === 'guardiao' && elmo === 'guardiao' && botas === 'guardiao';
      const corpo = new LoteDeSprites(nova ? guardiao : desenharHeroi(equipamento), 1);
      const animar = nova ? animarGuardiao(guardiao) : animarProvisorio();
      roupa = { animar, corpo, vultos: corpo.criarVultos(COR_DO_SOPRO, 16), silhueta: corpo.criarSilhueta(COR_DO_SOPRO) };
      grupo.add(corpo.malha, roupa.vultos.malha, roupa.silhueta);
      roupas.set(chave, roupa);
    }
    return roupa;
  }
  // Prontas desde o começo, para a primeira troca não travar o jogo
  CONJUNTOS.forEach(vestir);

  const lugar = { x: 0, y: 0 };
  let ultimoQuadro = 0;
  let clarao = 0;
  let proximoVulto = 0;
  let vultos: Vulto[] = [];

  return {
    grupo,
    lugar,
    ouvir(evento, jogador) {
      if (evento.tipo === 'ferido') clarao = DURACAO_DO_CLARAO;
      if (evento.tipo !== 'habilidade' || evento.id !== 'teleporte') return;
      const roupa = vestir(jogador.equipamento);
      for (let i = 0; i < 6; i++) {
        const { x, y } = paraTela(
          evento.x + ((jogador.x - evento.x) * i) / 6,
          evento.z + ((jogador.z - evento.z) * i) / 6,
        );
        vultos.push({ roupa, x, y, quadro: ultimoQuadro, tempo: (5 - i) * 0.03 });
      }
    },
    atualizar(jogador, fracao, segundos) {
      const x = jogador.xAnterior + (jogador.x - jogador.xAnterior) * fracao;
      const z = jogador.zAnterior + (jogador.z - jogador.zAnterior) * fracao;
      Object.assign(lugar, paraTela(x, z));

      // Quem cai não deixa corpo: a alma volta ao Farol, e os efeitos mostram o Sopro subindo
      grupo.visible = jogador.vida > 0;
      if (!grupo.visible) {
        vultos = [];
        return;
      }
      clarao = Math.max(0, clarao - segundos);
      const roupa = vestir(jogador.equipamento);
      ultimoQuadro = roupa.animar(jogador, segundos);

      proximoVulto -= segundos;
      if (jogador.impulso && proximoVulto <= 0) {
        proximoVulto = INTERVALO_DOS_VULTOS;
        vultos.push({ roupa, ...lugar, quadro: ultimoQuadro, tempo: 0 });
      }
      for (const { corpo, vultos: lote } of roupas.values()) {
        corpo.limpar();
        lote.limpar();
      }
      roupa.corpo.por(lugar.x, lugar.y, ultimoQuadro, lugar.y, clarao > 0 ? 0.8 : 0);
      for (const vulto of vultos) {
        vulto.tempo += segundos;
        const forca = 0.5 * (1 - vulto.tempo / DURACAO_DO_VULTO);
        if (forca > 0) vulto.roupa.vultos.por(vulto.x, vulto.y, vulto.quadro, vulto.y - 1, forca);
      }
      vultos = vultos.filter((v) => v.tempo < DURACAO_DO_VULTO);
      for (const { corpo, vultos: lote } of roupas.values()) {
        corpo.enviar();
        lote.enviar();
      }

      sombra.limpar();
      sombra.por(lugar.x, lugar.y, 0, CAMADA_DAS_SOMBRAS);
      sombra.enviar();
      mira.atualizar(lugar.x, lugar.y, jogador.olharX, jogador.olharZ);
    },
  };
}

/** Metros percorridos em um ciclo completo de passada. */
const PASSADA = 2.4;
const SEGUNDOS_POR_RESPIRO = 0.7;
const QUADROS_DO_ROLAMENTO_POR_SEGUNDO = 14;

/** Quadros da arte provisória, que ainda veste o Caçador e o Arcanista. */
function animarProvisorio(): Roupa['animar'] {
  let relogio = 0;
  let ciclo = 0;

  function escolherColuna({ acao, impulso, olharX, olharZ, velX, velZ, ladoDoGolpe }: Jogador, segundos: number): number {
    if (impulso?.id === 'rolamento') {
      return COLUNA_DO_ROLAMENTO + (Math.floor(relogio * QUADROS_DO_ROLAMENTO_POR_SEGUNDO) % QUADROS_DO_ROLAMENTO);
    }
    if (acao) {
      const q = Math.min(QUADROS_DO_ATAQUE - 1, Math.floor((acao.tempo / acao.duracao) * QUADROS_DO_ATAQUE));
      return COLUNA_DO_ATAQUE + (acao.arma === 'espada' ? ladoDoGolpe : 0) * QUADROS_DO_ATAQUE + q;
    }
    const velocidade = Math.hypot(velX, velZ);
    if (velocidade < 0.5) {
      ciclo = 0;
      return Math.floor(relogio / SEGUNDOS_POR_RESPIRO) % QUADROS_PARADO;
    }
    // Andando de costas para a mira, as pernas giram ao contrário
    const sentido = velX * olharX + velZ * olharZ < -0.1 * velocidade ? -1 : 1;
    ciclo = (ciclo + 1 + (sentido * velocidade * segundos) / PASSADA) % 1;
    return QUADROS_PARADO + (Math.floor(ciclo * QUADROS_ANDANDO) % QUADROS_ANDANDO);
  }

  return (jogador, segundos) => {
    relogio += segundos;
    const { acao, impulso, olharX, olharZ } = jogador;
    // Flechas e fogo saem para onde a mira está, mesmo no meio do ataque
    const [x, z] = impulso && !acao ? [impulso.velX, impulso.velZ] : [olharX, olharZ];
    return linhaDaDirecao(x, z, DIRECOES_DO_HEROI) * COLUNAS_DO_HEROI + escolherColuna(jogador, segundos);
  };
}
