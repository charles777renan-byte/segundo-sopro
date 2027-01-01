import type { Acao, Inimigo, Jogador, Linha, TipoDeArma } from '@segundo-sopro/sim';
import { quadroDe, type Movimentos } from './arte/folha.ts';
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

/** O rolamento dura 0,3 segundo e tem seis quadros. */
const QUADRO_DO_ROLAMENTO = 0.05;
/** Atacando e andando, a folha guarda três momentos das mãos para cada passo das pernas. */
const MOMENTOS_ANDANDO = 3;

/**
 * Cada arma tem a folha do conjunto dela: é a arma que diz como o corpo se mexe. Enquanto as camadas de
 * um personagem não chegam, ele aparece com a roupa da arma.
 */
export const ROUPA_DA_ARMA = {
  espada: 'guardiao',
  arco: 'cacador',
  cajado: 'arcanista',
} as const satisfies Record<TipoDeArma, Linha>;
export type GuiasDoHeroi = Readonly<Record<Linha, Movimentos>>;

/** Os nomes dos movimentos de um ataque na folha. */
interface Ataque {
  golpe: string;
  recolher: string;
  andando?: string;
}
const TIRO: Ataque = { golpe: 'tiro', recolher: 'recolherTiro', andando: 'tiroAndando' };
const MAGIA: Ataque = { golpe: 'magia', recolher: 'recolherMagia', andando: 'magiaAndando' };

function ataqueDe({ id, arma }: Acao, lado: number): Ataque {
  switch (id) {
    case 'corteQueAvanca':
      return { golpe: 'corte', recolher: 'recolherCorte' };
    case 'temporal':
      return { golpe: 'temporal', recolher: 'recolherTemporal' };
    case 'chamas':
      return { golpe: 'chamas', recolher: 'recolherChamas' };
    default:
      if (arma === 'espada') return { golpe: `golpe${lado}`, recolher: `recolher${lado}` };
      return arma === 'arco' ? TIRO : MAGIA;
  }
}

/** Preparo em dois quadros, o golpe no passo em que as regras o dão, e mais dois até o fim. */
function momentoDe({ etapa, etapas, tempo, duracao }: Acao): number {
  const acerto = etapas[0] ?? 0;
  if (etapa === 0) return tempo < acerto / 2 ? 0 : 1;
  const depois = (tempo - acerto) / (duracao - acerto);
  const [corta, passa] = DEPOIS_DO_ACERTO;
  return depois < corta ? 2 : depois < passa ? 3 : 4;
}

