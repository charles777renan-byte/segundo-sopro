import type { Equipamento, Linha } from '@segundo-sopro/sim';
import {
  ACO,
  bracosAtirando,
  bracosComArco,
  BRASA,
  LATAO,
  pecasDaEspada,
  pecasDoCajado,
  SOPRO,
} from './armas.ts';
import { assar, criarFolha, type Folha, type Peca, type Ponto } from './assador.ts';
import { cor, tons, type Tons } from './cores.ts';

export const DIRECOES_DO_HEROI = 8;
export const QUADROS_PARADO = 2;
export const QUADROS_ANDANDO = 8;
/** De cada lado. Só a espada usa os dois: um golpe vai, o outro volta. */
export const QUADROS_DO_ATAQUE = 6;
export const COLUNA_DO_ATAQUE = QUADROS_PARADO + QUADROS_ANDANDO;
export const QUADROS_DO_ROLAMENTO = 4;
export const COLUNA_DO_ROLAMENTO = COLUNA_DO_ATAQUE + QUADROS_DO_ATAQUE * 2;
export const COLUNAS_DO_HEROI = COLUNA_DO_ROLAMENTO + QUADROS_DO_ROLAMENTO;

/** Posição da espada em cada quadro, em radianos: recua, corta e segura no fim. */
const ARCO_DA_ESPADA = [-1.75, -1.2, 0.3, 1.25, 1.5, 1.35] as const;
/** Quanto a corda está puxada em cada quadro. A flecha sai no quarto. */
const PUXADA = [0.12, 0.24, 0.32, 0, 0, 0] as const;
/** Inclinação do cajado: recua e depois aponta para a frente. */
const ESTOCADA = [0.3, 0.15, -0.8, -0.95, -0.7, -0.3] as const;

const CONTORNO = cor('#1c1722');
const PELE = tons('#a8674a', '#dc9f76', '#f3c79c');
const CABELO = tons('#2a1c26', '#46303a', '#6a4a4c');
const COURO = tons('#38241f', '#5e3e2f', '#865c42');
const CALCA = tons('#2c2a38', '#454456', '#625f73');
const OLHO = tons('#1c1722', '#1c1722', '#1c1722');
const AZUL = tons('#1d3563', '#2f5896', '#5f8fcc');
const PETROLEO = tons('#1c4152', '#2d6b7a', '#4a97a0');
const GIBAO = tons('#4a2f22', '#7a4d31', '#a87547');
const CREME = tons('#a08d74', '#dccdaa', '#fbf3da');
const ROXO = tons('#34204e', '#573680', '#8a60b6');

const MANGAS: Record<Linha, Tons> = { guardiao: AZUL, cacador: PETROLEO, arcanista: ROXO };
const BOTAS: Record<Linha, { cano: Tons; barra: Tons }> = {
  guardiao: { cano: ACO, barra: LATAO },
  cacador: { cano: COURO, barra: CREME },
  arcanista: { cano: ROXO, barra: BRASA },
};

interface Pose {
  /** De -1 a 1: qual perna está na frente. */
  passada: number;
  /** Quanto o corpo sobe, em metros. */
  s: number;
  /** De 0 a 1: quanto o manto abre para trás. */
  vento: number;
  ataque?: { quadro: number; lado: 1 | -1 };
}

/**
 * Uma folha por equipamento: cada peça vestida muda o modelo. Uma linha por direção, de 45 em
 * 45 graus; nas colunas, parado, andando, os ataques e o rolamento.
 */
