import { describe, expect, test } from 'vitest';
import { COM_ARCO } from '../src/heroi/comArco.ts';
import { COM_CAJADO } from '../src/heroi/comCajado.ts';
import { COM_ESPADA } from '../src/heroi/comEspada.ts';
import { CORPO, montar } from '../src/heroi/esqueleto.ts';
import { CORRIDA, TROTE, type Movimento, type Passada, type Pose } from '../src/heroi/poses.ts';
import { em, escalar, sub, tam, type V3 } from '../src/vetores.ts';
import { GALOPE_DO_RATO } from '../src/rato.ts';
import { PULO_DO_ESPANTALHO } from '../src/espantalho.ts';
import { ARRASTO } from '../src/inimigos/carrasco.poses.ts';
import { MARCHA } from '../src/inimigos/capitao.poses.ts';
import { GALOPE_DO_LOBO } from '../src/inimigos/lobo.ts';
import { DE_COSTAS, DE_COSTAS_COM_ARCO, PASSADA, PASSADA_ATACANDO, PASSADA_DO_INIMIGO } from '../../../apps/client/src/quadros.ts';

const ARMAS = { espada: COM_ESPADA, arco: COM_ARCO, cajado: COM_CAJADO };
const TODAS = Object.entries(ARMAS).flatMap(([arma, movimentos]) =>
  Object.entries<Movimento>(movimentos).flatMap(([nome, { quadros, pose }]) =>
    Array.from({ length: quadros }, (_, i) => ({ nome, onde: `${arma} ${nome} ${i}`, pose: pose(i) })),
  ),
);
const OITO = [0, 1, 2, 3, 4, 5, 6, 7];
/** Ângulo no chão, em graus: 0 é a frente, positivo é a esquerda do personagem. */
const graus = ([x, , z]: V3) => (Math.atan2(x, z) * 180) / Math.PI;

