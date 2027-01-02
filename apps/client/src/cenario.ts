import { Group } from 'three';
import type { Arena } from '@segundo-sopro/sim';
import { fatiasDe } from '@segundo-sopro/arte/fatias';
import type { Arte } from './arte/carregar.ts';
import { paraTela } from './projecao.ts';
import { CAMADA_DO_CHAO, LoteDeSprites } from './sprites.ts';
import { plantarTrigo, QUADROS_DO_VENTO } from './trigal.ts';

const SEGUNDOS_POR_QUADRO_DO_VENTO = 0.24;

/** Fora da arena, onde ninguém anda. Metros a partir do centro. */
const ARVORES = [[-27, -21], [-28.5, -27], [-19, -28], [-4, -27.5], [9, -29], [22, -27.5], [28.5, -20], [-28, -5], [-28.5, 12], [-27, 24], [29, 4]] as const;
export const POSTES = [[-25.2, -12], [3.6, -25.2], [-25.2, 2.6], [17, -25.2], [-25.2, 19]] as const;

interface Ladrilho {
  x: number;
  z: number;
  quadro: number;
}

export interface Cenario {
  grupo: Group;
  atualizar(segundos: number): void;
}

export function criarCenario(arena: Arena, arte: Arte): Cenario {
  const grupo = new Group();
  const montar = (folha: Arte[keyof Arte], ladrilhos: readonly Ladrilho[], camada?: number): LoteDeSprites => {
    const lote = new LoteDeSprites(folha, ladrilhos.length, { luz: 'cenario' });
    espalhar(lote, ladrilhos, camada);
    grupo.add(lote.malha);
    return lote;
  };

  montar(arte.chao, [{ x: 0, z: 0, quadro: 0 }], CAMADA_DO_CHAO);
  // Cada fatia tem o seu quadro, na mesma ordem em que foi desenhada
  montar(arte.muros, fatiasDe(arena, 'parede').map(({ x, z }, quadro) => ({ x, z, quadro })));
  montar(arte.cercas, fatiasDe(arena, 'cerca').map(({ x, z }, quadro) => ({ x, z, quadro })));
  const fardos = arena.obstaculos.filter((o) => o.tipo === 'feno');
  montar(arte.feno, fardos.map(({ x, z }, i) => ({ x, z, quadro: i % quantos(arte.feno, 'fardos') })));
  montar(arte.enfeites, [
    ...ARVORES.map(([x, z], i) => ({ x, z, quadro: i % quantos(arte.enfeites, 'arvores') })),
    ...POSTES.map(([x, z]) => ({ x, z, quadro: arte.enfeites.animacoes['poste']![0]! })),
  ]);

  const variacoes = quantos(arte.trigo, 'moitas') / QUADROS_DO_VENTO;
  const trigal = plantarTrigo(arena, variacoes, [...ARVORES, ...POSTES]);
  montar(arte.trigo, trigal.filter((m) => !m.balanca).map((m) => ({ ...m, quadro: m.quadro + (m.onda % QUADROS_DO_VENTO) })));
  const moitas = trigal.filter((m) => m.balanca);
  const trigo = montar(arte.trigo, moitas);
  let relogio = 0;
  let quadroDoVento = 0;

  return {
    grupo,
    atualizar(segundos) {
      relogio += segundos;
      const agora = Math.floor(relogio / SEGUNDOS_POR_QUADRO_DO_VENTO);
      if (agora === quadroDoVento) return;
      quadroDoVento = agora;
      trigo.limpar();
      // O vento chega primeiro de um lado: a onda atravessa o trigal
      espalhar(trigo, moitas.map((m) => ({ ...m, quadro: m.quadro + ((agora + m.onda) % QUADROS_DO_VENTO) })));
    },
  };
}

const quantos = (folha: Arte[keyof Arte], nome: string): number => folha.animacoes[nome]![1]!;

function espalhar(lote: LoteDeSprites, ladrilhos: readonly Ladrilho[], camada?: number): void {
  for (const { x, z, quadro } of ladrilhos) {
    const tela = paraTela(x, z);
    lote.por(tela.x, tela.y, quadro, camada);
  }
  lote.enviar();
}
