import type { Acao, Inimigo, Jogador, Linha, TipoDeArma } from '@segundo-sopro/sim';
import { quadroDe, type Movimentos } from './arte/folha.ts';
import guia from './arte/imagens/guia.json' with { type: 'json' };
import { linhaDaDirecao, virarAosPoucos, virarNaHora, type Virada } from './direcao.ts';

// Escolhe o quadro certo para o que as regras dizem que está acontecendo. Nada daqui muda o jogo.

export const DIRECOES = 8;
/** Metros percorridos em um ciclo da corrida: um passo a cada 0,3 segundo. É um pouco mais do que a perna desenhada alcança. */
export const PASSADA = 3;
/** Atacando e andando, o passo é mais curto. */
export const PASSADA_ATACANDO = 2.3;
/** Os rumos em que as pernas andam de costas: o ciclo delas corre ao contrário. */
export const DE_COSTAS: readonly number[] = [3, 4, 5];
export const DE_COSTAS_COM_ARCO: readonly number[] = [2, 3, 4, 5];
/** Metros até o segundo quadro do arranque e até a corrida, e o momento dela em que as pernas seguem dali. */
const ARRANQUE = { empurra: 0.1, corre: 0.42, ciclo: 0.36, cicloDeCostas: 0.52 };
/** Segundos em que cada quadro da freada aparece. */
const FREADA = [0.05, 0.06, 0.07] as const;
/** Parando ou voltando, a velocidade muda quase toda contra o caminho; em uma curva, não. */
const CONTRA_O_CAMINHO = -0.97;
/** Metros por segundo. Quem só deu um passinho não precisa frear. */
const RAPIDO_PARA_FREAR = 2.5;
/** Uma mudança menor que esta no passo não é uma freada. */
const QUASE_IGUAL = 0.88;
const DURACAO_DO_RESPIRO = 1.2;
/** Metros por segundo. Mais devagar que isto, conta como parado. */
export const PARADO = 0.5;
/** Na Dança, o corpo gira junto com os golpes: três voltas em sete golpes de 0,2 segundo. */
export const GIRO_DA_DANCA = (Math.PI * 6) / 1.4;
/** Frações do tempo entre o acerto e o fim: corte, lâmina passando e corpo parado no fim. */
const DEPOIS_DO_ACERTO = [0.16, 0.42] as const;
/** O corpo ainda segura o fim do golpe por um instante e só então guarda a espada. */
const RECOLHER = { segura: 0.05, porQuadro: 0.07 };

/** Segundos em que o corpo ainda olha para a mira depois de um ataque: entre um clique e outro, ele não fica girando. */
const ATENTO = 0.5;

/** O rolamento dura 0,3 segundo e tem seis quadros. */
const QUADRO_DO_ROLAMENTO = 0.05;
/** Atacando e andando, a folha guarda três momentos das mãos para cada passo das pernas. */
const MOMENTOS_ANDANDO = 3;
const MOMENTOS_DO_GOLPE = 5;
/** Onde as pernas estão em cada momento da espadada da direita. A outra é o passo do outro pé. */
const PASSO_DO_GOLPE = [0.39, 0.46, 0.53, 0.61, 0.77] as const;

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
  deCostas?: readonly number[];
}
const TIRO: Ataque = { golpe: 'tiro', recolher: 'recolherTiro', andando: 'tiroAndando', deCostas: DE_COSTAS_COM_ARCO };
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
      if (arma === 'espada') return { golpe: `golpe${lado}`, recolher: `recolher${lado}`, andando: `golpe${lado}Andando` };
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

