import { describe, expect, test } from 'vitest';
import guia from '../src/poderes/imagens/guia.json' with { type: 'json' };
import { Motor, medir, TETO } from '../src/poderes/motor/motor.ts';
import { PECAS } from '../src/poderes/motor/pecas.ts';
import { COMUNS, conferirReceita, type Receita } from '../src/poderes/motor/receita.ts';
import { RECEITAS, RECEITAS_DAS_HABILIDADES } from '../src/poderes/motor/receitas.ts';
import { RECEITAS_DE_PROVA } from '../src/poderes/motor/receitasDeProva.ts';
import { acusarRepetidas, semelhanca } from '../src/poderes/motor/semelhanca.ts';
import type { Palco } from '../src/poderes/palco.ts';
import { Ritmo } from '../src/poderes/ritmo.ts';

const TODAS: Receita[] = [...Object.values(RECEITAS), ...Object.values(RECEITAS_DAS_HABILIDADES), ...Object.values(RECEITAS_DE_PROVA)];
const copiar = (r: Receita) => structuredClone(r) as unknown as { -readonly [K in keyof Receita]: Receita[K] };

describe('as receitas', () => {
  test.each(TODAS.map((r) => [r.nome, r] as const))('%s só usa peças e campos que existem', (_, r) => {
    expect(conferirReceita(r)).toEqual([]);
    if (r.palavra) expect(Object.keys(guia.palavras.animacoes)).toContain(r.palavra);
  });

  test('nenhuma é outra com a cor trocada, e cada uma tem um traço só dela', () => {
    expect(acusarRepetidas(TODAS)).toEqual([]);
  });

  test('o mesmo poder com outra cor, outra palavra e outro som é acusado', () => {
    const falso = copiar(RECEITAS.sino);
    Object.assign(falso, { nome: 'Gongo', cor: 'brasa', palavra: 'trovao' });
    expect(semelhanca(RECEITAS.sino, falso)).toBe(1);
    const erros = acusarRepetidas([...TODAS, falso]).join('\n');
    expect(erros).toContain('Sino de Vigília e Gongo são quase iguais (100%)');
    expect(erros).toContain('O traço de Sino de Vigília');
  });

  test('mexer um pouco em cada número não engana o teste', () => {
    for (const r of Object.values(RECEITAS)) {
      const quase = JSON.parse(JSON.stringify(r), (_, v: unknown) => (typeof v === 'number' ? v * 1.12 : v)) as Receita;
      expect(semelhanca(r, quase), r.nome).toBeGreaterThan(0.72);
    }
  });

  test('os erros dizem onde estão', () => {
    const ruim = { nome: 'Ruim', cor: 'rosa', traco: { peca: 'raio', texto: 'x' }, momentos: { usou: [{ peca: 'estouro', grosso: 3 }, { peca: 'nada' }, { peca: 'tranco', forca: [1, 2] }, { peca: 'som', qual: 'apito' }, { peca: 'circulo', raio: 'grande' }, { peca: 'circulo', porNivel: { cor: 1 } }] } };
    const erros = conferirReceita(ruim).join('\n');
    for (const parte of ['A cor "rosa" não existe', 'usou, peça 1: não existe "grosso" em estouro', 'usou, peça 2: a peça "nada" não existe', 'usou, peça 3: "forca" não pode mudar', 'usou, peça 4: "qual" só aceita', 'usou, peça 5: "raio" não é um número', 'usou, peça 6: "porNivel" não conhece "cor"', 'nenhum momento usa essa peça']) expect(erros).toContain(parte);
  });
});

/** Um palco que só anota o que pediram. */
function palcoDeMentira() {
  const pedidos: [string, ...unknown[]][] = [];
  const soltos: { dura: number; espera: number; desenhar: (t: number, tempo: number) => void }[] = [];
  const falso = {
    ritmo: new Ritmo(), nosso: true, relogio: 0,
    get quantos() { return soltos.length; },
    por: (dura: number, desenhar: (t: number, tempo: number) => void, espera = 0) => void soltos.push({ dura, desenhar, espera }),
    depois: (espera: number, faz: () => void) => void soltos.push({ dura: 0.05, desenhar: faz, espera }),
    ponto: (x: number, z: number, altura = 0) => ({ x: x * 10, y: z * 10 - altura * 29, chao: z * 10 }),
    rumo: (x: number, z: number) => Math.atan2(z, x),
  };
  const graos = { soltar: (...a: unknown[]) => void pedidos.push(['soltar', ...a]) };
  const pincel = new Proxy({}, { get: () => () => undefined });
  Object.assign(falso, { graos, noAr: pincel, noChao: pincel });
  const palco = new Proxy(falso, { get: (alvo, nome: string) => (nome in alvo ? alvo[nome as keyof typeof alvo] : (...a: unknown[]) => void pedidos.push([nome, ...a])) }) as unknown as Palco;
  return { palco, pedidos, soltos, motor: new Motor(palco) };
}
const daProva = (pecas: unknown[], fases?: unknown[]): Receita => ({ nome: 'Prova', cor: 'mare', traco: { peca: 'circulo', texto: '' }, momentos: { usou: pecas }, ...(fases && { fases: { dura: fases } }) }) as unknown as Receita;

