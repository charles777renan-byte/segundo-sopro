import type { Mesh } from 'three';
import { describe, expect, test } from 'vitest';
import { CONJUNTOS, DT, type Comandos, type Jogador } from '@segundo-sopro/sim';
import { avancar, criarPartida } from '../../../packages/sim/testes/apoio.ts';
import type { Arte, FolhaAnimada } from '../src/arte/carregar.ts';
import antigo from '../src/arte/imagens/guia.json' with { type: 'json' };
import type { Bonecos } from '../src/boneco/index.ts';
import { APARENCIA_PADRAO, type Visual } from '../src/boneco/visual.ts';
import { criarHeroi } from '../src/heroi.ts';
import { animarHeroi } from '../src/quadros.ts';
import { criarOutros } from '../src/outros.ts';
import { folhaVazia, SEM_MARCAS } from './falsos.ts';

const arte = { guardiao: folhaVazia('guardiao'), cacador: folhaVazia('cacador'), arcanista: folhaVazia('arcanista') };
/** Qualquer outra imagem que se peça existe, e é vazia. */
const todaArte = new Proxy(arte, { get: (a, nome) => a[nome as keyof typeof a] ?? arte.guardiao }) as unknown as Arte;
const PARADO: Comandos = {
  moverX: 0, moverZ: 0, miraX: 0, miraZ: 1000, atacar: false, principal: false, suprema: false, peito: false, elmo: false, quarto: false, presos: 0, botas: false, beber: false, trocar: false,
};
const visual = (arma: string, pele = 0): Visual => ({ aparencia: { ...APARENCIA_PADRAO, pele }, pecas: { arma, peito: '', elmo: '', botas: '' }, mostrarElmo: true });

/** Fica pronto só quando o teste mandar. */
function bonecosDeMentira() {
  const prontas = new Map<Visual, FolhaAnimada>();
  const bonecos: Bonecos = { preparar: () => {}, pedir: (v) => prontas.get(v), esperar: () => Promise.reject(new Error('não usado')) };
  return { bonecos, prontas };
}

describe('heroi com camadas', () => {
  const preparar = () => {
    const { jogador } = criarPartida(undefined, 1);
    jogador.equipamento = CONJUNTOS[0];
    const { bonecos, prontas } = bonecosDeMentira();
    const heroi = criarHeroi(arte, { bonecos });
    /** As folhas desenhadas neste quadro. */
    const naTela = (quem: Jogador = jogador) => {
      heroi.atualizar(quem, 1, DT);
      return heroi.grupo.children.flatMap((filho) => {
        const { geometry, material } = filho as Mesh & { geometry: { instanceCount?: number }; material: { uniforms?: { uFolha?: { value: { image: { data: unknown } } } } } };
        return geometry.instanceCount ? [material.uniforms?.uFolha?.value.image.data] : [];
      });
    };
    return { jogador, prontas, heroi, naTela };
  };

  test('enquanto monta, aparece a roupa antiga; depois, a dele', () => {
    const { heroi, prontas, naTela } = preparar();
    const espada = visual('espadaLonga1');
    heroi.usarVisual(espada);
    expect(naTela()).toContain(arte.guardiao.indices);
    const folha = folhaVazia('guardiao');
    prontas.set(espada, folha);
    expect(naTela()).toContain(folha.indices);
    expect(naTela()).not.toContain(arte.guardiao.indices);
  });

  test('com a arma trocada e a roupa nova a caminho, nunca usa a folha de outra arma', () => {
    const { heroi, jogador, prontas, naTela } = preparar();
    const [espada, arco] = [visual('espadaLonga1'), visual('arco1')];
    const [daEspada, doArco] = [folhaVazia('guardiao'), folhaVazia('cacador')];
    prontas.set(espada, daEspada);
    heroi.usarVisual(espada, [espada, arco]);
    naTela();
    jogador.equipamento = CONJUNTOS[1];
    expect(naTela()).toContain(arte.cacador.indices);
    heroi.usarVisual(arco, [espada, arco]);
    expect(naTela()).toContain(arte.cacador.indices);
    prontas.set(arco, doArco);
    expect(naTela()).toContain(doArco.indices);
    // De volta à espada: a anterior aparece na hora
    jogador.equipamento = CONJUNTOS[0];
    expect(naTela()).toContain(daEspada.indices);
  });

  test('outra pessoa no mesmo desenho não aparece com a roupa do anterior', () => {
    const { heroi, prontas, naTela } = preparar();
    const ana = visual('espadaLonga1');
    prontas.set(ana, folhaVazia('guardiao'));
    heroi.usarVisual(ana);
    naTela();
    heroi.usarVisual(visual('espadaLonga1', 5));
    expect(naTela()).toContain(arte.guardiao.indices);
    heroi.usarVisual(undefined);
    expect(naTela()).toContain(arte.guardiao.indices);
  });

  test('mudar a cara e desistir antes de ficar pronta devolve a de antes', () => {
    const { heroi, prontas, naTela } = preparar();
    const [ana, outra] = [visual('espadaLonga1'), visual('espadaLonga1', 5)];
    const dela = folhaVazia('guardiao');
    prontas.set(ana, dela);
    for (const v of [ana, outra, ana]) {
      heroi.usarVisual(v);
      naTela();
    }
    expect(naTela()).toContain(dela.indices);
  });

  test('experimentar muitas roupas não acumula desenhos', () => {
    const { heroi, prontas, naTela } = preparar();
    naTela();
    const antes = heroi.grupo.children.length;
    for (let i = 0; i < 20; i++) {
      const v = visual(`${i}`);
      prontas.set(v, folhaVazia('guardiao'));
      heroi.usarVisual(v);
      naTela();
    }
    expect(heroi.grupo.children.length - antes).toBeLessThanOrEqual(4 * 3);
  });
});

test('os outros: o visual pode chegar antes do jogador, e quem entra depois não herda o de quem saiu', () => {
  const { bonecos } = bonecosDeMentira();
  const pedidos: Visual[] = [];
  const outros = criarOutros(todaArte, { ...bonecos, pedir: (v) => void pedidos.push(v) });
  const ana = { ...criarPartida(undefined, 1).jogador, id: 7 };
  const atualizar = (...quem: Jogador[]) => {
    pedidos.length = 0;
    outros.atualizar(quem, 1, DT, SEM_MARCAS);
    return [...pedidos];
  };
  const dela = visual('espadaLonga1');
  outros.usarVisual(7, dela);
  expect(atualizar(ana)).toEqual([dela]);
  expect(atualizar()).toEqual([]);
  expect(atualizar({ ...ana, id: 8 })).toEqual([]);
  outros.usarVisual(7, undefined);
  expect(atualizar(ana)).toEqual([]);
});

test('com botas de outra linha, o impulso sempre tem um quadro', () => {
  const nomes = { espada: 'guardiao', arco: 'cacador', cajado: 'arcanista' } as const;
  for (const arma of ['espada', 'arco', 'cajado'] as const) {
    for (const botas of ['guardiao', 'cacador', 'arcanista'] as const) {
      const mundo = criarPartida(undefined, 1);
      mundo.jogador.equipamento = { arma, peito: 'guardiao', elmo: 'guardiao', botas };
      const animar = animarHeroi(antigo);
      for (let i = 0; i < 40; i++) {
        avancar(mundo, { ...PARADO, botas: true, moverX: 1 });
        const quadro = animar(mundo.jogador, DT);
        expect(quadro >= 0 && quadro < antigo[nomes[arma]].porDirecao * 8, `${arma} com botas de ${botas}: ${quadro}`).toBe(true);
      }
    }
  }
});
