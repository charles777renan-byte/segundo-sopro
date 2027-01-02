import { describe, expect, test } from 'vitest';
import {
  atributosBase, avancar, BOTOES_DE_PODER, combina, CONJUNTOS, criarMundo, DOS_PODERES, entrar, FICHAS, fichaDoPoder, LIMITES, maosCom, mudarDeMundo, nivelDaAurora, noBotao, PODERES_EM_ORDEM,
  recargaDe, SEM_BUILD, surgir, vestir, vidaMaxima,
  type Arena, type Build, type Cinto, type Cintos, type Comandos, type IdDePoder, type Inimigo,
} from '../src/index.ts';

const CAMPO: Arena = { meiaLargura: 40, meiaProfundidade: 40, obstaculos: [] };
const PARADO: Comandos = { moverX: 0, moverZ: 0, miraX: 0, miraZ: 8, atacar: false, principal: false, suprema: false, peito: false, elmo: false, quarto: false, presos: 0, botas: false, beber: false, trocar: false };
const todos = (cinto: Cinto): Cintos => [cinto, cinto];

/** O poder fica na principal, e o outro, no botão grande. Sem dizer a arma, é o cajado: todos combinam com ele. */
function preparar(poder: IdDePoder, { outro, arena = CAMPO, conjunto = 3, build = SEM_BUILD, botao = 'principal' }: { outro?: IdDePoder; arena?: Arena; conjunto?: 1 | 2 | 3; build?: Build; botao?: 'principal' | 'quarto' } = {}) {
  const mundo = criarMundo(arena);
  const jogador = entrar(mundo, { maos: maosCom(CONJUNTOS[conjunto - 1]!.arma), build, cintos: todos({ [botao]: poder, ...(outro && { suprema: outro }) }) });
  // Sem crítico, as contas dos testes saem sempre iguais
  jogador.atributos.chanceDeCritico = 0;
  const { poderes } = mundo;
  const eventos: string[] = [];
  const meu = jogador.poderes;
  /** Passa o tempo com estes botões e esta mira. Quem joga não cai: aqui só interessa o que o poder faz. */
  const passar = (segundos: number, botoes: boolean[] = [], comandos: Partial<Comandos> = {}) => {
    const presos = botoes.reduce((bits, preso, i) => bits | (preso ? 1 << i : 0), 0);
    for (let i = 0; i < Math.round(segundos * 60); i++) {
      jogador.vida = 100;
      avancar(mundo, { [jogador.id]: { ...PARADO, ...comandos, presos } });
      for (const e of mundo.eventos) eventos.push(e.tipo === 'poder' ? e.que.tipo : e.tipo);
    }
  };
  /** Um inimigo que aguenta muito e não sai do lugar. */
  const boneco = (x: number, z: number, vida = 1000): Inimigo => surgir(mundo, 'rato', x, z, { vida, vidaMaxima: vida, lento: 0, preso: 1e6 });
  return { mundo, jogador, poderes, meu, passar, boneco, eventos, feriu: (i: Inimigo, antes = i.vidaMaxima) => antes - i.vida };
}
const UM = [true];

describe('usar', () => {
  test('gasta Sopro e recarrega', () => {
    const { jogador, passar, meu } = preparar('lua');
    const antes = jogador.sopro;
    passar(1 / 60, UM);
    expect(jogador.sopro).toBeLessThan(antes - 20);
    expect(meu.usos.lua).toMatchObject({ cargas: 0 });
  });

  test('sem Sopro não sai, e avisa', () => {
    const { jogador, poderes, passar, eventos } = preparar('lua');
    jogador.sopro = 0;
    passar(1 / 60, UM);
    expect(poderes.entes).toHaveLength(0);
    expect(eventos).toContain('semSopro');
  });

  test('todos saem com as armas que combinam, e com as outras não gastam nada', () => {
    for (const conjunto of [1, 2, 3] as const) {
      for (const poder of PODERES_EM_ORDEM) {
        const { jogador, passar, boneco, eventos } = preparar(poder, { conjunto });
        const alvo = boneco(0, 4);
        passar(0.3, UM, { miraZ: 4 });
        passar(4, [], { miraZ: 4 });
        expect(eventos.includes('usou') || alvo.vida < alvo.vidaMaxima, `${poder} com ${jogador.equipamento.arma}`).toBe(combina(poder, jogador.equipamento.arma));
        expect(Number.isFinite(jogador.x + jogador.z + alvo.vida)).toBe(true);
      }
    }
  });
});