describe('o motor', () => {
  test('espera, repete andando para a frente e para no fim do golpe', () => {
    const { motor, pedidos, soltos } = palcoDeMentira();
    motor.tocar(daProva([{ peca: 'corpos', repete: { passo: 2 } }]), 'usou', { x: 1, z: 0, dirX: 1, dirZ: 0, raio: 6 });
    expect(pedidos.map((p) => p[1])).toEqual([1, 3, 5]);
    motor.tocar(daProva([{ peca: 'som', quando: 0.5 }]), 'usou', { x: 0, z: 0 });
    expect(pedidos).toHaveLength(3);
    expect(soltos[0]!.espera).toBe(0.5);
    soltos[0]!.desenhar(0, 0);
    expect(pedidos[3]![0]).toBe('tocar');
  });

  test('nível, vez e raio decidem o que acontece', () => {
    const { motor, pedidos } = palcoDeMentira();
    const r = daProva([{ peca: 'tranco', forca: 4, porNivel: { forca: 6 } }, { peca: 'som', se: { nivel: 2 } }, { peca: 'mancha', se: { aCada: 7 } }, { peca: 'estouro', se: { raioAcima: 1 } }]);
    const nomes = (onde: object) => {
      pedidos.length = 0;
      motor.tocar(r, 'usou', { x: 0, z: 0, ...onde });
      return pedidos.map((p) => p[0]);
    };
    expect(nomes({ nivel: 1 })).toEqual(['chutar']);
    expect(pedidos[0]![2]).toBe(10);
    expect(nomes({ nivel: 2, vez: 14, raio: 3 })).toEqual(['chutar', 'tocar', 'manchar', 'estourar']);
  });

  test('um valor vai de um número ao outro', () => {
    expect([medir(5, 0.5), medir([0, 10], 0.5), medir([0, 8, 'freia'], 0.5)]).toEqual([5, 5, 7]);
    const { motor, pedidos, soltos } = palcoDeMentira();
    motor.tocar(daProva([{ peca: 'circulo', vezes: [0, 1], grosso: [10, 2] }]), 'usou', { x: 0, z: 0, raio: 4 });
    soltos[0]!.desenhar(0.5, 0.2);
    expect(pedidos[0]!.slice(3, 5)).toEqual([expect.closeTo(2 * 33.94, 0), 6]);
  });

  test('há um teto de desenhos ao mesmo tempo, e o dos outros é menor do que o de quem joga', () => {
    const { motor, soltos, palco } = palcoDeMentira();
    const r = daProva([{ peca: 'circulo', repete: { quantas: 500 } }]);
    palco.nosso = false;
    motor.tocar(r, 'usou', { x: 0, z: 0 });
    expect(soltos).toHaveLength(TETO);
    palco.nosso = true;
    motor.tocar(r, 'usou', { x: 0, z: 0 });
    expect(soltos).toHaveLength(TETO * 2);
  });

  test('em uma fase, o que tem ritmo acontece de tempos em tempos', () => {
    const { motor, pedidos } = palcoDeMentira();
    for (let tempo = 0; tempo < 2; tempo += 0.1) motor.manter(daProva([], [{ peca: 'som', aCada: 0.6 }]), 'dura', { x: 0, z: 0, tempo }, 0.1);
    expect(pedidos.filter((p) => p[0] === 'tocar').length).toBe(4);
  });

  test('toda peça se desenha com os valores de fábrica', () => {
    const { motor, soltos } = palcoDeMentira();
    for (const peca of Object.keys(PECAS)) motor.tocar(daProva([{ peca }]), 'usou', { x: 0, z: 0, dirX: 1, dirZ: 0, raio: 2, caminho: [{ x: 0, y: 0 }, { x: 5, y: 5 }] });
    expect(soltos.length).toBeGreaterThan(20);
    for (const s of soltos) for (const t of [0, 0.5, 0.99]) s.desenhar(t, t * s.dura);
    for (const [nome, { padrao }] of Object.entries(PECAS)) expect(Object.keys(padrao).filter((c) => c !== 'dura' && COMUNS.has(c)), nome).toEqual([]);
  });
});
