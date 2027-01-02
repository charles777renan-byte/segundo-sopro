import { describe, expect, test } from 'vitest';
import { CONJUNTOS, HABILIDADES, habilidadeDoBotao, maosCom, SOPRO_MAXIMO, surgir, vestir, VIDA_DO_JOGADOR, type Arena, type Botao, type Inimigo, type TipoDeInimigo } from '../src/index.ts';
import { avancar, CAMPO_ABERTO, contar, criarPartida, PARADO, type Partida, passar, trocarDeArma } from './apoio.ts';

const [GUARDIAO, CACADOR, ARCANISTA] = [0, 1, 2] as const;
const BOTOES = ['principal', 'suprema', 'peito', 'elmo', 'botas'] as const;

function com(conjunto: 0 | 1 | 2, arena: Arena = CAMPO_ABERTO): Partida {
  const mundo = criarPartida(arena);
  mundo.jogador.equipamento = { ...CONJUNTOS[conjunto] };
  mundo.jogador.atributos.chanceDeCritico = 0;
  return mundo;
}

/** Um inimigo que não reage nem cai, para medir só o efeito das habilidades. */
function alvo(mundo: Partida, x: number, z: number, tipo: TipoDeInimigo = 'rato'): Inimigo {
  const inimigo = surgir(mundo, tipo, x, z);
  inimigo.vida = 1000;
  inimigo.atordoado = 1000;
  return inimigo;
}

/** Aperta um botão por um instante e deixa o tempo correr. */
function usar(mundo: Partida, botao: Botao, segundos = 0.5, mira: { miraX?: number; miraZ?: number } = {}) {
  return [...passar(mundo, 0.05, { [botao]: true, ...mira }), ...passar(mundo, segundos, mira)];
}

const perdida = (inimigo: Inimigo) => 1000 - inimigo.vida;

describe('peças e habilidades', () => {
  test('as roupas de teste somam quinze habilidades diferentes', () => {
    const todas = CONJUNTOS.flatMap((c) => BOTOES.map((b) => habilidadeDoBotao(c, b)));
    expect(new Set(todas).size).toBe(15);
  });

  test('peças de linhas diferentes podem ser misturadas', () => {
    const mundo = com(CACADOR);
    mundo.jogador.equipamento.botas = 'arcanista';
    expect(habilidadeDoBotao(mundo.jogador.equipamento, 'botas')).toBe('teleporte');
    expect(habilidadeDoBotao(mundo.jogador.equipamento, 'principal')).toBe('flechaDividida');
  });

  test('a tecla troca a arma da mão pela reserva, e de volta', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    expect(mundo.jogador.equipamento).toEqual(CONJUNTOS[0]);
    expect(contar(trocarDeArma(mundo), 'troca')).toBe(1);
    expect(mundo.jogador).toMatchObject({ mao: 2, equipamento: CONJUNTOS[1] });
    passar(mundo, 0.5);
    trocarDeArma(mundo);
    expect(mundo.jogador).toMatchObject({ mao: 1, equipamento: CONJUNTOS[0] });
  });

  test('a reserva pode ser do mesmo tipo da arma da mão', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    vestir(mundo, mundo.jogador.id, maosCom('arco', 'arco'));
    expect(contar(trocarDeArma(mundo), 'troca')).toBe(1);
    expect(mundo.jogador).toMatchObject({ mao: 2, equipamento: { arma: 'arco' } });
  });

  test('sem reserva, a tecla não faz nada, nem depois', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    vestir(mundo, mundo.jogador.id, maosCom('espada'));
    expect(contar(trocarDeArma(mundo), 'troca')).toBe(0);
    vestir(mundo, mundo.jogador.id, maosCom('espada', 'arco'));
    expect(contar(passar(mundo, 0.5), 'troca')).toBe(0);
  });

  test('quem perde a reserva que estava na mão fica com a outra', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    trocarDeArma(mundo);
    vestir(mundo, mundo.jogador.id, maosCom('cajado'));
    expect(mundo.jogador).toMatchObject({ mao: 1, equipamento: { arma: 'cajado' } });
  });

  test('quem põe outra arma na mão pela bolsa, no meio do golpe, larga o golpe', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    passar(mundo, 0.05, { atacar: true });
    expect(mundo.jogador.acao).toBeDefined();
    vestir(mundo, mundo.jogador.id, maosCom('espada'));
    expect(mundo.jogador.acao).toBeDefined();
    vestir(mundo, mundo.jogador.id, maosCom('arco'));
    expect(mundo.jogador.acao).toBeUndefined();
  });

  test('não dá para trocar no meio de um golpe', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    passar(mundo, 0.05, { atacar: true });
    trocarDeArma(mundo, 0.05);
    expect(mundo.jogador.equipamento).toEqual(CONJUNTOS[0]);
  });
});

