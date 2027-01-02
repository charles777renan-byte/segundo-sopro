import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { avancar, criarMundo, entrar, type Mundo } from '@segundo-sopro/sim';
import { gerarMapa } from '../src/gerar.ts';
import { codificar } from '../src/grade.ts';
import { acampamentosDe, arenaDe, chegadas, conferirMapa, decodificar, gerarFenda, IDS_DE_MAPA, OBJETOS, SALAS_DE_CACA, type MapaPronto, type Planta } from '../src/index.ts';
import guia from '../../../apps/client/src/arte/imagens/guia.json' with { type: 'json' };

const ler = <T>(caminho: string) => JSON.parse(readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8')) as T;
const prontos = Object.fromEntries(IDS_DE_MAPA.map((id) => [id, ler<MapaPronto>(`prontos/${id}.json`)])) as Record<(typeof IDS_DE_MAPA)[number], MapaPronto>;

describe.each(IDS_DE_MAPA)('mapa %s', (id) => {
  const mapa = prontos[id];

  test('o pronto é o da planta. Se falhou: npm run mapas', () => {
    expect(JSON.stringify(gerarMapa(ler<Planta>(`plantas/${id}.json`))) === JSON.stringify(mapa)).toBe(true);
  });

  test('todo ponto, portal, acampamento, morador e coleta se alcança a pé, vindo de qualquer portal', () => {
    expect(conferirMapa(mapa)).toEqual([]);
  });

  test('cada portal aberto tem a volta do outro lado', () => {
    for (const { para, fechado } of mapa.portais) {
      if (fechado) continue;
      const outro = prontos[para as keyof typeof prontos];
      expect(outro.portais.some((p) => p.para === id && !p.fechado)).toBe(true);
    }
  });

  test('ninguém nasce dentro de uma parede nem longe do acampamento', () => {
    const mundo = criarMundo(arenaDe(mapa), 5, { acampamentos: acampamentosDe(mapa) });
    const { chega } = chegadas(mundo.arena, mapa.portais[0]!.chegadaX, mapa.portais[0]!.chegadaZ);
    for (const { x, z, casa } of mundo.inimigos) {
      const { x: cx, z: cz, raio } = mundo.acampamentos[casa]!;
      expect(Math.hypot(x - cx, z - cz)).toBeLessThan(raio + 1);
      expect(chega(x, z, 1)).toBe(true);
    }
    expect(mundo.inimigos.length).toBeLessThanOrEqual(150);
  });
});

test('todo objeto usado nos mapas tem desenho', () => {
  const folhas = guia as unknown as Record<string, { animacoes: Record<string, number[]> }>;
  const usados = new Set([...Object.values(prontos), gerarFenda(1, 3), gerarFenda(2, 3)].flatMap(({ tipos }) => tipos));
  for (const tipo of usados) {
    const { folha, animacao, quadros } = OBJETOS[tipo]!;
    expect(folhas[folha]?.animacoes[animacao]?.[1], `${tipo}: folha ${folha}, animação ${animacao}`).toBeGreaterThanOrEqual(quadros);
  }
});

test('o chão vai e volta do texto', () => {
  const casas = Uint8Array.from([0, 0, 0, 5, 13, 13]);
  expect(codificar(casas)).toBe('a3fn2');
  expect(decodificar('a3fn2', 6)).toEqual(casas);
  expect(() => decodificar('a3', 6)).toThrow();
});

describe('fendas', () => {
  const PAPEIS = { rato: 'enxame', sussurro: 'enxame', espantalho: 'bruto', arqueiro: 'atirador', choro: 'atirador', rezadeira: 'conjurador', lobo: 'emboscador' } as Record<string, string>;

  test('toda leva de caça mistura três papéis', () => {
    for (const { levas } of SALAS_DE_CACA) for (const leva of levas) expect(new Set(Object.keys(leva).map((t) => PAPEIS[t])).size).toBeGreaterThanOrEqual(3);
  });

  test('a mesma semente dá a mesma fenda', () => {
    expect(gerarFenda(77, 2)).toEqual(gerarFenda(77, 2));
    expect(gerarFenda(77, 2)).not.toEqual(gerarFenda(78, 2));
  });

  test('mil fendas: caminho até o chefe, portas que seguram, e nenhuma sala repetida', () => {
    for (let semente = 0; semente < 1000; semente++) {
      const fenda = gerarFenda(semente, ((semente % 3) + 1) as 1 | 2 | 3);
      const salas = fenda.salas!;
      const nomes = salas.map(({ nome }) => nome);
      expect(new Set(nomes).size).toBe(nomes.length);
      const formas = nomes.map((nome) => SALAS_DE_CACA.find((s) => s.nome === nome)?.forma).filter(Boolean);
      for (let i = 1; i < formas.length; i++) expect(formas[i]).not.toBe(formas[i - 1]);

      const arena = arenaDe(fenda);
      const [{ chegadaX, chegadaZ }] = fenda.portais as [MapaPronto['portais'][number]];
      // Com as portas abertas até a sala i, chega-se à sala i+1 e a nenhuma depois
      const ate = semente % 7 === 0 ? salas.length : 0;
      for (let abertas = ate ? 0 : salas.length - 1; abertas < salas.length; abertas++) {
        arena.abertos = salas.slice(0, abertas).flatMap(({ portas }) => portas);
        const { chega } = chegadas(arena, chegadaX, chegadaZ);
        salas.forEach(({ x, z, nome }, i) => expect(chega(x, z, 3), `semente ${semente}, ${nome}, ${abertas} abertas`).toBe(i <= abertas));
        if (abertas === salas.length - 1) for (const { x, z, id } of fenda.pontos) expect(chega(x, z, 2.2), id).toBe(true);
      }
    }
  }, 120_000);

  test('todos da leva nascem dentro da sala e em lugar livre', () => {
    for (let semente = 0; semente < 12; semente++) {
      const fenda = gerarFenda(semente, 3);
      const mundo: Mundo = criarMundo(arenaDe(fenda), semente, { salas: fenda.salas!, forca: fenda.forca! });
      entrar(mundo);
      mundo.imortal = true;
      mundo.arena.abertos = fenda.salas!.flatMap(({ portas }) => portas);
      mundo.salas.forEach((sala) => {
        Object.assign(mundo.jogadores[0]!, { x: sala.x, z: sala.z });
        mundo.inimigos = [];
        for (let i = 0; i < 3; i++) avancar(mundo, {});
        const { chega } = chegadas(mundo.arena, fenda.portais[0]!.chegadaX, fenda.portais[0]!.chegadaZ);
        for (const { x, z, tipo } of mundo.inimigos) expect(chega(x, z, 1.5), `${sala.nome}: ${tipo}`).toBe(true);
      });
    }
  });
});
