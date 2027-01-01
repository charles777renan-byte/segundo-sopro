import bosque from '@segundo-sopro/mapas/prontos/bosque.json' with { type: 'json' };
import halmere from '@segundo-sopro/mapas/prontos/halmere.json' with { type: 'json' };
import moinhos from '@segundo-sopro/mapas/prontos/moinhos.json' with { type: 'json' };
import trigais from '@segundo-sopro/mapas/prontos/trigais.json' with { type: 'json' };
import type { LugarDeContrato } from '@segundo-sopro/historia';
import type { IdDeMapa, MapaPronto } from '@segundo-sopro/mapas';
import { cabe, type Mundo } from '@segundo-sopro/sim';

export const MAPAS = { halmere, trigais, moinhos, bosque } as unknown as Readonly<Record<IdDeMapa, MapaPronto>>;
export const ehMapa = (id: string): id is IdDeMapa => Object.hasOwn(MAPAS, id);

/** Onde os contratos mandam as pessoas. */
export const LUGARES_DE_CONTRATO: readonly LugarDeContrato[] = Object.values(MAPAS)
  .filter(({ seguro }) => !seguro)
  .map(({ id, nome, nivel, pontos, acampamentos }) => ({
    mapa: id,
    nomeDoMapa: nome,
    farol: pontos.find(({ tipo }) => tipo === 'farol')!.nome,
    nivel,
    acampamentos: acampamentos.map(({ id: qual, nome: dele, elites }) => ({ id: qual, nome: dele, elite: elites > 0 })),
  }));

/** Um lugar livre em volta de um ponto, de preferência na frente dele. */
export function aoLadoDe(mundo: Mundo, x: number, z: number, de = 2.4, ate = 9): { x: number; z: number } {
  for (let raio = de; raio < ate; raio += 0.6) {
    for (let i = 0; i < 12; i++) {
      const angulo = Math.PI / 2 + (i % 2 === 0 ? i : -i) * (Math.PI / 12);
      const [aqui, ali] = [x + Math.cos(angulo) * raio, z + Math.sin(angulo) * raio];
      if (cabe(mundo, aqui, ali, 0.6)) return { x: aqui, z: ali };
    }
  }
  return { x, z };
}
