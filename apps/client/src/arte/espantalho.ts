import { assar, criarFolha, type Folha, type Peca, type Ponto } from './assador.ts';
import { cor, tons } from './cores.ts';

export const DIRECOES_DO_ESPANTALHO = 8;
export const COLUNAS_DO_ESPANTALHO = 9;
export const ESPANTALHO = { andando: 6, preparando: 6, batendo: 7, caido: 8 } as const;

const CONTORNO = cor('#1a1318');
const MADEIRA = tons('#3f2b2a', '#694a3a', '#93704f');
const CASACO = tons('#2b2433', '#453a4b', '#655668');
const FORRO = tons('#4a2430', '#74363c', '#9a5148');
const PALHA = tons('#93662f', '#cf9a43', '#f2cf70');
const ESTOPA = tons('#7c6242', '#b0915f', '#d9bd86');
const CHAPEU = tons('#231c24', '#3b2f36', '#57464a');
const VAZIO = tons('#0f0a10', '#0f0a10', '#0f0a10');
const BRASA = tons('#ff7a2e', '#ffae45', '#ffe08a');

/** Uma linha por direção; nas colunas, seis quadros andando e depois preparo, batida e queda. */
export function desenharEspantalho(): Folha {
  const folha = criarFolha(88, 88, COLUNAS_DO_ESPANTALHO, DIRECOES_DO_ESPANTALHO, 44, 68);
  for (let direcao = 0; direcao < DIRECOES_DO_ESPANTALHO; direcao++) {
    const opcoes = { giro: (direcao * Math.PI * 2) / DIRECOES_DO_ESPANTALHO, contorno: CONTORNO };
    for (let q = 0; q < ESPANTALHO.andando; q++) {
      const fase = (q * Math.PI * 2) / ESPANTALHO.andando;
      const salto = Math.max(0, Math.sin(fase)) * 0.16;
      const pecas = [...corpo(salto, -0.08 + Math.cos(fase) * 0.09), ...bracosAbertos(salto, Math.sin(fase) * 0.12)];
      assar(folha, q, direcao, pecas, opcoes);
    }
    assar(folha, ESPANTALHO.preparando, direcao, [...corpo(0.05, 0.16), ...bracos(0.05, 0.16, 2.75)], opcoes);
    assar(folha, ESPANTALHO.batendo, direcao, [...corpo(0, -0.5), ...bracos(0, -0.5, 0.75)], opcoes);
    assar(folha, ESPANTALHO.caido, direcao, monte(), opcoes);
  }
  return folha;
}

/** Inclinação negativa pende para a frente. */
function corpo(salto: number, inclinacao: number): Peca[] {
  const s = salto;
  const junto = { balanco: inclinacao, pivo: [0, 0.2 + s, 0] as Ponto };
  const pecas: Peca[] = [
    { forma: 'caixa', centro: [0, 0.32 + s, 0], meia: [0.065, 0.32, 0.065], tons: MADEIRA },
    // Barra rasgada do casaco
    { forma: 'caixa', centro: [-0.2, 0.62 + s, 0.05], meia: [0.1, 0.2, 0.2], tons: CASACO },
    { forma: 'caixa', centro: [0.03, 0.56 + s, -0.1], meia: [0.1, 0.24, 0.14], tons: CASACO },
    { forma: 'caixa', centro: [0.22, 0.64 + s, 0.04], meia: [0.1, 0.18, 0.2], tons: CASACO },
    { forma: 'caixa', centro: [0, 1.08 + s, 0], meia: [0.33, 0.36, 0.22], tons: CASACO },
    // O peito oco, com palha nas bordas e uma brasa no fundo
    { forma: 'caixa', centro: [0, 1.08 + s, 0.215], meia: [0.19, 0.25, 0.02], tons: FORRO },
    { forma: 'caixa', centro: [0, 1.08 + s, 0.235], meia: [0.135, 0.19, 0.015], tons: VAZIO },
    { forma: 'esfera', centro: [0, 1.05 + s, 0.25], meia: [0.06, 0.07, 0.03], tons: BRASA },
    { forma: 'esfera', centro: [0, 1.5 + s, 0], meia: [0.24, 0.1, 0.2], tons: PALHA },
    { forma: 'esfera', centro: [0, 1.76 + s, 0.02], meia: [0.26, 0.27, 0.25], tons: ESTOPA },
    { forma: 'caixa', centro: [-0.1, 1.74 + s, 0.26], meia: [0.05, 0.06, 0.03], tons: BRASA },
    { forma: 'caixa', centro: [0.1, 1.74 + s, 0.26], meia: [0.05, 0.06, 0.03], tons: BRASA },
    { forma: 'caixa', centro: [0, 1.6 + s, 0.22], meia: [0.12, 0.025, 0.05], tons: VAZIO },
    // Chapéu caído para trás: de frente, a aba não pode tapar os olhos
    { forma: 'esfera', centro: [0, 1.99 + s, -0.12], meia: [0.42, 0.05, 0.36], tons: CHAPEU },
    { forma: 'esfera', centro: [0.03, 2.08 + s, -0.12], meia: [0.23, 0.26, 0.22], tons: CHAPEU },
  ];
  return pecas.map((p, i) => (i === 0 ? p : { ...p, ...junto }));
}

