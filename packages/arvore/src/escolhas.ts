import { LIMITES, type Build, type Efeitos, type Regra, type Soma, type TipoDeArma } from '@segundo-sopro/sim';
import { ARMAS_COM_GALHO, COMECOS, PONTO, PONTOS, VIZINHOS, type Ponto } from './pontos.ts';

// O que dá para pegar e devolver. Contas puras: o servidor confere com elas e a tela desenha com elas.

export type Parte = Ponto['parte'];
/** Os pontos de alguém, por parte. Os começos não aparecem: são de todos. */
export type Escolhas = Readonly<Record<Parte, readonly string[]>>;
/** Quantos pontos dá para gastar em cada parte. */
export type Saldo = Readonly<Record<Parte, number>>;

export const semEscolhas = (): Escolhas => ({ tronco: [], espada: [], arco: [], cajado: [] });
export const PARTES: readonly Parte[] = ['tronco', ...ARMAS_COM_GALHO];

/** Juramentos que se anulam. */
const NAO_COMBINAM: readonly (readonly [string, string])[] = [['tronco.brasa.j2', 'tronco.raiz.j2']];

/** Os que se alcança a partir do começo, passando só pelos escolhidos. */
function alcancados(parte: Parte, meus: ReadonlySet<string>): Set<string> {
  const vistos = new Set([COMECOS[parte]]);
  const fila = [COMECOS[parte]];
  for (const atual of fila) {
    for (const vizinho of VIZINHOS.get(atual) ?? []) {
      if (!meus.has(vizinho) || vistos.has(vizinho)) continue;
      vistos.add(vizinho);
      fila.push(vizinho);
    }
  }
  return vistos;
}

/** Por que uma escolha não vale, ou nada se ela vale. */
export function problemaDe(escolhas: Escolhas, saldo: Saldo): string | undefined {
  for (const parte of PARTES) {
    const lista = escolhas[parte];
    const meus = new Set(lista);
    if (meus.size !== lista.length) return 'O mesmo ponto apareceu duas vezes.';
    if (lista.some((id) => PONTO.get(id)?.parte !== parte)) return 'Esse ponto não existe.';
    if (lista.length > saldo[parte]) return `Faltam ${lista.length - saldo[parte]} pontos.`;
    const ligados = alcancados(parte, meus);
    if (lista.some((id) => !ligados.has(id))) return 'Um ponto ficou solto, sem ligação com o começo.';
  }
  const { tronco } = escolhas;
  if (tronco.filter((id) => PONTO.get(id)!.tipo === 'juramento').length > LIMITES.juramentos) {
    return `No máximo ${LIMITES.juramentos} Juramentos ao mesmo tempo.`;
  }
  for (const [a, b] of NAO_COMBINAM) {
    if (tronco.includes(a) && tronco.includes(b)) return `${PONTO.get(a)!.nome} e ${PONTO.get(b)!.nome} não combinam.`;
  }
  return undefined;
}

/** O caminho mais curto até um ponto, na ordem de pegar. Vazio se ele já é seu. */
export function caminhoAte(escolhas: Escolhas, id: string): string[] {
  const ponto = PONTO.get(id);
  if (!ponto || escolhas[ponto.parte].includes(id)) return [];
  const meus = new Set([COMECOS[ponto.parte], ...escolhas[ponto.parte]]);
  const deOnde = new Map<string, string>();
  const fila = [id];
  for (const atual of fila) {
    for (const vizinho of VIZINHOS.get(atual) ?? []) {
      if (meus.has(vizinho)) {
        const caminho = [atual];
        for (let passo = deOnde.get(atual); passo; passo = deOnde.get(passo)) caminho.push(passo);
        return caminho;
      }
      if (vizinho === id || deOnde.has(vizinho)) continue;
      deOnde.set(vizinho, atual);
      fila.push(vizinho);
    }
  }
  return [];
}

