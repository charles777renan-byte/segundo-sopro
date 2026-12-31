import { Group } from 'three';
import type { Arena } from '@segundo-sopro/sim';
import { fatiasDe } from '@segundo-sopro/arte/fatias';
import type { Arte } from './arte/carregar.ts';
import { acaso } from './arte/cores.ts';
import { paraTela } from './projecao.ts';
import { CAMADA_DO_CHAO, LoteDeSprites } from './sprites.ts';

const FILEIRAS_DE_TRIGO = 15;
const ESPACO_DO_TRIGO = 0.85;
/** Os mesmos números de `packages/arte`: quantos quadros tem uma balançada. */
const QUADROS_DO_VENTO = 4;
const SEGUNDOS_POR_QUADRO_DO_VENTO = 0.24;

/** Fora da arena, onde ninguém anda. Metros a partir do centro. */
const ARVORES = [[-27, -21], [-28.5, -27], [-19, -28], [-4, -27.5], [9, -29], [22, -27.5], [28.5, -20], [-28, -5], [-28.5, 12], [-27, 24], [29, 4]] as const;
const POSTES = [[-25.2, -12], [3.6, -25.2], [-25.2, 2.6], [17, -25.2], [-25.2, 19]] as const;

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
    const lote = new LoteDeSprites(folha, ladrilhos.length);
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

  const moitas = plantarTrigo(arena, quantos(arte.trigo, 'moitas') / QUADROS_DO_VENTO);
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

/** Trigo em volta da arena: mostra onde ela acaba sem precisar de um muro. */
function plantarTrigo({ meiaLargura, meiaProfundidade }: Arena, variacoes: number): (Ladrilho & { onda: number })[] {
  const moitas: (Ladrilho & { onda: number })[] = [];
  const passo = ESPACO_DO_TRIGO;
  const fim = FILEIRAS_DE_TRIGO * passo;
  for (let x = -meiaLargura - fim; x <= meiaLargura + fim; x += passo) {
    for (let z = -meiaProfundidade - fim; z <= meiaProfundidade + fim; z += passo) {
      if (Math.abs(x) < meiaLargura + 0.6 && Math.abs(z) < meiaProfundidade + 0.6) continue;
      const [i, j] = [Math.round(x * 10), Math.round(z * 10)];
      const lugar = { x: x + (acaso(i, j, 31) - 0.5) * 0.6, z: z + (acaso(i, j, 32) - 0.5) * 0.6 };
      if ([...ARVORES, ...POSTES].some(([a, b]) => Math.hypot(lugar.x - a, lugar.z - b) < 0.7)) continue;
      const variacao = Math.floor(acaso(i, j, 33) * variacoes);
      const onda = Math.floor((lugar.x - lugar.z) * 0.35 + acaso(i, j, 34) * 1.2 + 1000);
      moitas.push({ ...lugar, quadro: variacao * QUADROS_DO_VENTO, onda });
    }
  }
  return moitas;
}
