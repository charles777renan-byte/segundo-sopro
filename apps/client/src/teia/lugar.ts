import type { MapaPronto } from '@segundo-sopro/mapas';
import type { Jogador } from '@segundo-sopro/sim';

/** A mesma distância que o servidor aceita. */
const ALCANCE_DO_FAROL = 6.5;

/** Por que não dá para mexer na teia aqui e agora, ou nada se dá. O servidor confere de novo. Sem mapa é a arena de testes. */
export function porQueNaoMexer(mapa: Pick<MapaPronto, 'seguro' | 'pontos'> | undefined, jogador: Pick<Jogador, 'x' | 'z' | 'vida' | 'emCombate'> | undefined): string | undefined {
  if (!jogador || jogador.vida <= 0) return 'Você caiu. Levante antes de mexer na teia.';
  const noFarol = mapa?.pontos.some(({ tipo, x, z }) => tipo === 'farol' && Math.hypot(x - jogador.x, z - jogador.z) <= ALCANCE_DO_FAROL);
  if (mapa && !mapa.seguro && !noFarol) return 'Aqui dá para olhar. Para mexer, vá à cidade ou para perto de um Farol.';
  // Com a janela aberta o jogo para, e a luta não acaba sozinha
  if (jogador.emCombate > 0) return 'Você ainda está em luta. Feche a teia, afaste-se e abra de novo.';
  return undefined;
}
