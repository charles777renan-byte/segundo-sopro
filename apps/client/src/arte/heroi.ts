import { assar, criarFolha, type Folha, type Peca } from './assador.ts';
import { cor, tons } from './cores.ts';

export const DIRECOES_DO_HEROI = 8;
export const QUADROS_PARADO = 2;
export const QUADROS_ANDANDO = 8;
/** De cada lado: o primeiro golpe vai da direita para a esquerda, o segundo volta. */
export const QUADROS_DO_GOLPE = 6;
export const COLUNA_DO_GOLPE = QUADROS_PARADO + QUADROS_ANDANDO;
export const COLUNAS_DO_HEROI = COLUNA_DO_GOLPE + QUADROS_DO_GOLPE * 2;

/** Posição da espada em cada quadro, em radianos: recua, corta e segura no fim. */
const ARCO_DO_GOLPE = [-1.75, -1.2, 0.3, 1.25, 1.5, 1.35] as const;

const CONTORNO = cor('#1c1722');
const PELE = tons('#a8674a', '#dc9f76', '#f3c79c');
const CABELO = tons('#2a1c26', '#46303a', '#6a4a4c');
const TUNICA = tons('#1c4152', '#2d6b7a', '#4a97a0');
const MANTO = tons('#182c42', '#24435e', '#366382');
const CACHECOL = tons('#3f9c98', '#74d6c8', '#b9f4e4');
const COURO = tons('#38241f', '#5e3e2f', '#865c42');
const CALCA = tons('#2c2a38', '#454456', '#625f73');
const ACO = tons('#6f7f92', '#b4c2cf', '#f2f7f8');
const LATAO = tons('#7a5226', '#b98438', '#e7bd5e');
const OLHO = tons('#1c1722', '#1c1722', '#1c1722');

/** Uma linha por direção (de 45 em 45 graus); nas colunas, parado, andando e os dois golpes. */
export function desenharHeroi(): Folha {
  const folha = criarFolha(84, 72, COLUNAS_DO_HEROI, DIRECOES_DO_HEROI, 42, 50);
  for (let direcao = 0; direcao < DIRECOES_DO_HEROI; direcao++) {
    const giro = (direcao * Math.PI * 2) / DIRECOES_DO_HEROI;
    for (let q = 0; q < QUADROS_PARADO; q++) {
      assar(folha, q, direcao, modelo(0, q * -0.04, 0), { giro, contorno: CONTORNO });
    }
    for (let q = 0; q < QUADROS_ANDANDO; q++) {
      const fase = (q * Math.PI * 2) / QUADROS_ANDANDO;
      const quique = Math.abs(Math.cos(fase)) * 0.07;
      assar(folha, QUADROS_PARADO + q, direcao, modelo(Math.sin(fase), quique, 1), { giro, contorno: CONTORNO });
    }
    ARCO_DO_GOLPE.forEach((rumo, q) => {
      const coluna = COLUNA_DO_GOLPE + q;
      assar(folha, coluna, direcao, modelo(0.55, -0.06, 0.6, rumo), { giro, contorno: CONTORNO });
      assar(folha, coluna + QUADROS_DO_GOLPE, direcao, modelo(-0.55, -0.06, 0.6, -rumo), { giro, contorno: CONTORNO });
    });
  }
  return folha;
}

