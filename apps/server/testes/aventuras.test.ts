import { beforeEach, describe, expect, test, vi } from 'vitest';
import { itemNovo, LUGARES_NA_BOLSA, naBolsa, type Achado, type Conta, type Resposta } from '@segundo-sopro/itens';
import { DT, surgir, type Comandos, type TipoDeInimigo } from '@segundo-sopro/sim';
import { PARADO } from '../../../packages/sim/testes/apoio.ts';
import { criarAventuras } from '../src/aventuras.ts';
import { abrirContas, type Contas } from '../src/conta/contas.ts';
import { criarPartida } from '../src/partida.ts';

let contas: Contas;
let conta: number;
let sorte: number;
let vistos: { conta: Conta; achados: Achado[]; avisos: string[] };
let jogo: ReturnType<typeof arrumar>;

function arrumar(semente = 7) {
  const aventuras = criarAventuras(contas, () => sorte);
  const partida = criarPartida({ semente: () => semente, aoPassar: aventuras.passou, aoRecomecar: aventuras.recomecou });
  const id = partida.entrar(() => {}, aventuras.preparar(conta));
  aventuras.entrar(partida.mundo, id, conta, {
    aoMudar: (c) => (vistos.conta = c),
    aoAchar: (a) => (vistos.achados = [...a]),
    aoAvisar: (texto) => vistos.avisos.push(texto),
  });
  let agora = 100;
  let numero = 0;
  const passar = (segundos: number, comandos: Partial<Comandos> = {}) => {
    for (let i = 0; i < Math.round(segundos / DT); i++) {
      agora += DT;
      partida.receber(id, [{ numero: ++numero, comandos: { ...PARADO, ...comandos } }]);
      partida.tentar(agora);
    }
  };
  /** Um inimigo quase caindo na frente da espada, sem mais ninguém para chegar. */
  const derrubar = (tipo: TipoDeInimigo = 'rato', x = 0, z = 1.5) => {
    const { mundo } = partida;
    mundo.chegada = { ...mundo.chegada, modo: 'ondas', onda: 1, fila: [], espera: 1000 };
    const eu = mundo.jogadores[0]!;
    surgir(mundo, tipo, eu.x + x, eu.z + z).vida = 1;
    passar(0.2, { atacar: true });
  };
  const eu = () => partida.mundo.jogadores.find((j) => j.id === id)!;
  /** Põe um arco na reserva e troca para ele. */
  const comArco = () => {
    const { item } = contas.pegar(conta, 'um-arco', itemNovo('arco1', 'comum')) as { item: number };
    aventuras.pedir(id, 'na-reserva', { tipo: 'vestir', mao: 2, item });
    passar(DT, { trocar: true });
    passar(0.1);
  };
  return { aventuras, partida, id, passar, derrubar, eu, comArco };
}

beforeEach(() => {
  contas = abrirContas(':memory:');
  conta = contas.entrar('ana');
  sorte = 0.999;
  vistos = { conta: contas.ver(conta), achados: [], avisos: [] };
  jogo = arrumar();
});

describe('o que a luta rende', () => {
  test('prata e Maestria chegam à conta em até um segundo', () => {
    jogo.derrubar();
    jogo.passar(1.1);
    expect(contas.ver(conta).prata).toBeGreaterThan(0);
    expect(contas.ver(conta).maestrias).toMatchObject({ espadaLonga: 11, guardiao: 11 });
    expect(vistos.conta.prata).toBe(contas.ver(conta).prata);
  });
  test('com o mundo parado, o que faltava gravar chega à tela', () => {
    jogo.derrubar();
    expect(vistos.conta.prata).toBe(0);
    jogo.aventuras.descansar();
    expect(vistos.conta.prata).toBeGreaterThan(0);
    expect(vistos.conta.prata).toBe(contas.ver(conta).prata);
  });
  test('se não der para gravar, o ganho espera e é gravado depois', () => {
    jogo.derrubar();
    const { receber } = contas;
    contas.receber = () => {
      throw new Error('disco cheio');
    };
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    jogo.aventuras.descansar();
    expect(erro).toHaveBeenCalled();
    erro.mockRestore();
    contas.receber = receber;
    jogo.aventuras.descansar();
    expect(vistos.conta.prata).toBeGreaterThan(0);
  });
  test('com dois jogadores, rende só para quem derrubou, e o outro não vê a relíquia', () => {
    const bia = contas.entrar('bia');
    const dela: Achado[][] = [];
    const id = jogo.partida.entrar(() => {}, jogo.aventuras.preparar(bia));
    jogo.aventuras.entrar(jogo.partida.mundo, id, bia, { aoMudar: () => {}, aoAchar: (a) => dela.push([...a]), aoAvisar: () => {} });
    sorte = 0;
    jogo.comArco();
    jogo.derrubar('rato', 0, 4);
    jogo.passar(1.5);
    expect(vistos.achados).toHaveLength(1);
    expect(dela.flat()).toEqual([]);
    expect(contas.ver(conta).prata).toBeGreaterThan(0);
    expect(contas.ver(bia).prata).toBe(0);
  });
  test('sair logo depois não perde nada', () => {
    jogo.derrubar();
    jogo.aventuras.sair(jogo.id);
    expect(contas.ver(conta).prata).toBeGreaterThan(0);
  });
  test('nos testes de desempenho ninguém morre, então nada rende', () => {
    jogo.partida.recomecar(jogo.id, 50);
    jogo.derrubar();
    jogo.passar(1.1);
    expect(contas.ver(conta).prata).toBe(0);
  });
});

