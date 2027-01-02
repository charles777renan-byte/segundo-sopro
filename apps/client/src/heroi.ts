import { Group } from 'three';
import type { Evento, Jogador, Linha, TipoDeArma } from '@segundo-sopro/sim';
import type { FolhaAnimada } from './arte/carregar.ts';
import { desenharSombra } from './arte/sombra.ts';
import { bonecosDoJogo, type Bonecos } from './boneco/index.ts';
import { criarRoupa, RoupasMontadas, type Roupa } from './boneco/roupas.ts';
import type { Visual } from './boneco/visual.ts';
import { criarMira } from './mira.ts';
import { paraTela } from './projecao.ts';
import { animarHeroi, ROUPA_DA_ARMA } from './quadros.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from './sprites.ts';

const DURACAO_DO_CLARAO = 0.12;
const INTERVALO_DOS_VULTOS = 0.03;
const DURACAO_DO_VULTO = 0.28;

export interface Heroi {
  grupo: Group;
  /** Onde ele foi desenhado neste quadro, em pixels de arte. */
  readonly lugar: { x: number; y: number };
  ouvir(evento: Evento, jogador: Jogador): void;
  /**
   * O que ele veste e a aparência dele. Sem visual, aparece com a roupa da arma, como antes das camadas.
   * Os guardados são os outros conjuntos: ficam prontos antes, para a troca sair na hora.
   */
  usarVisual(visual: Visual | undefined, guardados?: readonly Visual[]): void;
  /** Fração de 0 a 1 entre o passo anterior e o atual da simulação. */
  atualizar(jogador: Jogador, fracao: number, segundos: number): void;
  /** Um contorno claro em volta dele: é para não se perder quando a tela vira tinta. */
  destacar(sim: boolean): void;
}

interface Vulto {
  roupa: Roupa;
  x: number;
  y: number;
  quadro: number;
  tempo: number;
}

export function criarHeroi(folhas: Readonly<Record<Linha, FolhaAnimada>>, { comMira = true, bonecos }: { comMira?: boolean; bonecos?: Bonecos } = {}): Heroi {
  const sombra = new LoteDeSprites(desenharSombra(16), 1, { transparente: true });
  const mira = criarMira();
  const grupo = new Group();
  grupo.add(sombra.malha);
  if (comMira) grupo.add(mira.malha);

  const vestir = (linha: Linha) => criarRoupa(folhas[linha], linha, grupo);
  // Prontas desde o começo, para a primeira troca não travar o jogo
  const roupas: Record<Linha, Roupa> = {
    guardiao: vestir('guardiao'),
    cacador: vestir('cacador'),
    arcanista: vestir('arcanista'),
  };
  const montadas = new RoupasMontadas(grupo);
  let visual: Visual | undefined;
  let guardados: readonly Visual[] = [];
  /** A última folha em camadas de cada arma: aparece enquanto a nova não fica pronta. */
  const ultimas = new Map<TipoDeArma, FolhaAnimada>();
  /** O visual que já tem folha: não precisa procurar de novo a cada quadro. */
  let pronto: Visual | undefined;
  /** Conjuntos guardados que já foram para a placa de vídeo. */
  let aquecidos = new Set<Visual>();

  const emUso = () => new Set([...vultos.map((v) => v.roupa), ...(ultima ? [ultima.roupa] : [])]);
  function roupaDe({ equipamento: { arma } }: Jogador): Roupa {
    const deAntes = roupas[ROUPA_DA_ARMA[arma]];
    if (!visual) return deAntes;
    const folha = visual === pronto ? undefined : (bonecos ?? bonecosDoJogo()).pedir(visual);
    if (folha) {
      pronto = visual;
      ultimas.set(armaDa(folha), folha);
    }
    // A arma das regras pode trocar um instante antes do visual: a folha de outra arma teria os quadros errados
    const serve = ultimas.get(arma);
    return serve ? montadas.de(serve, emUso()) : deAntes;
  }
  const armaDa = ({ porDirecao }: FolhaAnimada): TipoDeArma =>
    (Object.keys(ROUPA_DA_ARMA) as TipoDeArma[]).find((arma) => folhas[ROUPA_DA_ARMA[arma]].porDirecao === porDirecao)!;
  /** Um conjunto guardado por quadro: mandar os três de uma vez para a placa de vídeo daria um tranco. */
  function aquecer(): void {
    for (const guardado of guardados) {
      if (aquecidos.has(guardado)) continue;
      const folha = (bonecos ?? bonecosDoJogo()).pedir(guardado);
      if (!folha) continue;
      aquecidos.add(guardado);
      montadas.de(folha, emUso());
      return;
    }
  }
  const animar = animarHeroi(folhas);

  const lugar = { x: 0, y: 0 };
  let ultima: { roupa: Roupa; quadro: number } | undefined;
  let clarao = 0;
  let destacado = false;
  let proximoVulto = 0;
  let vultos: Vulto[] = [];

  return {
    grupo,
    lugar,
    destacar: (sim) => void (destacado = sim),
    usarVisual(novo, outros = []) {
      // Outra pessoa, ou outra cara: o que estava aqui não pode aparecer nem por um instante
      if (JSON.stringify(novo?.aparencia) !== JSON.stringify(visual?.aparencia)) ultimas.clear();
      visual = novo;
      pronto = undefined;
      guardados = outros;
      aquecidos = new Set(outros.filter((guardado) => aquecidos.has(guardado)));
      if (novo) return void (bonecos ?? bonecosDoJogo()).preparar(novo);
      vultos = [];
      ultima = undefined;
      montadas.limpar();
    },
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
        animar(jogador, segundos);
        return;
      }
      clarao = Math.max(0, clarao - segundos);
      const roupa = roupaDe(jogador);
      const quadro = animar(jogador, segundos);
      ultima = { roupa, quadro };

      proximoVulto -= segundos;
      if (jogador.impulso && jogador.poderes.lobo <= 0 && proximoVulto <= 0) {
        proximoVulto = INTERVALO_DOS_VULTOS;
        vultos.push({ roupa, ...lugar, quadro, tempo: 0 });
      }
      aquecer();
      const lobo = jogador.poderes.lobo > 0;
      const todas = [...Object.values(roupas), ...montadas.todas];
      for (const { corpo, vultos: lote } of todas) {
        corpo.limpar();
        lote.limpar();
      }
      // Como lobo, quem aparece é ele: o desenho fica com os poderes
      if (!lobo) roupa.corpo.por(lugar.x, lugar.y, quadro, lugar.y, clarao > 0 ? 0.8 : 0);
      if (destacado && !lobo) for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]] as const) roupa.vultos.por(lugar.x + a, lugar.y + b, quadro, lugar.y - 1, 1);
      for (const vulto of vultos) {
        vulto.tempo += segundos;
        const forca = 0.5 * (1 - vulto.tempo / DURACAO_DO_VULTO);
        if (forca > 0) vulto.roupa.vultos.por(vulto.x, vulto.y, vulto.quadro, vulto.y - 1, forca);
      }
      vultos = vultos.filter((v) => v.tempo < DURACAO_DO_VULTO);
      for (const { corpo, vultos: lote } of todas) {
        corpo.enviar();
        lote.enviar();
      }

      sombra.limpar();
      if (!lobo) sombra.por(lugar.x, lugar.y, 0, CAMADA_DAS_SOMBRAS);
      sombra.enviar();
      mira.atualizar(lugar.x, lugar.y, jogador.olharX, jogador.olharZ);
    },
  };
}
