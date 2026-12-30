import { Group } from 'three';
import type { Arena, Obstaculo } from '@segundo-sopro/sim';
import { desenharCercas, desenharFeno, desenharParedes, VARIACOES_DE_PAREDE } from './arte/blocos.ts';
import { desenharChao } from './arte/chao.ts';
import { acaso } from './arte/cores.ts';
import { desenharTrigo, VARIACOES_DE_TRIGO } from './arte/plantas.ts';
import { paraTela } from './projecao.ts';
import { CAMADA_DO_CHAO, LoteDeSprites } from './sprites.ts';

const FILEIRAS_DE_TRIGO = 12;

interface Ladrilho {
  x: number;
  z: number;
  quadro: number;
}

/** Tudo o que não se move: é montado uma vez e fica pronto na placa de vídeo. */
export function criarCenario(arena: Arena): Group {
  const cenario = new Group();
  const chao = new LoteDeSprites(desenharChao(arena), 1);
  chao.por(0, 0, 0, CAMADA_DO_CHAO);
  chao.enviar();
  cenario.add(chao.malha);

  const doTipo = (tipo: Obstaculo['tipo']) => arena.obstaculos.filter((o) => o.tipo === tipo);
  const paredes = doTipo('parede')
    .flatMap(ladrilhosDe)
    .map((l) => ({ ...l, quadro: Math.floor(acaso(Math.floor(l.x), Math.floor(l.z), 5) * VARIACOES_DE_PAREDE) }));
  const cercas = doTipo('cerca').flatMap((o) =>
    ladrilhosDe(o).map((l) => ({ ...l, quadro: o.meiaLargura > o.meiaProfundidade ? 0 : 1 })),
  );
  const feno = doTipo('feno').map(({ x, z }) => ({ x, z, quadro: 0 }));

  for (const [folha, ladrilhos] of [
    [desenharParedes(), paredes],
    [desenharCercas(), cercas],
    [desenharFeno(), feno],
    [desenharTrigo(), plantarTrigo(arena)],
  ] as const) {
    const lote = new LoteDeSprites(folha, ladrilhos.length);
    for (const { x, z, quadro } of ladrilhos) {
      const tela = paraTela(x, z);
      lote.por(tela.x, tela.y, quadro);
    }
    lote.enviar();
    cenario.add(lote.malha);
  }
  return cenario;
}

/** Corta um obstáculo comprido em pedaços de 1 metro, para cada um cobrir só o que está atrás dele. */
function ladrilhosDe(o: Obstaculo): { x: number; z: number }[] {
  const colunas = Math.max(1, Math.round(o.meiaLargura * 2));
  const linhas = Math.max(1, Math.round(o.meiaProfundidade * 2));
  return Array.from({ length: colunas * linhas }, (_, i) => ({
    x: o.x + (i % colunas) - (colunas - 1) / 2,
    z: o.z + Math.floor(i / colunas) - (linhas - 1) / 2,
  }));
}

/** Trigo em volta da arena: mostra onde ela acaba sem precisar de um muro. */
function plantarTrigo({ meiaLargura, meiaProfundidade }: Arena): Ladrilho[] {
  const moitas: Ladrilho[] = [];
  const passo = 0.9;
  const fim = FILEIRAS_DE_TRIGO * passo;
  for (let x = -meiaLargura - fim; x <= meiaLargura + fim; x += passo) {
    for (let z = -meiaProfundidade - fim; z <= meiaProfundidade + fim; z += passo) {
      if (Math.abs(x) < meiaLargura + 0.4 && Math.abs(z) < meiaProfundidade + 0.4) continue;
      const i = Math.round(x * 10);
      const j = Math.round(z * 10);
      moitas.push({
        x: x + (acaso(i, j, 31) - 0.5) * 0.5,
        z: z + (acaso(i, j, 32) - 0.5) * 0.5,
        quadro: Math.floor(acaso(i, j, 33) * VARIACOES_DE_TRIGO),
      });
    }
  }
  return moitas;
}
