import { expect, test, vi } from 'vitest';

// Um quarto tipo de arma, que só existe neste teste: um registro em `ARMAS`, e mais nada. Se alguma regra, a
// rede, os itens ou a teia voltarem a contar com as três de hoje, isto falha.

vi.mock('../../../packages/sim/src/armas.ts', async (original) => {
  const real = await original<typeof import('../../../packages/sim/src/armas.ts')>();
  const lanca = { nome: 'Lança de teste', curto: 'lança', golpe: 'Estocada', familia: 'lancaDeTeste', tracos: [], jeito: 'corte', dano: 20, duracao: 0.5, instante: 0.2, passo: 0.4, alcance: 3.4, abertura: 0.6, empurrao: 3 };
  const ARMAS = { ...real.ARMAS, lanca };
  const tipos = Object.keys(ARMAS);
  return {
    ...real, ARMAS, TIPOS_DE_ARMA: tipos,
    armaDe: (tipo: keyof typeof ARMAS) => ARMAS[tipo],
    ehTipoDeArma: (id: string) => id in ARMAS,
    armaDaFamilia: (familia: string) => tipos.find((tipo) => ARMAS[tipo as keyof typeof ARMAS].familia === familia),
  };
});

const sim = await import('@segundo-sopro/sim');
const { buildDe, saldoDe, DONA_DA_HABILIDADE } = await import('@segundo-sopro/arvore');
const { BASES, forcaDasPecas, itemNovo } = await import('@segundo-sopro/itens');
const { enderecar, fotografar, lerFoto } = await import('@segundo-sopro/rede');
const LANCA = 'lanca' as never;
const PARADO = { moverX: 0, moverZ: 0, miraX: 0, miraZ: 10, atacar: false, principal: false, suprema: false, peito: false, elmo: false, quarto: false, presos: 0, botas: false, beber: false, trocar: false };

test('uma arma nova luta, troca, viaja pela rede e veste com um registro só', () => {
  const mundo = sim.criarMundo({ meiaLargura: 20, meiaProfundidade: 20, obstaculos: [] });
  const jogador = sim.entrar(mundo, { maos: sim.maosCom('espada', LANCA), cintos: sim.cintosDaLuta([{}, { principal: 'lua' }]) });
  jogador.atributos.chanceDeCritico = 0;
  const passar = (passos: number, comandos = {}) => {
    for (let i = 0; i < passos; i++) sim.avancar(mundo, { [jogador.id]: { ...PARADO, ...comandos } });
  };
  passar(1, { trocar: true });
  jogador.atributos.chanceDeCritico = 0;
  expect(jogador).toMatchObject({ mao: 2, equipamento: { arma: 'lanca' } });

  // Alcança onde a espada não chega, com o dano dela
  const rato = sim.surgir(mundo, 'rato', 0, 3.3, { vida: 1000, vidaMaxima: 1000, atordoado: 1000 });
  passar(25, { atacar: true });
  expect(1000 - rato.vida).toBe(20);

  // No meio do golpe, a foto leva a arma nova
  passar(30);
  passar(3, { atacar: true });
  const foto = lerFoto(enderecar(fotografar(mundo, 1, []), jogador, 0));
  expect(foto.eu).toMatchObject({ mao: 2, equipamento: { arma: 'lanca' }, acao: { arma: 'lanca' } });
});

test('os poderes que servem em qualquer arma servem nela, e os que pedem algo que ela não tem, não', () => {
  expect(sim.combina('lua', LANCA)).toBe(true);
  expect(sim.combina('aurora', LANCA)).toBe(false);
  expect(sim.combina('danca', LANCA)).toBe(false);
  expect(sim.armasDe('lua')).toBeUndefined();
  // Ela não ensina habilidade nenhuma, e nenhum botão quebra por isso
  expect(sim.cintoDasPecas(sim.vestidoCom(LANCA).equipamento)).toEqual({ peito: 'muralha', elmo: 'provocar' });
});

test('a teia, os pontos e o catálogo a aceitam', () => {
  expect(buildDe([]).galhos).toHaveProperty('lanca');
  expect(Object.values(DONA_DA_HABILIDADE)).not.toContain(undefined);
  expect(saldoDe({ farois: [], fenda: 0, missoes: [], descobertas: [] }, [100, 0, 0, 8])).toBe(27);
  (BASES as Record<string, unknown>)['lanca1'] = { ...BASES['espadaLonga1']!, id: 'lanca1', familia: 'lancaDeTeste' };
  const peca = (base: string) => ({ id: 1, ...itemNovo(base, 'comum') });
  expect(forcaDasPecas({ arma: peca('lanca1'), peito: peca('guardiaoPeito1'), elmo: peca('guardiaoElmo1'), botas: peca('guardiaoBotas1') }).equipamento.arma).toBe('lanca');
});
