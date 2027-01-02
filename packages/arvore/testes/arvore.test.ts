import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { ENTALHES, HABILIDADES, LIMITES, REGRAS, SEM_BUILD, type IdDeHabilidade, type Regra } from '@segundo-sopro/sim';
import {
  armaDaRegiao, atualizarPontos, buildDe, caminhoNaTeia, CONTA_DE_TESTES, custoDeRefazer, DESCOBERTAS, devolvidos, DONA_DA_HABILIDADE, encaixesDe, FEITOS, FICHAS_DOS_ENTALHES, lerPedidoDaArvore, MAXIMO_DE_PONTOS,
  plantaVazia, buildDaConta, pontoAberto, PONTOS_DA_TEIA, PONTOS_POR_FEITO, PRATA_POR_PONTO, problemaDe, problemaDoEncaixe, REGIOES_ABERTAS, REGIOES_DA_TEIA, saldoDe, temFruto, type Historia,
} from '../src/index.ts';

const ate = (id: string, antes: readonly string[] = []) => [...antes, ...caminhoNaTeia(new Set(antes), id)];
const daRegra = (regra: Regra) => PONTOS_DA_TEIA.find(({ efeitos }) => efeitos.some((e) => 'regra' in e && e.regra === regra))!.id;
const FAISCA = ate(daRegra('faisca'));
const SEM_HISTORIA: Historia = { farois: [], fenda: 0, missoes: [], descobertas: [] };
const SEM_MAESTRIA = { espada: 0, arco: 0, cajado: 0 };

describe('o que dá para pegar', () => {
  test('um caminho inteiro vale; um ponto solto, repetido ou inventado, não', () => {
    expect(problemaDe(FAISCA, 100)).toBeUndefined();
    expect(problemaDe([daRegra('faisca')], 100)).toContain('solto');
    expect(problemaDe([...FAISCA, FAISCA[0]!], 100)).toContain('duas vezes');
    expect(problemaDe(['toString'], 100)).toContain('não existe');
    expect(problemaDe(FAISCA, FAISCA.length - 1)).toBe('Falta 1 ponto.');
    expect(problemaDe(FAISCA, 1)).toBe(`Faltam ${FAISCA.length - 1} pontos.`);
  });
  test('as seis correntes estão abertas, e dá para chegar a todos os pontos delas', () => {
    expect([...REGIOES_ABERTAS]).toEqual(REGIOES_DA_TEIA.filter((r) => !armaDaRegiao(r)).sort((a, b) => [...REGIOES_ABERTAS].indexOf(a) - [...REGIOES_ABERTAS].indexOf(b)));
    for (const { id } of PONTOS_DA_TEIA) expect(caminhoNaTeia(new Set(), id).length > 0, id).toBe(pontoAberto(id));
  });
  test('as regiões das armas esperam fechadas, e nenhum caminho passa por elas', () => {
    const daEspada = PONTOS_DA_TEIA.find(({ regiao }) => regiao === 'espada')!.id;
    expect(problemaDe([daEspada], 100)).toContain('fechadas');
    for (const { id } of PONTOS_DA_TEIA.filter(({ tipo }) => tipo === 'juramento')) for (const passo of caminhoNaTeia(new Set(), id)) expect(pontoAberto(passo)).toBe(true);
  });
  test('tudo o que está aberto já é regra da luta', () => {
    for (const { id, efeitos } of PONTOS_DA_TEIA.filter((p) => pontoAberto(p.id))) expect(efeitos.some((e) => 'nova' in e), id).toBe(false);
  });
  test('o limite de Juramentos, e os que não combinam', () => {
    const juras = PONTOS_DA_TEIA.filter((p) => p.tipo === 'juramento' && pontoAberto(p.id)).slice(0, LIMITES.juramentos + 1);
    let pontos: string[] = [];
    for (const { id } of juras.slice(0, LIMITES.juramentos)) pontos = ate(id, pontos);
    expect(problemaDe(pontos, 999)).toBeUndefined();
    expect(problemaDe(ate(juras.at(-1)!.id, pontos), 999)).toContain('Juramentos');
    expect(problemaDe(ate(daRegra('ultimaSeiva'), ate(daRegra('corpoEmBrasa'))), 999)).toContain('não combinam');
  });
  test('pontos de outra versão: o que sumiu leva o que ficou solto', () => {
    expect(atualizarPontos(FAISCA)).toEqual(FAISCA);
    expect(atualizarPontos(['tronco.brasa.b1', FAISCA[0]!, ...FAISCA.slice(2)])).toEqual([FAISCA[0]]);
    expect(atualizarPontos(['tronco.brasa.b1'])).toEqual([]);
  });
});

