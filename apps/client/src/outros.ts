import { Group } from 'three';
import type { Evento, Jogador } from '@segundo-sopro/sim';
import type { Arte } from './arte/carregar.ts';
import { criarAuras, type Auras } from './auras.ts';
import { criarHeroi, type Heroi } from './heroi.ts';
import type { Marcas } from './marcas.ts';

export interface Outros {
  grupo: Group;
  ouvir(evento: Evento, dono: Jogador): void;
  atualizar(jogadores: readonly Jogador[], fracao: number, segundos: number, marcas: Marcas): void;
}

/** Os outros jogadores na arena. Cada um ganha um desenho só dele quando entra. */
export function criarOutros(arte: Arte): Outros {
  const grupo = new Group();
  const desenhos = new Map<number, { heroi: Heroi; auras: Auras; grupo: Group }>();

  function criar(id: number) {
    const heroi = criarHeroi(arte, { comMira: false });
    const auras = criarAuras(arte);
    const dele = new Group();
    dele.add(heroi.grupo, auras.grupo);
    grupo.add(dele);
    const desenho = { heroi, auras, grupo: dele };
    desenhos.set(id, desenho);
    return desenho;
  }

  return {
    grupo,
    ouvir: (evento, dono) => desenhos.get(dono.id)?.heroi.ouvir(evento, dono),
    atualizar(jogadores, fracao, segundos, marcas) {
      for (const [id, desenho] of desenhos) {
        if (jogadores.some((jogador) => jogador.id === id)) continue;
        grupo.remove(desenho.grupo);
        desenhos.delete(id);
      }
      for (const jogador of jogadores) {
        const { heroi, auras } = desenhos.get(jogador.id) ?? criar(jogador.id);
        heroi.atualizar(jogador, fracao, segundos);
        auras.atualizar(jogador, heroi.lugar, segundos, marcas);
      }
    },
  };
}
