import { describe, expect, test } from 'vitest';
import { comecarOndas, CONJUNTOS, conjuntosIniciais, DT, manterInimigos, novoUso, PODERES_EM_ORDEM, surgir, vestir, type Comandos, type Evento } from '@segundo-sopro/sim';
import { marcarSentenca } from '../../sim/src/zonas.ts';
import { avancar, criarPartida, PARADO, passar } from '../../sim/testes/apoio.ts';
import { arredondar, enderecar, escreverComandos, fotografar, lerComandos, lerFoto, MAXIMO_POR_MENSAGEM } from '../src/index.ts';

const SALA = { nome: '', tipo: 'escolha' as const, x: 0, z: 0, meiaLargura: 1, meiaProfundidade: 1, levas: [], elites: 0, bocas: [], portas: [] };
const TUDO: Comandos = {
  moverX: -1, moverZ: 0.5, miraX: 12.25, miraZ: -3.5, atacar: true, principal: false, suprema: true,
  peito: false, elmo: true, quarto: true, presos: 21, botas: false, beber: true, conjunto: 3,
};

describe('comandos', () => {
  test('chegam como saíram, com os números em sequência', () => {
    const lista = [{ numero: 70000, comandos: TUDO }, { numero: 70001, comandos: PARADO }];
    const lidos = lerComandos(escreverComandos(lista));
    expect(lidos.map((l) => l.numero)).toEqual([70000, 70001]);
    expect(lidos[0]!.comandos).toEqual({ ...TUDO, moverZ: expect.closeTo(0.5, 4) });
    expect(lidos[1]!.comandos).toEqual(PARADO);
  });

  test('arredondar duas vezes dá o mesmo que uma', () => {
    const uma = arredondar({ ...TUDO, moverX: 0.7071, moverZ: -0.7071, miraX: 1 / 3 });
    expect(arredondar(uma)).toEqual(uma);
  });

  test('número estranho não passa', () => {
    const ruim = { ...PARADO, miraX: Number.NaN, miraZ: Infinity };
    expect(lerComandos(escreverComandos([{ numero: 1, comandos: ruim }]))[0]!.comandos).toMatchObject({ miraX: 0, miraZ: 0 });
    const longe = { ...PARADO, miraX: 1e30, miraZ: -1e30 };
    expect(arredondar(longe)).toMatchObject({ miraX: 1000, miraZ: -1000 });
    // -32768 passaria um pouco de -1
    const bytes = escreverComandos([{ numero: 1, comandos: PARADO }]);
    bytes[7] = 0x80;
    bytes[8] = 0;
    expect(lerComandos(bytes)[0]!.comandos.moverX).toBe(-1);
  });

  test('mensagem cortada, com sobra ou comprida demais não vale nada', () => {
    const boa = escreverComandos([{ numero: 1, comandos: TUDO }]);
    for (let i = 0; i < boa.length; i++) expect(lerComandos(boa.slice(0, i))).toEqual([]);
    expect(lerComandos(new Uint8Array([...boa, 0]))).toEqual([]);
    const demais = Array.from({ length: MAXIMO_POR_MENSAGEM + 1 }, (_, i) => ({ numero: i, comandos: TUDO }));
    expect(lerComandos(escreverComandos(demais))).toEqual([]);
  });
});

describe('duas teclas juntas', () => {
  // Na tela, baixo com direita anda em linha reta no chão: o número passa de 1, e a mensagem só guarda até 1
  test.each([[Math.SQRT2, 0], [-Math.SQRT2, 0], [0, Math.SQRT2], [1, 1]])('mover (%f, %f) chega para o mesmo lado', (moverX, moverZ) => {
    const chegou = arredondar({ ...PARADO, moverX, moverZ });
    const [foi, veio] = [Math.hypot(moverX, moverZ), Math.hypot(chegou.moverX, chegou.moverZ)];
    expect(chegou.moverX / veio).toBeCloseTo(moverX / foi, 3);
    expect(chegou.moverZ / veio).toBeCloseTo(moverZ / foi, 3);
    expect(veio).toBeGreaterThan(0.99);
  });
});

