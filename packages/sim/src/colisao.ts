import type { Arena, Obstaculo } from './arena.ts';
import { obstaculosPerto } from './vizinhanca.ts';

export interface Corpo {
  x: number;
  z: number;
  raio: number;
}

/** Empurra o corpo para fora dos obstáculos e para dentro da arena, mudando a posição dele. */
export function resolverParedes(corpo: Corpo, arena: Arena): void {
  for (const obstaculo of obstaculosPerto(arena, corpo.x, corpo.z)) empurrarParaFora(corpo, obstaculo);

  const limiteX = arena.meiaLargura - corpo.raio;
  const limiteZ = arena.meiaProfundidade - corpo.raio;
  corpo.x = limitar(corpo.x, -limiteX, limiteX);
  corpo.z = limitar(corpo.z, -limiteZ, limiteZ);
}

function empurrarParaFora(corpo: Corpo, o: Obstaculo): void {
  const dx = corpo.x - o.x;
  const dz = corpo.z - o.z;
  // Do ponto do retângulo mais próximo até o centro do corpo
  const foraX = dx - limitar(dx, -o.meiaLargura, o.meiaLargura);
  const foraZ = dz - limitar(dz, -o.meiaProfundidade, o.meiaProfundidade);
  const distancia2 = foraX * foraX + foraZ * foraZ;
  if (distancia2 >= corpo.raio * corpo.raio) return;

  if (distancia2 > 0) {
    const distancia = Math.sqrt(distancia2);
    const falta = (corpo.raio - distancia) / distancia;
    corpo.x += foraX * falta;
    corpo.z += foraZ * falta;
    return;
  }

  // O centro está dentro do retângulo: sai pelo lado mais perto
  const saidaX = o.meiaLargura - Math.abs(dx);
  const saidaZ = o.meiaProfundidade - Math.abs(dz);
  if (saidaX < saidaZ) corpo.x = o.x + (dx < 0 ? -1 : 1) * (o.meiaLargura + corpo.raio);
  else corpo.z = o.z + (dz < 0 ? -1 : 1) * (o.meiaProfundidade + corpo.raio);
}

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.max(minimo, Math.min(maximo, valor));
}
