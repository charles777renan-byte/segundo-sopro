import type { TipoDeArma } from '@segundo-sopro/sim';
import { BARBAS, CABELOS, CAUDAS, daLista, ORELHAS } from './opcoes.ts';
import type { Visual } from './visual.ts';

/** Uma camada que o personagem usa. Sem lista de partes, valem todas. */
export interface Uso {
  nome: string;
  partes?: readonly string[];
}

export interface Montagem {
  arma: TipoDeArma;
  /** De dentro para fora: na mesma profundidade, quem vem depois aparece. */
  camadas: Uso[];
}

/** O que o guia conta de cada camada. */
export type CamadasDoGuia = Readonly<Record<string, { arma?: string; partes: readonly string[] }>>;

/** Quanto do cabelo cada elmo deixa de fora. Os que não estão aqui mostram tudo. */
const CABELO_COM_ELMO: Readonly<Record<string, readonly string[]>> = {
  guardiaoElmo2: ['raiz', 'atras'],
  cacadorElmo1: ['raiz', 'atras'],
  cacadorElmo2: ['raiz'],
  arcanistaElmo1: ['raiz'],
  arcanistaElmo2: ['raiz', 'atras'],
};

/** Chapéu e elmo cobrem as orelhas dos Kharu. Capuz tem furos para elas, menos para as redondas, que são curtas. */
function mostraOrelhas(elmo: string | undefined, orelhas: string): boolean {
  const cabelo = elmo && CABELO_COM_ELMO[elmo];
  if (!cabelo) return true;
  return !cabelo.includes('atras') && orelhas !== 'onca';
}

/** Quais imagens montam este personagem. Uma peça sem desenho não impede o resto de aparecer. */
export function camadasDe({ aparencia, pecas, mostrarElmo }: Visual, guia: CamadasDoGuia): Montagem {
  const existe = (nome: string | undefined): nome is string => nome !== undefined && guia[nome] !== undefined;
  const arma = (existe(pecas.arma) ? (guia[pecas.arma]!.arma as TipoDeArma) : undefined) ?? 'espada';
  const kharu = aparencia.raca === 'kharu';
  const capa = existe(pecas.capa) ? pecas.capa : undefined;
  const elmo = mostrarElmo && existe(pecas.elmo) ? pecas.elmo : undefined;
  const peito = existe(pecas.peito) ? pecas.peito : 'camisa';
  const aljava = `${peito}-aljava${capa ? 'ComCapa' : ''}`;
  const orelhas = daLista(ORELHAS, aparencia.orelhas);
  const barba = daLista(BARBAS, aparencia.barba);

  const camadas: (Uso | undefined)[] = [
    { nome: 'corpo' },
    kharu ? undefined : { nome: 'orelhasHumanas' },
    { nome: existe(pecas.botas) ? pecas.botas : 'descalco' },
    { nome: aparencia.corpo === 1 ? `${peito}-largo` : peito },
    existe(aljava) ? { nome: aljava } : undefined,
    { nome: `cabelo-${daLista(CABELOS, aparencia.cabelo)}`, partes: elmo ? CABELO_COM_ELMO[elmo] : undefined },
    kharu && mostraOrelhas(elmo, orelhas) ? { nome: `kharu-orelhas-${orelhas}` } : undefined,
    kharu ? { nome: `kharu-cauda-${daLista(CAUDAS, aparencia.cauda)}` } : undefined,
    { nome: capa ? 'cachecolSobreACapa' : 'cachecol' },
    barba ? { nome: `barba-${barba}` } : undefined,
    capa ? { nome: capa } : undefined,
    elmo ? { nome: elmo } : undefined,
    existe(pecas.arma) ? { nome: pecas.arma } : undefined,
  ];
  return { arma, camadas: camadas.filter((c) => c !== undefined) };
}

/** O mesmo personagem dá sempre a mesma chave, e o que não aparece no boneco não muda a chave. */
export function chaveDaForma({ arma, camadas }: Montagem): string {
  return `${arma}|${camadas.map(({ nome, partes }) => (partes ? `${nome}:${partes.join('+')}` : nome)).join('|')}`;
}

export function chaveDe(visual: Visual, guia: CamadasDoGuia): string {
  const { pele, corDoCabelo, pelagem, raca } = visual.aparencia;
  return `${chaveDaForma(camadasDe(visual, guia))}|${pele}|${corDoCabelo}|${raca === 'kharu' ? pelagem : 0}`;
}
