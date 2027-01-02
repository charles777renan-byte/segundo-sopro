import { describe, expect, test } from 'vitest';
import { ALCANCE_DO_BOTE, atirar, CANTO, FICHAS, promover, RAIO_DO_SABRE, surgir, VELOCIDADE_DA_LAGRIMA, type Arena, type Inimigo } from '../src/index.ts';
import { ferirInimigo } from '../src/dano.ts';
import { avancar, CAMPO_ABERTO, contar, criarPartida, PARADO, type Partida, passar } from './apoio.ts';

function ate(mundo: Partida, quando: () => boolean, segundos = 15): void {
  for (let i = 0; i < segundos * 60 && !quando(); i++) avancar(mundo, PARADO);
  expect(quando()).toBe(true);
}
function imortal(arena: Arena = CAMPO_ABERTO): Partida {
  return Object.assign(criarPartida(arena), { imortal: true });
}
const bater = (mundo: Partida, quem: Inimigo, dano: number, dirX = 0, dirZ = 0) => ferirInimigo(mundo, mundo.jogador.id, quem, { dano }, dirX, dirZ);

describe('Rezadeira', () => {
  function comMorto(): { mundo: Partida; rezadeira: Inimigo } {
    const mundo = imortal();
    const rato = surgir(mundo, 'rato', 3, 10);
    bater(mundo, rato, 999);
    return { mundo, rezadeira: surgir(mundo, 'rezadeira', 0, 10) };
  }

  test('levanta um morto com metade da vida, depois de 4 segundos de canto', () => {
    const { mundo, rezadeira } = comMorto();
    ate(mundo, () => rezadeira.estado === 'cantando');
    passar(mundo, CANTO - 0.2);
    expect(mundo.inimigos).toHaveLength(1);
    passar(mundo, 0.4);
    const levantado = mundo.inimigos.find(({ tipo }) => tipo === 'rato')!;
    expect(levantado.vida).toBe(FICHAS.rato.vida / 2);
    expect(levantado.semSaque).toBe(true);
  });

  test('um golpe cala o canto, e ela demora para recomeçar', () => {
    const { mundo, rezadeira } = comMorto();
    ate(mundo, () => rezadeira.estado === 'cantando');
    bater(mundo, rezadeira, 1);
    expect(mundo.eventos.some(({ tipo }) => tipo === 'calou')).toBe(true);
    passar(mundo, 1);
    expect(rezadeira.estado).not.toBe('cantando');
  });

  test('quem já foi levantado não levanta de novo', () => {
    const { mundo, rezadeira } = comMorto();
    ate(mundo, () => mundo.inimigos.length === 2);
    bater(mundo, mundo.inimigos.find(({ tipo }) => tipo === 'rato')!, 999);
    passar(mundo, 12);
    expect(mundo.inimigos).toEqual([rezadeira]);
  });

  test('nunca mantém mais de seis', () => {
    const mundo = imortal();
    for (let i = 0; i < 12; i++) bater(mundo, surgir(mundo, 'rato', i - 6, 11), 999);
    surgir(mundo, 'rezadeira', 0, 10);
    passar(mundo, 24);
    expect(mundo.inimigos.length).toBeLessThanOrEqual(7);
  });
});

describe('Lobo', () => {
  test('avisa por 0,6 segundo e o bote não passa da marca', () => {
    const mundo = imortal();
    const lobo = surgir(mundo, 'lobo', 0, 5);
    ate(mundo, () => lobo.estado === 'preparando');
    let passos = 0;
    while (lobo.estado === 'preparando') (avancar(mundo, PARADO), passos++);
    expect(passos / 60).toBeCloseTo(0.6, 1);
    const { x, z } = lobo;
    mundo.jogador.x = 15;
    while (lobo.estado === 'atacando') avancar(mundo, PARADO);
    expect(Math.hypot(lobo.x - x, lobo.z - z)).toBeLessThan(ALCANCE_DO_BOTE + 0.3);
  });

  test('em trio, cada um vem de um lado', () => {
    const mundo = imortal();
    const lobos = [0, 1, 2].map((i) => surgir(mundo, 'lobo', i - 1, 12));
    for (const lobo of lobos) lobo.recarga = 99;
    passar(mundo, 4);
    const angulos = lobos.map(({ x, z }) => Math.atan2(x, z));
    for (const [a, b] of [[0, 1], [1, 2], [0, 2]] as const) {
      const entre = Math.abs(Math.atan2(Math.sin(angulos[a]! - angulos[b]!), Math.cos(angulos[a]! - angulos[b]!)));
      expect(entre).toBeGreaterThan(1);
    }
  });
});

