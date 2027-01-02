import { describe, expect, test } from 'vitest';
import { BASES, itemComum, naBolsa, PECAS_INICIAIS, pontosAte, sortearReliquia, type Conta, type Item } from '@segundo-sopro/itens';
import { TEXTOS_DOS_PODERES } from '@segundo-sopro/historia';
import { ganhosEntre, pistaCurta, sorteDoAtributo, tempoEscrito, valeMais } from '../src/janelas/contas.ts';
import { arrumarOpcoes, DE_FABRICA } from '../src/janelas/guardadas.ts';
import { escolherTamanhos } from '../src/janelas/tamanhos.ts';
import { parteFeita } from '../src/mundo/diario.ts';

function contaCheia(): Conta {
  let [id, n] = [0, 1207];
  const sorte = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const vestidos = { 1: {}, 2: {}, 3: {} } as Conta['vestidos'];
  const itens: Item[] = [];
  PECAS_INICIAIS.forEach((pecas, i) => pecas.forEach((base) => {
    itens.push(itemComum(++id, base));
    vestidos[(i + 1) as 1][BASES[base]!.lugar] = id;
  }));
  for (let i = 0; i < 40; i++) itens.push({ id: ++id, ...sortearReliquia(sorte, i % 2 ? 1 : 2, i % 3 ? 'incomum' : 'rara'), quebrada: i % 4 === 0 });
  const maestrias = Object.fromEntries(['espadaLonga', 'guardiao', 'arco', 'cacador'].map((f) => [f, pontosAte(20)]));
  return { nome: 'ana', prata: 10, itens, vestidos, pilhas: { cobre: 3 }, maestrias, consumivel: undefined };
}

describe('a seta de melhora', () => {
  const conta = contaCheia();
  const melhores = naBolsa(conta).filter((i) => valeMais(conta, 1, i));
  test('aparece em algumas, nunca na quebrada nem na vestida', () => {
    expect(melhores.length).toBeGreaterThan(0);
    for (const i of conta.itens.filter(({ id, quebrada }) => quebrada || Object.values(conta.vestidos[1]).includes(id))) expect(valeMais(conta, 1, i)).toBe(false);
  });
  test('não compara arma nem armadura de linhas diferentes: elas jogam de jeitos diferentes', () => {
    for (const i of melhores) {
      const { lugar, familia } = BASES[i.base]!;
      if (lugar === 'arma') expect(familia).toBe('espadaLonga');
      if (['peito', 'elmo', 'botas'].includes(lugar)) expect(familia).toBe('guardiao');
    }
  });
});

test('o atributo sorteado cabe na faixa que o cartão mostra', () => {
  for (const item of contaCheia().itens) for (const a of item.atributos) {
    const { de, ate, parte } = sorteDoAtributo(item, a);
    expect(a.valor).toBeGreaterThanOrEqual(de);
    expect(a.valor).toBeLessThanOrEqual(ate);
    expect(parte).toBeGreaterThanOrEqual(0);
    expect(parte).toBeLessThanOrEqual(1);
  }
});

test('o saque soma só o que entrou, e gastar não é ganho', () => {
  const antes = contaCheia();
  const novo = itemComum(999, 'arco1');
  expect(ganhosEntre(antes, { ...antes, prata: 4, pilhas: { cobre: 5, linho: 1 }, itens: [...antes.itens, novo] })).toEqual({ prata: 0, pilhas: { cobre: 2, linho: 1 }, itens: [novo] });
  expect(ganhosEntre(antes, { ...antes, prata: 1, pilhas: {} })).toBeUndefined();
});

test('a pista curta diz o lugar, e cabe embaixo do desenho', () => {
  expect(pistaCurta('O Antigo lembra dela na casa onde ele morava.')).toBe('Na casa onde ele morava');
  expect(pistaCurta('No fundo de uma Fenda de Caça II, com o Carrasco.')).toBe('Fenda de Caça II');
  for (const { onde } of Object.values(TEXTOS_DOS_PODERES)) expect(pistaCurta(onde!).length, onde).toBeLessThan(45);
});

test('o tempo que falta vai em segundos perto do fim', () => expect([1799, 90, 89.2, 0.3].map(tempoEscrito)).toEqual(['30 min', '2 min', '90 s', '1 s']));

describe('tamanhos', () => {
  const normal = { interface: 0, letra: 1 };
  test('a letra cresce com a tela e nunca fica miúda', () => {
    expect(escolherTamanhos(1920, 1080, 1, normal).letra).toBeCloseTo(17, 0);
    expect(escolherTamanhos(2560, 1440, 1, normal).letra).toBeCloseTo(22.7, 0);
    expect(escolherTamanhos(1280, 720, 1, normal).letra).toBe(15);
    // Monitor com o dobro de pontos: a página tem a metade da altura, e a letra conta por ela
    expect(escolherTamanhos(3840, 2160, 2, normal).letra).toBeCloseTo(17, 0);
  });
  test('em 1920×1080 sobra lugar; em 1280×720 a janela pode cobrir a barra e o menu encolhe', () => {
    expect(escolherTamanhos(1920, 1080, 1, normal)).toMatchObject({ zoom: 2, baixa: false, muitoBaixa: false, apertada: false });
    expect(escolherTamanhos(1920, 950, 1, normal)).toMatchObject({ baixa: true, muitoBaixa: false });
    expect(escolherTamanhos(1280, 720, 1, normal)).toMatchObject({ zoom: 2, baixa: true, muitoBaixa: true, apertada: true });
  });
  test('aumentar a interface nunca deixa a barra maior que a tela', () => {
    expect(escolherTamanhos(1920, 1080, 1, { interface: 1, letra: 1 }).zoom).toBe(3);
    expect(escolherTamanhos(1000, 1080, 1, { interface: 1, letra: 1 }).zoom).toBe(2);
    expect(escolherTamanhos(700, 400, 1, { interface: -1, letra: 1 }).zoom).toBe(1);
  });
});

test('a barra da missão só aparece quando o passo se conta', () => {
  const andamento = { passo: 0, feito: 3 };
  expect(parteFeita({ tipo: 'andar', quantos: 6, texto: '' }, andamento)).toBe(0.5);
  expect(parteFeita({ tipo: 'usar', alvos: ['a', 'b', 'c'], texto: '' } as never, andamento)).toBe(1);
  expect(parteFeita({ tipo: 'falar', com: 'gorete', texto: '' } as never, andamento)).toBeUndefined();
});

test('uma opção guardada estranha volta ao normal, e as outras ficam', () => {
  expect(arrumarOpcoes(undefined)).toEqual(DE_FABRICA);
  expect(arrumarOpcoes({ letra: 9, vida: 'canto', pausar: 'sim', tremor: false, tinta: 'muita', som: 0.3, outra: 1 })).toEqual({ ...DE_FABRICA, vida: 'canto', tremor: false, som: 0.3 });
});
