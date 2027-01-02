import {
  avancar,
  comecarOndas,
  criarMundo,
  DT,
  entrar,
  mudarDeMundo,
  manterInimigos,
  sair,
  vidaMaxima,
  type Build,
  type Cintos,
  type Comandos,
  type ComandosDeTodos,
  type Conjuntos,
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
/** Quanto cada um pode fazer os outros esperarem, somando tudo, e quanto disso volta por segundo. */
const PACIENCIA = 0.1;
const PACIENCIA_POR_SEGUNDO = 0.01;
/** Depois de três segundos sem mandar nada, a pessoa não está ali: uma aba esquecida não prende os outros. */
const FALTAS_ATE_AUSENTE = 180;
/** O número do jogador viaja em um byte, e zero quer dizer "ninguém". */
const MAIOR_ID = 255;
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
  /** Quanto os outros ainda esperam por ele, em segundos. Quem é lento gasta tudo e não prende mais ninguém. */
  paciencia: number;
  /** O último movimento, repetido em uma falta curta. */
  ultimo: Comandos | undefined;
}

export interface Chegando extends Partial<Pick<Jogador, 'id' | 'consumivel' | 'guardados' | 'conjunto'>> {
  conjuntos?: Conjuntos;
  build?: Build;
  cintos?: Cintos;
  x?: number;
  z?: number;
  /** Quem vem de outro mapa traz a vida, as recargas e a contagem dos comandos. */
  vindo?: { de: Mundo; recebido: number };
  /** Um último acerto antes da primeira foto. */
  arrumar?: (jogador: Jogador) => void;
}

