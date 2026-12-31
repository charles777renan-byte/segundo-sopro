import type { InstancedBufferGeometry, Mesh } from 'three';
import { describe, expect, test } from 'vitest';
import { conjuntosIniciais, DT, vestir, type Comandos, type Evento } from '@segundo-sopro/sim';
import { enderecar, fotografar, lerFoto, type ComandoNumerado, type Modo } from '@segundo-sopro/rede';
import { PARADO } from '../../../packages/sim/testes/apoio.ts';
import { criarPartida } from '../../server/src/partida.ts';
import guia from '../src/arte/imagens/guia.json' with { type: 'json' };
import { criarEfeitos } from '../src/efeitos.ts';
import { animarHeroi } from '../src/quadros.ts';
import { criarPartidaRemota } from '../src/rede/partida.ts';
import { folhaVazia, SEM_MARCAS } from './falsos.ts';

/** Um navegador ligado a um servidor de verdade, com o atraso em passos que o teste quiser, para cada lado. */
function ligar({ atraso = 0, semente = 7 }: { atraso?: number; semente?: number } = {}) {
  const servidor = criarPartida({ semente: () => semente });
  let passo = 0;
  const correio: { quando: number; entregar: () => void }[] = [];
  const mandar = (entregar: () => void) => correio.push({ quando: passo + atraso, entregar });
  let recomecos = 0;
  const novo = () =>
    criarPartidaRemota({
      enviar: (lista: ComandoNumerado[]) => mandar(() => servidor.receber(id, lista)),
      aoTrocar: () => recomecos++,
    });
  const remota = novo();
  let mudo = false;
  let segurando = false;
  const seguras: Uint8Array[] = [];
  const id = servidor.entrar((bytes) => mandar(() => mudo || (segurando ? seguras.push(bytes) : remota.receber(lerFoto(bytes)))));
  const entregar = () => {
    while (correio[0] && correio[0].quando <= passo) correio.shift()!.entregar();
  };
  entregar();
  /** Um passo dos dois lados. Responde o que o navegador mostraria. */
  const passar = (comandos: Partial<Comandos> = {}): Evento[] => {
    const eventos = remota.passar({ ...PARADO, ...comandos });
    entregar();
    servidor.tentar(passo * DT);
    entregar();
    passo++;
    return eventos;
  };
  return {
    servidor,
    remota,
    passar,
    id,
    recomecar: (modo: Modo) => servidor.recomecar(id, modo),
    calar: (sim: boolean) => (mudo = sim),
    /** Guarda as fotos e, ao soltar, entrega todas de uma vez. */
    segurar: (sim: boolean) => {
      segurando = sim;
      if (!sim) for (const bytes of seguras.splice(0)) remota.receber(lerFoto(bytes));
    },
    recomecos: () => recomecos,
  };
}

const nosso = ({ servidor }: ReturnType<typeof ligar>) => servidor.mundo.jogadores[0]!;
const esperarFotos = (jogo: ReturnType<typeof ligar>) => {
  for (let i = 0; i < 30 && !jogo.remota.vista; i++) jogo.passar();
};