/** Olha para +z; a mão direita fica em -x. */
function modelo(passada: number, quique: number, andando: number, rumoDaEspada?: number): Peca[] {
  const s = quique;
  const perna = (lado: number, balanco: number): Peca[] => {
    const comum = { balanco, pivo: [lado * 0.13, 0.7, 0] } as const;
    return [
      { forma: 'caixa', centro: [lado * 0.13, 0.48, 0], meia: [0.1, 0.26, 0.11], tons: CALCA, ...comum },
      { forma: 'caixa', centro: [lado * 0.13, 0.16, 0.03], meia: [0.115, 0.16, 0.16], tons: COURO, ...comum },
    ];
  };
  const golpeando = rumoDaEspada !== undefined;
  const maoDireita: Pick<Peca, 'balanco' | 'rumo' | 'pivo'> = {
    balanco: golpeando ? 0.12 : -passada * 0.15,
    rumo: rumoDaEspada ?? 0,
    // No golpe o braço gira em torno do corpo, e a espada varre a frente inteira
    pivo: golpeando ? [0, 1.2 + s, 0] : [-0.33, 1.2 + s, 0],
  };
  const avanco = golpeando ? 0.18 : 0;

  return [
    ...perna(-1, passada * 0.75),
    ...perna(1, -passada * 0.75),
    // Tronco
    { forma: 'caixa', centro: [0, 0.98 + s, 0], meia: [0.25, 0.28, 0.17], tons: TUNICA },
    { forma: 'caixa', centro: [0, 0.68 + s, 0], meia: [0.27, 0.09, 0.19], tons: TUNICA },
    { forma: 'caixa', centro: [0, 0.8 + s, 0], meia: [0.265, 0.045, 0.185], tons: COURO },
    { forma: 'caixa', centro: [0, 0.8 + s, 0.19], meia: [0.05, 0.05, 0.02], tons: LATAO },
    // Manto, que abre para trás ao correr
    {
      forma: 'caixa',
      centro: [0, 0.82 + s, -0.23],
      meia: [0.28, 0.42, 0.045],
      tons: MANTO,
      balanco: -0.12 - andando * 0.38 - passada * 0.05,
      pivo: [0, 1.24 + s, -0.2],
    },
    // Braço esquerdo
    {
      forma: 'caixa',
      centro: [0.33, 0.98 + s, 0],
      meia: [0.085, 0.24, 0.095],
      tons: TUNICA,
      balanco: passada * 0.7,
      pivo: [0.33, 1.2 + s, 0],
    },
    {
      forma: 'esfera',
      centro: [0.33, 0.7 + s, 0],
      meia: [0.09, 0.09, 0.09],
      tons: PELE,
      balanco: passada * 0.7,
      pivo: [0.33, 1.2 + s, 0],
    },
    // Braço direito com a espada apontada para a mira
    { forma: 'caixa', centro: [-0.33 + avanco, 1.05 + s, 0.05 + avanco], meia: [0.085, 0.17, 0.095], tons: TUNICA, ...maoDireita },
    { forma: 'caixa', centro: [-0.33 + avanco, 0.87 + s, 0.17 + avanco], meia: [0.075, 0.075, 0.17], tons: PELE, ...maoDireita },
    { forma: 'caixa', centro: [-0.33 + avanco, 0.87 + s, 0.4 + avanco], meia: [0.17, 0.05, 0.035], tons: LATAO, ...maoDireita },
    { forma: 'caixa', centro: [-0.33 + avanco, 0.87 + s, 0.86 + avanco], meia: [0.055, 0.03, 0.44], tons: ACO, ...maoDireita },
    // Cachecol e cabeça
    { forma: 'esfera', centro: [0, 1.28 + s, 0.01], meia: [0.23, 0.1, 0.21], tons: CACHECOL },
    { forma: 'esfera', centro: [0, 1.52 + s, 0.02], meia: [0.23, 0.23, 0.23], tons: PELE },
    { forma: 'caixa', centro: [-0.09, 1.49 + s, 0.23], meia: [0.03, 0.05, 0.03], tons: OLHO },
    { forma: 'caixa', centro: [0.09, 1.49 + s, 0.23], meia: [0.03, 0.05, 0.03], tons: OLHO },
    { forma: 'esfera', centro: [0, 1.61 + s, -0.05], meia: [0.27, 0.22, 0.26], tons: CABELO },
    { forma: 'esfera', centro: [0, 1.45 + s, -0.12], meia: [0.24, 0.22, 0.17], tons: CABELO },
  ];
}