/** Percebe quando alguém sai do lugar e quando para, só pela velocidade. */
function criarMarcha() {
  let [velX, velZ] = [0, 0];
  let pico = 0;
  const marcha = {
    /** Metros desde que saiu do lugar, enquanto o arranque aparece. */
    saindo: undefined as number | undefined,
    /** Segundos desde que começou a parar. */
    parando: undefined as number | undefined,
    ler(novaX: number, novaZ: number): void {
      const [dx, dz] = [novaX - velX, novaZ - velZ];
      const [antes, agora, mudou] = [Math.hypot(velX, velZ), Math.hypot(novaX, novaZ), Math.hypot(dx, dz)];
      if (mudou === 0) return;
      if (agora < antes) {
        const contra = (dx * velX + dz * velZ) / (mudou * antes);
        if (contra < CONTRA_O_CAMINHO && agora < pico * QUASE_IGUAL && pico > RAPIDO_PARA_FREAR && antes >= PARADO) marcha.parando ??= 0;
      } else {
        // Com folga para o arredondamento de quem vem pela rede
        if (agora >= PARADO && (antes < PARADO || (marcha.parando !== undefined && antes < pico / 2))) marcha.saindo = 0;
        if (agora >= PARADO) marcha.parando = undefined;
        pico = agora;
      }
      if (marcha.parando !== undefined) marcha.saindo = undefined;
      [velX, velZ] = [novaX, novaZ];
    },
    esquecer(): void {
      marcha.saindo = marcha.parando = undefined;
      // A velocidade de um impulso não é a da corrida: voltar dela para a corrida não é frear
      pico = 0;
    },
  };
  return marcha;
}