export function desenharHeroi(equipamento: Equipamento): Folha {
  const folha = criarFolha(88, 76, COLUNAS_DO_HEROI, DIRECOES_DO_HEROI, 44, 54);
  const lados = equipamento.arma === 'espada' ? ([1, -1] as const) : ([1] as const);
  for (let direcao = 0; direcao < DIRECOES_DO_HEROI; direcao++) {
    const opcoes = { giro: (direcao * Math.PI * 2) / DIRECOES_DO_HEROI, contorno: CONTORNO };
    const vestir = (coluna: number, pose: Pose) =>
      assar(folha, coluna, direcao, [...corpo(equipamento, pose), ...bracos(equipamento, pose)], opcoes);

    for (let q = 0; q < QUADROS_PARADO; q++) vestir(q, { passada: 0, s: q * -0.04, vento: 0 });
    for (let q = 0; q < QUADROS_ANDANDO; q++) {
      const fase = (q * Math.PI * 2) / QUADROS_ANDANDO;
      vestir(QUADROS_PARADO + q, { passada: Math.sin(fase), s: Math.abs(Math.cos(fase)) * 0.07, vento: 1 });
    }
    lados.forEach((lado, i) => {
      for (let quadro = 0; quadro < QUADROS_DO_ATAQUE; quadro++) {
        const pose: Pose = { passada: lado * 0.55, s: -0.06, vento: 0.6, ataque: { quadro, lado } };
        vestir(COLUNA_DO_ATAQUE + i * QUADROS_DO_ATAQUE + quadro, pose);
      }
    });
    if (equipamento.botas !== 'cacador') continue;
    for (let q = 0; q < QUADROS_DO_ROLAMENTO; q++) {
      const encolhido = enrolar(corpo(equipamento, { passada: 0, s: 0, vento: 0 }), -0.5 - (q * Math.PI) / 2);
      assar(folha, COLUNA_DO_ROLAMENTO + q, direcao, encolhido, opcoes);
    }
  }
  return folha;
}

/** Olha para +z; a mão direita fica em -x. */
function corpo({ peito, elmo, botas }: Equipamento, { passada, s, vento }: Pose): Peca[] {
  const perna = (lado: number, balanco: number): Peca[] => {
    const junto = { balanco, pivo: [lado * 0.13, 0.7, 0] as Ponto };
    const x = lado * 0.13;
    const { cano, barra } = BOTAS[botas];
    return [
      { forma: 'caixa', centro: [x, 0.5, 0], meia: [0.1, 0.24, 0.11], tons: CALCA, ...junto },
      { forma: 'caixa', centro: [x, 0.18, 0.03], meia: [0.115, 0.18, 0.16], tons: cano, ...junto },
      { forma: 'caixa', centro: [x, 0.36, 0.02], meia: [0.13, 0.045, 0.15], tons: barra, ...junto },
    ];
  };
  return [
    ...perna(-1, passada * 0.75),
    ...perna(1, -passada * 0.75),
    ...PEITOS[peito](s, passada, vento),
    // O cachecol de Sopro acompanha a alma: aparece com qualquer roupa
    { forma: 'esfera', centro: [0, 1.28 + s, 0.01], meia: [0.23, 0.1, 0.21], tons: SOPRO },
    { forma: 'esfera', centro: [0, 1.52 + s, 0.02], meia: [0.23, 0.23, 0.23], tons: PELE },
    { forma: 'caixa', centro: [-0.09, 1.49 + s, 0.23], meia: [0.03, 0.05, 0.03], tons: OLHO },
    { forma: 'caixa', centro: [0.09, 1.49 + s, 0.23], meia: [0.03, 0.05, 0.03], tons: OLHO },
    ...ELMOS[elmo](s),
  ];
}

function manto(s: number, passada: number, vento: number, cores: Tons, comprimento: number): Peca {
  return {
    forma: 'caixa',
    centro: [0, 1.24 - comprimento + s, -0.23],
    meia: [0.28, comprimento, 0.045],
    tons: cores,
    // Abre para trás ao correr
    balanco: -0.12 - vento * 0.38 - passada * 0.05,
    pivo: [0, 1.24 + s, -0.2],
  };
}

