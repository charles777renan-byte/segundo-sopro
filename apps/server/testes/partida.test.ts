import { describe, expect, test } from 'vitest';
import { avancar, comecarOndas, criarMundo, DT, entrar, type Comandos } from '@segundo-sopro/sim';
import { lerFoto, type Foto } from '@segundo-sopro/rede';
import { PARADO } from '../../../packages/sim/testes/apoio.ts';
import { criarPartida } from '../src/partida.ts';

/** Uma partida com relógio de mentira e o que cada um recebeu. */
function arrumar(quantos = 1) {
  const partida = criarPartida({ semente: () => 7 });
  let agora = 100;
  const fotos: Foto[][] = [];
  const numeros: number[] = [];
  const ids = Array.from({ length: quantos }, (_, i) => {
    fotos.push([]);
    numeros.push(0);
    return partida.entrar((foto) => fotos[i]!.push(lerFoto(foto)));
  });
  const mandar = (i: number, ...lista: Partial<Comandos>[]) => {
    partida.receber(ids[i]!, lista.map((c) => ({ numero: ++numeros[i]!, comandos: { ...PARADO, ...c } })));
    partida.tentar(agora);
  };
  const esperar = (segundos: number) => {
    agora += segundos;
    partida.tentar(agora);
  };
  return { partida, ids, fotos, mandar, esperar };
}

describe('uma partida no servidor', () => {
  test('quem entra recebe uma foto em que ele está', () => {
    const { ids, fotos } = arrumar();
    expect(fotos[0]).toHaveLength(1);
    expect(fotos[0]![0]!.eu.id).toBe(ids[0]);
  });

  test('sozinho, cada comando vira um passo e uma foto na mesma hora', () => {
    const { partida, fotos, mandar, esperar } = arrumar();
    mandar(0, { moverX: 1 });
    expect(partida.mundo.passo).toBe(1);
    expect(fotos[0]!.at(-1)).toMatchObject({ passo: 1, ultimoComando: 1 });
    esperar(DT);
    mandar(0, { moverX: 1 });
    expect(fotos[0]!.at(-1)).toMatchObject({ passo: 2, ultimoComando: 2 });
  });

  test('sem comando, o mundo espera', () => {
    const { partida, esperar } = arrumar();
    esperar(5);
    expect(partida.mundo.passo).toBe(0);
  });

  test('dá a mesma partida que as regras dariam sem servidor', () => {
    const { partida, mandar, esperar } = arrumar();
    const mundo = criarMundo(undefined, 7);
    comecarOndas(mundo);
    const { id } = entrar(mundo);
    for (let i = 0; i < 1200; i++) {
      const comandos = { ...PARADO, atacar: true, moverX: i % 90 < 45 ? 1 : -1, principal: i % 100 === 0 };
      mandar(0, comandos);
      esperar(DT);
      avancar(mundo, { [id]: comandos });
    }
    expect(partida.mundo.passo).toBe(1200);
    expect(partida.mundo.jogadores).toEqual(mundo.jogadores);
    expect(partida.mundo.inimigos).toEqual(mundo.inimigos);
  });

  test('mandar comandos demais não acelera ninguém', () => {
    const { partida, mandar, esperar } = arrumar();
    for (let i = 0; i < 60; i++) {
      mandar(0, ...Array.from({ length: 5 }, () => ({ moverX: 1 })));
      esperar(DT);
    }
    expect(partida.mundo.passo).toBeLessThan(75);
    expect(partida.mundo.jogadores[0]!.x).toBeLessThan(7 * 1.25);
  });

  test('comandos que se juntam não perdem nenhum aperto', () => {
    const { partida, ids } = arrumar();
    const lista = Array.from({ length: 12 }, (_, i) => ({ numero: i + 1, comandos: { ...PARADO, conjunto: i === 0 ? (2 as const) : (0 as const) } }));
    partida.receber(ids[0]!, lista);
    partida.tentar(100);
    expect(partida.mundo.jogadores[0]!.equipamento.arma).toBe('arco');
  });

  test('comando repetido ou antigo não vale de novo', () => {
    const { partida, ids, esperar } = arrumar();
    const comando = { numero: 5, comandos: { ...PARADO, moverX: 1 } };
    partida.receber(ids[0]!, [comando]);
    esperar(DT);
    partida.receber(ids[0]!, [comando, { ...comando, numero: 3 }]);
    esperar(DT);
    expect(partida.mundo.passo).toBe(1);
  });

  test('recomeçar troca de partida, guarda a roupa e aceita o modo de teste', () => {
    const { partida, ids, fotos, mandar, esperar } = arrumar();
    mandar(0, { conjunto: 3 });
    expect(partida.recomecar(ids[0]!, 150)).toBe(true);
    const foto = fotos[0]!.at(-1)!;
    expect(foto).toMatchObject({ partida: 1, passo: 0, modo: 'constante' });
    expect(foto.eu.equipamento.arma).toBe('cajado');
    expect(partida.mundo.imortal).toBe(true);
    esperar(DT);
    mandar(0, {});
    expect(fotos[0]!.at(-1)).toMatchObject({ passo: 1, ultimoComando: 2 });
  });
});

