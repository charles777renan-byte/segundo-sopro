import type { Regra, Soma, TipoDeArma } from '@segundo-sopro/sim';

// O mapa da árvore: cada ponto é um dado. O lugar é em passos, a partir do centro; cada tela desenha do
// jeito dela. Os nomes são nossos e provisórios.

export const VERSAO_DA_ARVORE = 1;

export type TipoDePonto = 'broto' | 'fruto' | 'final' | 'juramento';
/** As seis correntes do Sopro, na ordem em que dão a volta no centro. */
export const REGIOES = ['brasa', 'vendaval', 'raiz', 'mare', 'veu', 'alvor'] as const;
export type Regiao = (typeof REGIOES)[number];
export type RegiaoAberta = 'brasa' | 'vendaval' | 'raiz';
export const ABERTAS: readonly RegiaoAberta[] = ['brasa', 'vendaval', 'raiz'];
export const ARMAS_COM_GALHO: readonly TipoDeArma[] = ['espada', 'arco', 'cajado'];
export const CAMINHOS = ['basico', 'principal', 'suprema'] as const;
export type Caminho = (typeof CAMINHOS)[number];

export type Efeito = { soma: Soma; valor: number } | { regra: Regra };

export interface Ponto {
  id: string;
  nome: string;
  tipo: TipoDePonto;
  /** De que parte é: o tronco ou o galho de uma arma. */
  parte: 'tronco' | TipoDeArma;
  /** A região, no tronco; o caminho, no galho. */
  ramo: RegiaoAberta | Caminho;
  efeitos: readonly Efeito[];
  /** Para fora, a partir do começo, e para o lado. */
  longe: number;
  lado: number;
}

type Rascunho = readonly [nome: string, ...efeitos: Efeito[]];
const s = (soma: Soma, valor: number): Efeito => ({ soma, valor });
const r = (regra: Regra): Efeito => ({ regra });

// --- O tronco ---------------------------------------------------------------------------------------

/** Onde fica cada ponto de uma região. A primeira letra diz o tipo: broto, fruto ou juramento. */
const LUGARES_DO_TRONCO = {
  b1: [1.1, 0], b2: [2.1, 0], f1: [3.1, 0],
  b3: [4, -0.6], f2: [4.9, -1.15], b4: [4, 0.6], f3: [4.9, 1.15],
  b5: [5.8, -0.7], j1: [6.8, -0.75], b6: [5.8, 0.7], j2: [6.8, 0.75],
  b7: [5.6, -2], b8: [6.5, -2.45], f4: [7.5, -2.55], b9: [5.6, 2], b10: [6.5, 2.45], f5: [7.5, 2.55],
  b11: [8.3, -1.4], f6: [8.7, 0], b12: [8.3, 1.4],
} as const satisfies Record<string, readonly [number, number]>;
type Lugar = keyof typeof LUGARES_DO_TRONCO;
const LIGACOES_DO_TRONCO: readonly (readonly [Lugar, Lugar])[] = [
  ['b1', 'b2'], ['b2', 'f1'], ['f1', 'b3'], ['b3', 'f2'], ['f1', 'b4'], ['b4', 'f3'],
  ['f2', 'b5'], ['b5', 'j1'], ['f3', 'b6'], ['b6', 'j2'],
  ['f2', 'b7'], ['b7', 'b8'], ['b8', 'f4'], ['f3', 'b9'], ['b9', 'b10'], ['b10', 'f5'],
  ['f4', 'b11'], ['b11', 'f6'], ['f6', 'b12'], ['b12', 'f5'],
];