/** Andando, os braços ficam abertos na travessa, como em qualquer espantalho. */
function bracosAbertos(salto: number, torcao: number): Peca[] {
  const y = 1.38 + salto;
  const junto = { rumo: torcao, pivo: [0, y, 0] as Ponto };
  return [
    { forma: 'caixa', centro: [0, y, 0], meia: [0.98, 0.045, 0.045], tons: MADEIRA, ...junto },
    ...[-1, 1].flatMap((lado): Peca[] => [
      { forma: 'caixa', centro: [lado * 0.53, y - 0.02, 0], meia: [0.27, 0.12, 0.12], tons: CASACO, ...junto },
      { forma: 'caixa', centro: [lado * 0.68, y - 0.2, 0], meia: [0.08, 0.12, 0.05], tons: CASACO, ...junto },
      { forma: 'esfera', centro: [lado * 0.92, y, 0], meia: [0.16, 0.13, 0.13], tons: PALHA, ...junto },
    ]),
  ];
}

/** Levantados sobre a cabeça ou batendo no chão. */
function bracos(salto: number, inclinacao: number, angulo: number): Peca[] {
  const tronco = 1.2;
  const y = 0.2 + salto + tronco * Math.cos(inclinacao);
  const z = -tronco * Math.sin(inclinacao);
  return [-1, 1].flatMap((lado): Peca[] => {
    const x = lado * 0.36;
    const junto = { balanco: angulo, pivo: [x, y, z] as Ponto };
    return [
      { forma: 'caixa', centro: [x, y - 0.3, z], meia: [0.11, 0.34, 0.12], tons: CASACO, ...junto },
      { forma: 'caixa', centro: [x, y - 0.72, z], meia: [0.045, 0.2, 0.045], tons: MADEIRA, ...junto },
      { forma: 'esfera', centro: [x, y - 0.95, z], meia: [0.18, 0.18, 0.18], tons: PALHA, ...junto },
    ];
  });
}

/** Desmontado: um monte de palha com o chapéu em cima. */
function monte(): Peca[] {
  return [
    { forma: 'esfera', centro: [0, 0.08, 0], meia: [0.75, 0.16, 0.6], tons: PALHA },
    { forma: 'esfera', centro: [0.1, 0.2, -0.08], meia: [0.42, 0.18, 0.36], tons: CASACO },
    { forma: 'caixa', centro: [-0.25, 0.22, 0.3], meia: [0.6, 0.045, 0.045], tons: MADEIRA, rumo: 0.6 },
    { forma: 'esfera', centro: [0.05, 0.4, 0], meia: [0.46, 0.055, 0.46], tons: CHAPEU },
    { forma: 'esfera', centro: [0.08, 0.5, -0.03], meia: [0.24, 0.2, 0.24], tons: CHAPEU },
  ];
}
