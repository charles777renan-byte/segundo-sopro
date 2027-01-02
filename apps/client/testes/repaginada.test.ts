import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { BASES, conjuntosDaConta, naBolsa } from '@segundo-sopro/itens';
import { criarExemplo, pistaCurta, sorteDoAtributo, valeMais } from '../src/repaginada/dados.ts';
import guia from '../src/repaginada/imagens/guia.json' with { type: 'json' };

test('a conta de exemplo serve à luta e repete sempre a mesma bolsa', () => {
  const { conta } = criarExemplo();
  expect(conjuntosDaConta(conta).map(({ equipamento }) => equipamento.arma)).toEqual(['espada', 'arco', 'cajado']);
  expect(naBolsa(conta)).toEqual(naBolsa(criarExemplo().conta));
});

test('a seta de melhora some da peça vestida, da quebrada e da que a Maestria não deixa usar', () => {
  const { conta, pedir } = criarExemplo();
  const melhores = naBolsa(conta).filter((i) => valeMais(conta, 1, i));
  expect(melhores.length).toBeGreaterThan(0);
  for (const i of melhores) expect(i.quebrada).toBe(false);
  const [peca] = melhores;
  expect(pedir({ tipo: 'vestir', conjunto: 1, item: peca!.id }).ok).toBe(true);
  expect(valeMais(conta, 1, peca!)).toBe(false);
  for (const i of conta.itens.filter(({ quebrada }) => quebrada)) expect(valeMais(conta, 1, i)).toBe(false);
});

test('a seta não compara peito de uma linha com o de outra: elas jogam de jeitos diferentes', () => {
  const { conta } = criarExemplo();
  for (const i of naBolsa(conta).filter((p) => valeMais(conta, 1, p))) {
    const { lugar, familia } = BASES[i.base]!;
    if (lugar === 'arma') expect(familia).toBe('espadaLonga');
    if (['peito', 'elmo', 'botas'].includes(lugar)) expect(familia).toBe('guardiao');
  }
});

test('o atributo sorteado cabe na faixa que o cartão mostra', () => {
  for (const item of criarExemplo().conta.itens) {
    for (const a of item.atributos) {
      const { de, ate, parte } = sorteDoAtributo(item, a);
      expect(a.valor, `${item.base} ${a.id}`).toBeGreaterThanOrEqual(de);
      expect(a.valor, `${item.base} ${a.id}`).toBeLessThanOrEqual(ate);
      expect(parte).toBeGreaterThanOrEqual(0);
    }
  }
});

test('a peça em uso não se desmancha, e a outra rende material', () => {
  const { conta, pedir } = criarExemplo();
  expect(pedir({ tipo: 'desmanchar', item: conta.vestidos[1].arma! }).ok).toBe(false);
  const antes = Object.values(conta.pilhas).reduce((a, b) => a + b, 0);
  expect(pedir({ tipo: 'desmanchar', item: naBolsa(conta)[0]!.id }).ok).toBe(true);
  expect(Object.values(conta.pilhas).reduce((a, b) => a + b, 0)).toBeGreaterThan(antes);
});

test('a amostra não entra no jogo, e as imagens dela ficam na pasta dela', () => {
  for (const arquivo of ['../index.html', '../src/main.ts']) expect(readFileSync(new URL(arquivo, import.meta.url), 'utf8')).not.toContain('repaginada');
  expect(Object.keys(guia)).toContain('janela');
});

test('a pista curta diz o lugar', () => {
  expect(pistaCurta('O Antigo lembra dela na casa onde ele morava.')).toBe('Na casa onde ele morava');
  expect(pistaCurta('No fundo de uma Fenda de Caça II, com o Carrasco.')).toBe('Fenda de Caça II');
  expect(pistaCurta('Bosque da Divisa: acenda as três velas.')).toBe('Bosque da Divisa');
});