/** Lembra da passada, da direção do corpo e do último golpe. Chamar uma vez por quadro desenhado. */
export function animarHeroi(guias: GuiasDoHeroi): (jogador: Jogador, segundos: number) => number {
  let relogio = 0;
  let ciclo = 0;
  /** As pernas estavam andando de costas: ao mudar, o ciclo se inverte e elas ficam onde estão. */
  let deCostas = false;
  let virada: Virada = { linha: undefined, espera: 0 };
  let marcha = criarMarcha();
  /** Para onde ele ia, como linha da folha: a freada ainda é para lá, mesmo que o corpo vire. */
  let caminho = 0;
  /** Para onde o corpo quer olhar: o caminho, ou a mira de quem acabou de atacar. Parado, fica como estava. */
  let rosto: { x: number; z: number } | undefined;
  let atento = 0;
  /** O golpe que acabou de terminar e há quanto tempo. */
  let fim: (Ataque & { tempo: number }) | undefined;
  /** Quanto falta do rolamento, para reconhecer um novo, e há quanto tempo ele começou. */
  let rolando: { resta: number; tempo: number } | undefined;
  let quem: Jogador | undefined;
  let vestida: TipoDeArma | undefined;

  return (jogador, segundos) => {
    const { acao, impulso, velX, velZ, olharX, olharZ, ladoDoGolpe, equipamento } = jogador;
    const { porDirecao, animacoes } = guias[ROUPA_DA_ARMA[equipamento.arma]];
    if (jogador.vida <= 0) {
      // Quem se levanta é como se chegasse agora
      quem = undefined;
      return 0;
    }
    // Roupa nova ou partida nova: o golpe de antes não tem mais nada a ver
    if (jogador !== quem || equipamento.arma !== vestida) fim = undefined;
    if (jogador !== quem) [virada, marcha, rosto, atento] = [{ linha: undefined, espera: 0 }, criarMarcha(), undefined, 0];
    quem = jogador;
    vestida = equipamento.arma;
    relogio += segundos;

    const em = (nome: string, i = 0): number => {
      const [inicio, quantos] = animacoes[nome]!;
      return inicio! + Math.min(quantos! - 1, Math.floor(i));
    };
    const quadro = (linha: number, coluna: number) => linha * porDirecao + coluna;
    /** Um ataque nunca espera o corpo virar. */
    const naHora = (x: number, z: number, coluna: number) => quadro(virarNaHora(virada, x, z, DIRECOES), coluna);
    const velocidade = Math.hypot(velX, velZ);
    const andando = velocidade >= PARADO;
    /** Rumo das pernas em relação a uma linha da folha. */
    const rumoDe = (linha: number) => (linhaDaDirecao(velX, velZ, DIRECOES) - linha + DIRECOES) % DIRECOES;
    /** Anda com o ciclo e diz em qual quadro dele as pernas estão. */
    const passo = (rumo: number, metros: number, quantos: number, costas: readonly number[]): number => {
      const agora = costas.includes(rumo);
      if (agora !== deCostas) ciclo = (1 - ciclo) % 1;
      deCostas = agora;
      ciclo = (ciclo + (velocidade * segundos) / metros) % 1;
      return rumo * quantos + Math.floor(ciclo * quantos);
    };
    marcha.ler(velX, velZ);
    atento = acao ? ATENTO : Math.max(0, atento - segundos);
    if (acao || atento > 0 || !rosto) rosto = { x: olharX, z: olharZ };
    else if (impulso) rosto = { x: impulso.velX, z: impulso.velZ };
    else if (andando && marcha.parando === undefined) rosto = { x: velX, z: velZ };

    if (acao?.id === 'danca') {
      fim = undefined;
      marcha.esquecer();
      const angulo = Math.atan2(acao.dirX, acao.dirZ) + acao.tempo * GIRO_DA_DANCA;
      return naHora(Math.sin(angulo), Math.cos(angulo), em('danca', Math.floor(acao.tempo / 0.1) % 2));
    }
    if (acao) {
      const ataque = ataqueDe(acao, ladoDoGolpe);
      const momento = momentoDe(acao);
      fim = { ...ataque, tempo: 0 };
      marcha.esquecer();
      // O corte segue a direção em que começou; flechas e fogo saem para onde a mira está
      const [x, z] = acao.arma === 'espada' ? [acao.dirX, acao.dirZ] : [olharX, olharZ];
      if (!ataque.andando || !andando) return naHora(x, z, em(ataque.golpe, momento));
      const rumo = rumoDe(linhaDaDirecao(x, z, DIRECOES));
      if (acao.arma === 'espada') {
        // Cada espadada é um passo: as pernas seguem o golpe, e a corrida continua de onde ele parar
        deCostas = DE_COSTAS.includes(rumo);
        ciclo = (PASSO_DO_GOLPE[momento]! + (ladoDoGolpe ? 0.5 : 0)) % 1;
        return naHora(x, z, em(ataque.andando, rumo * MOMENTOS_DO_GOLPE + momento));
      }
      const quantos = animacoes[ataque.andando]![1]! / DIRECOES / MOMENTOS_ANDANDO;
      const maos = Math.min(MOMENTOS_ANDANDO - 1, momento);
      const pernas = passo(rumo, PASSADA_ATACANDO, quantos, ataque.deCostas ?? DE_COSTAS);
      return naHora(x, z, em(ataque.andando, pernas * MOMENTOS_ANDANDO + maos));
    }
    if (impulso) {
      fim = undefined;
      marcha.esquecer();
      // As botas dão o impulso, e a arma, os movimentos: numa mistura, quem não tem o quadro corre depressa
      const nome = impulso.id === 'rolamento' ? 'rolamento' : 'carga';
      if (!animacoes[nome]) return naHora(impulso.velX, impulso.velZ, em('correr', Math.floor(relogio * 24) % (animacoes['correr']![1]! / DIRECOES)));
      if (nome === 'carga') return naHora(impulso.velX, impulso.velZ, em('carga', Math.floor(relogio * 12) % 2));
      if (!rolando || impulso.resta > rolando.resta) rolando = { resta: impulso.resta, tempo: 0 };
      rolando.resta = impulso.resta;
      const i = Math.floor(rolando.tempo / QUADRO_DO_ROLAMENTO + 0.01);
      rolando.tempo += segundos;
      return naHora(impulso.velX, impulso.velZ, em('rolamento', i));
    }

    rolando = undefined;
    const linha = virarAosPoucos(virada, rosto.x, rosto.z, DIRECOES, segundos);
    if (andando && marcha.parando === undefined) {
      fim = undefined;
      const rumo = rumoDe(linha);
      caminho = linhaDaDirecao(velX, velZ, DIRECOES);
      if (marcha.saindo !== undefined) {
        const costas = DE_COSTAS.includes(rumo);
        marcha.saindo += velocidade * segundos;
        if (marcha.saindo < ARRANQUE.corre) return quadro(linha, em('arranque', rumo * 2 + (marcha.saindo < ARRANQUE.empurra ? 0 : 1)));
        marcha.saindo = undefined;
        deCostas = costas;
        ciclo = costas ? ARRANQUE.cicloDeCostas : ARRANQUE.ciclo;
      }
      const quantos = animacoes['correr']![1]! / DIRECOES;
      return quadro(linha, em('correr', passo(rumo, PASSADA, quantos, DE_COSTAS)));
    }
    if (fim) {
      marcha.esquecer();
      fim.tempo += segundos;
      const i = Math.floor((fim.tempo - RECOLHER.segura) / RECOLHER.porQuadro);
      if (i < 0) return quadro(linha, em(fim.golpe, 4));
      if (i < animacoes[fim.recolher]![1]!) return quadro(linha, em(fim.recolher, i));
      fim = undefined;
    }
    if (marcha.parando !== undefined) {
      marcha.parando += segundos;
      const i = marcha.parando < FREADA[0] ? 0 : marcha.parando < FREADA[0] + FREADA[1] ? 1 : 2;
      if (marcha.parando < FREADA[0] + FREADA[1] + FREADA[2]) return quadro(linha, em('freada', ((caminho - linha + DIRECOES) % DIRECOES) * 3 + i));
      marcha.parando = undefined;
    }
    const respiro = (relogio / DURACAO_DO_RESPIRO) % 1;
    return quadro(linha, em('parado', respiro * animacoes['parado']![1]!));
  };
}

