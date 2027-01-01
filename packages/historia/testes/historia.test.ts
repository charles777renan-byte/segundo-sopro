import { describe, expect, test } from 'vitest';
import {
  acontecer, chaveDoNome, contratosDoTurno, conversar, ehNomeDePersonagem, emAndamento, jornadaNova, lerPersonagem, MISSOES, MORADORES, OPCOES,
  podeUsar, respostaDe, separarFala, type Fato, type Jornada, type Passo,
} from '../src/index.ts';
import bosque from '../../mapas/prontos/bosque.json' with { type: 'json' };
import halmere from '../../mapas/prontos/halmere.json' with { type: 'json' };
import moinhos from '../../mapas/prontos/moinhos.json' with { type: 'json' };
import trigais from '../../mapas/prontos/trigais.json' with { type: 'json' };

const MAPAS = [halmere, trigais, moinhos, bosque];

/** O fato que cumpre um passo. */
function fatosDe(passo: Passo): Fato[] {
  switch (passo.tipo) {
    case 'andar': return [{ tipo: 'andou', metros: passo.quantos }];
    case 'falar': return [{ tipo: 'falou', com: passo.com, opcao: passo.opcoes?.[0]!.id }];
    case 'chegar': return [{ tipo: 'chegou', alvo: passo.alvo }];
    case 'limpar': return [{ tipo: 'limpou', alvo: passo.alvo }];
    case 'usar': return (passo.alvos ?? [passo.alvo!]).map((alvo) => ({ tipo: 'usou', alvo }));
    case 'fenda': return [{ tipo: 'venceuFenda', nivel: passo.nivel }];
    default: return Array.from({ length: passo.quantos }, () => ({ tipo: ({ restaurar: 'restaurou', vestir: 'vestiu', elite: 'elite' } as const)[passo.tipo] }));
  }
}
function fazer(jornada: Jornada, fatos: readonly Fato[]): Jornada {
  return fatos.reduce((j, fato) => acontecer(j, fato).jornada, jornada);
}
function ate(missao: string): Jornada {
  let jornada = jornadaNova();
  for (const { id, tipo, passos } of MISSOES) {
    if (id === missao) return jornada;
    if (tipo === 'ato1') for (const passo of passos) jornada = fazer(jornada, fatosDe(passo));
  }
  return jornada;
}

describe('os textos', () => {
  test('toda missão aponta para gente, lugares e missões que existem', () => {
    const moradores = new Set(MORADORES.map(({ id }) => id));
    const missoes = new Set(MISSOES.map(({ id }) => id));
    expect(missoes.size).toBe(MISSOES.length);
    for (const { id, mapa, depoisDe, passos } of MISSOES) {
      expect(MAPAS.map((m) => m.id), id).toContain(mapa);
      for (const d of depoisDe) expect(missoes, id).toContain(d);
      for (const passo of passos) {
        if (passo.tipo === 'falar') {
          expect(moradores, id).toContain(passo.com);
          expect(MAPAS.some((m) => m.moradores.some((p) => p.id === passo.com)), `${passo.com} está em algum mapa`).toBe(true);
          for (const opcao in passo.respostas) expect(passo.opcoes!.map((o) => o.id)).toContain(opcao);
        }
        const pontos = MAPAS.flatMap((m) => m.pontos.map((p) => p.id));
        if (passo.tipo === 'chegar') expect(pontos).toContain(passo.alvo);
        if (passo.tipo === 'usar') for (const alvo of passo.alvos ?? [passo.alvo]) expect(pontos).toContain(alvo);
        if (passo.tipo === 'limpar') expect(MAPAS.flatMap((m) => m.acampamentos.map((a) => a.id))).toContain(passo.alvo);
      }
    }
    for (const { depois } of MORADORES) for (const { missao } of depois ?? []) expect(missoes).toContain(missao);
  });

  test('todo morador dos mapas tem o que dizer', () => {
    for (const { moradores } of MAPAS) for (const { id } of moradores) expect(conversar(jornadaNova(), id)?.falas.length, id).toBeGreaterThan(0);
  });

  test('quem fala sai do começo da frase', () => {
    expect(separarFala('antigo: Ei.', 'odalia')).toEqual({ quem: 'antigo', texto: 'Ei.' });
    expect(separarFala('Uma coisa: venha.', 'odalia')).toEqual({ quem: 'odalia', texto: 'Uma coisa: venha.' });
  });
});