export interface Partida {
  readonly mundo: Mundo;
  /** O número que vai nas fotos: muda quando a partida recomeça. */
  readonly numero: number;
  /** Quem entra já recebe uma foto. Responde o id dele. A bagagem é a roupa e o que ele leva na tecla F. */
  entrar(enviar: (foto: Uint8Array) => void, bagagem?: Chegando): number;
  /** O maior comando já recebido de alguém: quem muda de mapa continua a contagem. */
  recebido(id: number): number;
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
  aoPassar = () => {},
  aoRecomecar = () => {},
  lugar,
  novoNumero = contarPartidas(),
}: {
  passosPorFoto?: number;
  semente?: () => number;
  /** Depois de cada passo, com o que aconteceu ainda em `mundo.eventos`. */
  aoPassar?: (mundo: Mundo) => void;
  /** O mundo é outro, com os mesmos jogadores. */
  aoRecomecar?: (mundo: Mundo) => void;
  /** Um mapa de verdade, no lugar da arena de testes. Ele não recomeça. */
  lugar?: Mundo;
  /** Com várias partidas na mesma sala, os números não podem se repetir entre elas. */
  novoNumero?: () => number;
} = {}): Partida {
  const lugares = new Map<number, Lugar>();
  const novoId = contarIds();
  let numero = novoNumero();
  let modo: Modo = 0;
  let mundo = lugar ?? novoMundo();
  let eventos: Evento[] = [];
  let desdeAFoto = 0;
  let credito = 0;
  let ultimaVez: number | undefined;
  /** Por quem o mundo está esperando, e desde quando. */
  let espera: { desde: number; por: Lugar[] } | undefined;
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
    aoPassar(mundo);
    eventos.push(...mundo.eventos);
    if (++desdeAFoto >= passosPorFoto) fotografarTodos();
  }

  return {
    get mundo() {
      return mundo;
    },

    get numero() {
      return numero;
    },

    recebido: (id) => lugares.get(id)?.recebido ?? 0,

    entrar(enviar, { id: pedido, conjuntos, build, cintos, conjunto = 1, x = 0, z = 0, vindo, arrumar, ...daBolsa } = {}) {
      const id = pedido ?? novoId((n) => lugares.has(n));
      if (vindo) mudarDeMundo(vindo.de, mundo, id, x, z);
      else Object.assign(entrar(mundo, { id, conjunto, x, z, ...(conjuntos && { conjuntos }), ...(build && { build }), ...(cintos && { cintos }) }), daBolsa);
      arrumar?.(mundo.jogadores.find((jogador) => jogador.id === id)!);
      const recebido = vindo?.recebido ?? 0;
      lugares.set(id, { id, enviar, fila: [], recebido, usado: recebido, faltas: 0, paciencia: PACIENCIA, ultimo: undefined });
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
      if (lugar) return false;
      const presentes = [...lugares.values()].filter((lugar) => lugar.id === id || lugar.faltas < FALTAS_ATE_AUSENTE);
      const dePe = presentes.some((lugar) => mundo.jogadores.some((jogador) => jogador.id === lugar.id && jogador.vida > 0));
      if (!lugares.has(id) || (presentes.length > 1 && dePe)) return false;
      modo = escolhido;
      numero = novoNumero();
      const { jogadores: antigos, roupas, builds, cintos } = mundo;
      mundo = novoMundo();
      // A roupa e o que ainda faz efeito passam de uma partida para a outra
      for (const { id: dele, conjunto, consumivel, guardados, oleo, ensopado, pao } of antigos) {
        const novo = entrar(mundo, { id: dele, conjunto, conjuntos: roupas[dele]!, build: builds[dele]!, cintos: cintos[dele]! });
        Object.assign(novo, { consumivel, guardados, oleo, ensopado, pao });
        novo.vida = vidaMaxima(novo);
      }
      aoRecomecar(mundo);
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
      const passou = agora - (ultimaVez ?? agora - DT);
      credito = Math.min(FOLEGO, credito + (passou / DT) * FOLGA_DO_RELOGIO);
      ultimaVez = agora;
      for (const lugar of lugares.values()) {
        const gasto = espera?.por.includes(lugar) ? passou : 0;
        const volta = passou * PACIENCIA_POR_SEGUNDO;
        lugar.paciencia = Math.max(0, Math.min(PACIENCIA, lugar.paciencia - gasto + volta));
      }
      while (credito >= 1) {
        const todos = [...lugares.values()];
        if (!todos.some(({ fila }) => fila.length > 0)) {
          espera = undefined;
          return;
        }
        const por = todos.filter(
          ({ fila, faltas, paciencia }) => fila.length === 0 && faltas < FALTAS_ATE_NAO_ESPERAR && paciencia > DT,
        );
        if (por.length > 0) {
          espera = { desde: espera?.desde ?? agora, por };
          if (agora - espera.desde < ESPERA_PELOS_OUTROS) return;
        }
        espera = undefined;
        credito--;
        dar1Passo();
      }
    },
  };
}

/** O próximo número livre. Dá a volta, para não repetir logo o de quem acabou de sair. */
export function contarIds(): (usado: (id: number) => boolean) => number {
  let ultimo = 0;
  return (usado) => {
    do ultimo = (ultimo % MAIOR_ID) + 1;
    while (usado(ultimo));
    return ultimo;
  };
}

/** A foto leva o número da partida em um byte. */
export function contarPartidas(aberta: (numero: number) => boolean = () => false): () => number {
  let proxima = 0;
  return () => {
    // Com todos os números em uso, repetir é melhor do que parar
    for (let i = 0; i < MAIOR_ID && aberta(proxima % (MAIOR_ID + 1)); i++) proxima++;
    return proxima++ % (MAIOR_ID + 1);
  };
}

function soMovimento({ moverX, moverZ, miraX, miraZ, presos }: Comandos): Comandos {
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
    quarto: false,
    // O que está seguro continua seguro: uma falta curta não pode soltar a lança
    presos,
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
      quarto: novo.quarto || velho.quarto,
      botas: novo.botas || velho.botas,
      beber: novo.beber || velho.beber,
      conjunto: novo.conjunto || velho.conjunto,
    },
  };
}