describe('trocar lutando', () => {
  test('com o ataque segurado, a troca espera só o golpe atual acabar', () => {
    const mundo = criarPartida(CAMPO_ABERTO);
    passar(mundo, 0.05, { atacar: true });
    avancar(mundo, { ...PARADO, atacar: true, trocar: true });
    expect(mundo.jogador.equipamento).toEqual(CONJUNTOS[0]);
    expect(contar(passar(mundo, 0.4, { atacar: true }), 'troca')).toBe(1);
    expect(mundo.jogador.equipamento).toEqual(CONJUNTOS[1]);
  });

  test('apertar de novo enquanto espera não desfaz a troca', () => {
    const mundo = com(GUARDIAO);
    avancar(mundo, { ...PARADO, suprema: true });
    avancar(mundo, { ...PARADO, trocar: true });
    avancar(mundo, { ...PARADO, trocar: true });
    expect(contar(passar(mundo, 2), 'troca')).toBe(1);
    expect(mundo.jogador.equipamento).toEqual(CONJUNTOS[1]);
  });
});

describe('Sopro e recarga', () => {
  test('usar uma habilidade gasta Sopro, que volta com o tempo', () => {
    const mundo = com(GUARDIAO);
    passar(mundo, 0.02, { principal: true });
    const gasto = SOPRO_MAXIMO - mundo.jogador.sopro;
    expect(gasto).toBeCloseTo(HABILIDADES.corteQueAvanca.custo, 0);
    passar(mundo, 10);
    expect(mundo.jogador.sopro).toBe(SOPRO_MAXIMO);
  });

  test('sem Sopro, nada acontece e o jogo avisa', () => {
    const mundo = com(GUARDIAO);
    mundo.jogador.sopro = 1;
    const eventos = usar(mundo, 'principal', 0.1);
    expect(contar(eventos, 'habilidade')).toBe(0);
    expect(contar(eventos, 'semSopro')).toBe(1);
  });

  test('o ataque básico não gasta Sopro', () => {
    for (const conjunto of [GUARDIAO, CACADOR, ARCANISTA] as const) {
      const mundo = com(conjunto);
      passar(mundo, 1, { atacar: true });
      expect(mundo.jogador.sopro).toBe(SOPRO_MAXIMO);
    }
  });

  test('uma habilidade em recarga não sai de novo', () => {
    const mundo = com(GUARDIAO);
    const recarga = HABILIDADES.corteQueAvanca.recarga;
    expect(contar(passar(mundo, recarga - 0.1, { principal: true }), 'habilidade')).toBe(1);
    mundo.jogador.sopro = SOPRO_MAXIMO;
    expect(contar(passar(mundo, 0.3, { principal: true }), 'habilidade')).toBe(1);
  });

  test('a recarga corre mesmo com a outra arma na mão', () => {
    const mundo = com(GUARDIAO);
    usar(mundo, 'principal', 1);
    trocarDeArma(mundo, 0.05);
    passar(mundo, HABILIDADES.corteQueAvanca.recarga);
    expect(mundo.jogador.usos.corteQueAvanca.cargas).toBe(1);
  });
});