const PEITOS: Record<Linha, (s: number, passada: number, vento: number) => Peca[]> = {
  guardiao: (s, passada, vento) => [
    { forma: 'caixa', centro: [0, 0.98 + s, 0], meia: [0.25, 0.28, 0.17], tons: AZUL },
    { forma: 'caixa', centro: [0, 0.68 + s, 0], meia: [0.27, 0.1, 0.19], tons: AZUL },
    { forma: 'caixa', centro: [0, 1.05 + s, 0], meia: [0.27, 0.18, 0.2], tons: ACO },
    { forma: 'caixa', centro: [0, 0.8 + s, 0], meia: [0.275, 0.045, 0.2], tons: LATAO },
    { forma: 'esfera', centro: [-0.35, 1.2 + s, 0], meia: [0.16, 0.13, 0.17], tons: ACO },
    { forma: 'esfera', centro: [0.35, 1.2 + s, 0], meia: [0.16, 0.13, 0.17], tons: ACO },
    manto(s, passada, vento, AZUL, 0.46),
  ],
  cacador: (s, passada, vento) => [
    { forma: 'caixa', centro: [0, 0.98 + s, 0], meia: [0.24, 0.28, 0.16], tons: GIBAO },
    { forma: 'caixa', centro: [0, 0.7 + s, 0], meia: [0.255, 0.07, 0.175], tons: PETROLEO },
    { forma: 'caixa', centro: [0, 0.8 + s, 0], meia: [0.25, 0.04, 0.17], tons: COURO },
    { forma: 'caixa', centro: [0, 0.8 + s, 0.17], meia: [0.05, 0.05, 0.02], tons: LATAO },
    { forma: 'esfera', centro: [0, 1.19 + s, -0.02], meia: [0.31, 0.12, 0.24], tons: CREME },
    manto(s, passada, vento, CREME, 0.24),
  ],
  arcanista: (s, passada, vento) => [
    { forma: 'caixa', centro: [0, 1 + s, 0], meia: [0.24, 0.26, 0.17], tons: ROXO },
    // A túnica vai quase até o chão e se abre com o passo
    { forma: 'caixa', centro: [0, 0.52 + s, 0], meia: [0.28 + Math.abs(passada) * 0.03, 0.28, 0.21], tons: ROXO },
    { forma: 'caixa', centro: [0, 0.27 + s, 0], meia: [0.3 + Math.abs(passada) * 0.03, 0.04, 0.23], tons: BRASA },
    { forma: 'caixa', centro: [0, 0.8 + s, 0], meia: [0.255, 0.045, 0.185], tons: LATAO },
    { forma: 'caixa', centro: [0, 0.98 + s, 0.165], meia: [0.05, 0.2, 0.02], tons: BRASA },
    manto(s, passada, vento, ROXO, 0.4),
  ],
};

const ELMOS: Record<Linha, (s: number) => Peca[]> = {
  guardiao: (s) => [
    { forma: 'esfera', centro: [0, 1.62 + s, -0.04], meia: [0.28, 0.23, 0.28], tons: ACO },
    { forma: 'esfera', centro: [0, 1.46 + s, -0.12], meia: [0.26, 0.24, 0.18], tons: ACO },
    { forma: 'caixa', centro: [0, 1.6 + s, 0.21], meia: [0.17, 0.035, 0.05], tons: LATAO },
    { forma: 'caixa', centro: [-0.21, 1.44 + s, 0.09], meia: [0.04, 0.13, 0.11], tons: ACO },
    { forma: 'caixa', centro: [0.21, 1.44 + s, 0.09], meia: [0.04, 0.13, 0.11], tons: ACO },
    { forma: 'caixa', centro: [0, 1.88 + s, -0.08], meia: [0.045, 0.13, 0.27], tons: AZUL },
  ],
  cacador: (s) => [
    { forma: 'caixa', centro: [0, 1.65 + s, 0.17], meia: [0.17, 0.05, 0.07], tons: CABELO },
    { forma: 'esfera', centro: [0, 1.62 + s, -0.07], meia: [0.28, 0.22, 0.25], tons: CREME },
    { forma: 'esfera', centro: [0, 1.45 + s, -0.12], meia: [0.27, 0.24, 0.19], tons: CREME },
    { forma: 'caixa', centro: [0.24, 1.86 + s, -0.08], meia: [0.025, 0.18, 0.06], tons: SOPRO, balanco: -0.5 },
  ],
  arcanista: (s) => [
    { forma: 'esfera', centro: [0, 1.5 + s, -0.1], meia: [0.25, 0.24, 0.19], tons: CABELO },
    { forma: 'esfera', centro: [0, 1.71 + s, -0.02], meia: [0.4, 0.05, 0.4], tons: ROXO },
    { forma: 'esfera', centro: [0, 1.77 + s, -0.03], meia: [0.26, 0.07, 0.26], tons: BRASA },
    { forma: 'esfera', centro: [0, 1.86 + s, -0.04], meia: [0.23, 0.15, 0.23], tons: ROXO },
    { forma: 'esfera', centro: [0, 2.03 + s, -0.09], meia: [0.15, 0.15, 0.15], tons: ROXO },
    { forma: 'esfera', centro: [0, 2.17 + s, -0.17], meia: [0.09, 0.11, 0.1], tons: ROXO },
  ],
};

