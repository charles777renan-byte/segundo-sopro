import { avancar, PASSOS_POR_SEGUNDO, type Arena, type Comandos, type Evento, type Mundo } from '../src/index.ts';

export const CAMPO_ABERTO: Arena = { meiaLargura: 20, meiaProfundidade: 20, obstaculos: [] };

/** Parado e olhando para +z. */
export const PARADO: Comandos = {
  moverX: 0,
  moverZ: 0,
  miraX: 0,
  miraZ: 1000,
  atacar: false,
  principal: false,
  suprema: false,
  peito: false,
  elmo: false,
  botas: false,
  beber: false,
  conjunto: 0,
};

/** Repete os mesmos comandos por um tempo e devolve tudo o que aconteceu. */
export function passar(mundo: Mundo, segundos: number, comandos: Partial<Comandos> = {}): Evento[] {
  const eventos: Evento[] = [];
  const passos = Math.round(segundos * PASSOS_POR_SEGUNDO);
  for (let i = 0; i < passos; i++) {
    avancar(mundo, { ...PARADO, ...comandos });
    eventos.push(...mundo.eventos);
  }
  return eventos;
}

export function contar(eventos: Evento[], tipo: Evento['tipo']): number {
  return eventos.filter((e) => e.tipo === tipo).length;
}