const TRONCO: Record<RegiaoAberta, Record<Lugar, Rascunho>> = {
  brasa: {
    b1: ['Calor nas mãos', s('area', 0.04)],
    b2: ['Brasa guardada', s('duracaoDoFogo', 0.3)],
    f1: ['Faísca', r('faisca')],
    b3: ['Sopro de fole', s('danoDoFogo', 0.06)],
    f2: ['Lenha seca', s('duracaoDoFogo', 2)],
    b4: ['Roda de fogo', s('area', 0.04)],
    f3: ['Calor de perto', s('danoDePerto', 0.12)],
    b5: ['Carvão vivo', s('danoDoFogo', 0.08)],
    j1: ['Pira', r('pira')],
    b6: ['Pele quente', s('duracaoDoFogo', 0.4)],
    j2: ['Corpo em brasa', r('corpoEmBrasa')],
    b7: ['Fumaça baixa', s('duracaoDoFogo', 0.4)],
    b8: ['Vento no braseiro', s('danoDoFogo', 0.06)],
    f4: ['Fagulha', r('fagulha')],
    b9: ['Chão morno', s('area', 0.05)],
    b10: ['Clarão', s('danoDePerto', 0.04)],
    f5: ['Fornalha', s('area', 0.15)],
    b11: ['Resto de fogueira', s('duracaoDoFogo', 0.4)],
    f6: ['Cinza quente', r('cinzaQuente')],
    b12: ['Borda em chamas', s('area', 0.05)],
  },
  vendaval: {
    b1: ['Mão leve', s('critico', 0.01)],
    b2: ['Primeira brisa', s('velocidadeDosProjeteis', 0.06)],
    f1: ['Rajada', r('rajada')],
    b3: ['Fôlego', s('recargaDasBotas', -0.04)],
    f2: ['Pé leve', r('peLeve')],
    b4: ['Olho de ave', s('critico', 0.01)],
    f3: ['Olho atento', s('criticoDeLonge', 0.08)],
    b5: ['Passo solto', s('recargaDasBotas', -0.04)],
    j1: ['Sem parar', r('semParar')],
    b6: ['Sorte do vento', s('critico', 0.015)],
    j2: ['Tudo ou nada', r('tudoOuNada')],
    b7: ['Sola gasta', s('recargaDasBotas', -0.04)],
    b8: ['Vento baixo', s('velocidadeDosProjeteis', 0.08)],
    f4: ['Pés inquietos', s('recargaDasBotas', -0.2)],
    b9: ['Mira firme', s('critico', 0.01)],
    b10: ['Assobio', s('alcanceDosProjeteis', 0.06)],
    f5: ['Golpe de ar', r('golpeDeAr')],
    b11: ['Corrente de cima', s('alcanceDosProjeteis', 0.06)],
    f6: ['Vento nas costas', s('velocidadeDosProjeteis', 0.2), s('alcanceDosProjeteis', 0.2)],
    b12: ['Olho do vento', s('critico', 0.015)],
  },
  raiz: {
    b1: ['Pés no chão', s('vida', 0.02)],
    b2: ['Casca nova', s('defesa', 0.01)],
    f1: ['Laço', r('laco')],
    b3: ['Nó apertado', s('duracaoDosEstados', 0.05)],
    f2: ['Casca grossa', s('defesaDeAvisos', 0.15)],
    b4: ['Água funda', s('vida', 0.02)],
    f3: ['Seiva', r('seiva')],
    b5: ['Cerne', s('defesa', 0.015)],
    j1: ['Plantado', r('plantado')],
    b6: ['Folha nova', s('vida', 0.02)],
    j2: ['Última seiva', r('ultimaSeiva')],
    b7: ['Espinho', s('duracaoDosEstados', 0.06)],
    b8: ['Casca dobrada', s('defesa', 0.01)],
    f4: ['Muro vivo', s('duracaoDoPeito', 1.5)],
    b9: ['Terra boa', s('vida', 0.03)],
    b10: ['Anel do tronco', s('defesa', 0.01)],
    f5: ['Tronco firme', s('vida', 0.06)],
    b11: ['Cipó', s('duracaoDosEstados', 0.06)],
    f6: ['Meu chão', r('meuChao')],
    b12: ['Musgo velho', s('vida', 0.02)],
  },
};

// --- Os galhos --------------------------------------------------------------------------------------