describe('fotos', () => {
  const viajar = (mundo: ReturnType<typeof criarPartida>, eventos: Evento[] = []) =>
    lerFoto(enderecar(fotografar(mundo, 1, eventos), mundo.jogador, 42));

  test('quem recebe se vê com os números exatos, no meio de uma luta', () => {
    for (const conjunto of [1, 2, 3] as const) {
      const mundo = criarPartida(undefined, 5);
      mundo.jogador.conjunto = conjunto;
      vestir(mundo, mundo.jogador.id, conjuntosIniciais());
      comecarOndas(mundo);
      for (let i = 0; i < 900; i++) {
        const aperto = { principal: i % 50 === 0, suprema: i === 300, peito: i % 200 === 9, elmo: i % 90 === 0, botas: i % 70 === 0 };
        avancar(mundo, { ...PARADO, atacar: true, moverX: Math.sin(i / 40), ...aperto });
        if (i % 7) continue;
        const { eu, ultimoComando } = viajar(mundo);
        const { impulso, acao } = mundo.jogador;
        // O que é só do servidor não viaja: quem já foi atingido e a força com que o golpe saiu
        const semForca = impulso && { ...impulso, atingidos: [] };
        delete semForca?.forca;
        expect(eu).toEqual({ ...mundo.jogador, impulso: semForca, acao: acao && { ...acao, uso: novoUso() }, poderes: { ...mundo.jogador.poderes, feitos: [] } });
        expect(ultimoComando).toBe(42);
      }
    }
  });

  test('os gatilhos da teia chegam com a conta e o tempo certos, só para quem joga', () => {
    const mundo = criarPartida();
    Object.assign(mundo.jogador, { aposBotas: 2.5, esperaDoAindaNao: 41, semRosto: 3, gatilhos: { 0: { conta: 2, vezes: 0, espera: 0, resta: 0 }, 17: { conta: 0, vezes: 6, espera: 1 / 3, resta: 2.25 } } });
    const { eu, jogadores } = viajar(mundo);
    expect(eu).toEqual(mundo.jogador);
    expect(jogadores[0]!.gatilhos).toEqual({});
  });

  test('inimigos chegam a um centímetro de onde estavam', () => {
    const mundo = criarPartida(undefined, 3);
    mundo.imortal = true;
    manterInimigos(mundo, 80);
    passar(mundo, 8, { atacar: true });
    const { inimigos, passo, quantos } = viajar(mundo);
    expect(passo).toBe(mundo.passo);
    expect(quantos).toBe(80);
    expect(inimigos).toHaveLength(mundo.inimigos.length);
    inimigos.forEach((visto, i) => {
      const real = mundo.inimigos[i]!;
      expect(visto).toMatchObject({ id: real.id, tipo: real.tipo, estado: real.estado, raio: real.raio });
      expect(Math.hypot(visto.x - real.x, visto.z - real.z)).toBeLessThan(0.01);
      expect(visto.olharX * real.olharX + visto.olharZ * real.olharZ).toBeGreaterThan(0.99999);
      expect(visto.vida).toBe(Math.ceil(real.vida));
      expect(visto.tempo).toBeCloseTo(Math.min(real.tempo, 255 * DT), 5);
      for (const campo of ['atordoado', 'clarao', 'queimando', 'marcado'] as const) {
        expect(visto[campo] > 0).toBe(real[campo] > 0);
      }
    });
  });

  test('o lugar marcado pelo espantalho vai junto só enquanto ele prepara o golpe', () => {
    const mundo = criarPartida(undefined, 3);
    const espantalho = surgir(mundo, 'espantalho', 0, 2);
    surgir(mundo, 'rato', 5, 5);
    for (let i = 0; i < 300 && espantalho.estado !== 'preparando'; i++) avancar(mundo, PARADO);
    const [visto, rato] = viajar(mundo).inimigos;
    expect(visto!.alvoX).toBeCloseTo(espantalho.alvoX, 1);
    expect(visto!.alvoZ).toBeCloseTo(espantalho.alvoZ, 1);
    expect(rato!.tipo).toBe('rato');
    expect(rato!.x).toBeCloseTo(mundo.inimigos[1]!.x, 1);
  });

  test('projéteis, áreas e a onda chegam', () => {
    const mundo = criarPartida(undefined, 3);
    mundo.jogador.equipamento = { ...CONJUNTOS[2] };
    comecarOndas(mundo);
    passar(mundo, 0.6, { suprema: true });
    passar(mundo, 0.2, { atacar: true });
    expect(mundo.projeteis.length).toBeGreaterThan(0);
    expect(mundo.zonas).toHaveLength(1);
    const foto = viajar(mundo);
    expect(foto.projeteis[0]).toMatchObject({ tipo: 'brasa', dono: mundo.jogador.id });
    expect(foto.projeteis[0]!.velZ).toBeCloseTo(16, 1);
    expect(foto.zonas[0]).toMatchObject({ tipo: 'chamas', dono: mundo.jogador.id, tempo: expect.closeTo(mundo.zonas[0]!.tempo, 4) });
    expect(foto).toMatchObject({ modo: 'ondas', onda: mundo.chegada.onda, faltaChegar: mundo.chegada.fila.length });
  });

  test('todo tipo de evento chega como saiu', () => {
    const lugar = { x: 1.25, z: -7.5 };
    const frente = { dirX: 0, dirZ: 1 };
    const todos: Evento[] = [
      { tipo: 'golpe', jogador: 2, lado: 1, alcance: 2.1, ...lugar, ...frente },
      { tipo: 'habilidade', jogador: 1, id: 'teleporte', alvoX: 3, alvoZ: -4, ...lugar, ...frente },
      { tipo: 'semSopro', jogador: 1 },
      { tipo: 'troca', jogador: 1, conjunto: 3 },
      { tipo: 'acerto', jogador: 1, dano: 25.6, critico: true, queimadura: false, ...lugar, dirX: 0, dirZ: 0 },
      { tipo: 'abate', jogador: 2, inimigo: 'arqueiro', ...lugar, ...frente, olharX: 0, olharZ: 1, elite: true, semSaque: false, casa: -1 },
      { tipo: 'ferido', jogador: 1, dano: 6, ...lugar },
      { tipo: 'absorvido', jogador: 1, dano: 6, ...lugar },
      { tipo: 'queda', jogador: 1, ...lugar },
      { tipo: 'cura', jogador: 1, quanto: 45, ...lugar },
      { tipo: 'sopro', jogador: 1, quanto: 30, ...lugar },
      { tipo: 'impacto', raio: 1.9, ...lugar },
      { tipo: 'explosao', raio: 2.3, ...lugar },
      { tipo: 'disparo', jogador: 0, projetil: 'esfera', ...lugar, ...frente },
      { tipo: 'estilhaco', projetil: 'flechaDividida', ...lugar },
      { tipo: 'levantou', x: 1, z: 2 },
      { tipo: 'trompa', x: 1, z: 2 },
      { tipo: 'calou', x: 1, z: 2 },
      { tipo: 'limpo', acampamento: 3, x: 1, z: 2 },
      { tipo: 'sentenca', x: 1, z: 2, dirX: 0, dirZ: 1 },
      { tipo: 'quebrou', x: 1, z: 2 },
      { tipo: 'rendeu', jogador: 1, x: 1, z: 2 },
      { tipo: 'sala', qual: 2, estado: 'limpa' },
      { tipo: 'onda', numero: 9, quantos: 155 },
      { tipo: 'poder', jogador: 1, que: { tipo: 'usou', poder: 'aurora', nivel: 2, daSombra: true, ...lugar, ...frente } },
      { tipo: 'poder', jogador: 1, que: { tipo: 'brotou', raio: 2.5, ...lugar, dirX: 0, dirZ: 0 } },
      { tipo: 'poder', jogador: 1, que: { tipo: 'salto', paraX: 3, paraZ: -4, ...lugar } },
      { tipo: 'poder', jogador: 1, que: { tipo: 'feixe', comprimento: 18, largura: 1.15, nivel: 2, ...lugar, ...frente } },
      { tipo: 'poder', jogador: 1, que: { tipo: 'naoDeu', ...lugar } },
    ];
    expect(viajar(criarPartida(), todos).eventos).toEqual(todos);
  });

  // A meta do GDD é 30 KB por segundo pela internet. Hoje passa dela: é para apertar antes de abrir o jogo
  test('elites, ameaças, salas e portas abertas chegam iguais', () => {
    const mundo = criarPartida();
    const capitao = surgir(mundo, 'capitao', 3, 4, { vidaMaxima: 900, elite: true, modificadores: ['partido', 'comandante'], golpe: 2, estado: 'tocando' });
    capitao.vida = 450;
    mundo.arena.abertos = [2, 700];
    mundo.salas = [{ ...SALA, estado: 'lutando', leva: 2, escolha: 'bau' }];
    marcarSentenca(mundo, capitao, 1, true);
    const foto = viajar(mundo, []);
    expect(foto.inimigos[0]).toMatchObject({ tipo: 'capitao', estado: 'tocando', vidaMaxima: 900, elite: true, golpe: 2, modificadores: ['partido', 'comandante'] });
    expect(foto.inimigos[0]!.vida / 900).toBeCloseTo(0.5, 1);
    expect(foto.abertos).toEqual([2, 700]);
    expect(foto.salas).toEqual([{ estado: 'lutando', leva: 2, escolha: 'bau' }]);
    expect(foto.zonas[0]).toMatchObject({ tipo: 'sentenca', duracao: 3 });
  });

  test('a vida de quem passa de 255, elite ou não, chega inteira', () => {
    const mundo = criarPartida();
    surgir(mundo, 'carrasco', 3, 4, { vidaMaxima: 3610, vida: 1800 });
    surgir(mundo, 'capitao', -3, 4, { vidaMaxima: 594, vida: 500 });
    surgir(mundo, 'rato', 6, 4);
    expect(viajar(mundo, []).inimigos.map(({ vida, vidaMaxima, elite }) => ({ vida, vidaMaxima, elite }))).toEqual([
      { vida: 1800, vidaMaxima: 3610, elite: false },
      { vida: 500, vidaMaxima: 594, elite: false },
      { vida: 22, vidaMaxima: 22, elite: false },
    ]);
  });

  test('os poderes em andamento chegam iguais, e o que é só das regras fica', () => {
    for (const poder of PODERES_EM_ORDEM) {
      const mundo = criarPartida(undefined, 3);
      const { jogador } = mundo;
      vestir(mundo, jogador.id, [conjuntosIniciais()[2], conjuntosIniciais()[1], conjuntosIniciais()[0]], undefined, [{ principal: poder, suprema: 'sombra' }, {}, {}]);
      for (let i = 0; i < 8; i++) surgir(mundo, 'rato', Math.sin(i) * 3, 5 + Math.cos(i) * 3, { vida: 900, vidaMaxima: 900 });
      if (poder !== 'sombra') passar(mundo, DT, { suprema: true });
      passar(mundo, 0.5, { miraZ: 5 });
      for (let i = 0; i < 120; i++) {
        avancar(mundo, { ...PARADO, miraZ: 5, presos: i < 70 ? 1 : 0, principal: i === 0 });
        const foto = viajar(mundo, mundo.eventos);
        expect(foto.eu.poderes, poder).toEqual({ ...jogador.poderes, lembrancas: [], feitos: [], atrasada: foto.eu.poderes.atrasada });
        expect(foto.eu.acao?.pose, poder).toBe(jogador.acao?.pose);
        expect(Boolean(foto.eu.poderes.atrasada)).toBe(Boolean(jogador.poderes.atrasada));
        expect(foto.entes.map(({ id, tipo, fase, vezes }) => ({ id, tipo, fase, vezes })), poder).toEqual(mundo.poderes.entes.map(({ id, tipo, fase, vezes }) => ({ id, tipo, fase, vezes })));
        expect(foto.gelos).toHaveLength([...mundo.poderes.frio.values()].filter(({ gelo }) => gelo > 0).length);
        expect(foto.eventos.map((e) => (e.tipo === 'poder' ? e.que.tipo : e.tipo))).toEqual(mundo.eventos.map((e) => (e.tipo === 'poder' ? e.que.tipo : e.tipo)));
      }
    }
  });

  test('quem dorme longe não viaja', () => {
    const mundo = criarPartida();
    surgir(mundo, 'rato', 3, 4);
    surgir(mundo, 'rato', 6, 4, { dormindo: true });
    surgir(mundo, 'rato', 90, 4);
    expect(viajar(mundo, []).inimigos).toHaveLength(1);
  });

  test('com 150 inimigos e golpes sem parar, 15 fotos por segundo ficam abaixo de 46 KB', () => {
    const mundo = criarPartida(undefined, 3);
    mundo.imortal = true;
    manterInimigos(mundo, 150);
    passar(mundo, 10);
    let total = 0;
    for (let i = 0; i < 60; i++) {
      const eventos = passar(mundo, 4 * DT, { atacar: true, principal: true });
      total += enderecar(fotografar(mundo, 1, eventos), mundo.jogador, 1).length;
    }
    expect(mundo.inimigos.length).toBeGreaterThan(140);
    // 60 fotos são quatro segundos
    expect(total / 4 / 1024).toBeLessThan(46);
  });
});