describe('com dois jogadores', () => {
  test('o mundo espera um instante por quem se atrasou, e depois segue', () => {
    const { partida, mandar, esperar } = arrumar(2);
    mandar(0, { moverX: 1 });
    expect(partida.mundo.passo).toBe(0);
    mandar(1, {});
    expect(partida.mundo.passo).toBe(1);
    esperar(DT);
    mandar(0, { moverX: 1 });
    esperar(3 * DT);
    expect(partida.mundo.passo).toBe(2);
  });

  test('quem sumiu não segura os outros', () => {
    const { partida, mandar, esperar } = arrumar(2);
    for (let i = 0; i < 120; i++) {
      mandar(0, { moverX: 1 });
      esperar(DT);
    }
    expect(partida.mundo.passo).toBeGreaterThan(110);
  });

  test('quem sumiu para de andar', () => {
    const { partida, ids, mandar, esperar } = arrumar(2);
    mandar(1, { moverX: 1 });
    for (let i = 0; i < 60; i++) {
      mandar(0, {});
      esperar(DT);
    }
    const sumido = partida.mundo.jogadores.find(({ id }) => id === ids[1])!;
    expect(sumido.velX).toBe(0);
    expect(sumido.x).toBeLessThan(1);
  });

  test('ninguém recomeça a partida dos outros enquanto alguém está de pé', () => {
    const { partida, ids } = arrumar(2);
    expect(partida.recomecar(ids[0]!, 0)).toBe(false);
    for (const jogador of partida.mundo.jogadores) jogador.vida = 0;
    expect(partida.recomecar(ids[0]!, 0)).toBe(true);
    expect(partida.mundo.jogadores.map(({ id }) => id)).toEqual(ids);
  });

  test('quem está há três segundos sem mandar nada não impede de recomeçar', () => {
    const { partida, ids, mandar, esperar } = arrumar(2);
    partida.recomecar(ids[0]!, 150);
    for (let i = 0; i < 300; i++) {
      mandar(0, {});
      esperar(DT);
    }
    expect(partida.recomecar(ids[0]!, 50)).toBe(true);
    expect(partida.mundo.jogadores).toHaveLength(2);
  });

  test('um jogador lento não desacelera o mundo de quem está em dia', () => {
    for (const lento of [10, 15, 30, 45]) {
      const { partida, mandar, esperar } = arrumar(2);
      let resto = 0;
      for (let i = 0; i < 1200; i++) {
        mandar(0, {});
        resto += lento / 60;
        if (resto >= 1) {
          resto--;
          mandar(1, { moverX: 1 });
        }
        for (let parte = 0; parte < 4; parte++) esperar(DT / 4);
      }
      expect(partida.mundo.passo, `${lento} por segundo`).toBeGreaterThan(1140);
    }
  });

  test('os números dos jogadores dão a volta sem repetir quem está na sala', () => {
    const { partida, ids } = arrumar(1);
    for (let i = 0; i < 600; i++) {
      const id = partida.entrar(() => {});
      expect(id).toBeGreaterThan(0);
      expect(id).toBeLessThan(256);
      expect(id).not.toBe(ids[0]);
      partida.sair(id);
    }
  });

  test('cada um recebe a própria ficha, e quem sai some das fotos', () => {
    const { partida, ids, fotos, mandar, esperar } = arrumar(2);
    mandar(0, {});
    mandar(1, {});
    expect(fotos.map((f) => f.at(-1)!.eu.id)).toEqual(ids);
    partida.sair(ids[1]!);
    esperar(DT);
    mandar(0, {});
    expect(fotos[0]!.at(-1)!.jogadores.map(({ id }) => id)).toEqual([ids[0]]);
  });
});