describe('Guardião: espada longa', () => {
  test('principal: o corte avança e alcança quem o golpe comum não alcança', () => {
    const mundo = com(GUARDIAO);
    const longe = alvo(mundo, 0, 4);
    usar(mundo, 'principal');
    expect(mundo.jogador.z).toBeGreaterThan(1.5);
    expect(perdida(longe)).toBeGreaterThan(20);
  });

  test('suprema: sete golpes em volta do corpo', () => {
    const mundo = com(GUARDIAO);
    const [frente, atras] = [alvo(mundo, 0, 1.6, 'espantalho'), alvo(mundo, 0, -1.6, 'espantalho')];
    const eventos = usar(mundo, 'suprema', 2.5);
    expect(contar(eventos, 'golpe')).toBe(7);
    expect(perdida(frente)).toBeGreaterThan(80);
    expect(perdida(atras)).toBeGreaterThan(80);
  });

  test('peito: a muralha corta mais da metade do dano', () => {
    const levar = (protegido: boolean) => {
      const mundo = com(GUARDIAO);
      if (protegido) usar(mundo, 'peito', 0.05);
      surgir(mundo, 'rato', 0, 2.5);
      passar(mundo, 1.6);
      return VIDA_DO_JOGADOR - mundo.jogador.vida;
    };
    expect(levar(true)).toBeGreaterThan(0);
    expect(levar(true)).toBeLessThan(levar(false) * 0.5);
  });

  test('golpes repetidos em área não fazem o bando inteiro piscar', () => {
    const maiorClarao = (conjunto: 0 | 1 | 2) => {
      const mundo = com(conjunto);
      const inimigo = alvo(mundo, 0, 2, 'espantalho');
      let maior = 0;
      avancar(mundo, { ...PARADO, miraZ: 2, suprema: true });
      // Para antes do último golpe da Dança, que é único e pode piscar
      for (let i = 0; i < 70; i++) {
        avancar(mundo, { ...PARADO, miraZ: 2 });
        maior = Math.max(maior, inimigo.clarao);
      }
      expect(perdida(inimigo)).toBeGreaterThan(20);
      return maior;
    };
    expect([maiorClarao(GUARDIAO), maiorClarao(CACADOR), maiorClarao(ARCANISTA)]).toEqual([0, 0, 0]);
  });

  test('elmo: quem é provocado vem para cima, até o arqueiro', () => {
    const mundo = com(GUARDIAO);
    const arqueiro = surgir(mundo, 'arqueiro', 0, 8);
    const eventos = usar(mundo, 'elmo', 1.6);
    expect(contar(eventos, 'disparo')).toBe(0);
    expect(arqueiro.z).toBeLessThan(4);
  });

  test('botas: a carga atravessa o bando levando quem está na frente', () => {
    const mundo = com(GUARDIAO);
    const empurrado = alvo(mundo, 0, 2);
    usar(mundo, 'botas', 0.6);
    expect(mundo.jogador.z).toBeGreaterThan(4);
    expect(empurrado.z).toBeGreaterThan(4);
    expect(perdida(empurrado)).toBeGreaterThan(0);
  });

  test('peito e elmo funcionam no meio da carga', () => {
    const mundo = com(GUARDIAO);
    avancar(mundo, { ...PARADO, botas: true, peito: true, elmo: true });
    passar(mundo, 0.1);
    expect(mundo.jogador.impulso?.id).toBe('carga');
    expect(mundo.jogador.muralha).toBeGreaterThan(0);
    expect(mundo.jogador.usos.provocar.cargas).toBe(0);
  });

  test('a carga para no muro', () => {
    const muro: Arena = {
      ...CAMPO_ABERTO,
      obstaculos: [{ tipo: 'parede', x: 0, z: 3.5, meiaLargura: 4, meiaProfundidade: 0.5 }],
    };
    const mundo = com(GUARDIAO, muro);
    usar(mundo, 'botas', 0.6);
    expect(mundo.jogador.z).toBeLessThan(3);
  });
});

