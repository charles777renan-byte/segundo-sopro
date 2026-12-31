import { Group, type Mesh } from 'three';
import { CONJUNTOS, type Equipamento, type Evento, type Jogador } from '@segundo-sopro/sim';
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
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from './sprites.ts';

/** Metros percorridos em um ciclo completo de passada. */
const PASSADA = 2.4;
const SEGUNDOS_POR_RESPIRO = 0.7;
const DURACAO_DO_CLARAO = 0.12;
const QUADROS_DO_ROLAMENTO_POR_SEGUNDO = 14;
/** Na Dança, o corpo gira junto com os golpes: três voltas em sete golpes de 0,2 segundo. */
const GIRO_DA_DANCA = (Math.PI * 6) / 1.4;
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

export function criarHeroi(): Heroi {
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
      const corpo = new LoteDeSprites(desenharHeroi(equipamento), 1);
      roupa = { corpo, vultos: corpo.criarVultos(COR_DO_SOPRO, 16), silhueta: corpo.criarSilhueta(COR_DO_SOPRO) };
      grupo.add(corpo.malha, roupa.vultos.malha, roupa.silhueta);
      roupas.set(chave, roupa);
    }
    return roupa;
  }
  // Prontas desde o começo, para a primeira troca não travar o jogo
  CONJUNTOS.forEach(vestir);

  const lugar = { x: 0, y: 0 };
  let ultimoQuadro = 0;
  let ciclo = 0;
  let relogio = 0;
  let clarao = 0;
  let proximoVulto = 0;
  let vultos: Vulto[] = [];

  function escolherColuna(jogador: Jogador, segundos: number): number {
    const { acao, impulso, olharX, olharZ, velX, velZ } = jogador;
    if (impulso?.id === 'rolamento') {
      return COLUNA_DO_ROLAMENTO + (Math.floor(relogio * QUADROS_DO_ROLAMENTO_POR_SEGUNDO) % QUADROS_DO_ROLAMENTO);
    }
    // Com a espada esticada no meio do golpe
    if (acao?.id === 'danca') return COLUNA_DO_ATAQUE + 2;
    if (acao) {
      const q = Math.min(QUADROS_DO_ATAQUE - 1, Math.floor((acao.tempo / acao.duracao) * QUADROS_DO_ATAQUE));
      const lado = acao.arma === 'espada' ? jogador.ladoDoGolpe : 0;
      return COLUNA_DO_ATAQUE + lado * QUADROS_DO_ATAQUE + q;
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

  function escolherLinha({ acao, impulso, olharX, olharZ }: Jogador): number {
    let [x, z] = [olharX, olharZ];
    if (acao?.id === 'danca') {
      const angulo = Math.atan2(acao.dirX, acao.dirZ) + acao.tempo * GIRO_DA_DANCA;
      [x, z] = [Math.sin(angulo), Math.cos(angulo)];
    } else if (acao?.arma === 'espada') {
      // O golpe vai para onde começou. Flechas e fogo saem para onde a mira está
      [x, z] = [acao.dirX, acao.dirZ];
    } else if (impulso) {
      [x, z] = [impulso.velX, impulso.velZ];
    }
    return linhaDaDirecao(x, z, DIRECOES_DO_HEROI);
  }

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
      relogio += segundos;
      clarao = Math.max(0, clarao - segundos);
      const roupa = vestir(jogador.equipamento);
      ultimoQuadro = escolherLinha(jogador) * COLUNAS_DO_HEROI + escolherColuna(jogador, segundos);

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