describe('pés', () => {
  test('nenhum entra no chão e, com o corpo plantado, um deles sempre apoia', () => {
    for (const { nome, onde, pose } of TODAS) {
      if (nome === 'rolamento') continue;
      const { torE, torD } = montar(pose);
      const menor = Math.min(torE[1], torD[1]);
      expect(menor, onde).toBeGreaterThan(CORPO.tornozelo - 0.03);
      if (!/correr|Andando/.test(nome)) expect(menor, onde).toBeLessThan(CORPO.tornozelo + 0.1);
    }
  });

  const passadas: [string, Passada, number, (rumo: number, q: number) => Pose][] = [
    ['correndo com a espada', CORRIDA, 12, (rumo, q) => COM_ESPADA.correr.pose(rumo * 12 + q)],
    ['correndo com o arco', CORRIDA, 12, (rumo, q) => COM_ARCO.correr.pose(rumo * 12 + q)],
    ['correndo com o cajado', CORRIDA, 12, (rumo, q) => COM_CAJADO.correr.pose(rumo * 12 + q)],
    ['atirando e andando', TROTE, 8, (rumo, q) => COM_ARCO.tiroAndando.pose((rumo * 8 + q) * 3 + 1)],
    ['lançando fogo e andando', TROTE, 8, (rumo, q) => COM_CAJADO.magiaAndando.pose((rumo * 8 + q) * 3 + 2)],
  ];
  test.each(passadas)('%s, o pé apoiado fica no mesmo lugar do chão nos oito rumos', (_nome, { metros }, quantos, passo) => {
    for (const rumo of OITO) {
      // O que o corpo avança de um quadro para o outro
      const [x, z] = [Math.sin((rumo * Math.PI) / 4), Math.cos((rumo * Math.PI) / 4)].map((v) => (v * metros) / quantos);
      let apoios = 0;
      for (let q = 0; q < quantos; q++) {
        const agora = montar(passo(rumo, q));
        const depois = montar(passo(rumo, (q + 1) % quantos));
        for (const pe of ['peE', 'peD'] as const) {
          // A ponta e o calcanhar da sola
          for (const ponto of [0.13, -0.05]) {
            const [a, d] = [agora, depois].map((corpo) => em(corpo[pe], [0, -0.045, ponto])) as [V3, V3];
            if (a[1] > 0.05 || d[1] > 0.05) continue;
            apoios++;
            expect(Math.hypot(d[0] - a[0] + x!, d[2] - a[2] + z!), `rumo ${rumo}, quadro ${q}`).toBeLessThan(0.035);
          }
        }
      }
      expect(apoios).toBeGreaterThanOrEqual(4);
    }
  });

  test.each(Object.entries(ARMAS))('correndo com %s, quase sempre há um pé no chão, e o corpo vai firme e quase reto', (_arma, { correr }) => {
    const poses = Array.from({ length: 12 }, (_, q) => correr.pose(q));
    const corpos = poses.map(montar);
    const noAr = corpos.filter(({ torE, torD }) => Math.min(torE[1], torD[1]) > CORPO.tornozelo + 0.1);
    expect(noAr.length).toBeLessThanOrEqual(2);
    const alturas = corpos.map((c) => c.quadril.o[1]);
    const sobe = Math.max(...alturas) - Math.min(...alturas);
    expect(sobe).toBeGreaterThan(0.03);
    expect(sobe).toBeLessThan(0.07);
    for (const { inclinacao } of poses) expect(inclinacao).toBeLessThan(0.25);
    // O pé que volta para a frente passa na altura do joelho, e não lá em cima
    for (const { torE, torD } of corpos) expect(Math.max(torE[1], torD[1])).toBeLessThan(CORPO.tornozelo + CORPO.canela);
  });

  test('o cliente anda os mesmos metros que as folhas, e sabe quando as pernas vão de costas', () => {
    expect(PASSADA_ATACANDO).toBe(TROTE.metros);
    // Correndo, ele avança um pouco mais do que a perna desenhada alcança: sem isso, as pernas girariam depressa demais
    expect(PASSADA / CORRIDA.metros).toBeGreaterThan(1);
    expect(PASSADA / CORRIDA.metros).toBeLessThan(1.35);
    expect(PASSADA_DO_INIMIGO).toMatchObject({
      rato: GALOPE_DO_RATO.metros,
      lobo: GALOPE_DO_LOBO.metros,
      espantalho: PULO_DO_ESPANTALHO.metros,
      arqueiro: TROTE.metros,
    });
    // As poses são escritas no tamanho do herói, e estes dois são maiores
    expect(PASSADA_DO_INIMIGO.capitao).toBeCloseTo(MARCHA.metros * 1.22, 1);
    expect(PASSADA_DO_INIMIGO.carrasco).toBeCloseTo(ARRASTO.metros * 1.7, 1);
    const deCostas = (pose: (rumo: number) => Pose) => OITO.filter((rumo) => Math.abs(pose(rumo).rumo - pose(rumo).movimento) > 0.1);
    expect(deCostas((rumo) => COM_ESPADA.correr.pose(rumo * 12))).toEqual(DE_COSTAS);
    expect(deCostas((rumo) => COM_CAJADO.magiaAndando.pose(rumo * 24 + 2))).toEqual(DE_COSTAS);
    expect(deCostas((rumo) => COM_ARCO.tiroAndando.pose(rumo * 24))).toEqual(DE_COSTAS_COM_ARCO);
  });
});

describe('espada', () => {
  test('correndo, a lâmina vai erguida', () => {
    for (const rumo of OITO) expect(montar(COM_ESPADA.correr.pose(rumo * 12)).arma.y[1]).toBeGreaterThan(0.55);
  });

  test('correndo, a lâmina quase não balança', () => {
    for (const rumo of OITO) {
      const laminas = Array.from({ length: 12 }, (_, q) => montar(COM_ESPADA.correr.pose(rumo * 12 + q)).arma.y);
      for (const a of laminas) for (const b of laminas) expect(Math.acos(Math.min(1, escalar(a, b)))).toBeLessThan(0.15);
    }
  });

  test.each(['golpe0', 'golpe1', 'corte'] as const)('%s: no quadro do acerto, a lâmina está na frente', (nome) => {
    expect(Math.abs(graus(montar(COM_ESPADA[nome].pose(2)).arma.y))).toBeLessThan(65);
  });

  test('um golpe varre da direita para a esquerda e o outro volta', () => {
    const angulo = (nome: 'golpe0' | 'golpe1', i: number) => {
      const { arma } = montar(COM_ESPADA[nome].pose(i));
      return graus([arma.o[0] + arma.y[0], 0, arma.o[2] + arma.y[2]]);
    };
    expect(angulo('golpe0', 2)).toBeLessThan(angulo('golpe0', 3));
    expect(angulo('golpe1', 2)).toBeGreaterThan(angulo('golpe1', 3));
  });
});

