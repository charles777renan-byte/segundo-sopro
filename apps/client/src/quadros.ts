import type { Inimigo, Jogador } from '@segundo-sopro/sim';
import type { Movimentos } from './arte/folha.ts';
import guia from './arte/imagens/guia.json' with { type: 'json' };
import { linhaDaDirecao } from './direcao.ts';

// Escolhe o quadro certo para o que as regras dizem que está acontecendo. Nada daqui muda o jogo.

export const DIRECOES = 8;
/** Metros percorridos em um ciclo completo de passada: o pé de apoio não escorrega. */
export const PASSADA = 2.3;
const QUADROS_POR_PASSADA = 8;
const DURACAO_DO_RESPIRO = 1.2;
/** Metros por segundo. Mais devagar que isto, conta como parado. */
export const PARADO = 0.5;
/** Na Dança, o corpo gira junto com os golpes: três voltas em sete golpes de 0,2 segundo. */
export const GIRO_DA_DANCA = (Math.PI * 6) / 1.4;
/** Frações do tempo entre o acerto e o fim: corte, lâmina passando e corpo parado no fim. */
const DEPOIS_DO_ACERTO = [0.16, 0.42] as const;
/** O corpo ainda segura o fim do golpe por um instante e só então guarda a espada. */
const RECOLHER = { segura: 0.05, porQuadro: 0.07 };

type Animacoes = keyof typeof guia.guardiao.animacoes;

/** Lembra da passada e do último golpe. Chamar uma vez por quadro desenhado. */
export function animarGuardiao({ porDirecao, animacoes }: Movimentos): (jogador: Jogador, segundos: number) => number {
  let relogio = 0;
  let ciclo = 0;
  /** O golpe que acabou de terminar e há quanto tempo. */
  let fim: { golpe: Animacoes; recolher: Animacoes; tempo: number } | undefined;

  const em = (nome: Animacoes, i = 0): number => {
    const [inicio, quantos] = animacoes[nome]!;
    return inicio! + Math.min(quantos! - 1, Math.floor(i));
  };

  return (jogador, segundos) => {
    const { acao, impulso, velX, velZ, olharX, olharZ, ladoDoGolpe } = jogador;
    relogio += segundos;
    const quadro = (x: number, z: number, coluna: number) => linhaDaDirecao(x, z, DIRECOES) * porDirecao + coluna;

    if (acao?.id === 'danca') {
      fim = undefined;
      const angulo = Math.atan2(acao.dirX, acao.dirZ) + acao.tempo * GIRO_DA_DANCA;
      return quadro(Math.sin(angulo), Math.cos(angulo), em('danca', Math.floor(acao.tempo / 0.1) % 2));
    }
    if (acao) {
      const avanco = acao.id === 'corteQueAvanca';
      const golpe = avanco ? 'corte' : (`golpe${ladoDoGolpe}` as const);
      fim = { golpe, recolher: avanco ? 'recolherCorte' : `recolher${ladoDoGolpe}`, tempo: 0 };
      const acerto = acao.etapas[0] ?? 0;
      const depois = (acao.tempo - acerto) / (acao.duracao - acerto);
      const [corta, passa] = DEPOIS_DO_ACERTO;
      // O corte só aparece quando as regras já deram o dano
      const i = acao.etapa === 0 ? (acao.tempo < acerto / 2 ? 0 : 1) : depois < corta ? 2 : depois < passa ? 3 : 4;
      return quadro(acao.dirX, acao.dirZ, em(golpe, i));
    }
    if (impulso) {
      fim = undefined;
      return quadro(impulso.velX, impulso.velZ, em('carga', Math.floor(relogio * 12) % 2));
    }

    const velocidade = Math.hypot(velX, velZ);
    if (velocidade >= PARADO) {
      fim = undefined;
      ciclo = (ciclo + (velocidade * segundos) / PASSADA) % 1;
      const daMira = linhaDaDirecao(olharX, olharZ, DIRECOES);
      const rumo = (linhaDaDirecao(velX, velZ, DIRECOES) - daMira + DIRECOES) % DIRECOES;
      return daMira * porDirecao + em('correr', rumo * QUADROS_POR_PASSADA + Math.floor(ciclo * QUADROS_POR_PASSADA));
    }
    ciclo = 0;
    if (fim) {
      fim.tempo += segundos;
      const i = Math.floor((fim.tempo - RECOLHER.segura) / RECOLHER.porQuadro);
      if (i < 0) return quadro(olharX, olharZ, em(fim.golpe, 4));
      if (i < animacoes[fim.recolher]![1]!) return quadro(olharX, olharZ, em(fim.recolher, i));
      fim = undefined;
    }
    const respiro = (relogio / DURACAO_DO_RESPIRO) % 1;
    return quadro(olharX, olharZ, em('parado', respiro * animacoes['parado']![1]!));
  };
}

const RATO = guia.rato.animacoes;
const doRato = (nome: keyof typeof RATO, i: number): number => RATO[nome][0]! + (Math.floor(i) % RATO[nome][1]!);

/** Coluna do rato dentro da direção dele. O id desencontra as passadas, para o bando não andar igual. */
export function colunaDoRato({ estado, tempo, velX, velZ, id }: Inimigo, relogio: number): number {
  if (estado === 'preparando') return doRato('preparar', tempo < 0.12 ? 0 : 1);
  if (estado === 'atacando') return doRato('bote', tempo < 0.1 ? 0 : 1);
  if (Math.hypot(velX, velZ) < PARADO) return doRato('parado', relogio * 5 + id * 1.7);
  return doRato('correr', relogio * 18 + id * 2.3);
}

/** O caído gira no ar e para de barriga para cima. */
export function quadroDoRatoCaido(tempo: number): number {
  return doRato('caido', tempo < 0.12 ? 0 : tempo < 0.25 ? 1 : 2);
}
