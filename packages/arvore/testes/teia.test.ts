import { describe, expect, test } from 'vitest';
import {
  armaDaRegiao, buscarNaTeia, caminhoNaTeia, COMECO_DA_TEIA, LIGACOES_DA_TEIA, PONTO_DA_TEIA, PONTOS_DA_TEIA, REGIOES_ABERTAS, REGIOES_DA_TEIA, resumoDaTeia, semOPonto, TEIA, textoDoPontoDaTeia, VIZINHOS_NA_TEIA,
} from '../src/index.ts';

const SEM = new Set<string>();
const especiais = PONTOS_DA_TEIA.filter(({ tipo }) => tipo !== 'broto');
const lugarDe = (id: string) => PONTO_DA_TEIA.get(id) ?? { x: 0, y: 0 };

describe('o tamanho', () => {
  test('mais de mil pontos, e nenhum repetido', () => {
    expect(PONTOS_DA_TEIA.length).toBeGreaterThan(1000);
    expect(PONTO_DA_TEIA.size).toBe(PONTOS_DA_TEIA.length);
  });
  test('cada região tem catorze Frutos e três Juramentos', () => {
    for (const regiao of REGIOES_DA_TEIA) {
      expect(TEIA[regiao].rodas, regiao).toHaveLength(14);
      expect(especiais.filter((p) => p.regiao === regiao && p.tipo === 'juramento'), regiao).toHaveLength(3);
      expect(especiais.filter((p) => p.regiao === regiao), regiao).toHaveLength(17);
    }
  });
  test('nenhum Fruto tem o nome ou o efeito de outro', () => {
    expect(new Set(especiais.map(({ nome }) => nome)).size).toBe(especiais.length);
    expect(new Set(especiais.map(textoDoPontoDaTeia)).size).toBe(especiais.length);
  });
});

describe('o desenho', () => {
  test('dá para chegar a todos a partir do centro', () => {
    const vistos = new Set([COMECO_DA_TEIA]);
    for (const id of vistos) for (const v of VIZINHOS_NA_TEIA.get(id) ?? []) vistos.add(v);
    expect(vistos.size).toBe(PONTOS_DA_TEIA.length + 1);
  });
  test('ninguém fica em cima de ninguém', () => {
    const tamanho = { broto: 0.36, fruto: 0.66, final: 0.8, juramento: 0.9 };
    const juntos: string[] = [];
    PONTOS_DA_TEIA.forEach((a, i) => {
      for (const b of PONTOS_DA_TEIA.slice(i + 1)) if (Math.hypot(a.x - b.x, a.y - b.y) < tamanho[a.tipo] + tamanho[b.tipo] + 0.08) juntos.push(`${a.id} ${b.id}`);
    });
    expect(juntos).toEqual([]);
  });
  test('as ligações são curtas e não passam por cima de outro ponto', () => {
    const ruins: string[] = [];
    for (const [a, b] of LIGACOES_DA_TEIA) {
      const [p, q] = [lugarDe(a), lugarDe(b)];
      const n = Math.hypot(q.x - p.x, q.y - p.y);
      if (n > 3.2) ruins.push(`longa ${n.toFixed(1)} ${a} ${b}`);
      for (const c of PONTOS_DA_TEIA) {
        if (c.id === a || c.id === b) continue;
        const t = Math.max(0, Math.min(1, ((c.x - p.x) * (q.x - p.x) + (c.y - p.y) * (q.y - p.y)) / n ** 2));
        if (Math.hypot(p.x + (q.x - p.x) * t - c.x, p.y + (q.y - p.y) * t - c.y) < 0.36) ruins.push(`${a} ${b} sobre ${c.id}`);
      }
    }
    expect(ruins).toEqual([]);
  });
});

describe('escolher', () => {
  test('o caminho é ligado, começa no que já é seu e termina no ponto', () => {
    const caminho = caminhoNaTeia(SEM, 'veu.j1.j');
    expect(VIZINHOS_NA_TEIA.get(COMECO_DA_TEIA)).toContain(caminho[0]);
    caminho.slice(1).forEach((id, i) => expect(VIZINHOS_NA_TEIA.get(id)).toContain(caminho[i]));
    expect(caminho.at(-1)).toBe('veu.j1.j');
    const meus = new Set(caminho.slice(0, 5));
    expect(caminhoNaTeia(meus, 'veu.j1.j')).toEqual(caminho.slice(5));
    expect(caminhoNaTeia(meus, caminho[2]!)).toEqual([]);
  });
  test('empatando, o caminho não gasta pontos em uma arma', () => {
    for (const id of ['brasa.r7.f', 'mare.r12.f', 'raiz.r11.f']) for (const c of caminhoNaTeia(SEM, id)) expect(armaDaRegiao(PONTO_DA_TEIA.get(c)!.regiao), `${id}: ${c}`).toBeUndefined();
  });
  test('devolver um ponto do meio devolve o que ficou solto', () => {
    const caminho = caminhoNaTeia(SEM, 'brasa.r3.f');
    expect(semOPonto(new Set(caminho), caminho[3]!)).toEqual(new Set(caminho.slice(0, 3)));
  });
  test('o primeiro Fruto de cada região custa menos de dez pontos, e dá para ir de uma a outra pela borda', () => {
    for (const regiao of REGIOES_ABERTAS) expect(caminhoNaTeia(SEM, `${regiao}.r0.f`).length, regiao).toBeLessThan(10);
    const noVeu = new Set(caminhoNaTeia(SEM, 'veu.r9.f'));
    expect(caminhoNaTeia(noVeu, 'alvor.r9.f').length).toBeLessThan(caminhoNaTeia(SEM, 'alvor.r9.f').length);
  });
});

describe('ler', () => {
  test('os textos saem das peças', () => {
    const texto = (nome: string) => textoDoPontoDaTeia(especiais.find((p) => p.nome === nome)!);
    expect(texto('Febre')).toBe('20% mais dano em quem está Queimando.');
    expect(texto('Sete ondas')).toBe('A cada 7 usos da principal, a recarga do poder grande diminui 5 segundos.');
    expect(texto('Espinheiro')).toBe('Ao levar dano, os inimigos a até 2 metros ficam Presos, uma vez a cada 6 segundos.');
  });
  test('a busca acha pelo nome, pelo efeito e sem acento', () => {
    expect(buscarNaTeia('')).toEqual(new Set());
    expect(buscarNaTeia('sete ondas')).toEqual(new Set(['mare.r13.f']));
    expect(buscarNaTeia('CRITICO botas').size).toBeGreaterThan(0);
  });
  test('o resumo soma os números iguais', () => {
    const { numeros, especiais: meus } = resumoDaTeia(['mare.r0.0', 'mare.r0.2', 'mare.r0.f']);
    expect(numeros).toEqual(['21% mais Sopro máximo']);
    expect(meus.map(({ nome }) => nome)).toEqual(['Maré cheia']);
  });
});
