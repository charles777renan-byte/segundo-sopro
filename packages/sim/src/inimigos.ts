import { agirComoArqueiro } from './arqueiro.ts';
import type { Corpo } from './colisao.ts';
import { DT } from './constantes.ts';
import { agirComoEspantalho } from './espantalho.ts';
import { frear, mudarDeEstado } from './locomocao.ts';
import { proximoPonto } from './mapa.ts';
import type { Jogador } from './jogador.ts';
import type { Mundo } from './mundo.ts';
import { agirComoRato } from './rato.ts';

export type TipoDeInimigo = 'rato' | 'espantalho' | 'arqueiro';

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
};

export type EstadoDeInimigo = 'perseguindo' | 'preparando' | 'atacando' | 'recuperando';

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
  /** De quem é cada estado: zero quando não é de ninguém. */
  queimandoPor: number;
  provocadoPor: number;
  marcadoPor: number;
  /** Segundos até o fogo ferir de novo. */
  proximaQueimadura: number;
  /** Id do jogador que ele persegue. Zero antes de escolher. */
  alvo: number;
  /** Ponto do chão marcado pelo ataque em preparo. */
  alvoX: number;
  alvoZ: number;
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
  rato: agirComoRato,
  espantalho: agirComoEspantalho,
  arqueiro: agirComoArqueiro,
};

export function surgir(mundo: Mundo, tipo: TipoDeInimigo, x: number, z: number): Inimigo {
  const { vida, raio } = FICHAS[tipo];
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
    alvo: 0,
    alvoX: 0,
    alvoZ: 0,
  };
  mundo.inimigos.push(inimigo);
  return inimigo;
}

/** Só larga um alvo por outro que esteja pelo menos isto mais perto, para não ficar indeciso. */
const APEGO_AO_ALVO = 2;

/** Quem ele persegue: quem o provocou ou o mais perto de pé. No meio de um ataque, não troca. */
function escolherAlvo({ jogadores }: Mundo, inimigo: Inimigo): Jogador | undefined {
  const atual = jogadores.find(({ id }) => id === inimigo.alvo);
  if (atual && inimigo.estado !== 'perseguindo') return atual;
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
  for (const { id } of mundo.jogadores) mundo.atacando[id] = { rato: 0, espantalho: 0, arqueiro: 0 };
  for (const { alvo, tipo, estado } of inimigos) {
    const vagas = mundo.atacando[alvo];
    if (vagas && (estado === 'preparando' || estado === 'atacando')) vagas[tipo]++;
  }

  for (const inimigo of inimigos) {
    inimigo.xAnterior = inimigo.x;
    inimigo.zAnterior = inimigo.z;
    inimigo.tempo += DT;
    for (const campo of ['recarga', 'clarao', 'lento', 'provocado', 'marcado'] as const) {
      inimigo[campo] = Math.max(0, inimigo[campo] - DT);
    }
    // Quem ele ia atacar saiu do jogo: larga o golpe, em vez de virá-lo contra outro sem ter vaga
    const saiu = !mundo.jogadores.some(({ id }) => id === inimigo.alvo);
    if (saiu && (inimigo.estado === 'preparando' || inimigo.estado === 'atacando')) mudarDeEstado(inimigo, 'perseguindo');
    const jogador = escolherAlvo(mundo, inimigo);
    inimigo.alvo = jogador?.id ?? 0;
    if (inimigo.atordoado > 0) {
      inimigo.atordoado -= DT;
      frear(inimigo);
    } else if (!jogador || (jogador.vida <= 0 && inimigo.estado === 'perseguindo')) {
      frear(inimigo);
    } else {
      const { x, z, direto } = proximoPonto(mapas[jogador.id]!, inimigo.x, inimigo.z, jogador.x, jogador.z);
      const distancia = Math.hypot(jogador.x - inimigo.x, jogador.z - inimigo.z);
      AGIR[inimigo.tipo](inimigo, mundo, { jogador, distancia, direto, x, z });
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
