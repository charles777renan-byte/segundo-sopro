import { Group } from 'three';
import type { Evento, Jogador } from '@segundo-sopro/sim';
import type { Arte } from './arte/carregar.ts';
import { criarAuras, type Auras } from './auras.ts';
import type { Bonecos } from './boneco/index.ts';
import type { Visual } from './boneco/visual.ts';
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
  /** Pode vir antes de o jogador chegar. Fica guardado até vir outro, ou nenhum. */
  usarVisual(id: number, visual: Visual | undefined): void;
  atualizar(jogadores: readonly Jogador[], fracao: number, segundos: number, marcas: Marcas): void;
}

/** Os outros jogadores na arena. Cada um usa um desenho só dele enquanto está nela. */
export function criarOutros(arte: Arte, bonecos?: Bonecos): Outros {
  const grupo = new Group();
  const desenhos = new Map<number, Desenho>();
  /** De quem já saiu, prontos para o próximo que entrar. */
  const livres: Desenho[] = [];
  const visuais = new Map<number, Visual>();

  function criar(): Desenho {
    const heroi = criarHeroi(arte, { comMira: false, bonecos });
    const auras = criarAuras(arte);
    const dele = new Group();
    dele.add(heroi.grupo, auras.grupo);
    return { heroi, auras, grupo: dele };
  }

  function chegar(id: number): Desenho {
    const desenho = livres.pop() ?? criar();
    grupo.add(desenho.grupo);
    desenhos.set(id, desenho);
    desenho.heroi.usarVisual(visuais.get(id));
    return desenho;
  }

  return {
    grupo,
    usarVisual(id, visual) {
      if (visual) visuais.set(id, visual);
      else visuais.delete(id);
      desenhos.get(id)?.heroi.usarVisual(visual);
    },
    ouvir: (evento, dono) => desenhos.get(dono.id)?.heroi.ouvir(evento, dono),
    atualizar(jogadores, fracao, segundos, marcas) {
      for (const [id, desenho] of desenhos) {
        if (jogadores.some((jogador) => jogador.id === id)) continue;
        grupo.remove(desenho.grupo);
        desenhos.delete(id);
        desenho.heroi.usarVisual(undefined);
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
