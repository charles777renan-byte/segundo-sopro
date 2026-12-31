import { Group } from 'three';
import type { Evento, Jogador } from '@segundo-sopro/sim';
import type { Arte } from './arte/carregar.ts';
import { criarAuras, type Auras } from './auras.ts';
import { criarHeroi, type Heroi } from './heroi.ts';
import type { Marcas } from './marcas.ts';

interface Desenho {
  heroi: Heroi;
  auras: Auras;
  grupo: Group;
}

export interface Outros {
  grupo: Group;
  ouvir(evento: Evento, dono: Jogador): void;
  atualizar(jogadores: readonly Jogador[], fracao: number, segundos: number, marcas: Marcas): void;
}

/** Os outros jogadores na arena. Cada um usa um desenho só dele enquanto está nela. */
export function criarOutros(arte: Arte): Outros {
  const grupo = new Group();
  const desenhos = new Map<number, Desenho>();
  /** De quem já saiu, prontos para o próximo que entrar. */
  const livres: Desenho[] = [];

  function criar(): Desenho {
    const heroi = criarHeroi(arte, { comMira: false });
    const auras = criarAuras(arte);
    const dele = new Group();
    dele.add(heroi.grupo, auras.grupo);
    return { heroi, auras, grupo: dele };
  }

  function chegar(id: number): Desenho {
    const desenho = livres.pop() ?? criar();
    grupo.add(desenho.grupo);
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
        livres.push(desenho);
      }
      for (const jogador of jogadores) {
        const { heroi, auras } = desenhos.get(jogador.id) ?? chegar(jogador.id);
        heroi.atualizar(jogador, fracao, segundos);
        auras.atualizar(jogador, heroi.lugar, segundos, marcas);
      }
    },
  };
}
