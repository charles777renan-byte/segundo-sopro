import {
  armaDaFamilia, CONSUMIVEIS, HABILIDADES, HABILIDADES_VEM_DA_PECA, type Botao, type IdDeConsumivel, type IdDeHabilidade, type Linha, type TipoDeArma,
} from '@segundo-sopro/sim';
import habilidades from './catalogo/habilidades.json' with { type: 'json' };
import materiais from './catalogo/materiais.json' with { type: 'json' };
import pecas from './catalogo/pecas.json' with { type: 'json' };

export const LUGARES = ['arma', 'peito', 'elmo', 'botas', 'capa', 'amuleto', 'anel'] as const;
export type Lugar = (typeof LUGARES)[number];
/** Destes vêm os botões: sempre há uma peça em cada um. */
export const LUGARES_FIXOS = ['arma', 'peito', 'elmo', 'botas'] as const satisfies readonly Lugar[];

export type NumeroDoGrau = 1 | 2;
export type IdDeRaridade = 'comum' | 'incomum' | 'rara';
export type IdDeAtributo =
  | 'danoDaArma' | 'danoDeCorrente' | 'chanceDeCritico' | 'danoCritico' | 'area' | 'reducaoDeRecarga' | 'soproMaximo'
  | 'soproPorMorte' | 'vidaMaxima' | 'resistencia' | 'curaRecebida' | 'velocidadeForaDeCombate' | 'duracaoDeEstados';

export interface Grau {
  n: NumeroDoGrau;
  romano: string;
  /** Quanto a peça vale, comparada à do Grau I. */
  forca: number;
  /** Parte da faixa de cada atributo que este Grau alcança. */
  faixa: number;
}
export interface Raridade {
  id: IdDeRaridade;
  nome: string;
  atributos: number;
  cor: string;
}
export interface FichaDeAtributo {
  id: IdDeAtributo;
  nome: string;
  minimo: number;
  maximo: number;
  unidade: '%' | 'pontos';
  onde: Lugar[];
  /** Em armas, só aparece nestas famílias: nas outras não faria nada. */
  soDaArma?: string[];
  titulo: string;
}
export interface Base {
  id: string;
  nome: string;
  lugar: Lugar;
  familia: string;
  grau: NumeroDoGrau;
  material: string;
}
/** Relíquia com nome próprio e lembrança de quem a usou. */
export interface Famosa {
  nome: string;
  base: string;
  atributos: IdDeAtributo[];
  lembranca: string;
}
export interface Material {
  id: string;
  nome: string;
  /** De peça: é do que ela é feita. De monstro: só cai deles. */
  tipo: 'dePeca' | 'deMonstro';
  grau: NumeroDoGrau;
  /** De onde vem, para a tela dizer a quem precisa. */
  vem: string;
  /** Na loja da Gorete. O que não tem preço ela não vende. */
  preco?: number;
}
export interface ConsumivelDaLoja {
  id: IdDeConsumivel;
  efeito: string;
  preco: number;
}
export interface HabilidadeDescrita {
  id: IdDeHabilidade;
  familia: string;
  botao: Botao;
  efeito: string;
}
/** O que uma peça de armadura faz o tempo todo. As regras ficam em `packages/sim/src/armadura.ts`; aqui, a defesa e o texto. */
export interface Armadura {
  /** Linha e lugar: `guardiao-peito`. */
  id: string;
  nome: string;
  /** Parte do dano que não chega, em porcento, com a peça comum do primeiro Grau. */
  defesa: number;
  efeito: string;
}
export interface Dados {
  graus: Grau[];
  raridades: Raridade[];
  atributos: FichaDeAtributo[];
  bases: Base[];
  famosas: Famosa[];
  materiais: Material[];
  consumiveis: ConsumivelDaLoja[];
  habilidades: HabilidadeDescrita[];
  armaduras: Armadura[];
}

