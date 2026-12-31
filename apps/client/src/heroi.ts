import { Group } from 'three';
import type { Evento, Jogador, Linha } from '@segundo-sopro/sim';
import type { FolhaAnimada } from './arte/carregar.ts';
import { desenharSombra } from './arte/sombra.ts';
import { criarMira } from './mira.ts';
import { paraTela } from './projecao.ts';
import { animarHeroi, ROUPA_DA_ARMA } from './quadros.ts';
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
  corpo: LoteDeSprites;
  vultos: LoteDeSprites;
}

interface Vulto {
  roupa: Roupa;
  x: number;
  y: number;
  quadro: number;
  tempo: number;
}

export function criarHeroi(folhas: Readonly<Record<Linha, FolhaAnimada>>, { comMira = true } = {}): Heroi {
  const sombra = new LoteDeSprites(desenharSombra(16), 1, { transparente: true });
  const mira = criarMira();
  const grupo = new Group();
  grupo.add(sombra.malha);
  if (comMira) grupo.add(mira.malha);

  const vestir = (linha: Linha): Roupa => {
    const corpo = new LoteDeSprites(folhas[linha], 1);
    const vultos = corpo.criarVultos(COR_DO_SOPRO, 16);
    vultos.malha.name = `vultos de ${linha}`;
    const silhueta = corpo.criarSilhueta(COR_DO_SOPRO);
    grupo.add(corpo.malha, vultos.malha, silhueta);
    return { corpo, vultos };
  };
  // Prontas desde o começo, para a primeira troca não travar o jogo
  const roupas: Record<Linha, Roupa> = {
    guardiao: vestir('guardiao'),
    cacador: vestir('cacador'),
    arcanista: vestir('arcanista'),
  };
  const roupaDe = ({ equipamento }: Jogador) => roupas[ROUPA_DA_ARMA[equipamento.arma]];
  const animar = animarHeroi(folhas);

  const lugar = { x: 0, y: 0 };
  let ultima: { roupa: Roupa; quadro: number } | undefined;
  let clarao = 0;
  let proximoVulto = 0;
  let vultos: Vulto[] = [];

  return {
    grupo,
    lugar,
    ouvir(evento, jogador) {
      if (evento.tipo === 'ferido') clarao = DURACAO_DO_CLARAO;
      if (evento.tipo !== 'habilidade' || evento.id !== 'teleporte') return;
      const roupa = roupaDe(jogador);
      const quadro = ultima?.roupa === roupa ? ultima.quadro : animar(jogador, 0);
      for (let i = 0; i < 6; i++) {
        const { x, y } = paraTela(
          evento.x + ((jogador.x - evento.x) * i) / 6,
          evento.z + ((jogador.z - evento.z) * i) / 6,
        );
        vultos.push({ roupa, x, y, quadro, tempo: (5 - i) * 0.03 });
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
      const roupa = roupaDe(jogador);
      const quadro = animar(jogador, segundos);
      ultima = { roupa, quadro };

      proximoVulto -= segundos;
      if (jogador.impulso && proximoVulto <= 0) {
        proximoVulto = INTERVALO_DOS_VULTOS;
        vultos.push({ roupa, ...lugar, quadro, tempo: 0 });
      }
      for (const { corpo, vultos: lote } of Object.values(roupas)) {
        corpo.limpar();
        lote.limpar();
      }
      roupa.corpo.por(lugar.x, lugar.y, quadro, lugar.y, clarao > 0 ? 0.8 : 0);
      for (const vulto of vultos) {
        vulto.tempo += segundos;
        const forca = 0.5 * (1 - vulto.tempo / DURACAO_DO_VULTO);
        if (forca > 0) vulto.roupa.vultos.por(vulto.x, vulto.y, vulto.quadro, vulto.y - 1, forca);
      }
      vultos = vultos.filter((v) => v.tempo < DURACAO_DO_VULTO);
      for (const { corpo, vultos: lote } of Object.values(roupas)) {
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
