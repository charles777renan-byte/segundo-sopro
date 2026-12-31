import {
  avancar,
  comecarOndas,
  criarMundo,
  DT,
  entrar,
  manterInimigos,
  sair,
  type Comandos,
  type ComandosDeTodos,
  type Evento,
  type Jogador,
  type Mundo,
} from '@segundo-sopro/sim';
import { enderecar, fotografar, type ComandoNumerado, type Modo } from '@segundo-sopro/rede';

/** Quantos passos de uma vez, depois de uma travada. É também o que impede alguém de acelerar o jogo. */
const FOLEGO = 6;
/** O relógio de cada navegador anda um pouquinho diferente. Sem esta folga, os comandos se acumulariam. */
const FOLGA_DO_RELOGIO = 1.02;
/** Com mais gente, quanto esperar pelo comando de quem se atrasou, em segundos. */
const ESPERA_PELOS_OUTROS = 2 * DT;
/** Depois de faltar tantos passos seguidos, ninguém mais espera por ele. Ele volta quando mandar algo. */
const FALTAS_ATE_NAO_ESPERAR = 3;
/** Comandos guardados de um jogador. Os que passam disso se juntam, para ele não ficar jogando no passado. */
const MAXIMO_NA_FILA = 4;

interface Lugar {
  id: number;
  enviar: (foto: Uint8Array) => void;
  fila: ComandoNumerado[];
  /** O maior número já recebido, e o maior já usado em um passo. */
  recebido: number;
  usado: number;
  /** Passos seguidos sem comando. */
  faltas: number;
  /** O último movimento, repetido em uma falta curta. */
  ultimo: Comandos | undefined;
}

export interface Partida {
  readonly mundo: Mundo;
  /** Quem entra já recebe uma foto. Responde o id dele. */
  entrar(enviar: (foto: Uint8Array) => void): number;
  sair(id: number): void;
  receber(id: number, comandos: readonly ComandoNumerado[]): void;
  /** Responde se valeu: com mais gente, só recomeça quando todos caíram. */
  recomecar(id: number, modo: Modo): boolean;
  /** Avança o que der. O tempo é em segundos. Chamar quando chega um comando e de tempo em tempo. */
  tentar(agora: number): void;
}

/**
 * Uma arena rodando. O mundo dá um passo quando há comando de todos, sem esperar o relógio: assim
 * quem joga sozinho no próprio computador não sente o servidor. O relógio só segura quem tenta ir
 * mais rápido do que o tempo. Se ninguém manda nada, o mundo espera.
 */
