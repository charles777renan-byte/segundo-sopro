import type { IdDeHabilidade, TipoDeArma } from '@segundo-sopro/sim';
import {
  ACO,
  BRASA,
  LATAO,
  pecasDaEspada,
  pecasDaFlecha,
  pecasDoArco,
  pecasDoCajado,
  SOPRO,
} from './armas.ts';
import { assar, criarFolha, type Folha, type Peca, type Ponto } from './assador.ts';
import { cor, tons, type Tons } from './cores.ts';

export type Icone = IdDeHabilidade | TipoDeArma | 'pocao';
export const LADO_DO_ICONE = 30;

const AZUL = tons('#1d3563', '#2f5896', '#5f8fcc');
const VERMELHO = tons('#8f2c33', '#d14b45', '#ff8a6a');
const COURO = tons('#4a2f22', '#7a4d31', '#a87547');
const CREME = tons('#c4b08c', '#ecdfba', '#fffbe8');
const LARANJA = tons('#b8332e', '#f2682c', '#ff9a45');
const AMARELO = tons('#ffb03a', '#ffd768', '#fff0a8');
const ESCURO = tons('#1c1722', '#1c1722', '#1c1722');

// Neste giro, +z aponta para a direita da tela e o balanço gira a peça no plano da imagem.
// Então cada ícone é desenhado de lado: horizontal, vertical e quanto fica na frente.
const GIRO = (3 * Math.PI) / 4;

function peca(
  forma: Peca['forma'],
  [horizontal, vertical]: readonly [number, number],
  [largura, altura]: readonly [number, number],
  cores: Tons,
  { frente = 0, angulo = 0, grossura = 0.05 } = {},
): Peca {
  return { forma, centro: [-frente, vertical, horizontal], meia: [grossura, altura, largura], tons: cores, balanco: angulo };
}

function girar(pecas: Peca[], angulo: number, pivo: Ponto = [0, 0, 0]): Peca[] {
  return pecas.map((p) => ({ ...p, balanco: (p.balanco ?? 0) + angulo, pivo }));
}

/** Pontinhos em arco, para mostrar movimento. */
function rastro(raio: number, de: number, ate: number, quantos: number, cores: Tons): Peca[] {
  return Array.from({ length: quantos }, (_, i) => {
    const angulo = de + ((ate - de) * i) / (quantos - 1);
    const tamanho = 0.05 + (0.06 * i) / quantos;
    return peca('caixa', [Math.cos(angulo) * raio, Math.sin(angulo) * raio], [tamanho, tamanho], cores, { angulo });
  });
}

function labareda(horizontal: number, tamanho: number): Peca[] {
  const base = -0.42;
  return [
    peca('esfera', [horizontal, base + tamanho * 0.5], [tamanho * 0.42, tamanho * 0.55], LARANJA),
    peca('esfera', [horizontal, base + tamanho * 1.05], [tamanho * 0.18, tamanho * 0.35], LARANJA),
    peca('esfera', [horizontal, base + tamanho * 0.36], [tamanho * 0.22, tamanho * 0.34], AMARELO, { frente: 0.1 }),
  ];
}

const flechaCurta = (x: number, y: number) =>
  pecasDaFlecha([0, y, x], SOPRO, 1.4).map((p) => ({ ...p, meia: [p.meia[0], p.meia[1], p.meia[2] * 0.95] as Ponto }));

