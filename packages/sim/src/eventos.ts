import type { IdDeHabilidade } from './equipamento.ts';
import type { TipoDeInimigo } from './inimigos.ts';
import type { TipoDeProjetil } from './projeteis.ts';

interface Lugar {
  x: number;
  z: number;
}

interface Direcao {
  dirX: number;
  dirZ: number;
}

/**
 * O que aconteceu no último passo. As regras não dependem disto: serve para o cliente mostrar
 * efeitos e, na fase 2, para o servidor contar aos jogadores o que houve.
 */
export type Evento =
  /** Uma espadada. O alcance diz o tamanho do rastro. */
  | ({ tipo: 'golpe'; lado: 0 | 1; alcance: number } & Lugar & Direcao)
  | ({ tipo: 'habilidade'; id: IdDeHabilidade; alvoX: number; alvoZ: number } & Lugar & Direcao)
  | { tipo: 'semSopro' }
  | { tipo: 'troca'; conjunto: 1 | 2 | 3 }
  | ({ tipo: 'acerto'; dano: number; critico: boolean; queimadura: boolean } & Lugar & Direcao)
  | ({ tipo: 'abate'; inimigo: TipoDeInimigo; olharX: number; olharZ: number } & Lugar & Direcao)
  | ({ tipo: 'ferido'; dano: number } & Lugar)
  /** A barreira recebeu o dano no lugar da vida. */
  | ({ tipo: 'absorvido'; dano: number } & Lugar)
  | ({ tipo: 'queda' } & Lugar)
  | ({ tipo: 'cura'; quanto: number } & Lugar)
  | ({ tipo: 'sopro'; quanto: number } & Lugar)
  /** O golpe do espantalho bateu no chão. */
  | ({ tipo: 'impacto'; raio: number } & Lugar)
  | ({ tipo: 'explosao'; raio: number } & Lugar)
  | ({ tipo: 'disparo'; projetil: TipoDeProjetil; doJogador: boolean } & Lugar & Direcao)
  /** Um projétil bateu em alguma coisa ou perdeu a força. */
  | ({ tipo: 'estilhaco'; projetil: TipoDeProjetil } & Lugar)
  | { tipo: 'onda'; numero: number; quantos: number };