describe('Caçador: arco', () => {
  test('ataque básico: a flecha acerta de longe', () => {
    const mundo = com(CACADOR);
    const longe = alvo(mundo, 0, 10);
    passar(mundo, 1, { atacar: true });
    expect(perdida(longe)).toBeGreaterThan(0);
  });

  test('a própria flecha não fere o jogador', () => {
    const mundo = com(CACADOR);
    expect(contar(passar(mundo, 2, { atacar: true, moverZ: 1 }), 'ferido')).toBe(0);
  });

  test('principal: a flecha se divide em cinco', () => {
    const mundo = com(CACADOR);
    usar(mundo, 'principal', 0.6);
    expect(mundo.projeteis.filter((p) => p.tipo === 'flecha')).toHaveLength(5);
  });

  test('principal: abre o leque ao bater no primeiro inimigo', () => {
    const mundo = com(CACADOR);
    alvo(mundo, 0, 3);
    const doFundo = [alvo(mundo, -2, 7), alvo(mundo, 0, 7), alvo(mundo, 2, 7)];
    usar(mundo, 'principal', 1);
    for (const inimigo of doFundo) expect(perdida(inimigo)).toBeGreaterThan(0);
  });

  test('suprema: o temporal cai onde o mouse aponta, e só ali', () => {
    const mundo = com(CACADOR);
    const [dentro, fora] = [alvo(mundo, 6, 6), alvo(mundo, -6, 6)];
    usar(mundo, 'suprema', 4, { miraX: 6, miraZ: 6 });
    expect(perdida(dentro)).toBeGreaterThan(60);
    expect(perdida(fora)).toBe(0);
  });

  test('peito: aumenta a chance de crítico, que dobra o dano', () => {
    const criticos = (comInstinto: boolean) => {
      const mundo = com(CACADOR);
      alvo(mundo, 0, 4);
      if (comInstinto) usar(mundo, 'peito', 0.05);
      const acertos = passar(mundo, 5, { atacar: true }).filter((e) => e.tipo === 'acerto');
      const comuns = acertos.filter((a) => !a.critico);
      for (const a of acertos.filter((a) => a.critico)) expect(a.dano).toBeCloseTo(comuns[0]!.dano * 2);
      return acertos.length - comuns.length;
    };
    expect(criticos(false)).toBe(0);
    expect(criticos(true)).toBeGreaterThan(2);
  });

  test('elmo: marca quem está perto do mouse, que passa a levar mais dano', () => {
    const mundo = com(CACADOR);
    const [perto, longe] = [alvo(mundo, 0, 5), alvo(mundo, 5, 5)];
    usar(mundo, 'elmo', 0.05, { miraX: 0.5, miraZ: 5 });
    expect(perto.marcado).toBeGreaterThan(0);
    expect(longe.marcado).toBe(0);
    const [danoMarcado] = passar(mundo, 1, { atacar: true, miraX: 0, miraZ: 5 }).filter((e) => e.tipo === 'acerto');
    const [danoComum] = passar(mundo, 1, { atacar: true, miraX: 5, miraZ: 5 }).filter((e) => e.tipo === 'acerto');
    expect(danoMarcado!.dano).toBeGreaterThan(danoComum!.dano * 1.4);
  });

  test('elmo: derrubar a presa devolve Sopro', () => {
    const mundo = com(CACADOR);
    const presa = alvo(mundo, 0, 5);
    usar(mundo, 'elmo', 0.05, { miraX: 0, miraZ: 5 });
    presa.vida = 1;
    mundo.jogador.sopro = 10;
    passar(mundo, 0.8, { atacar: true });
    expect(mundo.inimigos).toHaveLength(0);
    expect(mundo.jogador.sopro).toBeGreaterThan(30);
  });

  test('botas: o rolamento tem duas cargas', () => {
    const mundo = com(CACADOR);
    const eventos = [...usar(mundo, 'botas', 0.35), ...usar(mundo, 'botas', 0.35), ...usar(mundo, 'botas', 0.35)];
    expect(contar(eventos, 'habilidade')).toBe(2);
    passar(mundo, HABILIDADES.rolamento.recarga);
    expect(contar(usar(mundo, 'botas'), 'habilidade')).toBe(1);
  });

  test('botas: rola para onde anda e não leva dano no caminho', () => {
    const mundo = com(CACADOR);
    avancar(mundo, { ...PARADO, moverX: 1, botas: true });
    surgir(mundo, 'rato', 1.5, 0).estado = 'atacando';
    const eventos = passar(mundo, 0.2, { moverX: 1 });
    expect(mundo.jogador.x).toBeGreaterThan(2);
    expect(contar(eventos, 'ferido')).toBe(0);
  });
});