describe('relíquias no chão', () => {
  beforeEach(() => {
    sorte = 0;
    // Longe do alcance da mão: a flecha derruba, a pessoa anda até lá
    jogo.comArco();
    jogo.derrubar('rato', 0, 4);
    jogo.passar(0.5);
  });
  test('aparece só para o dono, e passar perto pega', () => {
    expect(vistos.achados).toHaveLength(1);
    expect(naBolsa(contas.ver(conta))).toHaveLength(0);
    jogo.passar(1, { moverZ: 1 });
    expect(vistos.achados).toHaveLength(0);
    expect(naBolsa(contas.ver(conta))).toMatchObject([{ quebrada: true }]);
  });
  test('recomeçar leva o que ficou no chão para a bolsa', () => {
    jogo.partida.recomecar(jogo.id, 0);
    expect(vistos.achados).toHaveLength(0);
    expect(naBolsa(contas.ver(conta))).toHaveLength(1);
  });
  test('sair também', () => {
    jogo.aventuras.sair(jogo.id);
    expect(naBolsa(contas.ver(conta))).toHaveLength(1);
  });
  const encher = () => {
    for (let i = 0; i < LUGARES_NA_BOLSA; i++) contas.pegar(conta, `cheia-${i}`, itemNovo('arco1', 'comum'));
  };
  test('com a bolsa cheia, recomeçar guarda mesmo assim, acima do limite', () => {
    encher();
    jogo.partida.recomecar(jogo.id, 0);
    expect(naBolsa(contas.ver(conta))).toHaveLength(LUGARES_NA_BOLSA + 1);
  });
  test('com a bolsa cheia, sair também, e acima do limite ainda dá para trocar de roupa', () => {
    encher();
    jogo.aventuras.sair(jogo.id);
    const bolsa = naBolsa(contas.ver(conta));
    expect(bolsa).toHaveLength(LUGARES_NA_BOLSA + 1);
    const arco = bolsa.find(({ quebrada }) => !quebrada)!;
    expect(contas.pedir(conta, 'troca-de-arco', { tipo: 'vestir', mao: 2, item: arco.id })).toEqual({ ok: true });
    expect(contas.pegar(conta, 'mais-uma', itemNovo('arco1', 'comum'))).toMatchObject({ ok: false });
  });
  test('com a bolsa cheia ela fica no chão, e o aviso não se repete a cada passo', () => {
    encher();
    jogo.passar(1.5, { moverZ: 1, miraZ: 1000 });
    expect(vistos.achados).toHaveLength(1);
    expect(vistos.avisos.length).toBeGreaterThan(0);
    expect(vistos.avisos.length).toBeLessThan(3);
  });
});

describe('pedidos no meio da partida', () => {
  test('vestir vale na hora, nas regras', () => {
    contas.receber(conta, 'x', { prata: 500, pilhas: { cobre: 12, presaPequena: 2 } });
    const criada = jogo.aventuras.pedir(jogo.id, 'a', { tipo: 'criar', base: 'espadaLonga1', raridade: 'incomum' }) as Resposta & { ok: true };
    expect(jogo.aventuras.pedir(jogo.id, 'b', { tipo: 'vestir', mao: 1, item: criada.item! })).toEqual({ ok: true });
    expect(jogo.eu().atributos.dano * jogo.eu().atributos.area + jogo.eu().atributos.danoCritico).toBeGreaterThan(3);
    expect(vistos.conta.vestidos.arma).toBe(criada.item);
  });
  test('a prata da luta já vale na loja, sem esperar', () => {
    contas.receber(conta, 'x', { prata: 5 });
    jogo.derrubar();
    expect(jogo.aventuras.pedir(jogo.id, 'a', { tipo: 'comprar', id: 'cobre', quantos: 1 })).toEqual({ ok: true });
  });
  test('o consumível escolhido vai para a tecla F, e usar tira da bolsa', () => {
    contas.receber(conta, 'x', { prata: 100 });
    jogo.aventuras.pedir(jogo.id, 'a', { tipo: 'comprar', id: 'pocaoVermelha', quantos: 2 });
    jogo.aventuras.pedir(jogo.id, 'b', { tipo: 'escolher', consumivel: 'pocaoVermelha' });
    expect(jogo.eu()).toMatchObject({ consumivel: 'pocaoVermelha', guardados: 2 });
    jogo.eu().vida = 10;
    jogo.passar(0.1, { beber: true });
    expect(jogo.eu().guardados).toBe(1);
    expect(contas.ver(conta).pilhas).toEqual({ pocaoVermelha: 1 });
  });
});

test('cair gasta a roupa', () => {
  const { mundo } = jogo.partida;
  mundo.chegada.modo = 'nenhuma';
  jogo.eu().vida = 1;
  surgir(mundo, 'rato', jogo.eu().x, jogo.eu().z + 1);
  jogo.passar(3);
  expect(jogo.eu().vida).toBe(0);
  const { itens, vestidos } = contas.ver(conta);
  expect(itens.filter((i) => i.durabilidade === 90).map((i) => i.id).sort()).toEqual(Object.values(vestidos).sort());
});

test('o livro bate no fim', () => {
  sorte = 0.3;
  for (let i = 0; i < 20; i++) jogo.derrubar(i % 2 ? 'espantalho' : 'arqueiro');
  jogo.aventuras.sair(jogo.id);
  expect(contas.conferir()).toEqual([]);
});
