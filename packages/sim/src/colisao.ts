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

/**
 * Tira o corpo das paredes sem deixar que ele as atravesse. Apertado entre dois obstáculos, um empurra para
 * dentro do outro, e o centro sairia do lado errado: aí ele só desliza até onde o centro passa.
 */
export function resolverSemAtravessar(corpo: Corpo, deX: number, deZ: number, arena: Arena): void {
  const { x, z } = corpo;
  resolverParedes(corpo, arena);
  if (!furou(arena, deX, deZ, corpo.x, corpo.z)) return;
  const tentativas = [[x, z], [x, deZ], [deX, z]] as const;
  [corpo.x, corpo.z] = tentativas.find(([a, b]) => !furou(arena, deX, deZ, a, b)) ?? [deX, deZ];
}

/** Se ir de um ponto a outro passa por dentro de algo. Quem já estava dentro pode sair. */
export function furou(arena: Arena, deX: number, deZ: number, x: number, z: number): boolean {
  return obstaculosPerto(arena, x, z).some(
    (o) => (Math.abs(deX - o.x) >= o.meiaLargura || Math.abs(deZ - o.z) >= o.meiaProfundidade) && atravessa(o, deX, deZ, x, z),
  );
}

/** Se a linha entre dois pontos passa pelo obstáculo. */
export function atravessa({ x, z, meiaLargura, meiaProfundidade }: Obstaculo, x0: number, z0: number, x1: number, z1: number): boolean {
  let [de, ate] = [0, 1];
  for (const [inicio, fim, centro, meia] of [[x0, x1, x, meiaLargura], [z0, z1, z, meiaProfundidade]] as const) {
    const anda = fim - inicio;
    if (Math.abs(anda) < 1e-6) {
      if (Math.abs(inicio - centro) > meia) return false;
      continue;
    }
    const [a, b] = [(centro - meia - inicio) / anda, (centro + meia - inicio) / anda];
    de = Math.max(de, Math.min(a, b));
    ate = Math.min(ate, Math.max(a, b));
  }
  return de <= ate;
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