describe('refazer', () => {
  test('cobra o que foi devolvido, e pegar é grátis', () => {
    expect(devolvidos(FAISCA, FAISCA.slice(0, 2))).toBe(FAISCA.length - 2);
    expect(custoDeRefazer(FAISCA, [], false)).toBe(FAISCA.length * PRATA_POR_PONTO);
    expect([custoDeRefazer(FAISCA, [], true), custoDeRefazer([], FAISCA, false)]).toEqual([0, 0]);
  });
});

describe('os pontos', () => {
  test('feitos e Maestria somam, até o máximo', () => {
    expect(saldoDe(SEM_HISTORIA, SEM_MAESTRIA)).toBe(0);
    expect(saldoDe({ ...SEM_HISTORIA, farois: ['halmere'] }, { ...SEM_MAESTRIA, arco: 9 })).toBe(PONTOS_POR_FEITO + 2);
    expect(saldoDe(SEM_HISTORIA, { espada: 100, arco: 100, cajado: 100 })).toBeLessThanOrEqual(MAXIMO_DE_PONTOS);
    const tudo: Historia = { farois: ['halmere', 'trigais', 'moinhos', 'bosque'], fenda: 3, missoes: ['trigo', 'assinar', 'carrasco', 'ferramenta', 'receita', 'velas'], descobertas: ['porta', 'moinhoDeBento', 'fazenda'] };
    expect(saldoDe(tudo, SEM_MAESTRIA)).toBe(FEITOS.length * PONTOS_POR_FEITO);
    expect(saldoDe(tudo, { espada: 100, arco: 100, cajado: 100 })).toBe(MAXIMO_DE_PONTOS);
  });
  test('com todos os pontos dá para chegar a qualquer Juramento aberto', () => {
    for (const { id, tipo } of PONTOS_DA_TEIA) if (tipo === 'juramento' && pontoAberto(id)) expect(caminhoNaTeia(new Set(), id).length, id).toBeLessThanOrEqual(MAXIMO_DE_PONTOS / 2);
  });
  test('o primeiro Fruto chega cedo', () => {
    const perto = Math.min(...PONTOS_DA_TEIA.filter((p) => p.tipo === 'fruto' && pontoAberto(p.id)).map(({ id }) => caminhoNaTeia(new Set(), id).length));
    expect(perto).toBeLessThanOrEqual(3 * PONTOS_POR_FEITO);
    expect([temFruto(FAISCA), temFruto(FAISCA.slice(0, 2))]).toEqual([true, false]);
  });
  test('a conta de testes tem um nome que dá para pôr no endereço', () => expect(CONTA_DE_TESTES).toMatch(/^[a-z0-9-]{1,20}$/));
});

describe('a build que vai para a luta', () => {
  test('as somas juntam, e cada tipo de efeito vai para o seu lugar', () => {
    const todos = PONTOS_DA_TEIA.filter((p) => pontoAberto(p.id)).map(({ id }) => id);
    const { tronco, galhos } = buildDe(todos);
    expect([tronco.daHora!.length, tronco.gatilhos!.length, tronco.regras.length].every((n) => n > 15)).toBe(true);
    expect(new Set(tronco.gatilhos!.map(({ id }) => id)).size).toBe(tronco.gatilhos!.length);
    expect(tronco.gatilhos!.length).toBeLessThan(256);
    expect(galhos.espada).toMatchObject({ somas: {}, regras: [] });
  });
  test('sem pontos, nada muda; com eles, a conta monta a mesma build', () => {
    expect(buildDe([]).tronco).toMatchObject(SEM_BUILD.tronco);
    const plantas = [{ pontos: FAISCA, entalhes: {} }, plantaVazia(), plantaVazia()] as const;
    expect(buildDaConta({ planta: 0, plantas }).tronco.regras).toEqual(['faisca']);
    expect(buildDaConta({ planta: 1, plantas }).tronco.regras).toEqual([]);
  });
  test('os ids das regras têm todos o seu lugar na luta', () => {
    const luta = ['dano', 'estados', 'acoes', 'zonas', 'projeteis', 'consumiveis', 'ficha', 'jogador'].map((f) => readFileSync(new URL(`../../sim/src/${f}.ts`, import.meta.url), 'utf8')).join('\n');
    for (const regra of REGRAS) expect(luta, regra).toContain(`'${regra}'`);
  });
});