describe('Capitão sem bandeira', () => {
  test('com 70% e 35% da vida, toca a trompa e chama três desertores', () => {
    const mundo = imortal();
    const capitao = surgir(mundo, 'capitao', 0, 10);
    for (const parte of [0.69, 0.34]) {
      capitao.vida = capitao.vidaMaxima * parte;
      const antes = mundo.inimigos.length;
      ate(mundo, () => capitao.estado === 'tocando');
      passar(mundo, 1.6);
      expect(mundo.inimigos.length).toBe(antes + 3);
    }
    passar(mundo, 6);
    expect(mundo.inimigos.length).toBe(7);
  });

  test('acertá-lo durante o toque cancela os reforços', () => {
    const mundo = imortal();
    const capitao = surgir(mundo, 'capitao', 0, 10);
    capitao.vida = capitao.vidaMaxima * 0.6;
    ate(mundo, () => capitao.estado === 'tocando');
    bater(mundo, capitao, 1);
    passar(mundo, 3);
    expect(mundo.inimigos).toHaveLength(1);
  });

  test('o sabre só fere dentro da marca', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    const capitao = surgir(mundo, 'capitao', 0, 2.5);
    ate(mundo, () => capitao.estado === 'preparando');
    Object.assign(mundo.jogador, { x: capitao.alvoX + RAIO_DO_SABRE + 1, z: capitao.alvoZ });
    passar(mundo, 1.1);
    expect(mundo.jogador.vida).toBe(100);
  });
});

describe('as almas', () => {
  test('o Sussurro passa por dentro dos outros inimigos', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    const sussurro = surgir(mundo, 'sussurro', 10, 10);
    const espantalho = surgir(mundo, 'espantalho', 10, 10);
    for (const i of [sussurro, espantalho]) i.atordoado = 5;
    passar(mundo, 1);
    expect(Math.hypot(sussurro.x - espantalho.x, sussurro.z - espantalho.z)).toBeLessThan(0.1);
  });

  test('a lágrima atravessa paredes e some depois de 12 metros', () => {
    const muro: Arena = { ...CAMPO_ABERTO, obstaculos: [{ tipo: 'parede', x: 0, z: 5, meiaLargura: 4, meiaProfundidade: 1 }] };
    const mundo = criarPartida(muro);
    Object.assign(mundo.jogador, { x: 0, z: 1 });
    atirar(mundo, 'lagrima', 0, { x: 0, z: 10, olharX: 0, olharZ: -1 }, { velocidade: VELOCIDADE_DA_LAGRIMA, dano: 14 });
    passar(mundo, 3);
    expect(mundo.jogador.vida).toBe(86);

    Object.assign(mundo.jogador, { x: 0, z: -6 });
    atirar(mundo, 'lagrima', 0, { x: 0, z: 10, olharX: 0, olharZ: -1 }, { velocidade: VELOCIDADE_DA_LAGRIMA, dano: 14 });
    passar(mundo, 4);
    expect(mundo.jogador.vida).toBe(86);
    expect(mundo.projeteis).toHaveLength(0);
  });
});

describe('modificadores de elite', () => {
  function elite(modificador: Inimigo['modificadores'][number], tipo: Inimigo['tipo'] = 'espantalho') {
    const mundo = criarPartida(CAMPO_ABERTO);
    const inimigo = surgir(mundo, tipo, 0, 10);
    promover(mundo, inimigo);
    inimigo.modificadores = [modificador];
    return { mundo, inimigo };
  }

  test('um elite tem mais vida e um modificador', () => {
    const { inimigo } = elite('vingativo');
    expect(inimigo.vida).toBeGreaterThan(FICHAS.espantalho.vida * 3);
    expect(inimigo.elite).toBe(true);
  });

  test('Vingativo explode dois segundos depois de cair, com aviso', () => {
    const { mundo, inimigo } = elite('vingativo');
    Object.assign(mundo.jogador, { x: 0, z: 9 });
    bater(mundo, inimigo, 9999);
    expect(mundo.zonas.map(({ tipo }) => tipo)).toEqual(['vinganca']);
    passar(mundo, 1.9);
    expect(mundo.jogador.vida).toBe(100);
    passar(mundo, 0.2);
    expect(mundo.jogador.vida).toBeLessThan(80);
  });

  test('Partido vira dois menores, que não rendem nem se partem', () => {
    const { mundo, inimigo } = elite('partido');
    bater(mundo, inimigo, 9999);
    expect(mundo.inimigos).toHaveLength(2);
    for (const metade of [...mundo.inimigos]) {
      expect(metade.semSaque).toBe(true);
      bater(mundo, metade, 9999);
    }
    expect(mundo.inimigos).toHaveLength(0);
  });

  test('Blindado só recebe o dano cheio pelas costas', () => {
    const { mundo, inimigo } = elite('blindado');
    mundo.jogador.atributos.chanceDeCritico = 0;
    Object.assign(inimigo, { olharX: 0, olharZ: -1 });
    const cheia = inimigo.vida;
    bater(mundo, inimigo, 20, 0, 1);
    expect(cheia - inimigo.vida).toBeCloseTo(7);
    bater(mundo, inimigo, 20, 0, -1);
    expect(cheia - inimigo.vida).toBeCloseTo(27);
  });

  test('Vampírico se cura quando fere', () => {
    const { mundo, inimigo } = elite('vampirico', 'rato');
    Object.assign(inimigo, { vida: 10, z: 1.2 });
    ate(mundo, () => mundo.jogador.vida < 100);
    expect(inimigo.vida).toBeGreaterThan(10);
  });

  test('Comandante apressa quem está perto', () => {
    const { mundo } = elite('comandante');
    const perto = surgir(mundo, 'rato', 1, 10);
    const longe = surgir(mundo, 'rato', 19, 19);
    avancar(mundo, PARADO);
    avancar(mundo, PARADO);
    expect([perto.apressado > 0, longe.apressado > 0]).toEqual([true, false]);
  });
});