describe('arco', () => {
  const puxando: [string, Pose][] = [
    ['parado', COM_ARCO.tiro.pose(1)],
    ...OITO.map((rumo): [string, Pose] => [`andando no rumo ${rumo}`, COM_ARCO.tiroAndando.pose(rumo * 24 + 1)]),
  ];
  test.each(puxando)('%s, a flecha puxada aponta para a mira', (_nome, pose) => {
    const { maoE, maoD, arco } = montar(pose);
    const flecha = sub(maoE, maoD);
    expect(pose.puxada).toBe(1);
    expect(tam(flecha)).toBeGreaterThan(0.5);
    expect(Math.abs(graus(flecha))).toBeLessThan(12);
    expect(Math.abs(graus(arco.z))).toBeLessThan(12);
    expect(Math.abs(arco.y[1])).toBeGreaterThan(0.9);
  });

  test('a flecha sai da corda no quadro do disparo', () => {
    for (const nome of ['tiro', 'temporal'] as const) {
      expect([0, 1, 2, 3, 4].map((i) => COM_ARCO[nome].pose(i).puxada)).toEqual([1, 1, 0, 0, 0]);
    }
    expect([0, 1, 2].map((i) => COM_ARCO.tiroAndando.pose(i).puxada)).toEqual([1, 1, 0]);
  });

  test('no Temporal, a flecha aponta para o céu', () => {
    const { maoE, maoD } = montar(COM_ARCO.temporal.pose(1));
    const [x, y, z] = sub(maoE, maoD);
    expect(y / Math.hypot(x, z)).toBeGreaterThan(1);
  });

  test('no rolamento, o corpo dá uma volta inteira encostado no chão, sem entrar nele', () => {
    const { quadros, pose } = COM_ARCO.rolamento;
    const alturas = Array.from({ length: quadros }, (_, i) => {
      const { cabeca, quadril, peE, peD, joeE, joeD, ombE, ombD } = montar(pose(i));
      const pontos = [cabeca.o, quadril.o, peE.o, peD.o, joeE, joeD, ombE, ombD];
      const menor = Math.min(...pontos.map((p) => p[1]));
      expect(menor, `quadro ${i}`).toBeGreaterThan(0.04);
      expect(menor, `quadro ${i}`).toBeLessThan(0.25);
      return cabeca.o[1] - quadril.o[1];
    });
    // De cabeça para baixo no meio, de pé no fim
    expect(Math.min(...alturas)).toBeLessThan(-0.2);
    expect(alturas.at(-1)).toBeGreaterThan(0.2);
  });
});

describe('cajado', () => {
  test('no quadro do disparo, a ponta do cajado está na frente', () => {
    const poses = [COM_CAJADO.magia.pose(2), ...OITO.map((rumo) => COM_CAJADO.magiaAndando.pose(rumo * 24 + 2))];
    for (const pose of poses) {
      const { arma } = montar(pose);
      expect(arma.y[2]).toBeGreaterThan(0.8);
      expect(Math.abs(graus(arma.y))).toBeLessThan(20);
    }
  });

  test('na Muralha de chamas, ergue o cajado e crava no chão', () => {
    const [erguido, cravado] = [1, 2].map((i) => montar(COM_CAJADO.chamas.pose(i)).arma);
    expect(erguido!.o[1] - cravado!.o[1]).toBeGreaterThan(0.5);
    expect(cravado!.y[1]).toBeGreaterThan(0.9);
  });
});