describe('os entalhes', () => {
  const TODOS = [...ENTALHES];
  test('são 18, e cada um serve em alguma habilidade', () => {
    expect(TODOS).toHaveLength(18);
    for (const entalhe of TODOS) {
      const onde = (Object.keys(HABILIDADES) as IdDeHabilidade[]).filter((id) => FICHAS_DOS_ENTALHES[entalhe].cabe(id, DONA_DA_HABILIDADE[id].botao));
      expect(onde.length, entalhe).toBeGreaterThan(0);
    }
  });
  test('os encaixes se abrem com a Maestria', () => {
    expect([1, 24, 25, 60].map((m) => encaixesDe('principal', m))).toEqual([1, 1, 2, 3]);
    expect([1, 40].map((m) => encaixesDe('botas', m))).toEqual([1, 2]);
  });
  test('recusa o que não cabe, não é seu, se repete ou não combina', () => {
    expect(problemaDoEncaixe('esfera', ['alargar'], TODOS, 1)).toBeUndefined();
    expect(problemaDoEncaixe('esfera', ['alargar', 'partir'], TODOS, 1)).toMatch(/1 encaixe/);
    expect(problemaDoEncaixe('esfera', ['alargar', 'alargar'], TODOS, 30)).toMatch(/duas vezes/);
    expect(problemaDoEncaixe('esfera', ['alargar', 'apertar'], TODOS, 30)).toMatch(/não ficam juntos/);
    expect(problemaDoEncaixe('esfera', ['alargar'], [], 30)).toMatch(/ainda não tem/);
    expect(problemaDoEncaixe('danca', ['guardar'], TODOS, 30)).toMatch(/não serve/);
    // O preço dele é Sopro, e o rolamento não custa nada
    expect(problemaDoEncaixe('rolamento', ['apressar'], TODOS, 30)).toMatch(/não serve/);
    // Os que não pedem tipo servem até em quem não tem nenhum
    expect(problemaDoEncaixe('recuperar', ['guardar'], TODOS, 1)).toBeUndefined();
    expect(problemaDoEncaixe('corteQueAvanca', ['reagir'], TODOS, 1)).toMatch(/não serve/);
  });
});

describe('os feitos', () => {
  test('os lugares, os Faróis e as missões existem no jogo', () => {
    const ler = (arquivo: string) => readFileSync(new URL(arquivo, import.meta.url), 'utf8');
    for (const { mapa, x, z } of DESCOBERTAS) {
      const { pontos } = JSON.parse(ler(`../../mapas/prontos/${mapa}.json`)) as { pontos: { x: number; z: number }[] };
      expect(pontos.some((p) => p.x === x && p.z === z), mapa).toBe(true);
    }
    const missoes = ler('../../historia/textos/missoes.json');
    for (const id of ['trigo', 'assinar', 'carrasco', 'ferramenta', 'receita', 'velas']) expect(missoes, id).toContain(`"id": "${id}"`);
  });
});

test('um pedido só passa com pontos que existem', () => {
  expect(lerPedidoDaArvore({ tipo: 'plantar', pontos: FAISCA, saldo: 99 })).toEqual({ tipo: 'plantar', pontos: FAISCA });
  for (const pontos of [undefined, 'x', [3], ['tronco.brasa.b1'], { length: 2 }]) expect(lerPedidoDaArvore({ tipo: 'plantar', pontos })).toBeUndefined();
});