describe('o próprio jogador', () => {
  test('a tecla 2 veste na hora o que está guardado, e não o conjunto do começo', () => {
    const jogo = ligar({ atraso: 8 });
    esperarFotos(jogo);
    const [um, dois, tres] = conjuntosIniciais();
    const misturado = { ...dois, equipamento: { ...dois.equipamento, peito: 'arcanista' as const } };
    vestir(jogo.servidor.mundo, jogo.id, [um, misturado, tres]);
    jogo.remota.vestir([um, misturado, tres]);
    jogo.passar({ conjunto: 2 });
    expect(jogo.remota.vista!.jogador.equipamento).toEqual(misturado.equipamento);
    // E continua depois que o servidor confirma
    for (let i = 0; i < 40; i++) jogo.passar();
    expect(jogo.remota.vista!.jogador.equipamento).toEqual(misturado.equipamento);
  });

  test('anda no mesmo passo do aperto, mesmo com atraso', () => {
    const jogo = ligar({ atraso: 5 });
    esperarFotos(jogo);
    const antes = jogo.remota.vista!.jogador.x;
    jogo.passar({ moverX: 1 });
    expect(jogo.remota.vista!.jogador.x).toBeGreaterThan(antes);
    expect(nosso(jogo).x).toBe(antes);
  });

  test('o que foi adiantado bate com o servidor, sem correção, com qualquer atraso', () => {
    for (const atraso of [0, 1, 4]) {
      const jogo = ligar({ atraso });
      esperarFotos(jogo);
      const adiantado: number[] = [];
      const real: number[] = [];
      for (let i = 0; i < 400; i++) {
        const botas = i % 90 === 10;
        jogo.passar({ moverX: Math.sin(i / 20), moverZ: Math.cos(i / 33), botas, atacar: i % 60 < 30, conjunto: i === 200 ? 3 : 0 });
        adiantado.push(jogo.remota.vista!.jogador.x);
        real.push(nosso(jogo).x);
      }
      // O servidor passa pelos mesmos lugares, um pouco depois
      const depois = real.findIndex((x) => x === adiantado[100]) - 100;
      expect(depois).toBeGreaterThanOrEqual(0);
      expect(depois).toBeLessThanOrEqual(atraso + 1);
      for (let i = 100; i < 380; i++) expect(real[i + depois]).toBeCloseTo(adiantado[i]!, 9);
    }
  });

  test('uma diferença é corrigida aos poucos, sem pulo', () => {
    const jogo = ligar();
    esperarFotos(jogo);
    for (let i = 0; i < 20; i++) jogo.passar();
    nosso(jogo).x += 0.6;
    let antes = jogo.remota.vista!.jogador.x;
    for (let i = 0; i < 60; i++) {
      jogo.passar();
      const { x, xAnterior } = jogo.remota.vista!.jogador;
      expect(Math.abs(x - antes)).toBeLessThan(0.2);
      // O desenho desliza de um lugar ao outro: as pontas precisam se encontrar
      expect(xAnterior).toBeCloseTo(antes, 9);
      antes = x;
    }
    expect(antes).toBeCloseTo(nosso(jogo).x, 3);
  });

  test('golpe e habilidade aparecem na hora, e uma vez só', () => {
    const jogo = ligar({ atraso: 4 });
    esperarFotos(jogo);
    const vistos: Evento[] = [];
    let noServidor = 0;
    for (let i = 0; i < 300; i++) {
      const eventos = jogo.passar({ atacar: true, botas: i === 0 });
      if (i === 0) expect(eventos.map((e) => e.tipo)).toContain('habilidade');
      vistos.push(...eventos);
      noServidor += jogo.servidor.mundo.eventos.filter((e) => e.tipo === 'golpe').length;
    }
    expect(vistos.filter((e) => e.tipo === 'habilidade')).toHaveLength(1);
    const golpes = vistos.filter((e) => e.tipo === 'golpe').length;
    expect(golpes).toBeGreaterThan(5);
    expect(Math.abs(golpes - noServidor)).toBeLessThanOrEqual(1);
  });

  test('o que só o servidor sabe também aparece: marcar uma presa', () => {
    const jogo = ligar({ atraso: 2 });
    esperarFotos(jogo);
    jogo.recomecar(50);
    const vistos: Evento[] = [];
    for (let i = 0; i < 900; i++) {
      const presa = jogo.remota.vista!.inimigos[0];
      const mira = presa ? { miraX: presa.x, miraZ: presa.z } : {};
      vistos.push(...jogo.passar({ conjunto: i === 0 ? 2 : 0, peito: i % 60 === 0, elmo: i % 60 === 30, ...mira }));
    }
    const marcou = vistos.filter((e) => e.tipo === 'habilidade' && e.id === 'marcar');
    expect(marcou.length).toBeGreaterThan(0);
  });
});

