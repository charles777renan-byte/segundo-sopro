import { atributosBase, type TipoDeArma, type Vestido } from '@segundo-sopro/sim';
import { armaduraDe, BASES, ehLinha, GRAUS, type FamiliaDeArma, type IdDeAtributo } from './catalogo.ts';
import type { Item, Pecas } from './item.ts';

// O único lugar que transforma peças em números. Regras, servidor e tela só usam a resposta.

const ARMAS: Record<FamiliaDeArma, TipoDeArma> = { espadaLonga: 'espada', arco: 'arco', cajadoDeBrasa: 'cajado' };
/** Quanto da vida cada parte da armadura responde. Juntas, somam 1. */
const PARTE_DA_VIDA = { peito: 0.5, elmo: 0.25, botas: 0.25 } as const;
const VALOR_DE_GASTA = 0.5;
const MENOR_RECARGA = 0.6;
const MAIOR_RESISTENCIA = 0.5;

/** Quanto a peça vale, comparada a uma comum do Grau I: Grau e qualidade. Gasta, vale metade. */
export function fatorDoItem({ base, qualidade, durabilidade }: Item): number {
  return GRAUS[BASES[base]!.grau].forca * (1 + qualidade) * (durabilidade > 0 ? 1 : VALOR_DE_GASTA);
}

/** A parte do dano que a peça segura, em porcento: cresce com o Grau e a qualidade, como a vida. */
export const defesaDoItem = (item: Item): number => (armaduraDe(BASES[item.base]!)?.defesa ?? 0) * fatorDoItem(item);

/** O que quatro peças, e até três acessórios, fazem de quem as veste. */
export function forcaDoConjunto(pecas: Pecas): Vestido {
  const { arma, peito, elmo, botas } = pecas;
  if (!arma || !peito || !elmo || !botas) throw new Error('Falta arma, peito, elmo ou botas');
  const somas: Partial<Record<IdDeAtributo, number>> = {};
  for (const { durabilidade, atributos } of Object.values(pecas)) {
    if (durabilidade > 0) for (const { id, valor } of atributos) somas[id] = (somas[id] ?? 0) + valor;
  }
  const soma = (id: IdDeAtributo) => somas[id] ?? 0;
  const mais = (id: IdDeAtributo) => 1 + soma(id) / 100;
  const base = atributosBase();
  const vida = fatorDoItem(peito) * PARTE_DA_VIDA.peito + fatorDoItem(elmo) * PARTE_DA_VIDA.elmo + fatorDoItem(botas) * PARTE_DA_VIDA.botas;
  return {
    equipamento: { arma: ARMAS[BASES[arma.base]!.familia as FamiliaDeArma], peito: linha(peito), elmo: linha(elmo), botas: linha(botas) },
    atributos: {
      dano: fatorDoItem(arma) * mais('danoDaArma'),
      danoDeBrasa: mais('danoDeCorrente'),
      area: mais('area'),
      recarga: Math.max(MENOR_RECARGA, 1 - soma('reducaoDeRecarga') / 100),
      duracao: mais('duracaoDeEstados'),
      curaRecebida: mais('curaRecebida'),
      velocidade: mais('velocidadeForaDeCombate'),
      chanceDeCritico: base.chanceDeCritico + soma('chanceDeCritico') / 100,
      danoCritico: base.danoCritico + soma('danoCritico') / 100,
      resistencia: Math.min(MAIOR_RESISTENCIA, (soma('resistencia') + defesaDoItem(peito) + defesaDoItem(elmo) + defesaDoItem(botas)) / 100),
      vidaMaxima: Math.round(base.vidaMaxima * vida * mais('vidaMaxima')),
      soproMaximo: Math.round(base.soproMaximo * mais('soproMaximo')),
      soproPorMorte: soma('soproPorMorte'),
    },
  };
}

function linha({ base }: Item) {
  const { familia } = BASES[base]!;
  if (!ehLinha(familia)) throw new Error(`"${base}" não é armadura`);
  return familia;
}
