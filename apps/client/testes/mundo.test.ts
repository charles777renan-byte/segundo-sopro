import { describe, expect, test } from 'vitest';
import { jornadaNova, LUZES, type Jornada } from '@segundo-sopro/historia';
import { criarMundo, entrar } from '@segundo-sopro/sim';
import { MAPAS, portalPara } from '../src/mapas.ts';
import { lugaresDoPasso, oQueHaPerto, rumo, type Arredores } from '../src/mundo/alvos.ts';
import { criarPedidos } from '../src/mundo/pedidos.ts';

const alguem = entrar(criarMundo());
const { halmere, trigais, bosque } = MAPAS;
const em = (mapa: Arredores['mapa'], x: number, z: number, resto: Partial<Arredores> = {}, corpo = {}) =>
  oQueHaPerto({ mapa, jogador: { ...alguem, x, z, ...corpo }, jornada: jornadaNova(), coletasVazias: new Set(), salas: [], luzes: [], ...resto });
const ponto = (mapa: Arredores['mapa'], id: string) => mapa.pontos.find((p) => p.id === id)!;
const diario = (andamento: Jornada['andamento'], feitas: string[] = []): Jornada => ({ ...jornadaNova(), feitas, andamento });

describe('o que a tecla G faz', () => {
  test('fala com quem está perto, e com ninguém quando não há ninguém', () => {
    const { x, z } = halmere.moradores.find(({ id }) => id === 'gorete')!;
    expect(em(halmere, x, z + 2)).toMatchObject({ texto: 'Falar com Gorete Fuligem', fazer: { tipo: 'falar', com: 'gorete' } });
    expect(em(trigais, 0, 0)).toBeUndefined();
  });
  test('quem caiu não faz nada', () => {
    const { x, z } = halmere.moradores[0]!;
    expect(em(halmere, x, z, {}, { vida: 0 })).toBeUndefined();
  });
  test('aprende o que a luz guarda, mas não no meio de uma luta', () => {
    const luz = LUZES.find(({ mapa }) => mapa === 'trigais')!;
    expect(em(trigais, luz.x + 1, luz.z, { luzes: [luz] })?.fazer).toEqual({ tipo: 'aprender', poder: luz.poder });
    expect(em(trigais, luz.x + 1, luz.z, { luzes: [luz] }, { emCombate: 2 })).toBeUndefined();
    expect(em(trigais, luz.x + 1, luz.z)).toBeUndefined();
  });
  test('colhe o que ainda está lá', () => {
    const { x, z } = trigais.coletas[0]!;
    expect(em(trigais, x, z)?.fazer).toEqual({ tipo: 'colher', qual: 0 });
    expect(em(trigais, x, z, { coletasVazias: new Set([0]) })?.fazer).not.toEqual({ tipo: 'colher', qual: 0 });
  });
  test('o Farol só chama quem precisa, e nunca no meio da luta', () => {
    const { x, z } = ponto(bosque, 'farol');
    expect(em(bosque, x + 3, z)).toBeUndefined();
    expect(em(bosque, x + 3, z, {}, { vida: 40 })?.texto).toBe('Descansar no Farol');
    expect(em(bosque, x + 3, z, {}, { vida: 40, emCombate: 2 })).toBeUndefined();
  });
  test('a enxada só aparece para quem está na missão dela', () => {
    const { x, z } = ponto(trigais, 'enxada1');
    expect(em(trigais, x, z)?.fazer).not.toEqual({ tipo: 'usar', alvo: 'enxada1' });
    const jornada = diario({ ferramenta: { passo: 1, feito: 0, alvos: [] } }, ['trigo']);
    expect(em(trigais, x, z, { jornada })?.fazer).toEqual({ tipo: 'usar', alvo: 'enxada1' });
  });
  test('a fenda abre a escolha de nível', () => {
    const { x, z } = ponto(trigais, 'fenda');
    expect(em(trigais, x, z + 2)?.fazer).toEqual({ tipo: 'escolherFenda' });
  });
});

describe('para onde o diário manda', () => {
  const bento = lugaresDoPasso({ tipo: 'falar', texto: '', com: 'bento' });
  test('todo passo que tem lugar leva a algum mapa', () => {
    expect(bento).toHaveLength(1);
    expect(bento[0]!.mapa).toBe('trigais');
    expect(lugaresDoPasso({ tipo: 'fenda', texto: '', nivel: 1 }).map(({ mapa }) => mapa).sort()).toEqual(['bosque', 'moinhos', 'trigais']);
    expect(lugaresDoPasso({ tipo: 'andar', texto: '', quantos: 6 })).toEqual([]);
  });
  test('no mesmo mapa, o mais perto; em outro, o portal que leva até lá', () => {
    expect(rumo(bento, 'trigais', { x: 0, z: 0 })).toEqual(bento[0]);
    expect(rumo(bento, 'halmere', { x: 0, z: 0 })).toEqual(portalPara('halmere', 'trigais'));
    expect(rumo([], 'halmere', { x: 0, z: 0 })).toBeUndefined();
  });
  test('o que já foi olhado sai do mapa', () => {
    const passo = { tipo: 'usar', texto: '', alvos: ['enxada1', 'enxada2'] } as const;
    expect(lugaresDoPasso(passo as never, ['enxada1'])).toHaveLength(1);
  });
});

describe('pedidos ao servidor', () => {
  test('cada resposta vai para quem perguntou, em qualquer ordem', async () => {
    const chaves: string[] = [];
    const pedidos = criarPedidos((chave) => chaves.push(chave) > 0);
    const [um, dois] = [pedidos.pedir({ tipo: 'descansar' }), pedidos.pedir({ tipo: 'levantar' })];
    pedidos.responder(chaves[1]!, { ok: false, porque: 'dois' });
    pedidos.responder(chaves[0]!, { ok: true });
    pedidos.responder('de ninguém', { ok: true });
    expect(await um).toEqual({ ok: true });
    expect(await dois).toEqual({ ok: false, porque: 'dois' });
  });
  test('sem ligação, a resposta vem na hora', async () => {
    const pedidos = criarPedidos(() => false);
    expect(await pedidos.pedir({ tipo: 'descansar' })).toMatchObject({ ok: false, porque: expect.stringContaining('caiu') });
  });
  test('se a ligação cai, ninguém fica esperando para sempre', async () => {
    const pedidos = criarPedidos(() => true);
    const conversa = pedidos.pedir({ tipo: 'falar', com: 'odalia' });
    pedidos.desistir();
    expect(await conversa).toMatchObject({ ok: false });
  });
});
