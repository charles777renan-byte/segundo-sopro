import { Group } from 'three';
import type { Jogador } from '@segundo-sopro/sim';
import type { Arte } from './arte/carregar.ts';
import { cor } from './arte/cores.ts';
import { quadroDe } from './arte/folha.ts';
import type { Marcas } from './marcas.ts';
import { paraTela } from './projecao.ts';
import { LoteDeSprites } from './sprites.ts';

const ESCUDOS = 4;
const DISTANCIA_DOS_ESCUDOS = 0.95;
const VOLTAS_POR_SEGUNDO = 0.45;
const OURO = cor('#ffc23d');
/** Nos últimos instantes a proteção pisca, para o jogador saber que vai acabar. */
const AVISO_DO_FIM = 1;

export interface Auras {
  grupo: Group;
  atualizar(jogador: Jogador, lugar: { x: number; y: number }, segundos: number, marcas: Marcas): void;
}

/** O que envolve o jogador enquanto uma proteção ou um reforço dura. */
export function criarAuras(arte: Pick<Arte, 'escudos' | 'barreira'>): Auras {
  const escudos = new LoteDeSprites(arte.escudos, ESCUDOS);
  const bolha = new LoteDeSprites(arte.barreira, 1, { luz: 'propria' });
  const grupo = new Group();
  // A silhueta mostra os escudos mesmo no meio do bando
  grupo.add(escudos.malha, escudos.criarSilhueta('#b4c2cf'), bolha.malha);
  let relogio = 0;
  const visivel = (resta: number) => resta > AVISO_DO_FIM || (resta > 0 && Math.floor(resta * 12) % 2 === 0);

  return {
    grupo,
    atualizar({ x, z, vida, muralha, barreira, tempoDaBarreira, instinto }, lugar, segundos, marcas) {
      relogio += segundos;
      escudos.limpar();
      bolha.limpar();
      if (vida > 0 && visivel(muralha)) {
        for (let i = 0; i < ESCUDOS; i++) {
          const angulo = relogio * VOLTAS_POR_SEGUNDO * Math.PI * 2 + (i * Math.PI * 2) / ESCUDOS;
          const [dx, dz] = [Math.sin(angulo), Math.cos(angulo)];
          const desvio = paraTela(dx * DISTANCIA_DOS_ESCUDOS, dz * DISTANCIA_DOS_ESCUDOS);
          // Cada um sobe e desce no seu tempo, como se boiasse
          const boia = Math.round(Math.sin(relogio * 4 + i * 1.6) * 1.5);
          const y = lugar.y + desvio.y;
          escudos.por(lugar.x + desvio.x, y + boia, quadroDe(arte.escudos, 'escudo', 0, { x: dx, z: dz }), y);
        }
      }
      if (vida > 0 && barreira > 0 && visivel(tempoDaBarreira)) {
        bolha.por(lugar.x, lugar.y, quadroDe(arte.barreira, 'barreira', relogio * 12), lugar.y + 1);
      }
      if (vida > 0 && visivel(instinto)) {
        const pulso = 0.5 + 0.5 * Math.sin(relogio * 9);
        marcas.anel(x, z, 0.75 + pulso * 0.12, 0.07, 0.9, OURO);
      }
      escudos.enviar();
      bolha.enviar();
    },
  };
}