/** Lembra da passada e do último golpe. Chamar uma vez por quadro desenhado. */
export function animarHeroi(guias: GuiasDoHeroi): (jogador: Jogador, segundos: number) => number {
  let relogio = 0;
  let ciclo = 0;
  /** O golpe que acabou de terminar e há quanto tempo. */
  let fim: (Ataque & { tempo: number }) | undefined;
  /** Quanto falta do rolamento, para reconhecer um novo, e há quanto tempo ele começou. */
  let rolando: { resta: number; tempo: number } | undefined;
  let quem: Jogador | undefined;
  let vestida: TipoDeArma | undefined;

  return (jogador, segundos) => {
    const { acao, impulso, velX, velZ, olharX, olharZ, ladoDoGolpe, equipamento } = jogador;
    const { porDirecao, animacoes } = guias[ROUPA_DA_ARMA[equipamento.arma]];
    // Roupa nova ou partida nova: o golpe de antes não tem mais nada a ver
    if (jogador !== quem || equipamento.arma !== vestida) fim = undefined;
    quem = jogador;
    vestida = equipamento.arma;
    relogio += segundos;

    const em = (nome: string, i = 0): number => {
      const [inicio, quantos] = animacoes[nome]!;
      return inicio! + Math.min(quantos! - 1, Math.floor(i));
    };
    const quadro = (x: number, z: number, coluna: number) => linhaDaDirecao(x, z, DIRECOES) * porDirecao + coluna;
    /** Rumo das pernas em relação à mira e o momento da passada. */
    const passo = (): number => {
      ciclo = (ciclo + (Math.hypot(velX, velZ) * segundos) / PASSADA) % 1;
      const daMira = linhaDaDirecao(olharX, olharZ, DIRECOES);
      const rumo = (linhaDaDirecao(velX, velZ, DIRECOES) - daMira + DIRECOES) % DIRECOES;
      return rumo * QUADROS_POR_PASSADA + Math.floor(ciclo * QUADROS_POR_PASSADA);
    };
    const andando = Math.hypot(velX, velZ) >= PARADO;

    if (acao?.id === 'danca') {
      fim = undefined;
      const angulo = Math.atan2(acao.dirX, acao.dirZ) + acao.tempo * GIRO_DA_DANCA;
      return quadro(Math.sin(angulo), Math.cos(angulo), em('danca', Math.floor(acao.tempo / 0.1) % 2));
    }
    if (acao) {
      const ataque = ataqueDe(acao, ladoDoGolpe);
      const momento = momentoDe(acao);
      fim = { ...ataque, tempo: 0 };
      if (ataque.andando && andando) {
        const maos = Math.min(MOMENTOS_ANDANDO - 1, momento);
        return quadro(olharX, olharZ, em(ataque.andando, passo() * MOMENTOS_ANDANDO + maos));
      }
      // O corte segue a direção em que começou; flechas e fogo saem para onde a mira está
      const [x, z] = acao.arma === 'espada' ? [acao.dirX, acao.dirZ] : [olharX, olharZ];
      return quadro(x, z, em(ataque.golpe, momento));
    }
    if (impulso) {
      fim = undefined;
      // As botas dão o impulso, e a arma, os movimentos: numa mistura, quem não tem o quadro corre depressa
      const nome = impulso.id === 'rolamento' ? 'rolamento' : 'carga';
      if (!animacoes[nome]) return quadro(impulso.velX, impulso.velZ, em('correr', Math.floor(relogio * 16) % QUADROS_POR_PASSADA));
      if (nome === 'carga') return quadro(impulso.velX, impulso.velZ, em('carga', Math.floor(relogio * 12) % 2));
      if (!rolando || impulso.resta > rolando.resta) rolando = { resta: impulso.resta, tempo: 0 };
      rolando.resta = impulso.resta;
      const i = Math.floor(rolando.tempo / QUADRO_DO_ROLAMENTO + 0.01);
      rolando.tempo += segundos;
      return quadro(impulso.velX, impulso.velZ, em('rolamento', i));
    }

    rolando = undefined;
    if (andando) {
      fim = undefined;
      return quadro(olharX, olharZ, em('correr', passo()));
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

const daFolha =
  (folha: 'rato' | 'espantalho' | 'desertor') =>
  (nome: string, i = 0): number =>
    quadroDe(guia[folha], nome, i);

const doRato = daFolha('rato');

/** Coluna do rato dentro da direção dele. O id desencontra as passadas, para o bando não andar igual. */
export function colunaDoRato({ estado, tempo, velX, velZ, id }: Inimigo, relogio: number): number {
  if (estado === 'preparando') return doRato('preparar', tempo < 0.12 ? 0 : 1);
  if (estado === 'atacando') return doRato('bote', tempo < 0.1 ? 0 : 1);
  if (Math.hypot(velX, velZ) < PARADO) return doRato('parado', relogio * 5 + id * 1.7);
  return doRato('correr', relogio * 18 + id * 2.3);
}

/** Três quadros: no ar, batendo no chão e estendido. */
export function quadroDoCaido(folha: 'rato' | 'espantalho' | 'desertor'): (tempo: number) => number {
  const em = daFolha(folha);
  return (tempo) => em('caido', tempo < 0.12 ? 0 : tempo < 0.25 ? 1 : 2);
}

const doEspantalho = daFolha('espantalho');
/** Acima disto ele está com pressa, atrás de quem lhe deu as costas, e pula mais rápido. */
const PRESSA_DO_ESPANTALHO = 3;

export function colunaDoEspantalho({ estado, tempo, velX, velZ, id, atordoado }: Inimigo, relogio: number): number {
  if (estado === 'preparando') {
    // Ergue os braços e, lá em cima, treme até bater
    if (tempo < 0.2) return doEspantalho('preparar', 0);
    return doEspantalho('preparar', tempo < 0.45 ? 1 : 2 + (Math.floor(tempo * 14) % 2));
  }
  if (estado === 'recuperando' && tempo < 0.75) return doEspantalho('bater', tempo < 0.12 ? 0 : tempo < 0.5 ? 1 : 2);
  if (atordoado > 0) return doEspantalho('ferido');
  const velocidade = Math.hypot(velX, velZ);
  if (velocidade < PARADO) return doEspantalho('parado', relogio * 3 + id * 1.7);
  return doEspantalho('andar', relogio * (velocidade > PRESSA_DO_ESPANTALHO ? 17 : 10) + id * 2.3);
}

const doDesertor = daFolha('desertor');

export function colunaDoDesertor({ estado, tempo, velX, velZ, id, atordoado }: Inimigo, relogio: number): number {
  if (estado === 'preparando') return doDesertor('mirar', tempo < 0.2 ? 0 : 1);
  if (estado === 'recuperando') return doDesertor('soltar', tempo < 0.08 ? 0 : tempo < 0.22 ? 1 : 2);
  if (atordoado > 0) return doDesertor('ferido');
  if (Math.hypot(velX, velZ) < PARADO) return doDesertor('parado', relogio * 3.5 + id * 1.7);
  return doDesertor('correr', relogio * 12.5 + id * 2.3);
}