describe('Arcanista: cajado de Brasa', () => {
  test('ataque básico: deixa Queimando, e o fogo continua ferindo', () => {
    const mundo = com(ARCANISTA);
    const queimado = alvo(mundo, 0, 5);
    passar(mundo, 0.1, { atacar: true });
    passar(mundo, 0.5);
    expect(queimado.queimando).toBeGreaterThan(0);
    const antes = queimado.vida;
    passar(mundo, 1.5);
    expect(queimado.vida).toBeLessThan(antes);
  });

  test('o fogo apaga sozinho', () => {
    const mundo = com(ARCANISTA);
    const queimado = alvo(mundo, 0, 5);
    passar(mundo, 0.1, { atacar: true });
    passar(mundo, 6);
    const antes = queimado.vida;
    passar(mundo, 2);
    expect(queimado.vida).toBe(antes);
  });

  test('quem morre queimando conta como abatido', () => {
    const mundo = com(ARCANISTA);
    const queimado = alvo(mundo, 0, 5);
    queimado.vida = 12;
    const eventos = [...passar(mundo, 0.1, { atacar: true }), ...passar(mundo, 3)];
    expect(contar(eventos, 'abate')).toBe(1);
    expect(mundo.abatidos).toBe(1);
  });

  test('principal: a esfera explode e pega quem está em volta', () => {
    const mundo = com(ARCANISTA);
    const [centro, lado, longe] = [alvo(mundo, 0, 6), alvo(mundo, 1.6, 6.4), alvo(mundo, 6, 6)];
    expect(contar(usar(mundo, 'principal', 1), 'explosao')).toBe(1);
    expect(perdida(centro)).toBeGreaterThan(15);
    expect(perdida(lado)).toBeGreaterThan(15);
    expect(lado.queimando).toBeGreaterThan(0);
    expect(perdida(longe)).toBe(0);
  });

  test('suprema: a muralha de chamas anda e queima uma faixa larga', () => {
    const mundo = com(ARCANISTA);
    const [perto, longe, aoLado] = [alvo(mundo, 2, 4), alvo(mundo, -2, 10), alvo(mundo, 12, 6)];
    usar(mundo, 'suprema', 4);
    expect(perdida(perto)).toBeGreaterThan(20);
    expect(perdida(longe)).toBeGreaterThan(20);
    expect(perdida(aoLado)).toBe(0);
  });

  test('peito: a barreira recebe o dano no lugar da vida', () => {
    const mundo = com(ARCANISTA);
    usar(mundo, 'peito', 0.05);
    const antes = mundo.jogador.barreira;
    surgir(mundo, 'rato', 0, 2.5);
    passar(mundo, 1.6);
    expect(mundo.jogador.vida).toBe(VIDA_DO_JOGADOR);
    expect(mundo.jogador.barreira).toBeLessThan(antes);
  });

  test('elmo: recupera Sopro', () => {
    const mundo = com(ARCANISTA);
    mundo.jogador.sopro = 10;
    usar(mundo, 'elmo', 0.05);
    expect(mundo.jogador.sopro).toBeGreaterThan(45);
  });

  test('botas: o teleporte vai na direção do mouse e atravessa muro', () => {
    const muro: Arena = {
      ...CAMPO_ABERTO,
      obstaculos: [{ tipo: 'parede', x: 0, z: 2.5, meiaLargura: 8, meiaProfundidade: 0.5 }],
    };
    const mundo = com(ARCANISTA, muro);
    usar(mundo, 'botas', 0.1);
    expect(mundo.jogador.z).toBeGreaterThan(3.4);
  });

  test('botas: não passa do ponto do mouse nem termina dentro de um muro', () => {
    const perto = com(ARCANISTA);
    usar(perto, 'botas', 0.1, { miraX: 0, miraZ: 2 });
    expect(perto.jogador.z).toBeCloseTo(2, 1);

    const grosso: Arena = {
      ...CAMPO_ABERTO,
      obstaculos: [{ tipo: 'parede', x: 0, z: 5, meiaLargura: 3, meiaProfundidade: 3 }],
    };
    const mundo = com(ARCANISTA, grosso);
    usar(mundo, 'botas', 0.1);
    const { x, z, raio } = mundo.jogador;
    expect(Math.abs(x) >= 3 + raio - 0.01 || z <= 2 - raio + 0.01 || z >= 8 + raio - 0.01).toBe(true);
  });

  test('botas: o teleporte não leva a um lugar sem saída nem passa de uma porta trancada', () => {
    const porta = { tipo: 'porta' as const, x: 0, z: 2.5, meiaLargura: 20, meiaProfundidade: 0.5 };
    const trancada = com(ARCANISTA, { ...CAMPO_ABERTO, obstaculos: [porta] });
    usar(trancada, 'botas', 0.1);
    expect(trancada.jogador.z).toBeGreaterThan(1.4);
    expect(trancada.jogador.z).toBeLessThan(2);

    // Aberta, a mesma porta deixa passar
    const aberta = com(ARCANISTA, { ...CAMPO_ABERTO, obstaculos: [porta], abertos: [0] });
    usar(aberta, 'botas', 0.1);
    expect(aberta.jogador.z).toBeCloseTo(5.5, 1);

    // Um vão fechado dos quatro lados, com o tamanho de uma pessoa
    const poco = com(ARCANISTA, {
      ...CAMPO_ABERTO,
      obstaculos: [
        { tipo: 'parede', x: 0, z: 3.5, meiaLargura: 5, meiaProfundidade: 0.5 },
        { tipo: 'parede', x: 0, z: 7.5, meiaLargura: 5, meiaProfundidade: 0.5 },
        { tipo: 'parede', x: -4.5, z: 5.5, meiaLargura: 0.5, meiaProfundidade: 2 },
        { tipo: 'parede', x: 4.5, z: 5.5, meiaLargura: 0.5, meiaProfundidade: 2 },
      ],
    });
    usar(poco, 'botas', 0.1);
    expect(poco.jogador.z).toBeLessThan(3);
  });
});
