import { describe, expect, test } from 'vitest';
import {
  atributosBase, avancar, cintosDaLuta, combina, criarMundo, DT, ehGrande, entrar, HABILIDADES_DE_ACHAR, noBotao, SEM_CINTOS, surgir,
  type Cinto, type Conjuntos, type Linha, type TipoDeArma,
} from '../src/index.ts';
import { ferirJogador } from '../src/dano.ts';
import { PARADO } from './apoio.ts';

// As habilidades que vinham da arma e da armadura agora se escolhem, e a armadura age sozinha.

function preparar({ arma = 'espada', linha = 'guardiao', cinto = {}, critico = 0 }: { arma?: TipoDeArma; linha?: Linha; cinto?: Cinto; critico?: number } = {}) {
  const mundo = criarMundo({ meiaLargura: 40, meiaProfundidade: 40, obstaculos: [] });
  const vestido = { equipamento: { arma, peito: linha, elmo: linha, botas: linha }, atributos: { ...atributosBase(), chanceDeCritico: critico } };
  const conjuntos: Conjuntos = [vestido, vestido, vestido];
  const jogador = entrar(mundo, { conjuntos, cintos: cintosDaLuta([cinto, cinto, cinto]) });
  const passar = (segundos: number, comandos: Partial<typeof PARADO> = {}) => {
    for (let i = 0; i < Math.round(segundos / DT); i++) avancar(mundo, { [jogador.id]: { ...PARADO, ...comandos } });
  };
  const alvo = (vida = 1000, x = 0) => Object.assign(surgir(mundo, 'rato', x, 1.5), { vida, vidaMaxima: 1000, atordoado: 1000 });
  return { mundo, jogador, passar, alvo };
}

describe('as habilidades que se escolhem', () => {
  test('sem nada escolhido, os cinco botões ficam vazios e a esquiva continua nas botas', () => {
    const { jogador, passar } = preparar();
    expect((['principal', 'suprema', 'peito', 'elmo', 'quarto'] as const).map((b) => noBotao(jogador, b))).toEqual(new Array(5).fill(undefined));
    expect(noBotao(jogador, 'botas')).toBe('carga');
    passar(0.2, { principal: true, suprema: true, peito: true, elmo: true, quarto: true });
    expect(jogador.sopro).toBe(100);
    passar(0.1, { botas: true });
    expect(jogador.sopro).toBeLessThan(100);
  });

  test('uma habilidade sai do botão em que foi posta, e não do que era dela', () => {
    const { jogador, passar } = preparar({ cinto: { quarto: 'muralha', elmo: 'instinto', principal: 'barreira' } });
    passar(0.1, { quarto: true });
    expect([jogador.muralha > 0, jogador.instinto]).toEqual([true, 0]);
    passar(0.1, { elmo: true, principal: true });
    expect([jogador.instinto > 0, jogador.barreira > 0]).toEqual([true, true]);
  });

  test('a habilidade de uma arma só sai com ela', () => {
    for (const arma of ['espada', 'arco', 'cajado'] as const) {
      const { jogador, passar } = preparar({ arma, cinto: { peito: 'esfera' } });
      passar(0.3, { peito: true });
      expect(jogador.sopro < 90, arma).toBe(arma === 'cajado');
      expect(combina('esfera', arma)).toBe(arma === 'cajado');
      expect(combina('provocar', arma)).toBe(true);
    }
  });

  test('são doze para achar, e três delas são grandes', () => {
    expect(HABILIDADES_DE_ACHAR).toHaveLength(12);
    expect(HABILIDADES_DE_ACHAR.filter(ehGrande)).toEqual(['danca', 'temporal', 'chamas']);
  });

  test('quem entra sem dizer nada continua com as das peças: a arena de testes e os robôs', () => {
    const mundo = criarMundo();
    expect(noBotao(entrar(mundo, { cintos: SEM_CINTOS }), 'principal')).toBe('corteQueAvanca');
  });
});

describe('o efeito de cada peça', () => {
  test('peito do Guardião: cada golpe deixa o próximo mais fraco, e passa', () => {
    const { mundo, jogador, passar } = preparar();
    const golpes = [1, 2, 3, 4, 5, 6, 7].map(() => {
      const antes = jogador.vida;
      ferirJogador(mundo, jogador, 10);
      return antes - jogador.vida;
    });
    expect(golpes[0]).toBe(10);
    expect(golpes[3]).toBeLessThanOrEqual(9);
    // Cinco vezes quatro: para em vinte por cento
    expect(golpes.slice(4)).toEqual([8, 8, 8]);
    passar(4.1);
    const antes = jogador.vida;
    ferirJogador(mundo, jogador, 10);
    expect(antes - jogador.vida).toBe(10);
  });

  test('elmo do Guardião: a cada oito quedas, um pouco de vida', () => {
    const { jogador, passar, alvo } = preparar();
    jogador.vida = 50;
    for (let i = 0; i < 7; i++) alvo(1, (i - 3) * 0.2);
    passar(0.2, { atacar: true });
    expect(jogador.vida).toBe(50);
    alvo(1);
    passar(0.8, { atacar: true });
    expect(jogador.vida).toBe(55);
  });

  test('peito do Caçador: o crítico deixa o passo mais leve', () => {
    const andar = (critico: number) => {
      const { jogador, passar, alvo } = preparar({ linha: 'cacador', critico });
      alvo();
      passar(0.6, { atacar: true });
      const { x } = jogador;
      passar(1, { moverX: 1 });
      return jogador.x - x;
    };
    expect(andar(1)).toBeGreaterThan(andar(0) * 1.04);
  });

  test('elmo do Caçador: quem está ferido recebe mais', () => {
    const dano = (vida: number) => {
      const { passar, alvo } = preparar({ linha: 'cacador' });
      const rato = alvo(vida);
      passar(0.2, { atacar: true });
      return vida - rato.vida;
    };
    expect(dano(300)).toBeGreaterThan(dano(1000) * 1.1);
  });

  test('peito do Arcanista: o golpe que chega vira Sopro, uma vez por segundo', () => {
    const { mundo, jogador } = preparar({ linha: 'arcanista' });
    jogador.sopro = 10;
    ferirJogador(mundo, jogador, 5);
    ferirJogador(mundo, jogador, 5);
    expect(jogador.sopro).toBe(16);
  });

  test('elmo do Arcanista: o Sopro volta mais depressa', () => {
    const volta = (linha: Linha) => {
      const { jogador, passar } = preparar({ linha });
      jogador.sopro = 10;
      passar(3);
      return jogador.sopro - 10;
    };
    expect(volta('arcanista') - volta('guardiao')).toBeCloseTo(3, 3);
  });
});
