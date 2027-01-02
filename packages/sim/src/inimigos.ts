import { cuidarDoLugar } from './acampamentos.ts';
import { agirComoArqueiro } from './arqueiro.ts';
import { agirComoCapitao } from './capitao.ts';
import { agirComoCarrasco } from './carrasco.ts';
import { agirComoChoro } from './choro.ts';
import type { Corpo } from './colisao.ts';
import { DT } from './constantes.ts';
import { agirComoEspantalho } from './espantalho.ts';
import { passarEstados } from './estados.ts';
import { frear, mudarDeEstado } from './locomocao.ts';
import { agirComoLobo } from './lobo.ts';
import { proximoPonto } from './mapa.ts';
import { comandar, type Modificador } from './modificadores.ts';
import type { Jogador } from './jogador.ts';
import type { Mundo } from './mundo.ts';
import { agirComoEnxame } from './rato.ts';
import { agirComoRezadeira } from './rezadeira.ts';

export type TipoDeInimigo =
  | 'rato' | 'espantalho' | 'arqueiro' | 'rezadeira' | 'lobo' | 'capitao' | 'sussurro' | 'choro' | 'carrasco';

export interface FichaDeInimigo {
  vida: number;
  raio: number;
  velocidade: number;
  /** Divide os empurrões e decide quem abre caminho no meio do bando. */
  peso: number;
  dano: number;
  /** Distância em que ele para e se prepara para atacar. */
  alcance: number;
  /** Tempo do aviso antes do ataque. */
  preparo: number;
  /** Tempo parado depois do ataque: é a chance de o jogador revidar. */
  recuperacao: number;
  /** Quantos deste tipo podem atacar o mesmo jogador ao mesmo tempo. Os outros cercam e esperam a vez. */
  simultaneos: number;
}

export const FICHAS: Record<TipoDeInimigo, FichaDeInimigo> = {
  // Enxame: muitos, pouca vida
  rato: {
    vida: 22,
    raio: 0.38,
    velocidade: 5,
    peso: 1,
    dano: 6,
    alcance: 1.8,
    preparo: 0.35,
    recuperacao: 0.7,
    simultaneos: 4,
  },
  // Bruto: lento e forte
  espantalho: {
    vida: 120,
    raio: 0.62,
    velocidade: 2.1,
    peso: 6,
    dano: 26,
    alcance: 2.3,
    preparo: 0.95,
    recuperacao: 1.1,
    simultaneos: 3,
  },
  // Atirador: ataca de longe e recua
  arqueiro: {
    vida: 30,
    raio: 0.42,
    velocidade: 3.6,
    peso: 1.3,
    dano: 11,
    alcance: 10.5,
    preparo: 0.8,
    recuperacao: 0.4,
    simultaneos: 4,
  },
  // Conjurador: não bate, levanta quem caiu
  rezadeira: { vida: 100, raio: 0.45, velocidade: 3.1, peso: 1.4, dano: 0, alcance: 14, preparo: 0, recuperacao: 0.6, simultaneos: 9 },
  // Emboscador: vem em trio, um pela frente e dois pelos lados
  lobo: { vida: 72, raio: 0.5, velocidade: 6.4, peso: 1.6, dano: 14, alcance: 5, preparo: 0.6, recuperacao: 0.8, simultaneos: 3 },
  // Líder: chama reforços com a trompa
  capitao: { vida: 660, raio: 0.65, velocidade: 4.2, peso: 7, dano: 24, alcance: 3, preparo: 1, recuperacao: 0.9, simultaneos: 1 },
  // Enxame das almas: atravessa os outros
  sussurro: { vida: 24, raio: 0.36, velocidade: 4.7, peso: 0.9, dano: 5, alcance: 1.8, preparo: 0.35, recuperacao: 0.7, simultaneos: 4 },
  // Atirador das almas: lágrimas lentas que atravessam paredes
  choro: { vida: 85, raio: 0.45, velocidade: 2.6, peso: 1.2, dano: 14, alcance: 11, preparo: 0.8, recuperacao: 0.6, simultaneos: 3 },
  // Chefe
  carrasco: { vida: 1900, raio: 1.1, velocidade: 3, peso: 40, dano: 20, alcance: 3.6, preparo: 0.8, recuperacao: 1, simultaneos: 1 },
};
export const TIPOS_DE_INIMIGO = Object.keys(FICHAS) as TipoDeInimigo[];
/** Almas expulsas: passam por dentro dos outros inimigos. */
export const SEM_CORPO: ReadonlySet<TipoDeInimigo> = new Set(['sussurro', 'choro']);

export type EstadoDeInimigo =
  | 'perseguindo' | 'preparando' | 'atacando' | 'recuperando'
  /** No acampamento, sem ter visto ninguém, e de volta para ele. */
  | 'vigiando' | 'voltando'
  /** A Rezadeira levanta mortos; o Capitão toca a trompa. */
  | 'cantando' | 'tocando'
  /** O chefe parou de lutar. */
  | 'rendido';

