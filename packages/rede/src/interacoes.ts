import { lerPersonagem, type Aparencia, type Conversa, type Jornada, type Missao, type Personagem, type PersonagemNovo } from '@segundo-sopro/historia';

/** O que alguém faz com o mundo fora da luta. O servidor confere a distância e se faz sentido. */
export type Interacao =
  | { tipo: 'criar'; personagem: PersonagemNovo }
  | { tipo: 'falar'; com: string }
  /** Acabou de ouvir. Com uma pergunta aberta, leva a resposta. */
  | { tipo: 'ouvi'; com: string; opcao?: string }
  | { tipo: 'usar'; alvo: string }
  | { tipo: 'colher'; qual: number }
  /** A luz no chão que guarda um poder. */
  | { tipo: 'aprender'; poder: string }
  /** No Farol: vida, Sopro e poções cheias. */
  | { tipo: 'descansar' }
  | { tipo: 'entrarNaFenda'; nivel: 1 | 2 | 3 }
  /** Depois de cair, volta ao último Farol. */
  | { tipo: 'levantar' }
  | { tipo: 'aceitar' | 'desistir'; contrato: string };

export type RespostaDaInteracao =
  | { ok: true; conversa?: Conversa; falas?: string[] }
  | { ok: false; porque: string };

/** Para onde o jogador foi. Chega antes da primeira foto de lá, que traz o mesmo número de partida. */
export interface MapaDoServidor {
  partida: number;
  /** `arena` é a dos testes, com as ondas. */
  id: 'arena' | 'fenda' | 'halmere' | 'trigais' | 'moinhos' | 'bosque';
  /** Só nas fendas: com a semente e o nível o navegador faz a mesma. */
  semente: number;
  nivel: number;
}

/** O diário e o resto do que a tela mostra de quem joga. */
export interface Situacao {
  /** Sem personagem, a tela abre a criação. */
  personagem: Personagem | undefined;
  jornada: Jornada;
  /** Os mapas cujo Farol já foi visitado, e o último: é para lá que se volta. */
  farois: string[];
  farol: string;
  /** O maior nível de fenda já vencido. */
  fenda: number;
  /** Os contratos que Mestra Corva oferece agora. */
  ofertas: Missao[];
}

/** Algo da história aconteceu: a tela mostra a fala, o passo novo ou o prêmio. */
export interface Novidade {
  /** Quem fala. Sem isto, é narração. */
  falas?: string[];
  missao?: string;
  /** O próximo passo, para o aviso na tela. */
  passo?: string;
  /** A missão acabou, e isto veio com ela. */
  premio?: string[];
}

/** Como cada um aparece: o navegador monta o boneco com isto. */
export interface Pessoa {
  id: number;
  nome: string;
  titulo?: string;
  aparencia?: Aparencia;
  /** As bases vestidas em cada um dos três conjuntos, por lugar. */
  roupas: [Readonly<Record<string, string>>, Readonly<Record<string, string>>, Readonly<Record<string, string>>];
}

const ehId = (valor: unknown): valor is string => typeof valor === 'string' && /^[\w-]{1,40}$/.test(valor);

/** Lê uma interação sem confiar em nada. O que não faz sentido vira `undefined`. */
export function lerInteracao(valor: unknown): Interacao | undefined {
  if (typeof valor !== 'object' || valor === null) return undefined;
  const { tipo, personagem, com, opcao, alvo, qual, nivel, contrato, poder } = valor as Record<string, unknown>;
  switch (tipo) {
    case 'criar': {
      const lido = lerPersonagem(personagem);
      return lido && { tipo, personagem: lido };
    }
    case 'falar':
      return ehId(com) ? { tipo, com } : undefined;
    case 'ouvi':
      if (!ehId(com)) return undefined;
      if (opcao === undefined) return { tipo, com };
      return ehId(opcao) ? { tipo, com, opcao } : undefined;
    case 'usar':
      return ehId(alvo) ? { tipo, alvo } : undefined;
    case 'aprender':
      return ehId(poder) ? { tipo, poder } : undefined;
    case 'colher':
      return Number.isInteger(qual) && (qual as number) >= 0 && (qual as number) < 1000 ? { tipo, qual: qual as number } : undefined;
    case 'entrarNaFenda':
      return nivel === 1 || nivel === 2 || nivel === 3 ? { tipo, nivel } : undefined;
    case 'descansar':
    case 'levantar':
      return { tipo };
    case 'aceitar':
    case 'desistir':
      return ehId(contrato) ? { tipo, contrato } : undefined;
    default:
      return undefined;
  }
}