describe('Carrasco', () => {
  const pilar = (x: number, z: number) => ({ tipo: 'pilar' as const, x, z, meiaLargura: 0.8, meiaProfundidade: 0.8 });
  const patio = (): Arena => ({ meiaLargura: 15, meiaProfundidade: 15, obstaculos: [pilar(5, 5), pilar(-5, 5), pilar(5, -5), pilar(-5, -5)] });

  /** Ele parado no centro, no instante em que marca alguém com a Sentença. */
  function marcado(x: number, z: number, vida = 1) {
    const mundo = criarPartida(patio());
    const carrasco = surgir(mundo, 'carrasco', 0, 0);
    Object.assign(carrasco, { fase: 3, vida: carrasco.vidaMaxima * vida, espera: 99 });
    Object.assign(mundo.jogador, { x, z });
    ate(mundo, () => mundo.zonas.some(({ tipo }) => tipo === 'sentenca'), 1);
    return { mundo, carrasco };
  }

  test('a Sentença avisa por 3 segundos, segue o jogador e tira 70', () => {
    const { mundo } = marcado(0, 10);
    passar(mundo, 1.5);
    Object.assign(mundo.jogador, { x: 10, z: 0 });
    passar(mundo, 1.3);
    expect(mundo.jogador.vida).toBe(100);
    passar(mundo, 0.4);
    expect(mundo.jogador.vida).toBe(30);
  });

  test('atrás de um pilar ela não acerta, e o pilar fica', () => {
    const { mundo } = marcado(8, 8);
    passar(mundo, 3.2);
    expect(mundo.jogador.vida).toBe(100);
    expect(mundo.arena.abertos ?? []).toHaveLength(0);
  });

  test('na metade da vida ela quebra o pilar usado, mas o último sempre fica', () => {
    const { mundo, carrasco } = marcado(8, 8, 0.4);
    passar(mundo, 3.2);
    expect(mundo.jogador.vida).toBe(100);
    expect(mundo.arena.abertos).toEqual([0]);
    mundo.arena.abertos = [0, 1, 2];
    Object.assign(carrasco, { x: 0, z: 0, fase: 3, recarga: 0, estado: 'perseguindo' });
    Object.assign(mundo.jogador, { x: -8, z: -8 });
    ate(mundo, () => mundo.zonas.some(({ tipo }) => tipo === 'sentenca'), 1);
    passar(mundo, 3.2);
    expect(mundo.arena.abertos).toHaveLength(3);
  });

  test('as cordas prendem, e as botas soltam', () => {
    const mundo = imortal();
    mundo.jogador.preso = 1.5;
    passar(mundo, 0.5, { moverX: 1 });
    expect(mundo.jogador.x).toBe(0);
    passar(mundo, 0.1, { moverX: 1, botas: true });
    expect(mundo.jogador.preso).toBe(0);
  });

  test('a plateia nunca passa de 24 sussurros', () => {
    const mundo = imortal(patio());
    surgir(mundo, 'carrasco', 0, 0);
    Object.assign(mundo.jogador, { x: 0, z: 9 });
    passar(mundo, 120);
    const sussurros = mundo.inimigos.filter(({ tipo }) => tipo === 'sussurro').length;
    expect(sussurros).toBeGreaterThanOrEqual(12);
    expect(sussurros).toBeLessThanOrEqual(24);
  });

  test('no fim ele se rende: não morre, não luta mais, e a plateia some', () => {
    const mundo = criarPartida(patio());
    const carrasco = surgir(mundo, 'carrasco', 0, 0);
    surgir(mundo, 'sussurro', 4, 0);
    Object.assign(mundo.jogador, { x: 0, z: 3 });
    bater(mundo, carrasco, 99999);
    expect(mundo.inimigos).toEqual([carrasco]);
    expect(contar(mundo.eventos, 'rendeu')).toBe(1);
    bater(mundo, carrasco, 99999);
    passar(mundo, 20);
    expect(mundo.inimigos[0]!.estado).toBe('rendido');
    expect(mundo.jogador.vida).toBe(100);
  });
});

