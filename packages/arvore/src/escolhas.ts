import { LIMITES, type Build, type Efeitos, type Gatilho, type Regra, type Soma, type SomaDaHora, type TipoDeArma } from '@segundo-sopro/sim';
import { armaDaRegiao } from './teia/conteudo.ts';
import { COMECO_DA_TEIA, pontoAberto, PONTO_DA_TEIA, PONTOS_DA_TEIA, VIZINHOS_NA_TEIA } from './teia/teia.ts';

// O que dá para pegar e devolver. Contas puras: o servidor confere com elas e a tela desenha com elas. Os
// pontos de alguém são uma lista de ids. O começo não aparece nela: é de todos.

/** Os Juramentos que se anulam, pela regra que cada um traz. */
const NAO_COMBINAM: readonly (readonly [Regra, Regra])[] = [['corpoEmBrasa', 'ultimaSeiva']];
const daRegra = (regra: Regra) => PONTOS_DA_TEIA.find(({ efeitos }) => efeitos.some((e) => 'regra' in e && e.regra === regra))!;

/** Os que se alcança a partir do começo, passando só pelos escolhidos. */
function alcancados(meus: ReadonlySet<string>): Set<string> {
  const vistos = new Set([COMECO_DA_TEIA]);
  for (const atual of vistos) for (const vizinho of VIZINHOS_NA_TEIA.get(atual) ?? []) if (meus.has(vizinho)) vistos.add(vizinho);
  return vistos;
}

/** Por que uma escolha não vale, ou nada se ela vale. */
export function problemaDe(pontos: readonly string[], saldo: number): string | undefined {
  const meus = new Set(pontos);
  if (meus.size !== pontos.length) return 'O mesmo ponto apareceu duas vezes.';
  if (pontos.some((id) => !PONTO_DA_TEIA.has(id))) return 'Esse ponto não existe.';
  if (pontos.some((id) => !pontoAberto(id))) return 'As regiões das armas ainda estão fechadas.';
  const faltam = pontos.length - saldo;
  if (faltam > 0) return faltam === 1 ? 'Falta 1 ponto.' : `Faltam ${faltam} pontos.`;
  const ligados = alcancados(meus);
  if (pontos.some((id) => !ligados.has(id))) return 'Um ponto ficou solto, sem ligação com o começo.';
  if (pontos.filter((id) => PONTO_DA_TEIA.get(id)!.tipo === 'juramento').length > LIMITES.juramentos) return `No máximo ${LIMITES.juramentos} Juramentos ao mesmo tempo.`;
  for (const par of NAO_COMBINAM) {
    const [a, b] = par.map(daRegra);
    if (meus.has(a!.id) && meus.has(b!.id)) return `${a!.nome} e ${b!.nome} não combinam.`;
  }
  return undefined;
}

/** Quantos pontos uma escolha nova tira da antiga: é o que se cobra ao refazer. */
export function devolvidos(antes: readonly string[], depois: readonly string[]): number {
  const ficam = new Set(depois);
  return antes.filter((id) => !ficam.has(id)).length;
}

/** Pontos guardados em outra versão: o que sumiu, fechou ou ficou solto volta para gastar. */
export function atualizarPontos(guardados: readonly string[]): string[] {
  const meus = new Set(guardados.filter((id) => PONTO_DA_TEIA.has(id) && pontoAberto(id)));
  const ligados = alcancados(meus);
  return [...meus].filter((id) => ligados.has(id));
}

// --- Para as regras da luta ------------------------------------------------------------------------

function efeitosDe(ids: readonly string[]): Efeitos {
  const somas: Partial<Record<Soma, number>> = {};
  const regras: Regra[] = [];
  const daHora: SomaDaHora[] = [];
  const gatilhos: Gatilho[] = [];
  for (const id of ids) {
    PONTO_DA_TEIA.get(id)!.efeitos.forEach((efeito, n) => {
      if ('regra' in efeito) regras.push(efeito.regra);
      else if ('ao' in efeito) gatilhos.push({ id: `${id}/${n}`, ...efeito });
      else if ('nova' in efeito) return;
      else if (efeito.quando) daHora.push({ soma: efeito.soma, valor: efeito.valor, quando: efeito.quando });
      else somas[efeito.soma] = (somas[efeito.soma] ?? 0) + efeito.valor;
    });
  }
  return { somas, regras, daHora, gatilhos };
}

/** As correntes valem com qualquer arma; a região de uma arma, só com ela na mão. */
export function buildDe(pontos: readonly string[], entalhes: Build['entalhes'] = {}): Build {
  const de = (arma: TipoDeArma | undefined) => efeitosDe(pontos.filter((id) => armaDaRegiao(PONTO_DA_TEIA.get(id)!.regiao) === arma));
  return { tronco: de(undefined), galhos: { espada: de('espada'), arco: de('arco'), cajado: de('cajado') }, entalhes };
}
