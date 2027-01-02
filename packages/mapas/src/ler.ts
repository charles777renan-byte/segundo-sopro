import type { Arena, FichaDeAcampamento, TipoDeObstaculo } from '@segundo-sopro/sim';
import type { MapaPronto } from './tipos.ts';

/** As paredes de um mapa. Cada chamada devolve uma arena nova: as portas abertas ficam nela. */
export function arenaDe({ largura, fundo, obstaculos }: Pick<MapaPronto, 'largura' | 'fundo' | 'obstaculos'>): Arena {
  return {
    meiaLargura: largura / 2,
    meiaProfundidade: fundo / 2,
    obstaculos: obstaculos.map(([tipo, x, z, meiaLargura, meiaProfundidade]) => ({ tipo: tipo as TipoDeObstaculo, x, z, meiaLargura, meiaProfundidade })),
  };
}

export function acampamentosDe({ acampamentos }: MapaPronto): FichaDeAcampamento[] {
  return acampamentos.map(({ nome, x, z, raio, inimigos, elites, tipoDoElite }) => ({ nome, x, z, raio, inimigos, elites, ...(tipoDoElite ? { tipoDoElite } : {}) }));
}
