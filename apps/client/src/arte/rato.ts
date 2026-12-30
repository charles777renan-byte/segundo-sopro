import { assar, criarFolha, type Folha, type Peca, type Ponto } from './assador.ts';
import { cor, tons } from './cores.ts';

export const DIRECOES_DO_RATO = 8;
export const QUADROS_CORRENDO = 6;
export const QUADRO_PREPARANDO = 6;
export const QUADRO_DO_BOTE = 7;
export const QUADRO_CAIDO = 8;
export const COLUNAS_DO_RATO = 9;

/** Bem maior que um rato de verdade, para dar para ver no meio da luta. */
const TAMANHO = 1.35;
const CONTORNO = cor('#1d1520');
const PELO = tons('#3b3346', '#5f5468', '#8f8294');
const PELO_CLARO = tons('#51465a', '#7d6f80', '#ab9da6');
const ROSADO = tons('#8a4a52', '#c4777a', '#eaa8a0');
const OLHO = tons('#e8b13a', '#ffd95e', '#fff0a0');
const DENTE = tons('#c9bfa8', '#efe6cf', '#fffbe8');

/** Uma linha por direção; nas colunas, seis quadros correndo e depois preparo, bote e queda. */
export function desenharRato(): Folha {
  const folha = criarFolha(64, 48, COLUNAS_DO_RATO, DIRECOES_DO_RATO, 32, 30);
  for (let direcao = 0; direcao < DIRECOES_DO_RATO; direcao++) {
    const opcoes = { giro: (direcao * Math.PI * 2) / DIRECOES_DO_RATO, contorno: CONTORNO };
    for (let q = 0; q < QUADROS_CORRENDO; q++) {
      assar(folha, q, direcao, modelo((q * Math.PI * 2) / QUADROS_CORRENDO, 0), opcoes);
    }
    assar(folha, QUADRO_PREPARANDO, direcao, modelo(0, -1), opcoes);
    assar(folha, QUADRO_DO_BOTE, direcao, modelo(Math.PI / 2, 1), opcoes);
    assar(folha, QUADRO_CAIDO, direcao, virar(modelo(Math.PI / 2, 0)), opcoes);
  }
  return folha;
}

/** esforco: -1 encolhido antes da mordida, 0 correndo, 1 esticado no bote. */
function modelo(fase: number, esforco: number): Peca[] {
  const encolhe = Math.max(0, -esforco);
  const estica = Math.max(0, esforco);
  const pulo = esforco === 0 ? Math.abs(Math.sin(fase)) * 0.05 : estica * 0.16;
  const y = pulo - encolhe * 0.05;
  const frente = estica * 0.1 - encolhe * 0.08;
  const cabecaY = 0.33 + y - encolhe * 0.08;
  const inclinado = { balanco: Math.sin(fase) * 0.12 - encolhe * 0.12, pivo: [0, 0.2, 0] } as const;

  const pata = (x: number, z: number, balanco: number): Peca => ({
    forma: 'caixa',
    centro: [x, 0.1 + y * 0.6, z],
    meia: [0.045, 0.1, 0.06],
    tons: ROSADO,
    balanco: balanco + estica * (z > 0 ? 0.9 : -0.9),
    pivo: [x, 0.2 + y, z],
  });
  const passo = esforco === 0 ? Math.sin(fase) * 0.9 : 0;
  const rabo = [0, 1, 2, 3].map((i): Peca => ({
    forma: 'caixa',
    centro: [Math.sin(fase + i * 0.9) * 0.05 * i, 0.2 + y + i * (0.03 + encolhe * 0.09), -0.44 - i * 0.14],
    meia: [0.032, 0.03, 0.085],
    tons: ROSADO,
  }));

  return aumentar([
    ...rabo,
    pata(-0.14, 0.18, passo),
    pata(0.14, 0.18, passo * 0.8),
    pata(-0.15, -0.22, -passo),
    pata(0.15, -0.22, -passo * 0.8),
    { forma: 'esfera', centro: [0, 0.28 + y, -0.12], meia: [0.22, 0.2, 0.3], tons: PELO, ...inclinado },
    { forma: 'esfera', centro: [0, 0.3 + y, 0.12 + frente], meia: [0.18, 0.17, 0.22], tons: PELO, ...inclinado },
    { forma: 'esfera', centro: [0, cabecaY, 0.36 + frente], meia: [0.15, 0.14, 0.18], tons: PELO_CLARO },
    { forma: 'esfera', centro: [0, cabecaY - 0.05, 0.52 + frente], meia: [0.075, 0.065, 0.1], tons: PELO_CLARO },
    { forma: 'esfera', centro: [0, cabecaY - 0.03, 0.62 + frente], meia: [0.035, 0.035, 0.03], tons: ROSADO },
    { forma: 'caixa', centro: [0, cabecaY - 0.12, 0.57 + frente], meia: [0.03, 0.04, 0.02], tons: DENTE },
    { forma: 'esfera', centro: [-0.13, cabecaY + 0.13, 0.3 + frente], meia: [0.08, 0.09, 0.035], tons: ROSADO },
    { forma: 'esfera', centro: [0.13, cabecaY + 0.13, 0.3 + frente], meia: [0.08, 0.09, 0.035], tons: ROSADO },
    { forma: 'caixa', centro: [-0.09, cabecaY + 0.05, 0.49 + frente], meia: [0.028, 0.03, 0.03], tons: OLHO },
    { forma: 'caixa', centro: [0.09, cabecaY + 0.05, 0.49 + frente], meia: [0.028, 0.03, 0.03], tons: OLHO },
  ]);
}

function aumentar(pecas: Peca[]): Peca[] {
  const vezes = ([x, y, z]: Ponto): Ponto => [x * TAMANHO, y * TAMANHO, z * TAMANHO];
  return pecas.map((p) => ({ ...p, centro: vezes(p.centro), meia: vezes(p.meia), pivo: p.pivo && vezes(p.pivo) }));
}

/** De barriga para cima. */
function virar(pecas: Peca[]): Peca[] {
  const topo = 0.62 * TAMANHO;
  const trocar = ([x, y, z]: Ponto): Ponto => [x, topo - y, z];
  return pecas.map((p) => ({
    ...p,
    centro: trocar(p.centro),
    pivo: p.pivo && trocar(p.pivo),
    balanco: -(p.balanco ?? 0),
  }));
}
