import { describe, expect, test } from 'vitest';
import { CONJUNTOS, HABILIDADES, RECARGA_DA_POCAO, surgir } from '@segundo-sopro/sim';
import { criarPartida } from '../../../packages/sim/testes/apoio.ts';
import { criarAlvo } from '../src/interface/alvo.ts';
import { reduzir } from '../src/interface/mapa.ts';
import { forcaDoPerigo, fraseDoMedidor, seguirRastro } from '../src/interface/medidor.ts';
import { criarVoltas, fraseDaSituacao, situacaoDoBotao } from '../src/interface/situacao.ts';
import { alvoAoLado, escolherZoom } from '../src/interface/zoom.ts';

describe('zoom', () => {
  test.each([
    [1920, 1080, 2],
    [1280, 720, 2],
    [1024, 600, 2],
    [800, 950, 2],
    [799, 950, 1],
    [2560, 1440, 3],
    [3840, 2160, 4],
    [300, 300, 1],
  ])('em %i por %i, a interface aparece %i vezes maior', (largura, altura, zoom) => {
    expect(escolherZoom(largura, altura)).toBe(zoom);
  });

  test('o alvo só fica ao lado se não encostar no mapa', () => {
    expect(alvoAoLado(1024, 2)).toBe(true);
    expect(alvoAoLado(800, 2)).toBe(false);
  });
});

describe('barras', () => {
  test('o rastro desce atrás do valor e sobe junto com ele', () => {
    expect(seguirRastro(1, 0.5, 0.1)).toBeCloseTo(0.96);
    expect(seguirRastro(0.51, 0.5, 0.1)).toBe(0.5);
    expect(seguirRastro(0.2, 0.9, 0.1)).toBe(0.9);
  });

  test('zero é só para quem caiu', () => {
    expect(fraseDoMedidor(0.3, 100)).toBe('1/100');
    expect(fraseDoMedidor(0, 100)).toBe('0/100');
    expect(fraseDoMedidor(70, 100, 39.2)).toBe('70/100+40');
  });

  test('a borda acende abaixo de 35% e apaga para quem caiu', () => {
    expect(forcaDoPerigo(0.35)).toBe(0);
    expect(forcaDoPerigo(0.1)).toBeGreaterThan(forcaDoPerigo(0.3));
    expect(forcaDoPerigo(0.01)).toBeLessThanOrEqual(1);
    expect(forcaDoPerigo(0)).toBe(0);
  });
});

describe('alvo', () => {
  function cena() {
    const mundo = criarPartida();
    const a = surgir(mundo, 'rato', 5, 0);
    const b = surgir(mundo, 'espantalho', 5.6, 0);
    const mirar = (x: number) => Object.assign(mundo.jogador, { miraX: x, miraZ: 0 });
    return { mundo, a, b, mirar, alvo: criarAlvo() };
  }

  test('é o inimigo mais perto da mira', () => {
    const { mundo, b, mirar, alvo } = cena();
    mirar(6);
    expect(alvo.atualizar(mundo, 0.016)?.inimigo).toBe(b);
    mirar(20);
    expect(criarAlvo().atualizar(mundo, 0.016)).toBeUndefined();
  });

  test('não fica pulando entre dois inimigos colados', () => {
    const { mundo, a, b, mirar, alvo } = cena();
    mirar(5.2);
    expect(alvo.atualizar(mundo, 0.016)?.inimigo).toBe(a);
    mirar(5.35);
    expect(alvo.atualizar(mundo, 0.016)?.inimigo).toBe(a);
    mirar(5.7);
    expect(alvo.atualizar(mundo, 0.016)?.inimigo).toBe(b);
  });

  test('quem caiu mostra vida zero e some um pouco depois', () => {
    const { mundo, a, mirar, alvo } = cena();
    mirar(4.5);
    alvo.atualizar(mundo, 0.016);
    a.vida = -3;
    mundo.inimigos.length = 0;
    expect(alvo.atualizar(mundo, 1)).toMatchObject({ inimigo: a, vida: 0 });
    expect(alvo.atualizar(mundo, 1)).toBeUndefined();
  });

  test('uma partida nova começa sem alvo', () => {
    const { mundo, mirar, alvo } = cena();
    mirar(5);
    alvo.atualizar(mundo, 0.016);
    alvo.limpar();
    expect(alvo.atualizar(criarPartida(), 0.016)).toBeUndefined();
  });
});