export const pegar = (escolhas: Escolhas, ids: readonly string[]): Escolhas =>
  ids.reduce<Escolhas>((ate, id) => {
    const { parte } = PONTO.get(id)!;
    return { ...ate, [parte]: [...ate[parte], id] };
  }, escolhas);

/** Devolve um ponto. Responde nada se outros ficariam soltos. */
export function devolver(escolhas: Escolhas, id: string): Escolhas | undefined {
  const parte = PONTO.get(id)?.parte;
  if (!parte || !escolhas[parte].includes(id)) return undefined;
  const lista = escolhas[parte].filter((outro) => outro !== id);
  const ligados = alcancados(parte, new Set(lista));
  return lista.every((outro) => ligados.has(outro)) ? { ...escolhas, [parte]: lista } : undefined;
}

/** Quantos pontos uma escolha nova tira da antiga: é o que se cobra ao refazer. */
export function devolvidos(antes: Escolhas, depois: Escolhas): number {
  return PARTES.reduce((soma, parte) => soma + antes[parte].filter((id) => !depois[parte].includes(id)).length, 0);
}

/** Uma árvore guardada em outra versão: o que sumiu ou ficou solto volta para gastar. */
export function atualizarEscolhas(guardadas: Partial<Record<string, readonly string[]>>): Escolhas {
  const novas = Object.fromEntries(
    PARTES.map((parte) => {
      const meus = new Set((guardadas[parte] ?? []).filter((id) => PONTO.get(id)?.parte === parte));
      const ligados = alcancados(parte, meus);
      return [parte, [...meus].filter((id) => ligados.has(id))];
    }),
  );
  return novas as Record<Parte, string[]>;
}

// --- Para as regras da luta ------------------------------------------------------------------------

function efeitosDe(ids: readonly string[]): Efeitos {
  const somas: Partial<Record<Soma, number>> = {};
  const regras: Regra[] = [];
  for (const id of ids) {
    for (const efeito of PONTO.get(id)!.efeitos) {
      if ('regra' in efeito) regras.push(efeito.regra);
      else somas[efeito.soma] = (somas[efeito.soma] ?? 0) + efeito.valor;
    }
  }
  return { somas, regras };
}

export function buildDe(escolhas: Escolhas, entalhes: Build['entalhes'] = {}): Build {
  const galhos = Object.fromEntries(ARMAS_COM_GALHO.map((arma) => [arma, efeitosDe(escolhas[arma])])) as Record<TipoDeArma, Efeitos>;
  return { tronco: efeitosDe(escolhas.tronco), galhos, entalhes };
}

// --- O código para mandar a um amigo ----------------------------------------------------------------

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const PREFIXO = 'S1';

/** Um bit por ponto, na ordem da lista: sempre o mesmo tamanho. */
export function codigoDe(escolhas: Escolhas): string {
  const meus = new Set(PARTES.flatMap((parte) => escolhas[parte]));
  let codigo = PREFIXO;
  for (let i = 0; i < PONTOS.length; i += 6) {
    let valor = 0;
    for (let b = 0; b < 6; b++) if (meus.has(PONTOS[i + b]?.id ?? '')) valor |= 1 << b;
    codigo += LETRAS[valor];
  }
  return codigo;
}

export function lerCodigo(codigo: string): Escolhas | undefined {
  const limpo = codigo.trim();
  if (!limpo.startsWith(PREFIXO) || limpo.length !== PREFIXO.length + Math.ceil(PONTOS.length / 6)) return undefined;
  const lidas: Record<Parte, string[]> = { tronco: [], espada: [], arco: [], cajado: [] };
  for (const [i, letra] of [...limpo.slice(PREFIXO.length)].entries()) {
    const valor = LETRAS.indexOf(letra);
    if (valor < 0) return undefined;
    for (let b = 0; b < 6; b++) {
      if (!(valor & (1 << b))) continue;
      const ponto = PONTOS[i * 6 + b];
      if (!ponto) return undefined;
      lidas[ponto.parte].push(ponto.id);
    }
  }
  return atualizarEscolhas(lidas);
}
