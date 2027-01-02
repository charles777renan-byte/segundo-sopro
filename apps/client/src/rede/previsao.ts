import { avancar, criarMundo, entrar, fichaDe, type Arena, type Build, type Cintos, type Comandos, type Conjuntos, type Evento, type Jogador } from '@segundo-sopro/sim';
import { arredondar, type ComandoNumerado } from '@segundo-sopro/rede';

/** Quanto da diferença ainda se vê depois de cada passo. Em um quinto de segundo ela some. */
const RESTO_POR_PASSO = 0.75;
/** Diferença maior que esta, em metros, não desliza: ele foi mesmo para outro lugar. */
const MAIOR_DESLIZE = 2;
/** Quantos passos sem resposta até parar de adiantar: meio segundo. */
const MAXIMO_SEM_RESPOSTA = 30;
/** O servidor pode juntar dois comandos, e o acontecimento cair alguns passos ao lado. */
const FOLGA_DO_EVENTO = 8;

export interface Previsao {
  /** Falso quando o servidor está calado há tempo demais. */
  readonly podeAdiantar: boolean;
  /** O do último comando mandado. */
  readonly numero: number;
  /** Parte do que o servidor disse e repete o que ele ainda não tinha visto. */
  conferir(eu: Jogador, ultimoComando: number): void;
  /** Usa o comando agora. Responde o que mandar ao servidor e o que já dá para mostrar. */
  passar(comandos: Comandos): { comando: ComandoNumerado; eventos: Evento[] };
  /** O que as teclas 1, 2 e 3 vestem. A roupa do corpo vem nas fotos. */
  guardar(conjuntos: Conjuntos): void;
  /** A árvore não vem nas fotos: o servidor a conta quando ela muda. */
  crescer(build: Build): void;
  /** Os poderes de cada botão, também contados pelo servidor. */
  escolher(cintos: Cintos): void;
  /** O jogador como a tela deve mostrar. */
  ver(): Jogador;
  /** Se este acontecimento já foi mostrado quando foi adiantado. */
  jaMostrado(evento: Evento, ultimoComando: number): boolean;
  /** A tela já passou da foto com este comando: o que foi adiantado antes dela pode ser esquecido. */
  esquecer(ultimoComando: number): void;
}

/**
 * Adianta só o próprio jogador, com as mesmas regras, em um mundo sem inimigos. O que depende
 * deles (dano, abate, Sopro ganho) espera o servidor.
 */
export function criarPrevisao(arena: Arena, inicial: Jogador, comeco = 0): Previsao {
  const mundo = criarMundo(arena);
  entrar(mundo, { id: inicial.id });
  mundo.jogadores = [inicial];
  let numero = comeco;
  let semResposta: ComandoNumerado[] = [];
  let mostrados: { chave: string; numero: number }[] = [];
  /** O que falta deslizar até o lugar certo, agora e no passo anterior. */
  let desvio = { x: 0, z: 0 };
  let desvioAnterior = desvio;

  function comFicha(jogador: Jogador): void {
    jogador.cinto = mundo.cintos[inicial.id]![jogador.conjunto - 1]!;
    jogador.ficha = fichaDe(mundo.builds[inicial.id]!, jogador.equipamento.arma, jogador.cinto);
  }

  function dar1Passo(comandos: Comandos): Evento[] {
    avancar(mundo, { [inicial.id]: comandos });
    // Os tiros e as áreas de verdade vêm do servidor
    mundo.projeteis = [];
    mundo.zonas = [];
    mundo.poderes.entes = [];
    // Sem inimigos aqui, todo poder que precisa de um parece não ter alvo: quem sabe é o servidor
    return mundo.eventos.filter((evento) => 'jogador' in evento && evento.jogador === inicial.id && !(evento.tipo === 'poder' && evento.que.tipo === 'naoDeu'));
  }

  return {
    get podeAdiantar() {
      return semResposta.length < MAXIMO_SEM_RESPOSTA;
    },

    get numero() {
      return numero;
    },

    conferir(eu, ultimoComando) {
      const antes = mundo.jogadores[0]!;
      semResposta = semResposta.filter((comando) => comando.numero > ultimoComando);
      mundo.jogadores = [eu];
      comFicha(eu);
      for (const { comandos } of semResposta) dar1Passo(comandos);
      const x = desvio.x + antes.x - eu.x;
      const z = desvio.z + antes.z - eu.z;
      desvio = Math.hypot(x, z) > MAIOR_DESLIZE ? { x: 0, z: 0 } : { x, z };
    },

    passar(crus) {
      const comando = { numero: ++numero, comandos: arredondar(crus) };
      semResposta.push(comando);
      const eventos = dar1Passo(comando.comandos);
      for (const evento of eventos) mostrados.push({ chave: chaveDe(evento), numero });
      desvioAnterior = desvio;
      desvio = { x: desvio.x * RESTO_POR_PASSO, z: desvio.z * RESTO_POR_PASSO };
      return { comando, eventos };
    },

    guardar: (conjuntos) => void (mundo.roupas[inicial.id] = conjuntos),

    crescer(build) {
      mundo.builds[inicial.id] = build;
      comFicha(mundo.jogadores[0]!);
    },

    escolher(cintos) {
      mundo.cintos[inicial.id] = cintos;
      comFicha(mundo.jogadores[0]!);
    },

    ver() {
      const jogador = mundo.jogadores[0]!;
      return {
        ...jogador,
        x: jogador.x + desvio.x,
        z: jogador.z + desvio.z,
        xAnterior: jogador.xAnterior + desvioAnterior.x,
        zAnterior: jogador.zAnterior + desvioAnterior.z,
      };
    },

    jaMostrado(evento, ultimoComando) {
      const chave = chaveDe(evento);
      const qual = mostrados.findIndex(
        (visto) => visto.chave === chave && Math.abs(visto.numero - ultimoComando) <= FOLGA_DO_EVENTO,
      );
      if (qual < 0) return false;
      mostrados.splice(qual, 1);
      return true;
    },

    esquecer(ultimoComando) {
      mostrados = mostrados.filter((visto) => visto.numero >= ultimoComando - FOLGA_DO_EVENTO);
    },
  };
}

function chaveDe(evento: Evento): string {
  const dono = 'jogador' in evento ? evento.jogador : 0;
  const qual = evento.tipo === 'habilidade' ? evento.id : evento.tipo === 'poder' ? `${evento.que.tipo} ${evento.que.tipo === 'usou' ? `${evento.que.poder} ${evento.que.daSombra}` : ''}` : '';
  return `${evento.tipo} ${dono} ${qual}`;
}