describe('o resto do mundo', () => {
  test('os inimigos aparecem onde estavam no servidor, no máximo dois passos antes', () => {
    const jogo = ligar();
    esperarFotos(jogo);
    jogo.recomecar(50);
    for (let i = 0; i < 300; i++) jogo.passar({ atacar: true });
    const { vista } = jogo.remota;
    expect(vista!.inimigos.length).toBeGreaterThan(30);
    expect(jogo.servidor.mundo.passo - vista!.passo).toBeLessThanOrEqual(2);
  });

  test('cada inimigo continua sendo o mesmo de um passo para o outro, e desliza', () => {
    const jogo = ligar();
    esperarFotos(jogo);
    jogo.recomecar(50);
    for (let i = 0; i < 200; i++) jogo.passar();
    const antes = jogo.remota.vista!.inimigos.map((inimigo) => ({ inimigo, id: inimigo.id, x: inimigo.x }));
    jogo.passar();
    for (const { inimigo, id, x } of antes) {
      const agora = jogo.remota.vista!.inimigos.find((outro) => outro.id === id);
      expect(agora).toBe(inimigo);
      expect(agora!.xAnterior).toBe(x);
    }
  });

  test('quem some fica sem vida, para o quadro do alvo não mostrar vida de quem caiu', () => {
    const jogo = ligar();
    esperarFotos(jogo);
    jogo.recomecar(50);
    for (let i = 0; i < 200; i++) jogo.passar();
    const inimigo = jogo.remota.vista!.inimigos[0]!;
    jogo.servidor.mundo.inimigos = jogo.servidor.mundo.inimigos.filter(({ id }) => id !== inimigo.id);
    for (let i = 0; i < 3; i++) jogo.passar();
    expect(inimigo.vida).toBe(0);
  });

  test('sem fotos, tudo para no lugar e o jogador para depois de um instante; quando voltam, alcança', () => {
    const jogo = ligar();
    esperarFotos(jogo);
    jogo.recomecar(50);
    for (let i = 0; i < 200; i++) jogo.passar({ moverX: 1 });
    jogo.calar(true);
    for (let i = 0; i < 200; i++) jogo.passar({ moverX: -1 });
    const { vista } = jogo.remota;
    for (const { x, xAnterior } of vista!.inimigos) expect(xAnterior).toBe(x);
    expect(vista!.jogador.xAnterior).toBe(vista!.jogador.x);
    jogo.calar(false);
    // Com o navegador parado de mandar, uma foto nova precisa chegar para ele voltar
    jogo.remota.receber(ultimaFoto(jogo));
    for (let i = 0; i < 120; i++) jogo.passar({ moverX: -1 });
    expect(jogo.servidor.mundo.passo - vista!.passo).toBeLessThanOrEqual(3);
    expect(jogo.remota.vista!.jogador.x).toBeCloseTo(nosso(jogo).x, 0);
  });

  test('fotos que chegam em montes não deixam a vista para trás', () => {
    const jogo = ligar();
    esperarFotos(jogo);
    for (let volta = 0; volta < 5; volta++) {
      jogo.calar(true);
      for (let i = 0; i < 8; i++) jogo.passar();
      jogo.calar(false);
      for (let i = 0; i < 100; i++) jogo.passar();
    }
    expect(jogo.servidor.mundo.passo - jogo.remota.vista!.passo).toBeLessThanOrEqual(2);
  });

  test('nenhum acontecimento do servidor se perde', () => {
    const jogo = ligar({ atraso: 3 });
    esperarFotos(jogo);
    jogo.recomecar(150);
    const contar = (eventos: readonly Evento[]) => eventos.filter((e) => e.tipo === 'abate' || e.tipo === 'acerto').length;
    let [la, aqui] = [0, 0];
    for (let i = 0; i < 1200; i++) {
      aqui += contar(jogo.passar({ atacar: i < 1100, principal: i < 1100 }));
      la += contar(jogo.servidor.mundo.eventos);
    }
    expect(la).toBeGreaterThan(50);
    expect(aqui).toBe(la);
  });
});

describe('o desenho em cima da vista', () => {
  /** Os quadros por que o herói passa depois de um aperto. */
  function quadros(folha: 'guardiao' | 'cacador', conjunto: 1 | 2, aperto: Partial<Comandos>): string[] {
    const jogo = ligar();
    esperarFotos(jogo);
    for (let i = 0; i < 40; i++) jogo.passar({ conjunto: i === 0 ? conjunto : 0 });
    const animar = animarHeroi(guia);
    const { animacoes, porDirecao } = guia[folha];
    const vistos: string[] = [];
    for (let i = 0; i < 60; i++) {
      jogo.passar(i === 0 ? aperto : {});
      const coluna = animar(jogo.remota.vista!.jogador, DT) % porDirecao;
      const [nome, [inicio]] = Object.entries(animacoes).find(([, [i0, n]]) => coluna >= i0! && coluna < i0! + n!)!;
      const quadro = `${nome}${coluna - inicio!}`;
      if (vistos.at(-1) !== quadro) vistos.push(quadro);
    }
    return vistos;
  }

  test('o rolamento passa por todos os quadros', () => {
    const vistos = quadros('cacador', 2, { botas: true });
    expect(vistos.filter((nome) => nome.startsWith('rolamento'))).toHaveLength(6);
  });

  test('depois do golpe, a espada é recolhida', () => {
    expect(quadros('guardiao', 1, { atacar: true }).join(' ')).toMatch(/recolher.0 recolher.1 parado/);
  });

  test('a espadada acende estrelas, mesmo com o acerto chegando depois do golpe', () => {
    const jogo = ligar({ atraso: 1 });
    esperarFotos(jogo);
    jogo.recomecar(150);
    const efeitos = criarEfeitos({ explosao: folhaVazia('explosao') });
    const malha = efeitos.grupo.getObjectByName('estrelas') as Mesh<InstancedBufferGeometry>;
    let estrelas = 0;
    for (let i = 0; i < 700; i++) {
      const eventos = jogo.passar({ atacar: true });
      const { jogador } = jogo.remota.vista!;
      for (const evento of eventos) efeitos.ouvir(evento, jogador);
      efeitos.atualizar(jogador, DT, SEM_MARCAS);
      estrelas = Math.max(estrelas, malha.geometry.instanceCount);
    }
    expect(estrelas).toBeGreaterThan(0);
    expect(estrelas).toBeLessThanOrEqual(12);
  });

  test('os outros jogadores continuam sendo os mesmos de um passo para o outro', () => {
    const jogo = ligar();
    esperarFotos(jogo);
    const outro = jogo.servidor.entrar(() => {});
    for (let i = 0; i < 10; i++) jogo.passar();
    const antes = jogo.remota.vista!.outros[0]!;
    expect(antes.id).toBe(outro);
    jogo.passar();
    expect(jogo.remota.vista!.outros[0]).toBe(antes);
  });
});