/** Cada caminho: o primeiro Fruto no terceiro ponto, depois duas pontas que se juntam no Fruto final. */
const LUGARES_DO_GALHO = {
  b1: [1.1, 0], b2: [2.1, 0], f1: [3.1, 0],
  b3: [4, -0.65], f2: [5, -0.95], b5: [6, -0.65],
  b4: [4, 0.65], f3: [5, 0.95], b6: [6, 0.65],
  x: [7, 0],
} as const satisfies Record<string, readonly [number, number]>;
type LugarNoGalho = keyof typeof LUGARES_DO_GALHO;
const LIGACOES_DO_GALHO: readonly (readonly [LugarNoGalho, LugarNoGalho])[] = [
  ['b1', 'b2'], ['b2', 'f1'], ['f1', 'b3'], ['b3', 'f2'], ['f2', 'b5'], ['b5', 'x'],
  ['f1', 'b4'], ['b4', 'f3'], ['f3', 'b6'], ['b6', 'x'],
];
type DoCaminho = Record<'f1' | 'f2' | 'f3' | 'x', Rascunho>;

/** Os Brotos dos galhos são iguais nas três armas: o que muda o jogo são os Frutos. */
const BROTOS: Record<Caminho, Record<'b1' | 'b2' | 'b3' | 'b4' | 'b5' | 'b6', Rascunho>> = {
  basico: {
    b1: ['Mão firme', s('danoDoBasico', 0.05)],
    b2: ['Ritmo', s('ritmoDoBasico', 0.04)],
    b3: ['Pulso solto', s('ritmoDoBasico', 0.04)],
    b4: ['Peso certo', s('danoDoBasico', 0.06)],
    b5: ['Costume', s('ritmoDoBasico', 0.05)],
    b6: ['Insistência', s('danoDoBasico', 0.06)],
  },
  principal: {
    b1: ['Estudo', s('danoDaPrincipal', 0.05)],
    b2: ['Economia', s('custoDaPrincipal', -0.06)],
    b3: ['Prontidão', s('recargaDaPrincipal', -0.05)],
    b4: ['Força', s('danoDaPrincipal', 0.06)],
    b5: ['Fôlego curto', s('recargaDaPrincipal', -0.05)],
    b6: ['Domínio', s('danoDaPrincipal', 0.06)],
  },
  suprema: {
    b1: ['Preparo', s('danoDaSuprema', 0.05)],
    b2: ['Espera curta', s('recargaDaSuprema', -0.05)],
    b3: ['Espaço', s('areaDaSuprema', 0.05)],
    b4: ['Ímpeto', s('danoDaSuprema', 0.06)],
    b5: ['Alcance', s('areaDaSuprema', 0.05)],
    b6: ['Fúria', s('danoDaSuprema', 0.06)],
  },
};

const GALHOS: Record<TipoDeArma, Record<Caminho, DoCaminho>> = {
  espada: {
    basico: {
      f1: ['Fio longo', s('alcanceDoBasico', 0.15)],
      f2: ['Volta inteira', r('voltaInteira')],
      f3: ['Contra-corte', r('contraCorte')],
      x: ['Lâmina de Sopro', r('laminaDeSopro')],
    },
    principal: {
      f1: ['Passo largo', r('passoLargo')],
      f2: ['Embalo', r('embalo')],
      f3: ['Peso', s('empurraoDaPrincipal', 1)],
      x: ['Ida e volta', r('idaEVolta')],
    },
    suprema: {
      f1: ['Pés livres', r('pesLivres')],
      f2: ['Redemoinho', r('redemoinho')],
      f3: ['Oitavo golpe', r('oitavoGolpe')],
      x: ['Dança sem fim', r('dancaSemFim')],
    },
  },
  arco: {
    basico: {
      f1: ['Tiro andando', r('tiroAndando')],
      f2: ['Corda tensa', r('cordaTensa')],
      f3: ['Ponta fina', s('criticoDoBasico', 0.05)],
      x: ['Flecha perfeita', r('flechaPerfeita')],
    },
    principal: {
      f1: ['Leque fechado', r('lequeFechado')],
      f2: ['Sete pontas', r('setePontas')],
      f3: ['Boa mira', r('boaMira')],
      x: ['Flechas que voltam', r('flechasQueVoltam')],
    },
    suprema: {
      f1: ['Nuvem larga', s('areaDaSuprema', 0.2)],
      f2: ['Chuva longa', s('duracaoDaSuprema', 1)],
      f3: ['Olho do temporal', r('olhoDoTemporal')],
      x: ['Nuvem viva', r('nuvemViva')],
    },
  },
  cajado: {
    basico: {
      f1: ['Estouro', r('estouro')],
      f2: ['Brasa dupla', r('brasaDupla')],
      f3: ['Calor guardado', r('calorGuardado')],
      x: ['Brasa viva', r('brasaViva')],
    },
    principal: {
      f1: ['Esfera pesada', r('esferaPesada')],
      f2: ['Estilhaços', r('estilhacos')],
      f3: ['Rescaldo', r('rescaldo')],
      x: ['Estouro na hora', r('estouroNaHora')],
    },
    suprema: {
      f1: ['Muralha larga', s('areaDaSuprema', 0.25)],
      f2: ['Fogo teimoso', s('duracaoDaSuprema', 1)],
      f3: ['Passagem', r('passagem')],
      x: ['Duas muralhas', r('duasMuralhas')],
    },
  },
};