describe('portas trancadas', () => {
  const parede = (x: number) => ({ tipo: 'parede' as const, x, z: 3, meiaLargura: 8.5, meiaProfundidade: 6 });
  /** Um corredor de três metros, com a porta no fundo. */
  const corredor = (): Arena => ({ ...CAMPO_ABERTO, obstaculos: [{ tipo: 'porta', x: 0, z: 6.5, meiaLargura: 1.5, meiaProfundidade: 0.5 }, parede(-10), parede(10)] });

  test('ninguém atravessa empurrado contra elas', () => {
    for (const tipo of ['rato', 'rezadeira', 'arqueiro', 'lobo'] as const) {
      const mundo = imortal(corredor());
      for (let i = 0; i < 4; i++) surgir(mundo, tipo, ((i % 3) - 1) * 0.9, 4 + (i % 2) * 0.9, { vidaMaxima: 1e6 });
      for (let i = 0; i < 1800; i++) {
        // Contra os cantos, que é onde a porta e a parede empurram juntas
        const canto = i % 600 < 300 ? 1 : -1;
        avancar(mundo, { ...PARADO, moverX: canto, moverZ: 1, miraX: canto * 1.5, miraZ: 7, atacar: true, principal: true, suprema: true, botas: i % 40 === 0 });
        mundo.jogador.sopro = 100;
        for (const { x, z } of mundo.inimigos) expect(z > 6.5 && Math.abs(x) < 12, `${tipo} no passo ${i}`).toBe(false);
      }
    }
  });

  test('as metades de um elite partido nascem do lado de cá', () => {
    const porta = { tipo: 'porta' as const, x: 5.5, z: 0, meiaLargura: 0.5, meiaProfundidade: 20 };
    const mundo = imortal({ ...CAMPO_ABERTO, obstaculos: [porta] });
    // Espremido contra ela pelo jogador
    const elite = surgir(mundo, 'arqueiro', 4.95, 0);
    promover(mundo, elite);
    elite.modificadores = ['partido'];
    bater(mundo, elite, 99999);
    expect(mundo.inimigos).toHaveLength(2);
    passar(mundo, 1);
    for (const { x } of mundo.inimigos) expect(x).toBeLessThan(5);
  });

  test('quem entra em um vão mais estreito que o corpo consegue sair', () => {
    // Um caixote a meio metro da parede, e um rato atrás dele
    const caixote = { tipo: 'objeto' as const, x: 0, z: 4, meiaLargura: 0.5, meiaProfundidade: 0.5 };
    const mundo = imortal({ ...CAMPO_ABERTO, obstaculos: [caixote, { tipo: 'parede', x: 0, z: 6, meiaLargura: 10, meiaProfundidade: 1 }] });
    const rato = surgir(mundo, 'rato', 0.1, 4.75);
    Object.assign(mundo.jogador, { x: 8, z: 0 });
    ate(mundo, () => Math.hypot(rato.x - 8, rato.z) < 2, 6);
  });

  test('os reforços do Capitão nascem do lado de cá', () => {
    for (let semente = 1; semente < 12; semente++) {
      const mundo = Object.assign(criarPartida({ ...CAMPO_ABERTO, obstaculos: [{ tipo: 'porta', x: 0, z: 6.5, meiaLargura: 20, meiaProfundidade: 0.5 }] }, semente), { imortal: true });
      const capitao = surgir(mundo, 'capitao', 0, 4);
      capitao.vida = capitao.vidaMaxima * 0.6;
      ate(mundo, () => mundo.inimigos.length === 4);
      for (const { z } of mundo.inimigos) expect(z).toBeLessThan(6);
    }
  });
});
