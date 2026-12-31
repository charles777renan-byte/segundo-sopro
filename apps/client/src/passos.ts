import type { Jogador } from '@segundo-sopro/sim';
import { PASSADA, PARADO } from './quadros.ts';

/** Metros entre duas nuvens de poeira na Carga. */
const ARRASTO = 0.35;

/** Conta quantos pés tocaram o chão e quantas nuvens a Carga levantou. Chamar uma vez por quadro. */
export function criarPassos(): (jogador: Jogador, segundos: number) => { passos: number; arrasto: number } {
  let andou = 0;
  let arrastou = 0;
  return ({ acao, impulso, velX, velZ }, segundos) => {
    const contagem = { passos: 0, arrasto: 0 };
    if (impulso?.id === 'carga') {
      andou = 0;
      arrastou += (Math.hypot(impulso.velX, impulso.velZ) * segundos) / ARRASTO;
      contagem.arrasto = Math.floor(arrastou);
      arrastou -= contagem.arrasto;
      return contagem;
    }
    arrastou = 0;
    const velocidade = Math.hypot(velX, velZ);
    if (acao || impulso || velocidade < PARADO) {
      andou = 0;
      return contagem;
    }
    // Dois pés por passada, no mesmo ritmo dos quadros da corrida
    andou += (velocidade * segundos) / (PASSADA / 2);
    contagem.passos = Math.floor(andou);
    andou -= contagem.passos;
    return contagem;
  };
}
