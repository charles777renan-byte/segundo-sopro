import type { Arena } from './arena.ts';
import type { Corpo } from './colisao.ts';
import { ferirJogador } from './combate.ts';
import { DT } from './constantes.ts';
import type { Inimigo } from './inimigos.ts';
import type { Mundo } from './mundo.ts';

const RAIO_DA_FLECHA = 0.15;
const DURACAO_DA_FLECHA = 1.6;

export interface Projetil extends Corpo {
  id: number;
  xAnterior: number;
  zAnterior: number;
  velX: number;
  velZ: number;
  dano: number;
  /** Segundos até cair no chão sozinho. */
  resta: number;
}

export function atirar(mundo: Mundo, quem: Inimigo, velocidade: number, dano: number): void {
  const { olharX: dirX, olharZ: dirZ } = quem;
  const x = quem.x + dirX * 0.6;
  const z = quem.z + dirZ * 0.6;
  mundo.projeteis.push({
    id: mundo.proximoId++,
    x,
    z,
    xAnterior: x,
    zAnterior: z,
    velX: dirX * velocidade,
    velZ: dirZ * velocidade,
    raio: RAIO_DA_FLECHA,
    dano,
    resta: DURACAO_DA_FLECHA,
  });
  mundo.eventos.push({ tipo: 'disparo', x, z, dirX, dirZ });
}

export function avancarProjeteis(mundo: Mundo): void {
  const { arena, eventos, jogador } = mundo;
  mundo.projeteis = mundo.projeteis.filter((projetil) => {
    projetil.xAnterior = projetil.x;
    projetil.zAnterior = projetil.z;
    projetil.x += projetil.velX * DT;
    projetil.z += projetil.velZ * DT;
    projetil.resta -= DT;

    const { x, z, raio, dano } = projetil;
    const acertou = jogador.vida > 0 && Math.hypot(x - jogador.x, z - jogador.z) < raio + jogador.raio;
    if (acertou) ferirJogador(mundo, dano);
    else if (projetil.resta > 0 && !bateu(x, z, arena)) return true;
    eventos.push({ tipo: 'estilhaco', x, z });
    return false;
  });
}

/** Cercas são baixas e vazadas: a flecha passa. */
function bateu(x: number, z: number, arena: Arena): boolean {
  if (Math.abs(x) > arena.meiaLargura || Math.abs(z) > arena.meiaProfundidade) return true;
  return arena.obstaculos.some(
    (o) => o.tipo !== 'cerca' && Math.abs(x - o.x) < o.meiaLargura && Math.abs(z - o.z) < o.meiaProfundidade,
  );
}