describe('cada um com a sua mecânica', () => {
  test('os corvos caçam sozinhos, e vários ao mesmo tempo', () => {
    const { passar, boneco, feriu, poderes } = preparar('corvos');
    const alvos = [boneco(0, 5), boneco(5, 0), boneco(-5, 0)];
    passar(1 / 60, UM);
    expect(poderes.entes).toHaveLength(DOS_PODERES.corvos.quantos);
    passar(5);
    for (const alvo of alvos) expect(feriu(alvo)).toBeGreaterThan(0);
  });

  test('a semente espera alguém pisar, prende e acorda a vizinha', () => {
    const { passar, boneco, feriu, poderes, eventos } = preparar('semente');
    passar(1 / 60, UM, { miraX: 0, miraZ: 6 });
    passar(0.5);
    passar(1 / 60, UM, { miraX: 3, miraZ: 6 });
    passar(2);
    expect(eventos).not.toContain('brotou');
    expect(poderes.entes).toHaveLength(2);
    const [pisou, longe] = [boneco(-0.5, 6), boneco(4.5, 6)];
    pisou.preso = longe.preso = 0;
    passar(0.5);
    expect(eventos.filter((e) => e === 'brotou')).toHaveLength(2);
    expect(feriu(pisou)).toBeGreaterThan(0);
    expect(feriu(longe)).toBeGreaterThan(0);
    expect(pisou.preso).toBeGreaterThan(0);
  });

  test('o sino toca sozinho, e bater nele o faz tocar na hora', () => {
    const { passar, boneco, eventos } = preparar('sino');
    boneco(3, 1.6);
    passar(1 / 60, UM, { miraZ: 1.6 });
    passar(0.6);
    expect(eventos.filter((e) => e === 'tocou')).toHaveLength(1);
    passar(0.9, [], { atacar: true, miraZ: 1.6 });
    expect(eventos.filter((e) => e === 'tocou').length).toBeGreaterThan(1);
  });

  test('a boca do forno queima enquanto se segura, e alcança mais longe com o tempo', () => {
    const { passar, boneco, feriu, meu } = preparar('forno');
    const [perto, longe] = [boneco(0, 2), boneco(0, 6)];
    passar(0.3, UM);
    expect(feriu(perto)).toBeGreaterThan(0);
    expect(feriu(longe)).toBe(0);
    passar(1.2, UM);
    expect(feriu(longe)).toBeGreaterThan(0);
    expect(perto.queimando).toBeGreaterThan(0);
    passar(0.1);
    expect(meu.segurando).toBeUndefined();
  });

  test('a lança só sai ao soltar; cheia, fere mais, e o rasgo estoura depois', () => {
    const curta = preparar('aurora');
    const cheia = preparar('aurora');
    const [a, b] = [curta.boneco(0, 6), cheia.boneco(0, 6)];
    curta.passar(0.1, UM);
    cheia.passar(1.4, UM);
    expect(cheia.feriu(b)).toBe(0);
    curta.passar(0.05);
    cheia.passar(0.05);
    const primeiro = cheia.feriu(b);
    expect(primeiro).toBeGreaterThan(curta.feriu(a) * 2);
    cheia.passar(0.8);
    expect(cheia.feriu(b)).toBeGreaterThan(primeiro);
    expect([0, 0.6, 2].map(nivelDaAurora)).toEqual([0, 1, 2]);
  });

  test('como lobo, atacar é um bote que leva longe e morde; o fim empurra todos', () => {
    const { passar, boneco, feriu, jogador, meu, eventos } = preparar('pele');
    const alvo = boneco(0, 5);
    passar(1 / 60, UM);
    expect(meu.lobo).toBeGreaterThan(0);
    passar(0.45, [], { atacar: true });
    expect(jogador.z).toBeGreaterThan(3);
    expect(feriu(alvo)).toBeGreaterThan(0);
    passar(0.5);
    passar(1 / 60, UM);
    expect(meu.lobo).toBe(0);
    expect(eventos).toContain('virouGente');
  });

  test('o poço junta quem está em volta, e a água fere mais com mais presos', () => {
    const comQuantos = (quantos: number) => {
      const t = preparar('poco');
      const alvos = Array.from({ length: quantos }, (_, i) => t.boneco(Math.sin(i * 2) * 3.5, 8 + Math.cos(i * 2) * 3.5));
      t.passar(1 / 60, UM);
      t.passar(2.3);
      const longe = Math.max(...alvos.map((a) => Math.hypot(a.x, a.z - 8)));
      const antes = alvos[0]!.vida;
      t.passar(0.5);
      return { longe, jorro: antes - alvos[0]!.vida };
    };
    const [um, seis] = [comQuantos(1), comQuantos(6)];
    expect(seis.longe).toBeLessThan(2);
    expect(seis.jorro).toBeGreaterThan(um.jorro * 1.5);
  });

  test('a lua vai de um em um e quica na parede', () => {
    const { passar, boneco, feriu } = preparar('lua');
    const alvos = [boneco(0, 4), boneco(4, 6), boneco(-3, 8)];
    passar(1 / 60, UM);
    passar(2.5);
    for (const alvo of alvos) expect(feriu(alvo)).toBeGreaterThan(0);

    const fechado: Arena = { meiaLargura: 20, meiaProfundidade: 20, obstaculos: [{ tipo: 'parede', x: 0, z: 5, meiaLargura: 4, meiaProfundidade: 0.5 }] };
    const comMuro = preparar('lua', { arena: fechado });
    comMuro.passar(1 / 60, UM);
    comMuro.passar(0.6);
    expect(comMuro.eventos).toContain('batida');
    expect(comMuro.poderes.entes.every((e) => e.z < 5)).toBe(true);
  });

  test('o fio amarra: ferir um fere os outros', () => {
    const { passar, boneco, mundo } = preparar('fio');
    const [a, b] = [boneco(0, 6), boneco(4, 6)];
    passar(1 / 60, UM, { miraZ: 6 });
    passar(0.3);
    const antes = b.vida;
    mundo.inimigos.find((i) => i.id === a.id)!.vida -= 100;
    passar(1 / 60);
    expect(antes - b.vida).toBeCloseTo(100 * DOS_PODERES.fio.partilha, 0);
    const depois = b.vida;
    passar(0.5);
    // O que passou pelo fio não volta a passar: senão os dois cairiam sozinhos
    expect(b.vida).toBe(depois);
  });

  test('o fio sem ninguém perto da mira não sai nem gasta', () => {
    const { passar, jogador, eventos } = preparar('fio');
    const antes = jogador.sopro;
    passar(1 / 60, UM);
    expect(eventos).toContain('naoDeu');
    expect(jogador.sopro).toBe(antes);
  });

  test('o inverno congela quem fica perto, e o golpe que quebra o gelo fere em volta', () => {
    const { passar, boneco, feriu, poderes, eventos } = preparar('inverno');
    const [preso, vizinho] = [boneco(0, 3), boneco(0, 5.2)];
    passar(1 / 60, UM);
    passar(1.6);
    expect(eventos).toContain('congelou');
    expect(poderes.frio.get(preso.id)!.gelo).toBeGreaterThan(0);
    preso.vida -= 10;
    passar(1 / 60);
    expect(eventos).toContain('quebrou');
    expect(feriu(vizinho)).toBeGreaterThan(0);
  });

  test('a sombra repete os poderes do lugar onde se estava', () => {
    const { passar, boneco, feriu, jogador, poderes } = preparar('sombra', { outro: 'aurora' });
    passar(1 / 60, UM);
    passar(0.4);
    const alvo = boneco(0, 6);
    passar(1 / 60, [false, true]);
    passar(1 / 60);
    const sozinho = feriu(alvo);
    expect(sozinho).toBeGreaterThan(0);
    // Quem joga já saiu dali
    Object.assign(jogador, { x: 20, z: 0 });
    passar(1.4);
    expect(feriu(alvo) - sozinho).toBeCloseTo(sozinho * DOS_PODERES.sombra.fator, 0);
    expect(poderes.entes).toHaveLength(0);
  });

  test('a troca põe cada um no lugar do outro, e o vazio se fecha onde se estava', () => {
    const { passar, boneco, feriu, jogador } = preparar('troca');
    const alvo = boneco(0, 7);
    passar(1 / 60, UM, { miraZ: 7 });
    expect(jogador.z).toBeCloseTo(7, 0);
    expect(Math.hypot(alvo.x, alvo.z)).toBeLessThan(0.5);
    passar(0.7);
    expect(feriu(alvo)).toBeGreaterThan(0);
  });

  test('ninguém pesado é trocado nem arrastado', () => {
    const { passar, mundo, eventos } = preparar('troca');
    surgir(mundo, 'carrasco', 0, 7);
    expect(FICHAS.carrasco.peso).toBeGreaterThanOrEqual(3);
    passar(1 / 60, UM, { miraZ: 7 });
    expect(eventos).toContain('naoDeu');
  });
});