const DESENHOS: Record<Icone, () => Peca[]> = {
  espada: () => girar(pecasDaEspada([0, 0, -0.55]), 0.8),
  arco: () => [...pecasDoArco(0, 0, 0.2, 0.25), ...pecasDaFlecha([0, 0, 0.1], SOPRO)],
  cajado: () => girar(pecasDoCajado([0, -0.45, 0]), -0.5, [0, 0, 0]),
  pocao: () => [
    peca('esfera', [0, -0.14], [0.34, 0.34], VERMELHO, { grossura: 0.3 }),
    peca('caixa', [0, 0.24], [0.1, 0.12], CREME, { grossura: 0.1 }),
    peca('caixa', [0, 0.41], [0.14, 0.07], COURO, { grossura: 0.12 }),
  ],

  corteQueAvanca: () => [...girar(pecasDaEspada([0, 0, -0.5]), 0.35), ...rastro(0.52, 2.1, 0.65, 7, SOPRO)],
  danca: () => [...girar(pecasDaEspada([0, 0, -0.5]), 0.8), ...rastro(0.54, 1.2, -1.9, 9, SOPRO), ...rastro(0.54, 4.0, 2.2, 6, SOPRO)],
  muralha: () => [
    peca('caixa', [0, 0.08], [0.4, 0.34], ACO),
    peca('caixa', [0, -0.32], [0.24, 0.12], ACO),
    peca('caixa', [0, 0.1], [0.28, 0.24], AZUL, { frente: 0.05 }),
    peca('esfera', [0, 0.1], [0.12, 0.12], LATAO, { frente: 0.12 }),
  ],
  provocar: () => [
    peca('caixa', [0, 0.16], [0.11, 0.32], VERMELHO),
    peca('caixa', [0, -0.38], [0.11, 0.1], VERMELHO),
    ...[-1, 1].flatMap((lado) => [
      peca('caixa', [lado * 0.32, 0.12], [0.045, 0.2], LATAO),
      peca('caixa', [lado * 0.48, 0.12], [0.04, 0.12], LATAO),
    ]),
  ],
  carga: () =>
    [-0.3, 0.02, 0.34].flatMap((x, i) => [
      peca('caixa', [x, 0.17], [0.27, 0.075], i === 2 ? ACO : AZUL, { angulo: -0.85 }),
      peca('caixa', [x, -0.17], [0.27, 0.075], i === 2 ? ACO : AZUL, { angulo: 0.85 }),
    ]),

  flechaDividida: () => [-0.6, 0, 0.6].flatMap((angulo) => girar(flechaCurta(-0.02, 0), angulo, [0, 0, -0.5])),
  temporal: () =>
    [
      [-0.3, 0.14],
      [0, -0.1],
      [0.3, 0.18],
    ].flatMap(([x, y]) => girar(flechaCurta(0, 0), -Math.PI / 2).map((p) => ({ ...p, centro: somar(p.centro, x!, y!), pivo: [0, y!, x!] as Ponto }))),
  instinto: () => [
    peca('esfera', [0, 0], [0.52, 0.29], CREME),
    peca('esfera', [0, 0], [0.22, 0.24], LATAO, { frente: 0.06 }),
    peca('esfera', [0, 0], [0.09, 0.15], ESCURO, { frente: 0.12 }),
  ],
  marcar: () => [
    peca('esfera', [0, 0], [0.5, 0.52], VERMELHO),
    peca('esfera', [0, 0], [0.37, 0.39], CREME, { frente: 0.05 }),
    peca('esfera', [0, 0], [0.24, 0.26], VERMELHO, { frente: 0.1 }),
    peca('esfera', [0, 0], [0.1, 0.11], CREME, { frente: 0.15 }),
  ],
  rolamento: () => [
    peca('caixa', [0.05, 0.08], [0.16, 0.3], COURO, { grossura: 0.12 }),
    peca('caixa', [0.19, -0.3], [0.3, 0.12], COURO, { grossura: 0.12 }),
    peca('caixa', [0.05, 0.4], [0.2, 0.08], CREME, { grossura: 0.14 }),
    ...[0.22, -0.02, -0.26].map((y, i) => peca('caixa', [-0.36 + i * 0.03, y], [0.14, 0.035], SOPRO)),
  ],

  esfera: () => [
    peca('esfera', [0.08, 0.06], [0.38, 0.4], LARANJA, { grossura: 0.3 }),
    peca('esfera', [0.12, 0.1], [0.24, 0.25], AMARELO, { frente: 0.3 }),
    peca('esfera', [-0.3, -0.28], [0.17, 0.17], LARANJA),
    peca('esfera', [-0.46, -0.44], [0.08, 0.08], BRASA),
  ],
  chamas: () => [...labareda(-0.36, 0.55), ...labareda(0.36, 0.55), ...labareda(0, 0.78)],
  barreira: () => [
    peca('esfera', [0, 0], [0.5, 0.52], SOPRO, { grossura: 0.4 }),
    peca('esfera', [0, -0.04], [0.33, 0.35], AZUL, { frente: 0.35 }),
    peca('esfera', [-0.18, 0.2], [0.09, 0.09], CREME, { frente: 0.5 }),
  ],
  recuperar: () => [
    peca('esfera', [0, -0.14], [0.32, 0.32], SOPRO, { grossura: 0.25 }),
    peca('caixa', [0, 0.1], [0.19, 0.19], SOPRO, { angulo: Math.PI / 4 }),
    peca('caixa', [0, 0.3], [0.09, 0.14], SOPRO),
    peca('esfera', [-0.1, -0.1], [0.07, 0.1], CREME, { frente: 0.28 }),
  ],
  teleporte: () =>
    [0.08, 0.13, 0.27].map((lado, i) =>
      peca('caixa', [-0.44 + i * 0.32, -0.22 + i * 0.12], [lado, lado], i === 2 ? SOPRO : AZUL, { angulo: Math.PI / 4 }),
    ),
};

function somar([x, y, z]: Ponto, horizontal: number, vertical: number): Ponto {
  return [x, y + vertical, z + horizontal];
}

export const ICONES = Object.keys(DESENHOS) as Icone[];

/** Um ícone por coluna, na ordem de ICONES. */
export function desenharIcones(): Folha {
  const folha = criarFolha(LADO_DO_ICONE, LADO_DO_ICONE, ICONES.length, 1, LADO_DO_ICONE / 2, LADO_DO_ICONE / 2);
  ICONES.forEach((icone, i) => assar(folha, i, 0, DESENHOS[icone](), { giro: GIRO, contorno: cor('#14151b') }));
  return folha;
}