describe('atrasos', () => {
  test('uma aba escondida não guarda fotos sem fim, nem despeja tudo ao voltar', () => {
    const jogo = ligar();
    esperarFotos(jogo);
    const golpe: Evento = { tipo: 'impacto', raio: 1, x: 0, z: 0 };
    const eu = nosso(jogo);
    for (let i = 0; i < 3600; i++) {
      jogo.servidor.mundo.passo++;
      jogo.remota.receber(lerFoto(enderecar(fotografar(jogo.servidor.mundo, 0, [golpe]), eu, 0)));
    }
    const eventos = jogo.remota.passar(PARADO);
    expect(eventos.length).toBeLessThanOrEqual(60);
    expect(jogo.servidor.mundo.passo - jogo.remota.vista!.passo).toBeLessThanOrEqual(2);
  });

  test('depois de um engasgo, a vista volta para perto do servidor em um décimo de segundo', () => {
    const jogo = ligar();
    esperarFotos(jogo);
    for (let i = 0; i < 30; i++) jogo.passar();
    for (let i = 0; i < 5; i++) {
      jogo.servidor.mundo.passo++;
      jogo.remota.receber(ultimaFoto(jogo, 0));
    }
    for (let i = 0; i < 6; i++) jogo.passar();
    expect(jogo.servidor.mundo.passo - jogo.remota.vista!.passo).toBeLessThanOrEqual(3);
  });

  test('um golpe adiantado não aparece de novo quando a foto dele demora a ser mostrada', () => {
    const jogo = ligar();
    esperarFotos(jogo);
    let [aqui, la] = [0, 0];
    for (let i = 0; i < 600; i++) {
      // De tempo em tempo, as fotos chegam todas juntas
      jogo.segurar(i % 100 < 18);
      aqui += jogo.passar({ atacar: true }).filter((e) => e.tipo === 'golpe').length;
      la += jogo.servidor.mundo.eventos.filter((e) => e.tipo === 'golpe').length;
    }
    expect(la).toBeGreaterThan(10);
    expect(Math.abs(aqui - la)).toBeLessThanOrEqual(1);
  });
});

describe('recomeçar', () => {
  test('avisa uma vez, limpa a partida anterior e os comandos continuam valendo', () => {
    const jogo = ligar({ atraso: 3 });
    esperarFotos(jogo);
    for (let i = 0; i < 100; i++) jogo.passar({ moverX: 1 });
    expect(jogo.recomecos()).toBe(0);
    jogo.recomecar(50);
    for (let i = 0; i < 20; i++) jogo.passar();
    expect(jogo.recomecos()).toBe(1);
    expect(jogo.remota.vista!.passo).toBeLessThan(40);
    const antes = jogo.remota.vista!.jogador.x;
    for (let i = 0; i < 30; i++) jogo.passar({ moverX: 1 });
    expect(jogo.remota.vista!.jogador.x).toBeGreaterThan(antes + 1);
    expect(nosso(jogo).x).toBeGreaterThan(antes + 1);
  });
});

/** A foto que o servidor mandaria agora. */
function ultimaFoto(jogo: ReturnType<typeof ligar>, partida = 1) {
  const { mundo } = jogo.servidor;
  const eu = nosso(jogo);
  return lerFoto(enderecar(fotografar(mundo, partida, []), eu, Number.MAX_SAFE_INTEGER % 2 ** 32));
}
