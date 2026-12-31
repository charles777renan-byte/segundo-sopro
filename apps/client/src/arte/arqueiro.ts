import { bracosAtirando, bracosComArco } from './armas.ts';
import { assar, criarFolha, type Folha, type Peca, type Ponto } from './assador.ts';
import { cor, tons } from './cores.ts';

export const DIRECOES_DO_ARQUEIRO = 8;
export const COLUNAS_DO_ARQUEIRO = 9;
export const ARQUEIRO = { andando: 6, preparando: 6, soltando: 7, caido: 8 } as const;

const CONTORNO = cor('#1d1520');
const PELE = tons('#8a5a48', '#bd8768', '#dcae8a');
const SOMBRA_DO_ROSTO = tons('#241a22', '#3a2a30', '#4e3a3c');
const CAPUZ = tons('#26352c', '#3d5240', '#5f7752');
const FARDA = tons('#54222e', '#873a3c', '#b45c4e');
const COURO = tons('#38241f', '#5e3e2f', '#865c42');
const CALCA = tons('#332e33', '#4f4749', '#6d6260');
const PENA = tons('#a03038', '#d9584e', '#ff8a72');
const CORES = { manga: FARDA, pele: PELE, pena: PENA };

/** Uma linha por direção; nas colunas, seis quadros andando e depois mira, disparo e queda. */
export function desenharArqueiro(): Folha {
  const folha = criarFolha(64, 60, COLUNAS_DO_ARQUEIRO, DIRECOES_DO_ARQUEIRO, 32, 46);
  for (let direcao = 0; direcao < DIRECOES_DO_ARQUEIRO; direcao++) {
    const opcoes = { giro: (direcao * Math.PI * 2) / DIRECOES_DO_ARQUEIRO, contorno: CONTORNO };
    for (let q = 0; q < ARQUEIRO.andando; q++) {
      const fase = (q * Math.PI * 2) / ARQUEIRO.andando;
      const s = Math.abs(Math.cos(fase)) * 0.05;
      const passada = Math.sin(fase);
      assar(folha, q, direcao, [...corpo(passada * 0.7, s), ...bracosComArco(passada, s, CORES)], opcoes);
    }
    assar(folha, ARQUEIRO.preparando, direcao, [...corpo(0.35, -0.05), ...bracosAtirando(0.3, CORES)], opcoes);
    assar(folha, ARQUEIRO.soltando, direcao, [...corpo(0.35, -0.05), ...bracosAtirando(0, CORES)], opcoes);
    assar(folha, ARQUEIRO.caido, direcao, deitar([...corpo(0, 0), ...bracosComArco(0, 0, CORES)]), opcoes);
  }
  return folha;
}

function corpo(passada: number, s: number): Peca[] {
  const perna = (lado: number, balanco: number): Peca[] => {
    const junto = { balanco, pivo: [lado * 0.12, 0.68, 0] as Ponto };
    return [
      { forma: 'caixa', centro: [lado * 0.12, 0.45, 0], meia: [0.095, 0.25, 0.1], tons: CALCA, ...junto },
      { forma: 'caixa', centro: [lado * 0.12, 0.14, 0.02], meia: [0.1, 0.14, 0.14], tons: COURO, ...junto },
    ];
  };
  return [
    ...perna(-1, passada),
    ...perna(1, -passada),
    { forma: 'caixa', centro: [0, 0.92 + s, 0], meia: [0.23, 0.3, 0.16], tons: FARDA },
    { forma: 'caixa', centro: [0, 0.76 + s, 0], meia: [0.24, 0.04, 0.17], tons: COURO },
    // Aljava nas costas
    { forma: 'caixa', centro: [-0.1, 1.02 + s, -0.22], meia: [0.075, 0.26, 0.075], tons: COURO },
    { forma: 'caixa', centro: [-0.1, 1.34 + s, -0.22], meia: [0.06, 0.07, 0.06], tons: PENA },
    // Capuz
    { forma: 'esfera', centro: [0, 1.2 + s, 0], meia: [0.27, 0.13, 0.22], tons: CAPUZ },
    { forma: 'esfera', centro: [0, 1.42 + s, 0.05], meia: [0.2, 0.2, 0.2], tons: PELE },
    { forma: 'caixa', centro: [0, 1.31 + s, 0.17], meia: [0.13, 0.05, 0.08], tons: FARDA },
    { forma: 'caixa', centro: [-0.08, 1.42 + s, 0.24], meia: [0.03, 0.04, 0.02], tons: SOMBRA_DO_ROSTO },
    { forma: 'caixa', centro: [0.08, 1.42 + s, 0.24], meia: [0.03, 0.04, 0.02], tons: SOMBRA_DO_ROSTO },
    { forma: 'esfera', centro: [0, 1.53 + s, -0.07], meia: [0.25, 0.21, 0.23], tons: CAPUZ },
    { forma: 'esfera', centro: [0, 1.38 + s, -0.1], meia: [0.24, 0.22, 0.18], tons: CAPUZ },
  ];
}

function deitar(pecas: Peca[]): Peca[] {
  return pecas.map((p) => ({ ...p, balanco: 1.5, pivo: [0, 0.18, 0] as Ponto }));
}