describe('nos botões', () => {
  test('o que foi escolhido fica no botão; sem nada, vale a habilidade da peça', () => {
    const { jogador } = preparar('lua');
    expect(BOTOES_DE_PODER.map((b) => noBotao(jogador, b))).toEqual(['lua', 'chamas', 'barreira', 'recuperar', undefined]);
    expect(noBotao(jogador, 'botas')).toBe('teleporte');
  });

  test('cada arma tem os seus, e o que estava ligado se desliga com a troca', () => {
    const mundo = criarMundo(CAMPO);
    const jogador = entrar(mundo, { cintos: [{ principal: 'inverno' }, { principal: 'lua' }] });
    avancar(mundo, { [jogador.id]: { ...PARADO, presos: 1 } });
    expect(jogador.poderes.inverno).toBe(true);
    avancar(mundo, { [jogador.id]: { ...PARADO, trocar: true } });
    for (let i = 0; i < 40; i++) avancar(mundo, { [jogador.id]: PARADO });
    expect(noBotao(jogador, 'principal')).toBe('lua');
    expect(jogador.poderes.inverno).toBe(false);
  });

  test('com o ataque segurado, o poder sai assim mesmo', () => {
    for (const conjunto of [1, 2, 3] as const) {
      const { passar, eventos } = preparar('lua', { conjunto });
      passar(0.1, [], { atacar: true });
      passar(1 / 60, UM, { atacar: true });
      passar(0.5, [], { atacar: true });
      expect(eventos.filter((e) => e === 'usou')).toHaveLength(1);
    }
  });

  test('um aperto liga a aura, e segurar não a desliga', () => {
    const { passar, meu } = preparar('inverno');
    passar(0.5, UM);
    expect(meu.inverno).toBe(true);
    passar(0.1);
    passar(1 / 60, UM);
    expect(meu.inverno).toBe(false);
  });

  test('o quarto botão também usa o poder que está nele', () => {
    const { passar, eventos } = preparar('lua', { botao: 'quarto' });
    passar(1 / 60, [], { quarto: true });
    expect(eventos).toContain('usou');
  });

  test('os grandes são os de recarga longa', () => {
    for (const id of PODERES_EM_ORDEM) expect(Boolean(fichaDoPoder(id).grande), id).toBe(fichaDoPoder(id).recarga >= 9);
  });
});

