import {
  BASES,
  forcaDasPecas,
  MATERIAIS,
  nivelDe,
  OFICINA,
  OFICIOS,
  pecasDaMao,
  type Conta,
  type Custo,
  type Item,
  type Lugar,
  type Pecas,
} from '@segundo-sopro/itens';
import { armaDaFamilia, armaDe, TIPOS_DE_ARMA, type Equipamento, type Mao, type Vestido } from '@segundo-sopro/sim';

// O que a bolsa e a oficina dizem. Só contas: nada daqui mexe na página.

export const NOMES_DOS_LUGARES: Record<Lugar, string> = {
  arma: 'Arma', peito: 'Peito', elmo: 'Elmo', botas: 'Botas', capa: 'Capa', amuleto: 'Amuleto', anel: 'Anel',
};
export const NOMES_DAS_FAMILIAS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(TIPOS_DE_ARMA.map((tipo) => [armaDe(tipo).familia, armaDe(tipo).nome])),
  guardiao: 'Guardião', cacador: 'Caçador', arcanista: 'Arcanista', [OFICINA]: 'Oficina', ...OFICIOS,
};

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
export const escreverNumero = (valor: number) => numero.format(valor);
export const porCento = (parte: number) => `${numero.format(parte * 100)}%`;

/** O nome do ícone da peça na folha de ícones. */
export function desenhoDaPeca(base: string): string {
  const { lugar, familia } = BASES[base]!;
  if (lugar === 'arma') return armaDaFamilia(familia)!;
  return lugar === 'peito' || lugar === 'elmo' || lugar === 'botas' ? `${lugar}-${familia}` : lugar;
}

/** Armadura de uma linha só dá nome a quem a veste. Misturada, é o jeito de cada um. */
export function nomeDaRoupa({ peito, elmo, botas }: Equipamento): string {
  return peito === elmo && elmo === botas ? NOMES_DAS_FAMILIAS[peito]! : 'Andarilho';
}
export const nomeDaArma = ({ arma }: Equipamento): string => armaDe(arma).nome;

export interface LinhaDaFicha {
  nome: string;
  valor: string;
}
interface Medida {
  nome: string;
  valor: (vestido: Vestido) => number;
  escrever: (valor: number) => string;
  /** Aparece mesmo quando a roupa não muda nada nela. */
  sempre?: boolean;
  menorEMelhor?: boolean;
}
const extra = (valor: number) => `+${porCento(valor)}`;
const MEDIDAS: readonly Medida[] = [
  { nome: 'Golpe básico', valor: ({ equipamento, atributos }) => armaDe(equipamento.arma).dano * atributos.dano, escrever: escreverNumero, sempre: true },
  { nome: 'Vida', valor: ({ atributos }) => atributos.vidaMaxima, escrever: escreverNumero, sempre: true },
  { nome: 'Sopro', valor: ({ atributos }) => atributos.soproMaximo, escrever: escreverNumero, sempre: true },
  { nome: 'Chance de crítico', valor: ({ atributos }) => atributos.chanceDeCritico, escrever: porCento, sempre: true },
  { nome: 'Dano crítico', valor: ({ atributos }) => atributos.danoCritico - 1, escrever: extra, sempre: true },
  { nome: 'Dano de Brasa', valor: ({ atributos }) => atributos.danoDeBrasa - 1, escrever: extra },
  { nome: 'Área das habilidades', valor: ({ atributos }) => atributos.area - 1, escrever: extra },
  { nome: 'Recarga', valor: ({ atributos }) => atributos.recarga, escrever: porCento, menorEMelhor: true },
  { nome: 'Resistência', valor: ({ atributos }) => atributos.resistencia, escrever: porCento },
  { nome: 'Cura recebida', valor: ({ atributos }) => atributos.curaRecebida - 1, escrever: extra },
  { nome: 'Sopro por inimigo morto', valor: ({ atributos }) => atributos.soproPorMorte, escrever: escreverNumero },
  { nome: 'Velocidade fora de combate', valor: ({ atributos }) => atributos.velocidade - 1, escrever: extra },
  { nome: 'Duração de estados', valor: ({ atributos }) => atributos.duracao - 1, escrever: extra },
];

/** Os números com a arma desta mão. Quem a chama garante que há uma arma nela. */
export function fichaDaMao(conta: Conta, mao: Mao): LinhaDaFicha[] {
  const vestido = forcaDasPecas(pecasDaMao(conta, mao));
  return MEDIDAS.filter(({ valor, sempre, menorEMelhor }) => sempre || valor(vestido) !== (menorEMelhor ? 1 : 0)).map(
    ({ nome, valor, escrever }) => ({ nome, valor: escrever(valor(vestido)) }),
  );
}

export interface Mudanca {
  nome: string;
  de: string;
  para: string;
  melhor: boolean;
}

/** O que muda se a peça entrar no lugar da atual. Vazio quer dizer que dá no mesmo, ou que não há o que comparar. */
export function comparar(conta: Conta, mao: Mao, item: Item): Mudanca[] {
  const agora = pecasDaMao(conta, mao);
  // A reserva está vazia: não há arma para pôr lado a lado
  if (!agora.arma) return [];
  const depois: Pecas = { ...agora, [BASES[item.base]!.lugar]: item };
  const [a, b] = [forcaDasPecas(agora), forcaDasPecas(depois)];
  return MEDIDAS.flatMap(({ nome, valor, escrever, menorEMelhor = false }) => {
    const [de, para] = [escrever(valor(a)), escrever(valor(b))];
    return de === para ? [] : [{ nome, de, para, melhor: valor(b) > valor(a) !== menorEMelhor }];
  });
}

export interface Falta {
  /** O que a Gorete vende, e por quanto sai. */
  daLoja: Record<string, number>;
  precoDaLoja: number;
  deMonstro: Record<string, number>;
  /** Quanta prata falta para tudo, já com a compra. */
  prata: number;
}

export function oQueFalta({ prata, pilhas }: Conta, custo: Custo): Falta {
  const falta: Falta = { daLoja: {}, precoDaLoja: 0, deMonstro: {}, prata: 0 };
  for (const [id, quantos] of Object.entries(custo.materiais)) {
    const faltam = quantos - (pilhas[id] ?? 0);
    if (faltam <= 0) continue;
    const { preco } = MATERIAIS[id]!;
    if (preco === undefined) falta.deMonstro[id] = faltam;
    else {
      falta.daLoja[id] = faltam;
      falta.precoDaLoja += faltam * preco;
    }
  }
  falta.prata = Math.max(0, custo.prata + falta.precoDaLoja - prata);
  return falta;
}

/** Que Maestrias subiram entre uma conta e a seguinte. O que se ganhou aparece na lista do saque. */
export function maestriasQueSubiram(antes: Conta, depois: Conta): string[] {
  return Object.entries(depois.maestrias).flatMap(([familia, pontos]) => {
    const nivel = nivelDe(pontos);
    return nivel > nivelDe(antes.maestrias[familia]) ? [`Maestria de ${NOMES_DAS_FAMILIAS[familia]}: ${nivel}`] : [];
  });
}
