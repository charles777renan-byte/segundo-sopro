import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { MISSOES } from '@segundo-sopro/historia';
import { BASES, FAMOSAS } from '@segundo-sopro/itens';
import { MAPAS } from '../src/mapas.ts';
import { criarAventureiro } from './aventureiro.ts';

// Um robô com reação, atenção e mira de gente joga o Ato 1 inteiro pelo servidor de verdade. Se um destes
// falhar, alguém não consegue terminar a história: veja em que missão ele parou antes de mexer no robô.

const ATO1 = MISSOES.filter(({ tipo }) => tipo === 'ato1');
const PRATA_DO_ATO = ATO1.reduce((soma, { premio }) => soma + (premio?.prata ?? 0), 0);
const MINUTO = 60;
const LIMITE = 120_000;
const FAMILIAS = { arco: 'arco', espada: 'espadaLonga', cajado: 'cajadoDeBrasa' } as const;
type Arma = keyof typeof FAMILIAS;

function jogar(arma: Arma, semente: number, escolha: 'verdade' | 'fingir') {
  const robo = criarAventureiro(semente, { arma });
  robo.criar(semente % 2 === 0 ? 'kharu' : 'humano');
  const tempos = robo.jogarAto1(escolha);
  return { robo, tempos };
}

/** Tudo o que o Ato 1 promete, conferido na conta, no diário e no que apareceu na tela. */
function conferir({ robo, tempos }: ReturnType<typeof jogar>, arma: Arma, escolha: string): void {
  const { visto, situacao, contas } = robo;
  expect(tempos.map(({ missao }) => missao)).toEqual(['acordar', 'coelho', 'trigo', 'dentro', 'assinar', 'cofre', 'nome', 'carrasco']);
  expect(situacao.jornada.feitas).toEqual(ATO1.map(({ id }) => id));
  expect(situacao.jornada.escolhas).toMatchObject({ acordar: arma, nome: escolha, carrasco: 'arma' });
  expect(situacao.personagem?.titulo).toBe('Quem ficou');
  expect(situacao.fenda).toBe(3);

  // Cada missão pagou uma vez, e as três relíquias vieram da família da arma dele
  const premios = visto.novidades.filter(({ missao, premio }) => premio && ATO1.some(({ nome }) => nome === missao));
  expect(premios.map(({ missao }) => missao)).toEqual(ATO1.map(({ nome }) => nome));
  const prata = premios.flatMap(({ premio }) => premio!).reduce((soma, linha) => soma + Number(/^\+(\d+) de prata$/.exec(linha)?.[1] ?? 0), 0);
  expect(prata).toBe(PRATA_DO_ATO);
  const conta = contas.ver(robo.numero);
  const daFamilia = conta.itens.filter(({ base }) => BASES[base]!.familia === FAMILIAS[arma]);
  expect(daFamilia.some(({ raridade, quebrada }) => raridade === 'incomum' && !quebrada)).toBe(true);
  expect(daFamilia.filter(({ famosa }) => famosa && FAMOSAS.some(({ nome }) => nome === famosa)).length).toBeGreaterThanOrEqual(1);
  expect(daFamilia.filter(({ raridade, famosa }) => raridade === 'rara' && !famosa).length).toBeGreaterThanOrEqual(1);
  expect(contas.conferir()).toEqual([]);

  // Em tempo de gente: nem parado, nem caindo sem parar
  expect(robo.segundos()).toBeGreaterThan(15 * MINUTO);
  expect(robo.segundos()).toBeLessThan(90 * MINUTO);
  expect(visto.quedas).toBeLessThanOrEqual(12);
  expect(visto.fendas.filter(({ caiu }) => !caiu).map(({ nivel }) => nivel)).toEqual([1, 2, 3]);
}

describe('do começo ao fim com o arco, e depois o resto de Halmere', () => {
  let robo: ReturnType<typeof jogar>['robo'];
  let partida: ReturnType<typeof jogar>;
  beforeAll(() => {
    partida = jogar('arco', 5, 'verdade');
    robo = partida.robo;
  }, LIMITE);
  afterAll(() => robo?.contas.fechar());

  test('o Ato 1, contando a verdade a Mariel', () => conferir(partida, 'arco', 'verdade'));

  test.each(['ferramenta', 'receita', 'velas'])('a missão regional "%s"', (id) => {
    const missao = MISSOES.find((m) => m.id === id)!;
    const antes = robo.contas.ver(robo.numero);
    robo.fazerMissao(id);
    expect(robo.situacao.jornada.feitas).toContain(id);
    const depois = robo.contas.ver(robo.numero);
    expect(robo.visto.novidades.find((n) => n.missao === missao.nome && n.premio)!.premio).toContain(`+${missao.premio!.prata} de prata`);
    expect(depois.prata).toBeGreaterThanOrEqual(antes.prata + missao.premio!.prata!);
    for (const [pilha, quantos] of Object.entries(missao.premio!.pilhas ?? {})) {
      // As poções ele bebe no caminho
      if (pilha !== 'pocaoVermelha') expect(depois.pilhas[pilha]).toBeGreaterThanOrEqual((antes.pilhas[pilha] ?? 0) + quantos);
    }
  }, LIMITE);

  test('um contrato aceito, cumprido e pago uma vez', () => {
    const contrato = robo.fazerContrato();
    const { jornada, ofertas } = robo.situacao;
    expect(jornada.contratos).toEqual([]);
    expect(ofertas.map(({ id }) => id)).not.toContain(contrato.id);
    expect(ofertas).toHaveLength(2);
    const pagos = robo.visto.novidades.filter((n) => n.missao === contrato.nome && n.premio);
    expect(pagos).toHaveLength(1);
    expect(pagos[0]!.premio).toContain(`+${contrato.premio!.prata} de prata`);
    expect(robo.fazer({ tipo: 'aceitar', contrato: contrato.id })).toMatchObject({ ok: false });
    expect(robo.contas.conferir()).toEqual([]);
  }, LIMITE);

  test('passou por todos os mapas', () => {
    expect(new Set(robo.visto.mapas)).toEqual(new Set([...Object.keys(MAPAS), 'fenda']));
    expect([...robo.situacao.farois].sort()).toEqual(Object.keys(MAPAS).sort());
  });
});

describe('com qualquer arma e várias sementes', () => {
  test.each([
    ['espada', 5, 'fingir'], ['cajado', 5, 'fingir'],
    ['arco', 8, 'fingir'], ['espada', 8, 'verdade'], ['cajado', 8, 'verdade'],
    ['arco', 12, 'verdade'], ['espada', 12, 'fingir'], ['cajado', 12, 'verdade'],
  ] as const)('%s, semente %i, escolhendo "%s"', (arma, semente, escolha) => {
    const partida = jogar(arma, semente, escolha);
    conferir(partida, arma, escolha);
    partida.robo.contas.fechar();
  }, LIMITE);
});