function bracos({ arma, peito }: Equipamento, { passada, s, ataque }: Pose): Peca[] {
  const manga = MANGAS[peito];
  switch (arma) {
    case 'arco': {
      const cores = { manga, pele: PELE, pena: SOPRO };
      return ataque ? bracosAtirando(PUXADA[ataque.quadro]!, cores) : bracosComArco(passada, s, cores);
    }
    case 'espada':
      return [...bracoLivre(manga, passada, s), ...bracoDaEspada(manga, passada, s, ataque)];
    case 'cajado':
      return [...bracoLivre(manga, passada, s), ...bracoDoCajado(manga, s, ataque)];
  }
}

function bracoLivre(manga: Tons, passada: number, s: number): Peca[] {
  const junto = { balanco: passada * 0.7, pivo: [0.33, 1.2 + s, 0] as Ponto };
  return [
    { forma: 'caixa', centro: [0.33, 0.98 + s, 0], meia: [0.085, 0.24, 0.095], tons: manga, ...junto },
    { forma: 'esfera', centro: [0.33, 0.7 + s, 0], meia: [0.09, 0.09, 0.09], tons: PELE, ...junto },
  ];
}

function bracoDaEspada(manga: Tons, passada: number, s: number, ataque: Pose['ataque']): Peca[] {
  const junto: Pick<Peca, 'balanco' | 'rumo' | 'pivo'> = ataque
    ? // No golpe o braço gira em torno do corpo, e a espada varre a frente inteira
      { balanco: 0.12, rumo: ARCO_DA_ESPADA[ataque.quadro]! * ataque.lado, pivo: [0, 1.2 + s, 0] }
    : { balanco: -passada * 0.15, rumo: 0, pivo: [-0.33, 1.2 + s, 0] };
  const avanco = ataque ? 0.18 : 0;
  const x = -0.33 + avanco;
  const pecas: Peca[] = [
    { forma: 'caixa', centro: [x, 1.05 + s, 0.05 + avanco], meia: [0.085, 0.17, 0.095], tons: manga },
    { forma: 'caixa', centro: [x, 0.87 + s, 0.17 + avanco], meia: [0.075, 0.075, 0.17], tons: PELE },
    ...pecasDaEspada([x, 0.87 + s, 0.17 + avanco]),
  ];
  return pecas.map((p) => ({ ...p, ...junto }));
}

function bracoDoCajado(manga: Tons, s: number, ataque: Pose['ataque']): Peca[] {
  const inclinacao = ataque ? ESTOCADA[ataque.quadro]! : 0;
  const avanco = Math.max(0, -inclinacao) * 0.25;
  const mao: Ponto = [-0.4, 0.98 + s, 0.24 + avanco];
  return [
    { forma: 'caixa', centro: [-0.35, 1.1 + s, 0.05 + avanco / 2], meia: [0.1, 0.12, 0.13 + avanco / 2], tons: manga },
    { forma: 'caixa', centro: [-0.37, 1.02 + s, 0.14 + avanco], meia: [0.11, 0.09, 0.1], tons: manga },
    { forma: 'esfera', centro: mao, meia: [0.09, 0.09, 0.09], tons: PELE },
    ...pecasDoCajado(mao).map((p) => ({ ...p, balanco: inclinacao, pivo: mao })),
  ];
}

/** O corpo encolhe e dá uma cambalhota para a frente. */
function enrolar(pecas: Peca[], angulo: number): Peca[] {
  const altura = 0.62;
  return pecas.map(({ rumo, ...p }) => ({
    ...p,
    centro: [p.centro[0], p.centro[1] * altura, p.centro[2]],
    meia: [p.meia[0], p.meia[1] * altura, p.meia[2]],
    balanco: angulo,
    pivo: [0, 0.55, 0],
  }));
}