const daFolha =
  (folha: 'rato' | 'espantalho' | 'desertor') =>
  (nome: string, i = 0): number =>
    quadroDe(guia[folha], nome, i);

const doRato = daFolha('rato');

/** Metros que cada inimigo avança em um ciclo da passada dele: é o que está desenhado na folha. */
export const PASSADA_DO_INIMIGO = {
  rato: 1.8,
  espantalho: 1.6,
  arqueiro: 2.3,
  rezadeira: 1.7,
  lobo: 3.1,
  capitao: 2.68,
  carrasco: 2.72,
} as const;
/** O instante da passada, para `quadroDe`. O id desencontra as passadas, para o bando não andar igual. */
export const passoDe = (tipo: keyof typeof PASSADA_DO_INIMIGO, quantos: number, andou: number, id: number): number =>
  (andou / PASSADA_DO_INIMIGO[tipo] + ((id * 0.381966) % 1)) * quantos;

/** Coluna do rato dentro da direção dele, depois de andar tantos metros. */
export function colunaDoRato({ estado, tempo, velX, velZ, id }: Inimigo, relogio: number, andou: number): number {
  if (estado === 'preparando') return doRato('preparar', tempo < 0.12 ? 0 : 1);
  if (estado === 'atacando') return doRato('bote', tempo < 0.1 ? 0 : 1);
  if (Math.hypot(velX, velZ) < PARADO) return doRato('parado', relogio * 5 + id * 1.7);
  return doRato('correr', passoDe('rato', guia.rato.animacoes.correr[1]!, andou, id));
}

/** Três quadros: no ar, batendo no chão e estendido. */
export function quadroDoCaido(folha: 'rato' | 'espantalho' | 'desertor'): (tempo: number) => number {
  const em = daFolha(folha);
  return (tempo) => em('caido', tempo < 0.12 ? 0 : tempo < 0.25 ? 1 : 2);
}

const doEspantalho = daFolha('espantalho');

export function colunaDoEspantalho({ estado, tempo, velX, velZ, id, atordoado }: Inimigo, relogio: number, andou: number): number {
  if (estado === 'preparando') {
    // Ergue os braços e, lá em cima, treme até bater
    if (tempo < 0.2) return doEspantalho('preparar', 0);
    return doEspantalho('preparar', tempo < 0.45 ? 1 : 2 + (Math.floor(tempo * 14) % 2));
  }
  if (estado === 'recuperando' && tempo < 0.75) return doEspantalho('bater', tempo < 0.12 ? 0 : tempo < 0.5 ? 1 : 2);
  if (atordoado > 0) return doEspantalho('ferido');
  if (Math.hypot(velX, velZ) < PARADO) return doEspantalho('parado', relogio * 3 + id * 1.7);
  return doEspantalho('andar', passoDe('espantalho', guia.espantalho.animacoes.andar[1]!, andou, id));
}

const doDesertor = daFolha('desertor');

export function colunaDoDesertor({ estado, tempo, velX, velZ, id, atordoado }: Inimigo, relogio: number, andou: number): number {
  if (estado === 'preparando') return doDesertor('mirar', tempo < 0.2 ? 0 : 1);
  if (estado === 'recuperando') return doDesertor('soltar', tempo < 0.08 ? 0 : tempo < 0.22 ? 1 : 2);
  if (atordoado > 0) return doDesertor('ferido');
  if (Math.hypot(velX, velZ) < PARADO) return doDesertor('parado', relogio * 3.5 + id * 1.7);
  return doDesertor('correr', passoDe('arqueiro', guia.desertor.animacoes.correr[1]!, andou, id));
}