// --- Tudo junto -------------------------------------------------------------------------------------

const TIPOS: Record<string, TipoDePonto> = { b: 'broto', f: 'fruto', j: 'juramento', x: 'final' };

function pontosDe(
  parte: Ponto['parte'],
  ramo: Ponto['ramo'],
  lugares: Readonly<Record<string, readonly [number, number]>>,
  rascunhos: Readonly<Record<string, Rascunho>>,
): Ponto[] {
  return Object.entries(lugares).map(([lugar, [longe, lado]]) => {
    const [nome, ...efeitos] = rascunhos[lugar]!;
    return { id: `${parte}.${ramo}.${lugar}`, nome, tipo: TIPOS[lugar[0]!]!, parte, ramo, efeitos, longe, lado };
  });
}

export const PONTOS: readonly Ponto[] = [
  ...ABERTAS.flatMap((regiao) => pontosDe('tronco', regiao, LUGARES_DO_TRONCO, TRONCO[regiao])),
  ...ARMAS_COM_GALHO.flatMap((arma) =>
    CAMINHOS.flatMap((caminho) => pontosDe(arma, caminho, LUGARES_DO_GALHO, { ...BROTOS[caminho], ...GALHOS[arma][caminho] })),
  ),
];
export const PONTO: ReadonlyMap<string, Ponto> = new Map(PONTOS.map((p) => [p.id, p]));

/** O começo de cada parte já é de quem joga e não custa nada. */
export const COMECOS: Record<Ponto['parte'], string> = {
  tronco: 'tronco.comeco',
  espada: 'espada.comeco',
  arco: 'arco.comeco',
  cajado: 'cajado.comeco',
};

export const LIGACOES: readonly (readonly [string, string])[] = [
  ...ABERTAS.flatMap((regiao) => [
    [COMECOS.tronco, `tronco.${regiao}.b1`] as const,
    ...LIGACOES_DO_TRONCO.map(([a, b]) => [`tronco.${regiao}.${a}`, `tronco.${regiao}.${b}`] as const),
  ]),
  // Regiões vizinhas se tocam na borda: dá para passar sem voltar ao centro
  ['tronco.brasa.f5', 'tronco.vendaval.f4'],
  ['tronco.vendaval.f5', 'tronco.raiz.f4'],
  ...ARMAS_COM_GALHO.flatMap((arma) =>
    CAMINHOS.flatMap((caminho) => [
      [COMECOS[arma], `${arma}.${caminho}.b1`] as const,
      ...LIGACOES_DO_GALHO.map(([a, b]) => [`${arma}.${caminho}.${a}`, `${arma}.${caminho}.${b}`] as const),
    ]),
  ),
];

export const VIZINHOS: ReadonlyMap<string, readonly string[]> = (() => {
  const mapa = new Map<string, string[]>();
  const juntar = (a: string, b: string) => mapa.set(a, [...(mapa.get(a) ?? []), b]);
  for (const [a, b] of LIGACOES) {
    juntar(a, b);
    juntar(b, a);
  }
  return mapa;
})();
