import { medir } from './motor.ts';
import { PECAS, type Peca } from './pecas.ts';
import type { PecaDaReceita, Receita } from './receita.ts';

// Quanto duas receitas se parecem, de 0 a 1. Cor, palavra e som não contam: dois poderes que só diferem
// nisso são o mesmo carimbo, e é isso que o teste acusa.

/** Daqui para cima são gêmeas. */
export const GEMEAS = 0.72;
/** O traço próprio aceita menos: nem a mesma peça com quase os mesmos números. */
export const TRACO_IGUAL = 0.8;
/** O que não é desenho, e o que todo golpe tem. */
const NAO_CONTA = new Set(['som', 'palavra', 'tranco', 'corpos', 'mancha', 'sombra']);
/** Peças de todo mundo pesam menos do que as que fazem a cara do poder. */
const PESO: Readonly<Record<string, number>> = { pingos: 0.35, estouro: 0.5, quadrinho: 0.5, risco: 0.7 };
const pesoDe = (p: PecaDaReceita) => PESO[p.peca] ?? 1;

const numeros = (v: unknown, normal: unknown): readonly number[] => {
  const este = v ?? normal;
  return Array.isArray(este) ? [este[0] as number, este[1] as number] : typeof este === 'number' ? [este, este] : [0, 0];
};
/** 1 para iguais; 0,5 para o dobro. */
const perto = (a: number, b: number): number => (a === b ? 1 : a * b <= 0 ? 0 : Math.min(Math.abs(a), Math.abs(b)) / Math.max(Math.abs(a), Math.abs(b)));

export function pecasParecidas(a: PecaDaReceita, b: PecaDaReceita): number {
  if (a.peca !== b.peca) return 0;
  const { padrao } = PECAS[a.peca] as Peca;
  const [p, q] = [a, b] as unknown as Record<string, unknown>[];
  const notas: number[] = [];
  for (const campo in padrao) {
    const normal = padrao[campo];
    if (typeof normal !== 'number') notas.push((p![campo] ?? normal) === (q![campo] ?? normal) ? 1 : 0);
    else {
      const [u, v] = [numeros(p![campo], normal), numeros(q![campo], normal)];
      notas.push((perto(u[0]!, v[0]!) + perto(u[1]!, v[1]!)) / 2);
    }
  }
  // O ritmo também é desenho: quando começa, quanto dura e quantas vezes se repete
  notas.push(perto((a.quando ?? 0) + 0.1, (b.quando ?? 0) + 0.1), perto(a.dura ?? 0.35, b.dura ?? 0.35), perto(a.repete?.quantas ?? 1, b.repete?.quantas ?? 1));
  // Seguir o raio do golpe é outra coisa que ter um tamanho fixo
  if (a.vezes !== undefined || b.vezes !== undefined) notas.push(a.vezes === undefined || b.vezes === undefined ? 0 : (perto(medir(a.vezes, 0), medir(b.vezes, 0)) + perto(medir(a.vezes, 1), medir(b.vezes, 1))) / 2);
  for (const campo of ['cada', 'passo', 'vira'] as const) if (a.repete || b.repete) notas.push(perto(a.repete?.[campo] ?? 0, b.repete?.[campo] ?? 0));
  const media = notas.reduce((s, n) => s + n, 0) / notas.length;
  return 0.3 + 0.7 * media ** 2;
}

const visiveis = (r: Receita): PecaDaReceita[] => [...Object.values(r.momentos), ...Object.values(r.fases ?? {})].flat().filter((p) => !NAO_CONTA.has(p.peca));

/** Casa cada peça de uma com a mais parecida que sobrou na outra. */
export function semelhanca(a: Receita, b: Receita): number {
  const [destas, daquelas] = [visiveis(a), visiveis(b)];
  const pares = destas.flatMap((p, i) => daquelas.map((q, j) => ({ i, j, nota: pecasParecidas(p, q), peso: pesoDe(p) }))).filter((c) => c.nota > 0).sort((c, d) => d.nota * d.peso - c.nota * c.peso);
  const [usadas, casadas] = [new Set<number>(), new Set<number>()];
  let comum = 0;
  for (const { i, j, nota, peso } of pares) {
    if (usadas.has(i) || casadas.has(j)) continue;
    usadas.add(i);
    casadas.add(j);
    comum += nota * peso;
  }
  const total = (lista: PecaDaReceita[]) => lista.reduce((s, p) => s + pesoDe(p), 0);
  return comum / Math.max(0.01, total(destas), total(daquelas));
}

/** Quem mais faz o traço que este diz ser só dele. */
export function tracoRepetido(r: Receita, outras: readonly Receita[]): string[] {
  const dele = visiveis(r).filter((p) => p.peca === r.traco.peca);
  return outras.filter((o) => o !== r && dele.every((p) => visiveis(o).some((q) => pecasParecidas(p, q) >= TRACO_IGUAL))).map((o) => o.nome);
}

/** Todos os problemas de uma lista de receitas, em frases. Vazia: cada uma é uma. */
export function acusarRepetidas(todas: readonly Receita[]): string[] {
  const erros: string[] = [];
  todas.forEach((a, i) => {
    for (const b of todas.slice(i + 1)) {
      const nota = semelhanca(a, b);
      if (nota >= GEMEAS) erros.push(`${a.nome} e ${b.nome} são quase iguais (${Math.round(nota * 100)}%)`);
      if (a.palavra && a.palavra === b.palavra) erros.push(`${a.nome} e ${b.nome} falam a mesma palavra`);
    }
    const iguais = tracoRepetido(a, todas);
    if (iguais.length) erros.push(`O traço de ${a.nome} (${a.traco.peca}) também está em ${iguais.join(', ')}`);
  });
  return erros;
}
