import { describe, expect, test } from 'vitest';
import {
  AMEACAS, CORTE_DO_CARRASCO, FICHAS, RAIO_DA_VINGANCA, RAIO_DAS_CORDAS, RAIO_DO_IMPACTO, RAIO_DO_JOGADOR, RAIO_DO_SABRE, surgir, VELOCIDADE_DO_JOGADOR,
  type TipoDeInimigo,
} from '../src/index.ts';
import { CAMPO_ABERTO, criarPartida, passar } from './apoio.ts';

/** Segundos entre ver o aviso e começar a andar. */
const REACAO = 0.3;

describe('ritmo', () => {
  test('o jogador corre 32% mais devagar que os 7 metros por segundo do começo', () => {
    expect(VELOCIDADE_DO_JOGADOR).toBeCloseTo(7 * 0.68);
  });

  test.each<[string, number, number]>([
    ['a pancada do espantalho', FICHAS.espantalho.preparo, RAIO_DO_IMPACTO],
    ['o sabre do capitão', FICHAS.capitao.preparo, RAIO_DO_SABRE + RAIO_DO_JOGADOR],
    ['a vingança', AMEACAS.vinganca.duracao, RAIO_DA_VINGANCA + RAIO_DO_JOGADOR],
    ['as cordas do carrasco', AMEACAS.cordas.duracao, RAIO_DAS_CORDAS + RAIO_DO_JOGADOR],
    // Ele para a 2,4 metros: é dali até o fim do alcance
    ['o corte do carrasco', AMEACAS.corte.duracao, CORTE_DO_CARRASCO.alcance + RAIO_DO_JOGADOR - 2.4],
  ])('dá para sair andando: %s, mesmo do pior lugar e com o tempo de reagir', (_nome, aviso, metros) => {
    expect(aviso).toBeGreaterThan(REACAO + metros / VELOCIDADE_DO_JOGADOR + 0.1);
  });

  // O lobo é o único que quase acompanha quem corre
  test.each<[TipoDeInimigo, number]>([['rato', 0.72], ['sussurro', 0.68], ['lobo', 0.92], ['espantalho', 0.61], ['capitao', 0.61]])(
    'correndo em linha reta, %s fica para trás',
    (tipo, parte) => {
      const mundo = criarPartida({ ...CAMPO_ABERTO, meiaProfundidade: 60 });
      mundo.jogador.z = -50;
      surgir(mundo, tipo, 0, -57);
      passar(mundo, 1);
      const antes = mundo.jogador.z - mundo.inimigos[0]!.z;
      passar(mundo, 3, { moverZ: 1 });
      const ganhou = mundo.jogador.z - mundo.inimigos[0]!.z - antes;
      expect(ganhou).toBeGreaterThan(3 * VELOCIDADE_DO_JOGADOR * (1 - parte) - 1.2);
    },
  );
});