export interface Inimigo extends Corpo {
  id: number;
  tipo: TipoDeInimigo;
  xAnterior: number;
  zAnterior: number;
  velX: number;
  velZ: number;
  olharX: number;
  olharZ: number;
  vida: number;
  estado: EstadoDeInimigo;
  /** Segundos no estado atual. */
  tempo: number;
  /** Segundos que faltam para se recompor de um golpe recebido. */
  atordoado: number;
  /** Segundos que faltam para poder atacar de novo. */
  recarga: number;
  /** Segundos em que ele ainda aparece branco por ter levado um golpe. */
  clarao: number;
  /** Segundos que faltam de cada estado deixado pelas habilidades do jogador. */
  queimando: number;
  lento: number;
  provocado: number;
  marcado: number;
  /** Recebe o dobro de empurrão. */
  abalado: number;
  /** Não anda. Depois de se soltar, fica um tempo sem poder ser preso. */
  preso: number;
  folgaDoPreso: number;
  /** Segundos até dois estados juntos poderem causar algo de novo. */
  reagiu: number;
  /** De quem é cada estado: zero quando não é de ninguém. */
  queimandoPor: number;
  provocadoPor: number;
  marcadoPor: number;
  /** Segundos até o fogo ferir de novo. */
  proximaQueimadura: number;
  /** Quanto o fogo fere por vez: é a força de quem o acendeu, naquela hora. */
  fogo: number;
  /** O fogo veio de outro inimigo, e não passa adiante outra vez. */
  fogoPassado: boolean;
  /** O fogo queima três vezes mais rápido e não passa a ninguém. */
  fogoDePalha: boolean;
  /** Id do jogador que ele persegue. Zero antes de escolher. */
  alvo: number;
  /** Ponto do chão marcado pelo ataque em preparo. */
  alvoX: number;
  alvoZ: number;
  vidaMaxima: number;
  /** Quanto o dano dele vale, comparado ao da ficha. */
  forca: number;
  /** Líder da horda, com mais vida e modificadores. */
  elite: boolean;
  modificadores: readonly Modificador[];
  /** De qual acampamento é, pela ordem no mundo. -1 é de nenhum: persegue até o fim. */
  casa: number;
  /** O lugar dele no acampamento. */
  larX: number;
  larZ: number;
  /** Longe de todo mundo: não pensa nem anda. */
  dormindo: boolean;
  /** Foi levantado, chamado ou nasceu de outro: não rende nada. */
  semSaque: boolean;
  /** Segundos em que um Comandante por perto ainda o apressa. */
  apressado: number;
  /** Qual dos golpes está em preparo, para quem tem mais de um. */
  golpe: number;
  /** Até onde a luta com ele já foi. Cada um usa do seu jeito. */
  fase: number;
  /** Segundos até a próxima vez do que ele faz de tempo em tempo. */
  espera: number;
}

/** O que um inimigo sabe de quem ele persegue, neste passo. */
export interface Visao {
  jogador: Jogador;
  distancia: number;
  /** Sem muro no caminho. */
  direto: boolean;
  /** Para onde andar para chegar ao jogador. */
  x: number;
  z: number;
}

const AGIR: Record<TipoDeInimigo, (inimigo: Inimigo, mundo: Mundo, visao: Visao) => void> = {
  rato: agirComoEnxame,
  espantalho: agirComoEspantalho,
  arqueiro: agirComoArqueiro,
  rezadeira: agirComoRezadeira,
  lobo: agirComoLobo,
  capitao: agirComoCapitao,
  sussurro: agirComoEnxame,
  choro: agirComoChoro,
  carrasco: agirComoCarrasco,
};

export function surgir(mundo: Mundo, tipo: TipoDeInimigo, x: number, z: number, resto: Partial<Inimigo> = {}): Inimigo {
  const { raio } = FICHAS[tipo];
  const vida = FICHAS[tipo].vida * mundo.forca.vida;
  const inimigo: Inimigo = {
    id: mundo.proximoId++,
    tipo,
    x,
    z,
    raio,
    xAnterior: x,
    zAnterior: z,
    velX: 0,
    velZ: 0,
    olharX: 0,
    olharZ: 1,
    vida,
    estado: 'perseguindo',
    tempo: 0,
    atordoado: 0,
    recarga: 0,
    clarao: 0,
    queimando: 0,
    lento: 0,
    provocado: 0,
    marcado: 0,
    queimandoPor: 0,
    provocadoPor: 0,
    marcadoPor: 0,
    proximaQueimadura: 0,
    abalado: 0,
    preso: 0,
    folgaDoPreso: 0,
    reagiu: 0,
    fogo: 3,
    fogoPassado: false, fogoDePalha: false,
    alvo: 0,
    alvoX: 0,
    alvoZ: 0,
    vidaMaxima: vida,
    forca: mundo.forca.dano,
    elite: false,
    modificadores: [],
    casa: -1,
    larX: x,
    larZ: z,
    dormindo: false,
    semSaque: false,
    apressado: 0,
    golpe: 0,
    fase: 0,
    espera: 0,
    ...resto,
  };
  if (resto.vidaMaxima !== undefined && resto.vida === undefined) inimigo.vida = resto.vidaMaxima;
  mundo.inimigos.push(inimigo);
  return inimigo;
}