describe('com o resto da luta', () => {
  const comSomas = (somas: Build['tronco']['somas'], regras: Build['tronco']['regras'] = []): Build => ({ ...SEM_BUILD, tronco: { somas, regras } });

  test('a teia serve ao poder pelo botão em que ele está', () => {
    const build = comSomas({ danoDaPrincipal: 0.5, recargaDaPrincipal: -0.2 }, ['faisca']);
    const [na, fora] = [preparar('lua', { build }), preparar('lua', { build, botao: 'quarto' })];
    expect(recargaDe(na.jogador, 'lua')).toBeCloseTo(fichaDoPoder('lua').recarga * 0.8, 5);
    expect(recargaDe(fora.jogador, 'lua')).toBeCloseTo(fichaDoPoder('lua').recarga, 5);
    const [a, b] = [na.boneco(0, 3), fora.boneco(0, 3)];
    // Preso e Queimando estouram juntos, e a conta aqui é só a do golpe
    a.preso = b.preso = 0;
    na.passar(0.25, UM);
    fora.passar(0.25, [], { quarto: true });
    expect(na.feriu(a)).toBeCloseTo(fora.feriu(b) * 1.5, 3);
    expect(a.queimando).toBeGreaterThan(0);
    expect(b.queimando).toBe(0);
  });

  test('a roupa e a teia aumentam a área de quem tem área', () => {
    const raio = (area: number) => {
      const { passar, poderes } = preparar('poco', { build: comSomas({ area }) });
      passar(1 / 60, UM);
      return poderes.entes[0]!.raio;
    };
    expect(raio(0.5)).toBeCloseTo(raio(0) * 1.5, 5);
  });

  test('a recarga tem o mesmo limite das habilidades', () => {
    const { jogador } = preparar('lua', { build: comSomas({ recarga: -0.9 }) });
    expect(recargaDe(jogador, 'lua')).toBeCloseTo(fichaDoPoder('lua').recarga * LIMITES.recarga, 5);
  });

  test('o que já saiu não muda quando se troca de roupa', () => {
    const { mundo, jogador, passar, boneco, feriu, poderes } = preparar('semente');
    passar(1 / 60, UM, { miraZ: 6 });
    passar(1);
    const fraco = { ...atributosBase(), dano: 0.1, chanceDeCritico: 0 };
    const vestido = { equipamento: CONJUNTOS[0], atributos: fraco };
    vestir(mundo, jogador.id, [vestido, vestido]);
    const alvo = boneco(0, 6);
    passar(0.3);
    expect(feriu(alvo)).toBeCloseTo(DOS_PODERES.semente.dano, 0);
    expect(poderes.entes).toHaveLength(0);
  });

  test('dois fios nos mesmos inimigos não dobram a dor para sempre', () => {
    const { mundo, passar, boneco } = preparar('fio');
    const alvos = Array.from({ length: 9 }, (_, i) => boneco(Math.sin(i) * 2, 6 + Math.cos(i) * 2, 1e6));
    passar(1 / 60, UM, { miraZ: 6 });
    mundo.jogadores[0]!.poderes.usos = {};
    passar(0.5);
    passar(1 / 60, UM, { miraZ: 6 });
    passar(1);
    const antes = alvos[0]!.vida;
    alvos[1]!.vida -= 100;
    passar(1.5);
    expect(antes - alvos[0]!.vida).toBeLessThan(200);
  });

  test('o chefe leva dano de todos, mas ninguém o arrasta, congela ou prende', () => {
    for (const poder of ['corvos', 'sino', 'forno', 'poco', 'lua', 'fio', 'inverno'] as const) {
      const { mundo, passar, eventos } = preparar(poder);
      const chefe = surgir(mundo, 'carrasco', 0, 4, { vida: 5000, vidaMaxima: 5000 });
      const segura = poder === 'forno';
      passar(segura ? 2.5 : 1 / 60, UM, { miraZ: 4 });
      const [x, z] = [chefe.x, chefe.z];
      passar(segura ? 0 : 0.1, [], { miraZ: 4 });
      expect(Math.hypot(chefe.x - x, chefe.z - z), poder).toBeLessThan(0.5);
      passar(3, [], { miraZ: 4 });
      if (poder !== 'inverno') expect(chefe.vida, poder).toBeLessThan(5000);
      expect(eventos).not.toContain('congelou');
      expect(chefe.preso).toBe(0);
    }
  });

  test('quem cai larga tudo, e quem muda de mapa leva as recargas', () => {
    const { mundo, jogador, passar, meu } = preparar('lua', { outro: 'pele' });
    passar(1 / 60, UM);
    passar(0.6);
    passar(1 / 60, [false, true]);
    expect(meu.lobo).toBeGreaterThan(0);
    const outro = criarMundo(CAMPO);
    mudarDeMundo(mundo, outro, jogador.id, 3, 3);
    expect(noBotao(jogador, 'principal')).toBe('lua');
    expect(jogador.poderes.usos.lua!.recarga).toBeGreaterThan(0);
    jogador.vida = 1;
    jogador.invulneravel = 0;
    surgir(outro, 'rato', 3, 3.5);
    for (let i = 0; i < 200 && jogador.vida > 0; i++) avancar(outro, { [jogador.id]: PARADO });
    expect(jogador.vida).toBe(0);
    expect(jogador.poderes.lobo).toBe(0);
    expect(jogador.poderes.usos.pele!.recarga).toBeGreaterThan(0);
    expect(vidaMaxima(jogador)).toBeGreaterThan(0);
  });

  test('derrubar com um poder conta como abate de quem joga', () => {
    const { mundo, passar, boneco, eventos } = preparar('poco');
    boneco(0, 6, 5);
    passar(1 / 60, UM, { miraZ: 6 });
    passar(1);
    expect(eventos).toContain('abate');
    expect(mundo.abatidos).toBe(1);
  });
});

test('a mesma semente repete a mesma luta com poderes', () => {
  const jogar = () => {
    const { mundo, passar, poderes, jogador } = preparar('corvos', { outro: 'lua' });
    for (let i = 0; i < 12; i++) surgir(mundo, 'rato', Math.sin(i) * 7, Math.cos(i) * 7);
    passar(0.05, UM);
    passar(4, [false, true], { atacar: true });
    return JSON.stringify([mundo.semente, mundo.abatidos, poderes.entes.map((e) => [e.x, e.z]), jogador.x]);
  };
  expect(jogar()).toBe(jogar());
});
