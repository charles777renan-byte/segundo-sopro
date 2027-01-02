import { describe, expect, test } from 'vitest';
import { HABILIDADES_DE_ACHAR, PODERES_EM_ORDEM, type Cinto } from '@segundo-sopro/sim';
import { arrumarCintos, MISSOES, ONDE_SE_ACHA, PODERES_DE_ACHAR, lerPedidoDosPoderes, porNoBotao, problemaDoCinto, TEXTOS_DOS_PODERES } from '../src/index.ts';

const TODOS = PODERES_EM_ORDEM;
const DE_ACHAR = [...HABILIDADES_DE_ACHAR, ...PODERES_EM_ORDEM];

describe('poderes', () => {
  test('todo poder tem texto, e todo texto tem poder', () => {
    expect([...PODERES_DE_ACHAR].sort()).toEqual([...DE_ACHAR].sort());
    expect(Object.keys(TEXTOS_DOS_PODERES).sort()).toEqual([...DE_ACHAR].sort());
    for (const id of DE_ACHAR) for (const campo of ['tipo', 'faz', 'truque', 'onde'] as const) expect(TEXTOS_DOS_PODERES[id]?.[campo].length, id).toBeGreaterThan(2);
  });

  test('o que vem de uma missão vem de uma que existe', () => {
    for (const id of PODERES_DE_ACHAR) {
      const onde = ONDE_SE_ACHA[id];
      if (onde.tipo === 'missao') expect(MISSOES.map((m) => m.id), id).toContain(onde.id);
    }
  });

  test('o que dá para pôr nos botões', () => {
    expect(problemaDoCinto({ principal: 'lua', peito: 'troca', elmo: 'inverno', quarto: 'forno', suprema: 'sino' }, 'espada', TODOS)).toBeUndefined();
    expect(problemaDoCinto({}, 'espada', [])).toBeUndefined();
    expect(problemaDoCinto({ principal: 'lua' }, 'espada', ['troca'])).toMatch('ainda não achou');
    expect(problemaDoCinto({ principal: 'poco' }, 'espada', TODOS)).toMatch('não combina');
    expect(problemaDoCinto({ principal: 'sino' }, 'espada', TODOS)).toMatch('grande');
    expect(problemaDoCinto({ suprema: 'lua' }, 'espada', TODOS)).toMatch('grande');
    expect(problemaDoCinto({ principal: 'lua', peito: 'lua' }, 'espada', TODOS)).toMatch('outra tecla');
  });

  test('pôr um que já estava em outra tecla troca os dois de lugar', () => {
    const cinto: Cinto = { principal: 'lua', peito: 'troca' };
    expect(porNoBotao(cinto, 'peito', 'lua')).toEqual({ principal: 'troca', peito: 'lua' });
    expect(porNoBotao(cinto, 'quarto', 'lua')).toEqual({ quarto: 'lua', peito: 'troca' });
    expect(porNoBotao(cinto, 'principal', 'lua')).toEqual(cinto);
    expect(porNoBotao(cinto, 'principal', undefined)).toEqual({ peito: 'troca' });
    expect(cinto).toEqual({ principal: 'lua', peito: 'troca' });
  });

  test('um pedido estranho não passa, e um cinto guardado estranho se arruma', () => {
    expect(lerPedidoDosPoderes({ tipo: 'escolher', conjunto: 2, cinto: { elmo: 'lua' } })).toEqual({ tipo: 'escolher', conjunto: 2, cinto: { elmo: 'lua' } });
    for (const ruim of [
      undefined, null, 7, [], {}, { tipo: 'escolher' }, { tipo: 'escolher', conjunto: 4, cinto: {} }, { tipo: 'escolher', conjunto: 1, cinto: [] },
      { tipo: 'escolher', conjunto: 1, cinto: { botas: 'lua' } }, { tipo: 'escolher', conjunto: 1, cinto: { elmo: 'toString' } }, { tipo: 'escolher', conjunto: 1, cinto: { elmo: 3 } },
    ]) expect(lerPedidoDosPoderes(ruim)).toBeUndefined();
    expect(arrumarCintos([{ elmo: 'lua', peito: 'sumiu' }, null])).toEqual([{ elmo: 'lua' }, {}, {}]);
    expect(arrumarCintos(undefined)).toEqual([{}, {}, {}]);
  });
});