export function criarPartida({
  passosPorFoto = 1,
  semente = () => Date.now() | 0,
}: { passosPorFoto?: number; semente?: () => number } = {}): Partida {
  const lugares = new Map<number, Lugar>();
  let numero = 0;
  let modo: Modo = 0;
  let mundo = novoMundo();
  let eventos: Evento[] = [];
  let desdeAFoto = 0;
  let credito = 0;
  let ultimaVez: number | undefined;
  /** Desde quando alguém espera pelos outros. */
  let esperandoDesde: number | undefined;

  function novoMundo(): Mundo {
    const novo = criarMundo(undefined, semente());
    if (modo === 0) comecarOndas(novo);
    else manterInimigos(novo, modo);
    novo.imortal = modo !== 0;
    return novo;
  }

  function fotografarTodos(): void {
    desdeAFoto = 0;
    const comum = fotografar(mundo, numero, eventos);
    eventos = [];
    for (const jogador of mundo.jogadores) {
      const { enviar, usado } = lugares.get(jogador.id)!;
      enviar(enderecar(comum, jogador, usado));
    }
  }

  function dar1Passo(): void {
    const comandos: Record<number, Comandos> = {};
    for (const lugar of lugares.values()) {
      const proximo = lugar.fila.shift();
      if (proximo) {
        lugar.usado = proximo.numero;
        lugar.ultimo = proximo.comandos;
        lugar.faltas = 0;
        comandos[lugar.id] = proximo.comandos;
      } else {
        lugar.faltas++;
        // Uma falta curta repete o movimento, sem apertar nada de novo. Depois, ele para
        if (lugar.ultimo && lugar.faltas <= FALTAS_ATE_NAO_ESPERAR) comandos[lugar.id] = soMovimento(lugar.ultimo);
      }
    }
    avancar(mundo, comandos satisfies ComandosDeTodos);
    eventos.push(...mundo.eventos);
    if (++desdeAFoto >= passosPorFoto) fotografarTodos();
  }

  return {
    get mundo() {
      return mundo;
    },

    entrar(enviar) {
      const { id } = entrar(mundo);
      lugares.set(id, { id, enviar, fila: [], recebido: 0, usado: 0, faltas: 0, ultimo: undefined });
      fotografarTodos();
      return id;
    },

    sair(id) {
      lugares.delete(id);
      sair(mundo, id);
    },

    receber(id, comandos) {
      const lugar = lugares.get(id);
      if (!lugar) return;
      for (const comando of comandos) {
        // Repetido ou fora de ordem: já foi
        if (comando.numero <= lugar.recebido) continue;
        lugar.recebido = comando.numero;
        lugar.fila.push(comando);
      }
      while (lugar.fila.length > MAXIMO_NA_FILA) {
        const [velho, seguinte] = lugar.fila.splice(0, 2);
        lugar.fila.unshift(juntar(velho!, seguinte!));
      }
    },

    recomecar(id, escolhido) {
      const sozinho = lugares.size === 1;
      if (!lugares.has(id) || (!sozinho && mundo.jogadores.some(({ vida }) => vida > 0))) return false;
      modo = escolhido;
      numero++;
      const antigos: Jogador[] = mundo.jogadores;
      mundo = novoMundo();
      // A roupa passa de uma partida para a outra
      for (const { id: dele, equipamento } of antigos) entrar(mundo, { id: dele, equipamento });
      for (const lugar of lugares.values()) {
        lugar.fila = [];
        lugar.usado = lugar.recebido;
        lugar.ultimo = undefined;
      }
      eventos = [];
      fotografarTodos();
      return true;
    },

    tentar(agora) {
      credito = Math.min(FOLEGO, credito + ((agora - (ultimaVez ?? agora - DT)) / DT) * FOLGA_DO_RELOGIO);
      ultimaVez = agora;
      while (credito >= 1) {
        const todos = [...lugares.values()];
        if (!todos.some(({ fila }) => fila.length > 0)) {
          esperandoDesde = undefined;
          return;
        }
        if (todos.some(({ fila, faltas }) => fila.length === 0 && faltas < FALTAS_ATE_NAO_ESPERAR)) {
          esperandoDesde ??= agora;
          if (agora - esperandoDesde < ESPERA_PELOS_OUTROS) return;
        }
        esperandoDesde = undefined;
        credito--;
        dar1Passo();
      }
    },
  };
}

function soMovimento({ moverX, moverZ, miraX, miraZ }: Comandos): Comandos {
  return {
    moverX,
    moverZ,
    miraX,
    miraZ,
    atacar: false,
    principal: false,
    suprema: false,
    peito: false,
    elmo: false,
    botas: false,
    beber: false,
    conjunto: 0,
  };
}

/** Dois passos viram um: vale o movimento mais novo, e nenhum aperto se perde. */
function juntar({ comandos: velho }: ComandoNumerado, { numero, comandos: novo }: ComandoNumerado): ComandoNumerado {
  return {
    numero,
    comandos: {
      ...novo,
      atacar: novo.atacar || velho.atacar,
      principal: novo.principal || velho.principal,
      suprema: novo.suprema || velho.suprema,
      peito: novo.peito || velho.peito,
      elmo: novo.elmo || velho.elmo,
      botas: novo.botas || velho.botas,
      beber: novo.beber || velho.beber,
      conjunto: novo.conjunto || velho.conjunto,
    },
  };
}