/** Só larga um alvo por outro que esteja pelo menos isto mais perto, para não ficar indeciso. */
const APEGO_AO_ALVO = 2;

/** Quem ele persegue: quem o provocou ou o mais perto de pé. No meio de um ataque, não troca. */
function escolherAlvo({ jogadores }: Mundo, inimigo: Inimigo): Jogador | undefined {
  const atual = jogadores.find(({ id }) => id === inimigo.alvo);
  if (atual && !['perseguindo', 'vigiando', 'voltando'].includes(inimigo.estado)) return atual;
  if (inimigo.provocado > 0) {
    const quemProvocou = jogadores.find(({ id, vida }) => id === inimigo.provocadoPor && vida > 0);
    if (quemProvocou) return quemProvocou;
  }
  let perto: Jogador | undefined;
  let menor = Infinity;
  for (const jogador of jogadores) {
    if (jogador.vida <= 0) continue;
    const apego = jogador === atual ? APEGO_AO_ALVO : 0;
    const distancia = Math.hypot(jogador.x - inimigo.x, jogador.z - inimigo.z) - apego;
    if (distancia >= menor) continue;
    menor = distancia;
    perto = jogador;
  }
  return perto ?? atual ?? jogadores[0];
}

export function avancarInimigos(mundo: Mundo): void {
  const { inimigos, mapas } = mundo;
  mundo.atacando = {};
  for (const { id } of mundo.jogadores) mundo.atacando[id] = Object.fromEntries(TIPOS_DE_INIMIGO.map((tipo) => [tipo, 0])) as Record<TipoDeInimigo, number>;
  for (const { alvo, tipo, estado } of inimigos) {
    const vagas = mundo.atacando[alvo];
    if (vagas && (estado === 'preparando' || estado === 'atacando')) vagas[tipo]++;
  }

  // Quem é chamado ou levantado durante a volta só começa a agir no próximo passo
  for (const inimigo of [...inimigos]) {
    inimigo.xAnterior = inimigo.x;
    inimigo.zAnterior = inimigo.z;
    if (inimigo.dormindo) continue;
    inimigo.tempo += DT;
    for (const campo of ['recarga', 'clarao', 'lento', 'provocado', 'marcado', 'apressado', 'espera'] as const) {
      inimigo[campo] = Math.max(0, inimigo[campo] - DT);
    }
    passarEstados(inimigo);
    if (inimigo.modificadores.includes('comandante')) comandar(mundo, inimigo);
    // Quem ele ia atacar saiu do jogo: larga o golpe, em vez de virá-lo contra outro sem ter vaga
    const saiu = !mundo.jogadores.some(({ id }) => id === inimigo.alvo);
    if (saiu && (inimigo.estado === 'preparando' || inimigo.estado === 'atacando')) mudarDeEstado(inimigo, 'perseguindo');
    const jogador = escolherAlvo(mundo, inimigo);
    inimigo.alvo = jogador?.id ?? 0;
    if (inimigo.atordoado > 0) {
      inimigo.atordoado -= DT;
      frear(inimigo);
    } else if (inimigo.estado === 'rendido') {
      frear(inimigo);
    } else if (cuidarDoLugar(mundo, inimigo, jogador)) {
      // Está no acampamento ou a caminho dele
    } else if (!jogador || (jogador.vida <= 0 && inimigo.estado === 'perseguindo')) {
      frear(inimigo);
    } else {
      const { x, z, direto } = proximoPonto(mapas[jogador.id]!, inimigo.x, inimigo.z, jogador.x, jogador.z);
      const distancia = Math.hypot(jogador.x - inimigo.x, jogador.z - inimigo.z);
      AGIR[inimigo.tipo](inimigo, mundo, { jogador, distancia, direto, x, z });
      // Preso, ele ainda ataca; só não sai do lugar. Os empurrões passam, porque quem os leva fica atordoado
      if (inimigo.preso > 0) inimigo.velX = inimigo.velZ = 0;
    }
    inimigo.x += inimigo.velX * DT;
    inimigo.z += inimigo.velZ * DT;
  }
}

/** Começa o ataque se ele estiver pronto e ainda houver vaga para o tipo dele. */
export function tentarAtacar(inimigo: Inimigo, mundo: Mundo): boolean {
  const { alvo, tipo } = inimigo;
  const vagas = mundo.atacando[alvo]!;
  if (inimigo.recarga > 0 || vagas[tipo] >= FICHAS[tipo].simultaneos) return false;
  vagas[tipo]++;
  mudarDeEstado(inimigo, 'preparando');
  return true;
}
