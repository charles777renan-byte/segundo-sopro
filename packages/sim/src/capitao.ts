import { alcanceAPe } from './alcance.ts';
import { baterNoChao } from './dano.ts';
import { cabe } from './acampamentos.ts';
import { FICHAS, surgir, tentarAtacar, type Inimigo, type Visao } from './inimigos.ts';
import { frear, irPara, mudarDeEstado, olharPara } from './locomocao.ts';
import type { Mundo } from './mundo.ts';
import { sortear } from './sorteio.ts';

export const RAIO_DO_SABRE = 2.4;
const DISTANCIA_DO_SABRE = 1.9;
/** Com esta parte da vida, chama reforços. */
const CHAMADAS = [0.7, 0.35];
/** Levar um golpe durante o toque cala a trompa. */
export const DURACAO_DO_TOQUE = 1.5;
const REFORCOS = 3;
const RAIO_DOS_REFORCOS = 8;

/** Luta à parte dentro da horda: sabre com aviso no chão, e a trompa que chama desertores. */
export function agirComoCapitao(capitao: Inimigo, mundo: Mundo, visao: Visao): void {
  const { jogador } = visao;
  const ficha = FICHAS.capitao;
  switch (capitao.estado) {
    case 'tocando':
      frear(capitao);
      if (capitao.tempo < DURACAO_DO_TOQUE) return;
      chamar(mundo, capitao);
      return mudarDeEstado(capitao, 'recuperando');
    case 'preparando':
      frear(capitao);
      if (capitao.tempo < ficha.preparo) return;
      baterNoChao(mundo, capitao.alvoX, capitao.alvoZ, RAIO_DO_SABRE, ficha.dano * capitao.forca, capitao);
      return mudarDeEstado(capitao, 'recuperando');
    case 'recuperando':
      frear(capitao);
      if (capitao.tempo < ficha.recuperacao) return;
      capitao.recarga = 0.3 + sortear(mundo) * 0.7;
      return mudarDeEstado(capitao, 'perseguindo');
    default: {
      const limite = CHAMADAS[capitao.fase];
      if (limite !== undefined && capitao.vida <= capitao.vidaMaxima * limite) {
        capitao.fase++;
        olharPara(capitao, jogador.x, jogador.z);
        mundo.eventos.push({ tipo: 'trompa', x: capitao.x, z: capitao.z });
        return mudarDeEstado(capitao, 'tocando');
      }
      if (visao.direto && visao.distancia < ficha.alcance && tentarAtacar(capitao, mundo)) {
        olharPara(capitao, jogador.x, jogador.z);
        const ate = Math.min(visao.distancia, DISTANCIA_DO_SABRE);
        capitao.alvoX = capitao.x + capitao.olharX * ate;
        capitao.alvoZ = capitao.z + capitao.olharZ * ate;
        return;
      }
      return irPara(capitao, visao.x, visao.z, ficha.velocidade);
    }
  }
}

function chamar(mundo: Mundo, { x, z, casa, alvo }: Inimigo): void {
  // Do outro lado de uma porta trancada ninguém os alcançaria, e a sala nunca ficaria vazia
  const chega = alcanceAPe(mundo.arena, x, z);
  for (let i = 0; i < REFORCOS; i++) {
    const comeco = sortear(mundo) * Math.PI * 2;
    for (let tentativa = 0; tentativa < 12; tentativa++) {
      const angulo = comeco + tentativa * 0.7;
      const [ondeX, ondeZ] = [x + Math.cos(angulo) * RAIO_DOS_REFORCOS, z + Math.sin(angulo) * RAIO_DOS_REFORCOS];
      if (tentativa < 11 && !(cabe(mundo, ondeX, ondeZ, 0.6) && chega(ondeX, ondeZ))) continue;
      const [ali, la] = tentativa < 11 ? [ondeX, ondeZ] : [x, z];
      surgir(mundo, 'arqueiro', ali, la, { casa, alvo, semSaque: true });
      mundo.eventos.push({ tipo: 'levantou', x: ali, z: la });
      break;
    }
  }
}
