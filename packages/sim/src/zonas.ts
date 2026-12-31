import { DT } from './constantes.ts';
import { areaDe, ferirEmVolta, ferirInimigo, type Golpe } from './dano.ts';
import type { Jogador } from './jogador.ts';
import type { Mundo } from './mundo.ts';

export const RAIO_DO_TEMPORAL = 3.2;
export const MEIA_LARGURA_DAS_CHAMAS = 3.5;
const TEMPORAL = { duracao: 3, intervalo: 0.25, dano: 8, lento: 0.5, repetido: true };
const CHAMAS = { duracao: 3.2, intervalo: 0.2, velocidade: 4.5, meiaEspessura: 0.9 };
const QUEIMADURA: Golpe = { dano: 7, empurrao: 3, queima: true, repetido: true };

/** Área que fica no chão ferindo inimigos de tempo em tempo. */
export interface Zona {
  id: number;
  tipo: 'temporal' | 'chamas';
  /** Id do jogador que a criou. */
  dono: number;
  x: number;
  z: number;
  xAnterior: number;
  zAnterior: number;
  /** Para onde as chamas andam. */
  dirX: number;
  dirZ: number;
  tempo: number;
  duracao: number;
  proximoPulso: number;
}

export function cairTemporal(mundo: Mundo, dono: number, x: number, z: number): void {
  criarZona(mundo, 'temporal', dono, x, z, 0, 0, TEMPORAL.duracao);
}

export function acenderChamas(mundo: Mundo, { id, x, z, olharX, olharZ }: Jogador): void {
  criarZona(mundo, 'chamas', id, x + olharX * 1.5, z + olharZ * 1.5, olharX, olharZ, CHAMAS.duracao);
}

function criarZona(
  mundo: Mundo,
  tipo: Zona['tipo'],
  dono: number,
  x: number,
  z: number,
  dirX: number,
  dirZ: number,
  duracao: number,
): void {
  const id = mundo.proximoId++;
  mundo.zonas.push({ id, tipo, dono, x, z, xAnterior: x, zAnterior: z, dirX, dirZ, tempo: 0, duracao, proximoPulso: 0 });
}

export function avancarZonas(mundo: Mundo): void {
  for (const zona of mundo.zonas) {
    zona.xAnterior = zona.x;
    zona.zAnterior = zona.z;
    if (zona.tipo === 'chamas') {
      zona.x += zona.dirX * CHAMAS.velocidade * DT;
      zona.z += zona.dirZ * CHAMAS.velocidade * DT;
    }
    zona.tempo += DT;
    zona.proximoPulso -= DT;
    if (zona.proximoPulso > 0) continue;
    if (zona.tipo === 'temporal') {
      zona.proximoPulso += TEMPORAL.intervalo;
      ferirEmVolta(mundo, zona.dono, TEMPORAL, zona.x, zona.z, RAIO_DO_TEMPORAL * areaDe(mundo, zona.dono));
    } else {
      zona.proximoPulso += CHAMAS.intervalo;
      queimarFaixa(mundo, zona);
    }
  }
  mundo.zonas = mundo.zonas.filter((zona) => zona.tempo < zona.duracao);
}

function queimarFaixa(mundo: Mundo, { dono, x, z, dirX, dirZ }: Zona): void {
  const meiaLargura = MEIA_LARGURA_DAS_CHAMAS * areaDe(mundo, dono);
  for (let i = mundo.inimigos.length - 1; i >= 0; i--) {
    const inimigo = mundo.inimigos[i]!;
    const dx = inimigo.x - x;
    const dz = inimigo.z - z;
    if (Math.abs(dx * dirX + dz * dirZ) > CHAMAS.meiaEspessura + inimigo.raio) continue;
    if (Math.abs(dx * dirZ - dz * dirX) > meiaLargura + inimigo.raio) continue;
    ferirInimigo(mundo, dono, inimigo, QUEIMADURA, dirX, dirZ);
  }
}
