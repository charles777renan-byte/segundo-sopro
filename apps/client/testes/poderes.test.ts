import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { PODERES, PODERES_EM_ORDEM } from '@segundo-sopro/sim';
import catalogo from '../../../docs/conteudo/poderes.json' with { type: 'json' };
import { CENAS } from '../src/poderes/roteiro.ts';

const { poderes } = catalogo;

describe('o catálogo de poderes', () => {
  test('nenhum nome, efeito ou desenho se repete', () => {
    for (const campo of ['nome', 'faz', 'tela'] as const) expect(new Set(poderes.map((p) => p[campo])).size).toBe(poderes.length);
  });

  test('todos têm tudo escrito', () => {
    for (const poder of poderes) for (const [campo, texto] of Object.entries(poder)) expect(texto.trim(), `${poder.nome}, ${campo}`).not.toBe('');
  });

  test('cada corrente tem o mesmo tanto', () => {
    const quantos = new Map<string, number>();
    for (const { corrente } of poderes) quantos.set(corrente, (quantos.get(corrente) ?? 0) + 1);
    expect([...quantos.values()]).toEqual(Array(6).fill(poderes.length / 6));
  });

  test('os que já se mexem estão no catálogo, com a mesma corrente, e têm cena', () => {
    for (const id of PODERES_EM_ORDEM) {
      expect(poderes.find((p) => p.nome === PODERES[id].nome)?.corrente).toBe(PODERES[id].corrente);
      expect(CENAS[id].dura).toBeGreaterThan(3);
    }
  });

  test('o documento diz o mesmo que o catálogo', () => {
    const documento = readFileSync(new URL('../../../docs/PODERES.md', import.meta.url), 'utf8');
    for (const p of poderes) {
      expect(documento).toContain(`**${p.nome}**`);
      expect(documento).toContain(`| ${p.faz} | ${p.tela} | ${p.armas} | ${p.onde} |`);
    }
  });
});