describe('botões', () => {
  const guardiao = () => criarPartida().jogador;

  test('pronto, com Sopro', () => {
    expect(situacaoDoBotao(guardiao(), 'peito')).toEqual({ falta: 0, segundos: 0, cargas: undefined, apagado: false });
  });

  test('recarregando: quanto falta e os segundos para cima', () => {
    const jogador = guardiao();
    jogador.usos.muralha = { cargas: 0, recarga: HABILIDADES.muralha.recarga / 4, descanso: 0 };
    const { falta, segundos } = situacaoDoBotao(jogador, 'peito');
    expect(falta).toBeCloseTo(0.25);
    expect(segundos).toBe(3);
  });

  test('sem Sopro ou sem poção, fica apagado', () => {
    const jogador = guardiao();
    jogador.sopro = HABILIDADES.muralha.custo - 1;
    jogador.pocoes = 0;
    expect(situacaoDoBotao(jogador, 'peito').apagado).toBe(true);
    expect(situacaoDoBotao(jogador, 'pocao')).toMatchObject({ apagado: true, cargas: 0 });
    expect(situacaoDoBotao(jogador, 'basico').apagado).toBe(false);
  });

  test('a poção também recarrega entre um gole e outro', () => {
    const jogador = guardiao();
    jogador.recargaDaPocao = RECARGA_DA_POCAO / 2;
    expect(situacaoDoBotao(jogador, 'pocao')).toMatchObject({ falta: 0.5, segundos: Math.ceil(RECARGA_DA_POCAO / 2) });
  });

  test('com uma carga guardada, pode usar mesmo recarregando a outra', () => {
    const jogador = guardiao();
    jogador.equipamento = CONJUNTOS[1];
    jogador.usos.rolamento = { cargas: 1, recarga: 1, descanso: 0 };
    expect(situacaoDoBotao(jogador, 'botas')).toMatchObject({ falta: 0, segundos: 0, cargas: 1 });
  });

  test('o poder escolhido ocupa o botão; o quarto, sem nada, fica apagado', () => {
    const jogador = guardiao();
    expect(situacaoDoBotao(jogador, 'quarto')).toMatchObject({ falta: 0, apagado: true });
    jogador.cinto = { quarto: 'lua', peito: 'inverno', principal: 'poco' };
    expect(situacaoDoBotao(jogador, 'quarto')).toMatchObject({ falta: 0, apagado: false });
    jogador.poderes.usos.lua = { cargas: 0, recarga: 3.5 };
    expect(situacaoDoBotao(jogador, 'quarto')).toMatchObject({ falta: 0.5, segundos: 4 });
    jogador.poderes.inverno = true;
    expect(situacaoDoBotao(jogador, 'peito')).toMatchObject({ ligado: true });
    // O poço não combina com a espada
    expect(situacaoDoBotao(jogador, 'principal')).toMatchObject({ apagado: true });
  });

  test('como lobo, só a volta e a esquiva ficam acesas', () => {
    const jogador = guardiao();
    jogador.cinto = { suprema: 'pele' };
    jogador.poderes.lobo = 5;
    expect(['suprema', 'botas', 'peito'].map((b) => situacaoDoBotao(jogador, b as 'suprema').apagado)).toEqual([false, false, true]);
  });
});

describe('estado do botão para leitor de tela', () => {
  const pronto = { falta: 0, segundos: 0, cargas: undefined, apagado: false };

  test.each([
    [pronto, 'pronto'],
    [{ ...pronto, falta: 0.6, segundos: 10 }, 'recarregando, 10 s'],
    [{ ...pronto, apagado: true }, 'falta Sopro'],
    [{ ...pronto, falta: 0.6, segundos: 10, apagado: true }, 'recarregando, 10 s, falta Sopro'],
    [{ ...pronto, cargas: 2 }, 'pronto, 2 usos'],
    [{ ...pronto, cargas: 1 }, 'pronto, 1 uso'],
    [{ ...pronto, cargas: 0, apagado: true }, 'acabou'],
  ])('%o vira "%s"', (situacao, frase) => {
    expect(fraseDaSituacao(situacao, situacao.cargas === 0 ? 'pocao' : 'suprema')).toBe(frase);
  });
});

test('o mapa encolhe o chão pela média das cores', () => {
  // Dois quadrados de 4 por 4: um metade preto e metade branco, outro vermelho
  const indices = Uint8Array.from({ length: 32 }, (_, i) => (i % 8 < 2 ? 1 : i % 8 < 4 ? 2 : 3));
  const chao = { largura: 8, larguraDoQuadro: 8, alturaDoQuadro: 4, indices, paletas: [[0, 0x000000, 0xffffff, 0xff0000]] };
  const { largura, altura, pixels } = reduzir(chao, 4);
  expect([largura, altura]).toEqual([2, 1]);
  expect([...pixels]).toEqual([128, 128, 128, 255, 255, 0, 0, 255]);
});

describe('habilidade que volta', () => {
  const gastar = (jogador: ReturnType<typeof criarPartida>['jogador']) => {
    jogador.usos.muralha = { cargas: 0, recarga: 5, descanso: 0 };
  };
  const voltar = (jogador: ReturnType<typeof criarPartida>['jogador']) => {
    jogador.usos.muralha = { cargas: 1, recarga: 0, descanso: 0 };
  };

  test('avisa uma vez só', () => {
    const { jogador } = criarPartida();
    const voltas = criarVoltas();
    expect(voltas.atualizar(jogador)).toEqual([]);
    gastar(jogador);
    expect(voltas.atualizar(jogador)).toEqual([]);
    voltar(jogador);
    expect(voltas.atualizar(jogador)).toEqual(['peito']);
    expect(voltas.atualizar(jogador)).toEqual([]);
  });

  test('pela rede, a mesma roupa chega em um objeto novo a cada passo', () => {
    const { jogador } = criarPartida();
    const voltas = criarVoltas();
    gastar(jogador);
    voltas.atualizar(jogador);
    voltar(jogador);
    jogador.equipamento = { ...jogador.equipamento };
    expect(voltas.atualizar(jogador)).toEqual(['peito']);
  });

  test('trocar de roupa não é uma habilidade voltando', () => {
    const { jogador } = criarPartida();
    const voltas = criarVoltas();
    gastar(jogador);
    voltas.atualizar(jogador);
    jogador.equipamento = CONJUNTOS[1];
    expect(voltas.atualizar(jogador)).toEqual([]);
    voltar(jogador);
    jogador.equipamento = CONJUNTOS[0];
    expect(voltas.atualizar(jogador)).toEqual([]);
  });

  test('recomeçar no meio da recarga também não', () => {
    const { jogador } = criarPartida();
    const voltas = criarVoltas();
    gastar(jogador);
    voltas.atualizar(jogador);
    voltas.limpar();
    expect(voltas.atualizar(criarPartida().jogador)).toEqual([]);
  });
});