type Forma = 'texto' | 'numero' | 'lista' | 'numero?' | 'lista?';
const FORMAS: { [L in keyof Dados]: Record<keyof Required<Dados[L][number]>, Forma> } = {
  graus: { n: 'numero', romano: 'texto', forca: 'numero', faixa: 'numero' },
  raridades: { id: 'texto', nome: 'texto', atributos: 'numero', cor: 'texto' },
  atributos: {
    id: 'texto', nome: 'texto', minimo: 'numero', maximo: 'numero', unidade: 'texto', onde: 'lista', soDaArma: 'lista?', titulo: 'texto',
  },
  bases: { id: 'texto', nome: 'texto', lugar: 'texto', familia: 'texto', grau: 'numero', material: 'texto' },
  famosas: { nome: 'texto', base: 'texto', atributos: 'lista', lembranca: 'texto' },
  materiais: { id: 'texto', nome: 'texto', tipo: 'texto', grau: 'numero', vem: 'texto', preco: 'numero?' },
  consumiveis: { id: 'texto', efeito: 'texto', preco: 'numero' },
  habilidades: { id: 'texto', familia: 'texto', botao: 'texto', efeito: 'texto' },
  armaduras: { id: 'texto', nome: 'texto', defesa: 'numero', efeito: 'texto' },
};
const CHAVE: { [L in keyof Dados]: string } = {
  graus: 'n', raridades: 'id', atributos: 'id', bases: 'id', famosas: 'nome', materiais: 'id', consumiveis: 'id', habilidades: 'id', armaduras: 'id',
};

function temForma(valor: unknown, forma: Forma): boolean {
  if (forma.endsWith('?') && valor === undefined) return true;
  if (forma.startsWith('numero')) return typeof valor === 'number' && Number.isFinite(valor) && valor >= 0;
  if (forma.startsWith('lista')) return Array.isArray(valor) && valor.every((v) => typeof v === 'string');
  return typeof valor === 'string' && valor !== '';
}

/** Lê o catálogo como quem não confia nele: um erro de digitação para o jogo na hora, com o lugar do erro. */
export function conferirCatalogo(dados: Dados): void {
  const recusar = (onde: string, porque: string): never => {
    throw new Error(`Catálogo de itens: ${onde}: ${porque}`);
  };
  for (const lista of Object.keys(FORMAS) as (keyof Dados)[]) {
    const vistos = new Set<unknown>();
    if (!Array.isArray(dados[lista])) recusar(lista, 'falta a lista');
    (dados[lista] as unknown as Record<string, unknown>[]).forEach((linha, i) => {
      for (const [campo, forma] of Object.entries(FORMAS[lista])) {
        if (!temForma(linha[campo], forma)) recusar(`${lista}[${i}]`, `"${campo}" devia ser ${forma} e é ${JSON.stringify(linha[campo])}`);
      }
      for (const campo in linha) if (!(campo in FORMAS[lista])) recusar(`${lista}[${i}]`, `campo desconhecido "${campo}"`);
      const chave = linha[CHAVE[lista]];
      if (vistos.has(chave)) recusar(lista, `"${chave}" repetido`);
      vistos.add(chave);
    });
  }
  const um = (onde: string, valor: unknown, lista: readonly unknown[]) => {
    if (!lista.includes(valor)) recusar(onde, `"${valor}" não existe`);
  };
  const graus = dados.graus.map(({ n }) => n);
  const doAtributo = dados.atributos.map(({ id }) => id);
  const familias = new Set(dados.bases.map(({ familia }) => familia));
  for (const { id, lugar, familia, grau, material } of dados.bases) {
    um(`base ${id}`, lugar, LUGARES);
    if (lugar === 'arma' && !armaDaFamilia(familia)) throw new Error(`base ${id}: nenhuma arma das regras é da família "${familia}"`);
    um(`base ${id}`, grau, graus);
    const dele = dados.materiais.find((m) => m.id === material);
    if (!dele) return recusar(`base ${id}`, `material "${material}" não existe`);
    if (dele.grau !== grau || dele.tipo !== 'dePeca') recusar(`base ${id}`, `"${material}" não é material de peça deste Grau`);
  }
  for (const { id, minimo, maximo, onde, soDaArma = [] } of dados.atributos) {
    if (minimo > maximo) recusar(`atributo ${id}`, 'mínimo maior que o máximo');
    for (const lugar of onde) um(`atributo ${id}`, lugar, LUGARES);
    for (const familia of soDaArma) um(`atributo ${id}`, familia, [...familias]);
  }
  for (const { nome, base, atributos } of dados.famosas) {
    um(`relíquia ${nome}`, base, dados.bases.map(({ id }) => id));
    for (const id of atributos) um(`relíquia ${nome}`, id, doAtributo);
  }
  for (const { id, familia } of dados.habilidades) um(`habilidade ${id}`, familia, [...familias]);
  mesmos('habilidades', dados.habilidades, Object.keys(HABILIDADES));
  mesmos('consumiveis', dados.consumiveis, Object.keys(CONSUMIVEIS));
  mesmos('armaduras', dados.armaduras, dados.bases.filter(({ familia }) => ehLinha(familia)).map(({ familia, lugar }) => `${familia}-${lugar}`));

  function mesmos(lista: string, linhas: readonly { id: string }[], doJogo: readonly string[]): void {
    for (const { id } of linhas) um(lista, id, doJogo);
    for (const id of doJogo) if (!linhas.some((linha) => linha.id === id)) recusar(lista, `falta "${id}"`);
  }
}