describe('o diário', () => {
  test('começa com uma missão só, e o Ato 1 inteiro dá para fazer em ordem', () => {
    expect(emAndamento(jornadaNova()).map(({ missao }) => missao.id)).toEqual(['acordar']);
    const fim = ate('ninguem');
    expect(fim.feitas).toEqual(MISSOES.filter(({ tipo }) => tipo === 'ato1').map(({ id }) => id));
    expect(fim.andamento).toEqual({});
  });

  test('um passo de andar soma aos poucos', () => {
    const { jornada, passos } = acontecer(jornadaNova(), { tipo: 'andou', metros: 4 });
    expect(passos).toHaveLength(0);
    expect(acontecer(jornada, { tipo: 'andou', metros: 4 }).passos).toHaveLength(1);
  });

  test('com uma pergunta aberta, só uma resposta que existe encerra a conversa', () => {
    const jornada = ate('nome');
    expect(acontecer(jornada, { tipo: 'falou', com: 'mariel' }).passos).toHaveLength(0);
    expect(acontecer(jornada, { tipo: 'falou', com: 'mariel', opcao: 'outra' }).passos).toHaveLength(0);
    expect(respostaDe(jornada, 'mariel', 'verdade').length).toBeGreaterThan(0);
    const { jornada: depois, acabadas } = acontecer(jornada, { tipo: 'falou', com: 'mariel', opcao: 'verdade' });
    expect(acabadas.map(({ id }) => id)).toEqual(['nome']);
    expect(depois.escolhas['nome']).toBe('verdade');
  });

  test('a escolha de Mariel muda a fala de seis pessoas', () => {
    const depois = (opcao: string) => acontecer(ate('nome'), { tipo: 'falou', com: 'mariel', opcao }).jornada;
    const [verdade, fingir] = [depois('verdade'), depois('fingir')];
    // Corva e as regionais têm conversa de missão agora: olha só as falas de dia comum
    const mudou = MORADORES.filter(({ depois: d }) => d?.some(({ escolha }) => escolha));
    expect(mudou).toHaveLength(5 + 0);
    for (const { id } of mudou) if (id !== 'odalia') expect(conversar(verdade, id)!.falas).not.toEqual(conversar(fingir, id)!.falas);
  });

  test('três velas: o prazo apaga as que já estavam acesas', () => {
    let jornada = fazer(ate('cofre'), [{ tipo: 'falou', com: 'odalia' }, { tipo: 'usou', alvo: 'vela1' }]);
    expect([podeUsar(jornada, 'vela1'), podeUsar(jornada, 'vela2')]).toEqual([false, true]);
    jornada = fazer(jornada, [{ tipo: 'esgotou', missao: 'velas' }]);
    expect(podeUsar(jornada, 'vela1')).toBe(true);
    jornada = fazer(jornada, ['vela1', 'vela2', 'vela3'].map((alvo) => ({ tipo: 'usou', alvo })));
    expect(emAndamento(jornada).find(({ missao }) => missao.id === 'velas')!.andamento.passo).toBe(2);
  });

  test('não mexe no diário de antes', () => {
    const antes = jornadaNova();
    acontecer(antes, { tipo: 'andou', metros: 99 });
    expect(antes).toEqual(jornadaNova());
  });
});

describe('contratos', () => {
  const lugares = [{ mapa: 'trigais', nomeDoMapa: 'Trigais do Rei', farol: 'Farol da Estrada', nivel: 1, acampamentos: [{ id: 'a', nome: 'A', elite: true }, { id: 'b', nome: 'B', elite: false }] }];

  test('três por turno, os mesmos para todos, sem texto por preencher', () => {
    for (let turno = 0; turno < 200; turno++) {
      const contratos = contratosDoTurno(turno, lugares);
      expect(contratos).toEqual(contratosDoTurno(turno, lugares));
      expect(new Set(contratos.map(({ id }) => id)).size).toBe(3);
      expect(JSON.stringify(contratos)).not.toMatch(/\{(elite|lugar|farol)\}|undefined/);
    }
  });

  test('aceito, entra no diário; pago, sai', () => {
    const [contrato] = contratosDoTurno(5, lugares);
    let jornada: Jornada = { ...jornadaNova(), contratos: [contrato!] };
    for (const passo of contrato!.passos) jornada = fazer(jornada, fatosDe(passo));
    expect(jornada.contratos).toEqual([]);
    expect(jornada.feitas).toEqual([]);
  });
});

describe('personagem', () => {
  const aparencia = { raca: 'kharu', ...Object.fromEntries(Object.keys(OPCOES).map((o) => [o, 0])) };
  const bom = { nome: 'Ana Júlia', aparencia, origem: 'cacador', bencao: 'mao' };

  test('nomes', () => {
    for (const nome of ['Ana', 'João', 'Ana Júlia', 'Mar-Alto']) expect(ehNomeDePersonagem(nome), nome).toBe(true);
    for (const nome of ['Al', 'Um nome grande demais', 'A  B', ' Ana', 'Ana-', 'Ana1', '<b>', 7]) expect(ehNomeDePersonagem(nome), String(nome)).toBe(false);
    expect(chaveDoNome('João Mar')).toBe(chaveDoNome('joao-mar'));
  });

  test('o que não está na lista é recusado', () => {
    expect(lerPersonagem(bom)).toEqual(bom);
    for (const ruim of [
      null, { ...bom, nome: 'x' }, { ...bom, bencao: 'tudo' }, { ...bom, origem: 'rei' }, { ...bom, aparencia: { ...aparencia, raca: 'dragao' } },
      { ...bom, aparencia: { ...aparencia, cabelo: 99 } }, { ...bom, aparencia: { ...aparencia, pele: 1.5 } },
    ]) expect(lerPersonagem(ruim)).toBeUndefined();
  });
});
