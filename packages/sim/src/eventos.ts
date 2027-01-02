import type { Mao } from './atributos.ts';
import type { IdDeConsumivel } from './consumiveis.ts';
import type { IdDeHabilidade } from './equipamento.ts';
import type { TipoDeInimigo } from './inimigos.ts';
import type { EventoDePoder } from './poderes/estado.ts';
import type { TipoDeProjetil } from './projeteis.ts';

export const REACOES = ['salto', 'fagulha', 'estouro', 'parede', 'raizes', 'escudo', 'brasas', 'abalo'] as const;
export type QualReacao = (typeof REACOES)[number];

interface Lugar {
  x: number;
  z: number;
}

interface Direcao {
  dirX: number;
  dirZ: number;
}

/** Id de quem fez ou sofreu. */
interface De {
  jogador: number;
}

/**
 * O que aconteceu no último passo. As regras não dependem disto: serve para o servidor contar aos
 * jogadores o que houve, e para o cliente mostrar efeitos.
 */
export type Evento =
  /** Uma espadada. O alcance diz o tamanho do rastro. */
  | ({ tipo: 'golpe'; lado: 0 | 1; alcance: number } & De & Lugar & Direcao)
  | ({ tipo: 'habilidade'; id: IdDeHabilidade; alvoX: number; alvoZ: number } & De & Lugar & Direcao)
  | ({ tipo: 'semSopro' } & De)
  /** Tudo o que um dos poderes de achar e escolher fez. */
  | ({ tipo: 'poder'; que: EventoDePoder } & De)
  | ({ tipo: 'troca'; mao: Mao } & De)
  | ({ tipo: 'acerto'; dano: number; critico: boolean; queimadura: boolean } & De & Lugar & Direcao)
  /** O jogador é quem derrubou. */
  | ({ tipo: 'abate'; inimigo: TipoDeInimigo; olharX: number; olharZ: number; elite: boolean; semSaque: boolean; casa: number } & De & Lugar & Direcao)
  | ({ tipo: 'ferido'; dano: number } & De & Lugar)
  /** A barreira recebeu o dano no lugar da vida. */
  | ({ tipo: 'absorvido'; dano: number } & De & Lugar)
  | ({ tipo: 'queda' } & De & Lugar)
  | ({ tipo: 'cura'; quanto: number } & De & Lugar)
  /** Algo da bolsa foi usado. O lugar é onde fez efeito. */
  | ({ tipo: 'consumo'; consumivel: IdDeConsumivel } & De & Lugar)
  | ({ tipo: 'sopro'; quanto: number } & De & Lugar)
  /** O golpe do espantalho bateu no chão. */
  | ({ tipo: 'impacto'; raio: number } & Lugar)
  /**
   * Algo da build que não é um golpe comum. `salto` e `fagulha` levam o fogo até outro lugar; `estouro` é de
   * quem estava Preso e Queimando; `parede` é de quem bateu nela; `raizes` é o Plantado, e `escudo`, o Proteger.
   * `brasas` e `abalo` são um estado que se espalha em volta.
   */
  | ({ tipo: 'reacao'; qual: QualReacao; paraX: number; paraZ: number; raio: number } & Lugar)
  | ({ tipo: 'explosao'; raio: number } & Lugar)
  /** Zero quando quem atirou foi um inimigo. */
  | ({ tipo: 'disparo'; projetil: TipoDeProjetil } & De & Lugar & Direcao)
  /** Um projétil bateu em alguma coisa ou perdeu a força. */
  | ({ tipo: 'estilhaco'; projetil: TipoDeProjetil } & Lugar)
  /** Alguém surgiu do chão ou do nada: foi levantado, chamado ou é da próxima leva. */
  | ({ tipo: 'levantou' } & Lugar)
  /** O Capitão começou a tocar, e alguém o calou a tempo (ou a Rezadeira). */
  | ({ tipo: 'trompa' } & Lugar)
  | ({ tipo: 'calou' } & Lugar)
  /** O último de um acampamento caiu. */
  | ({ tipo: 'limpo'; acampamento: number } & Lugar)
  /** O machado do Carrasco caiu em linha, e um pilar não aguentou. */
  | ({ tipo: 'sentenca' } & Lugar & Direcao)
  | ({ tipo: 'quebrou' } & Lugar)
  /** O chefe largou a arma. */
  | ({ tipo: 'rendeu' } & De & Lugar)
  /** Uma sala da fenda começou ou acabou. */
  | { tipo: 'sala'; qual: number; estado: 'lutando' | 'limpa' }
  | { tipo: 'onda'; numero: number; quantos: number };