export const DADOS = { ...pecas, ...materiais, ...habilidades } as unknown as Dados;
conferirCatalogo(DADOS);

const porId = <T extends { id: string }>(lista: readonly T[]): Readonly<Record<string, T>> =>
  Object.fromEntries(lista.map((linha) => [linha.id, linha]));

export const GRAUS = Object.fromEntries(DADOS.graus.map((g) => [g.n, g])) as Record<NumeroDoGrau, Grau>;
export const RARIDADES = porId(DADOS.raridades) as Record<IdDeRaridade, Raridade>;
export const ATRIBUTOS: readonly FichaDeAtributo[] = DADOS.atributos;
export const BASES = porId(DADOS.bases);
export const FAMOSAS: readonly Famosa[] = DADOS.famosas;
export const MATERIAIS = porId(DADOS.materiais);
export const LOJA_DE_CONSUMIVEIS = porId(DADOS.consumiveis) as Record<IdDeConsumivel, ConsumivelDaLoja>;
const ARMADURAS = porId(DADOS.armaduras);
/** O efeito sempre ligado de uma peça, ou nada se ela não é de armadura. */
export const armaduraDe = ({ familia, lugar }: Base): Armadura | undefined => (HABILIDADES_VEM_DA_PECA ? undefined : ARMADURAS[`${familia}-${lugar}`]);
export const DESCRICOES = porId(DADOS.habilidades) as Record<IdDeHabilidade, HabilidadeDescrita>;

/** A roupa da arca: a pessoa escolhe uma ao acordar. Quem ainda não escolheu está com a primeira. */
export const PECAS_DO_COMECO: Readonly<Partial<Record<TipoDeArma, readonly string[]>>> = {
  espada: ['espadaLonga1', 'guardiaoPeito1', 'guardiaoElmo1', 'guardiaoBotas1'],
  arco: ['arco1', 'cacadorPeito1', 'cacadorElmo1', 'cacadorBotas1'],
  cajado: ['cajadoDeBrasa1', 'arcanistaPeito1', 'arcanistaElmo1', 'arcanistaBotas1'],
};

export function ehLinha(familia: string): familia is Linha {
  return familia === 'guardiao' || familia === 'cacador' || familia === 'arcanista';
}
