import type { TipoDeInimigo } from './inimigos.ts';

/**
 * O que aconteceu no último passo. As regras não dependem disto: serve para o cliente mostrar
 * efeitos e, na fase 2, para o servidor contar aos jogadores o que houve.
 */
export type Evento =
  | { tipo: 'golpe'; x: number; z: number; dirX: number; dirZ: number; lado: 0 | 1 }
  | { tipo: 'acerto'; x: number; z: number; dirX: number; dirZ: number; dano: number }
  | {
      tipo: 'abate';
      inimigo: TipoDeInimigo;
      x: number;
      z: number;
      dirX: number;
      dirZ: number;
      olharX: number;
      olharZ: number;
    }
  | { tipo: 'ferido'; x: number; z: number; dano: number }
  | { tipo: 'queda'; x: number; z: number }
  | { tipo: 'cura'; x: number; z: number; quanto: number }
  /** O golpe do espantalho bateu no chão. */
  | { tipo: 'impacto'; x: number; z: number; raio: number }
  | { tipo: 'disparo'; x: number; z: number; dirX: number; dirZ: number }
  /** Um projétil bateu em alguma coisa. */
  | { tipo: 'estilhaco'; x: number; z: number }
  | { tipo: 'onda'; numero: number; quantos: number };
