import { describe, expect, test } from 'vitest';
import {
  atributosBase, avancar, CONJUNTOS, criarMundo, entrar, GRUPOS, gruposDe, HABILIDADES, LIMITES, maosCom, NUMEROS, PODERES_EM_ORDEM, recargaDe, SEM_BUILD, surgir, vidaMaxima,
  type Arena, type Build, type Comandos, type Escolha, type Gatilho, type IdDeHabilidade, type Inimigo, type Regra, type Soma,
} from '../src/index.ts';

// As regiões das armas na teia agem pelo jeito do poder. O nome dele não importa.

const CAMPO: Arena = { meiaLargura: 40, meiaProfundidade: 40, obstaculos: [] };
const PARADO: Comandos = { moverX: 0, moverZ: 0, miraX: 0, miraZ: 4, atacar: false, principal: false, suprema: false, peito: false, elmo: false, quarto: false, presos: 0, botas: false, beber: false, trocar: false };
interface Pedido { regras?: Regra[]; somas?: Partial<Record<Soma, number>>; gatilhos?: Gatilho[]; conjunto?: 1 | 2 | 3; botao?: 'principal' | 'suprema' | 'quarto' }

function com(poder: Escolha, { regras = [], somas = {}, gatilhos = [], conjunto = 3, botao = 'principal' }: Pedido = {}) {
  const mundo = criarMundo(CAMPO);
  const build: Build = { ...SEM_BUILD, tronco: { regras, somas, gatilhos } };
  const cinto = { principal: null, peito: null, elmo: null, quarto: null, suprema: null, [botao]: poder };
  const jogador = entrar(mundo, { maos: maosCom(CONJUNTOS[conjunto - 1]!.arma), build, cintos: [cinto, cinto] });
  jogador.atributos.chanceDeCritico = 0;
  const passar = (segundos: number, comandos: Partial<Comandos> = {}) => {
    for (let i = 0; i < Math.round(segundos * 60); i++) avancar(mundo, { [jogador.id]: { ...PARADO, ...comandos } });
  };
  const boneco = (x: number, z: number, vida = 5000): Inimigo => surgir(mundo, 'rato', x, z, { vida, vidaMaxima: vida, preso: 1e6 });
  return { mundo, jogador, passar, boneco, usar: () => passar(1 / 60, { [botao]: true }), feriu: (i: Inimigo) => i.vidaMaxima - i.vida };
}
/** Quanto um poder fere quem está a dois metros, com o que a build pede. */
function dano(poder: Escolha, pedido?: Pedido): number {
  const { boneco, usar, passar, feriu } = com(poder, pedido);
  const rato = boneco(0, 2);
  usar();
  passar(2.5);
  return feriu(rato);
}

describe('o jeito de cada poder', () => {
  test('todo poder novo tem um, e as habilidades que ferem também', () => {
    for (const id of PODERES_EM_ORDEM) expect(gruposDe(id).length, id).toBeGreaterThan(0);
    for (const id of ['corteQueAvanca', 'danca', 'flechaDividida', 'temporal', 'esfera', 'chamas'] as const) expect(gruposDe(id).length, id).toBeGreaterThan(0);
    const usados = new Set([...PODERES_EM_ORDEM, ...(Object.keys(HABILIDADES) as IdDeHabilidade[])].flatMap((id) => [...gruposDe(id)]));
    expect(usados).toEqual(new Set(GRUPOS));
  });
  test('o dano de um jeito serve a quem é dele, e só a ele', () => {
    expect(dano('lua', { somas: { danoDeProjetil: 0.5 } }) / dano('lua')).toBeCloseTo(1.5, 1);
    expect(dano('lua', { somas: { danoDeArea: 0.5 } })).toBeCloseTo(dano('lua'));
    expect(dano('poco', { somas: { danoDeArea: 0.5 } }) / dano('poco')).toBeCloseTo(1.5, 1);
    expect(dano('corteQueAvanca', { conjunto: 1, somas: { danoDeGolpe: 0.5 } }) / dano('corteQueAvanca', { conjunto: 1 })).toBeCloseTo(1.5, 1);
    expect(dano('corvos', { somas: { danoDeCompanhia: 0.5 } }) / dano('corvos')).toBeCloseTo(1.5, 1);
  });
  test('a recarga também, sem passar da metade', () => {
    const recarga = (id: Escolha, somas: Pedido['somas'] = {}) => recargaDe(com(id, { somas }).jogador, id);
    expect(recarga('lua', { recargaDeProjetil: -0.2 }) / recarga('lua')).toBeCloseTo(0.8);
    expect(recarga('lua', { recargaDeArea: -0.2 })).toBe(recarga('lua'));
    expect(recarga('esfera', { recargaDeProjetil: -0.4, recargaDeArea: -0.4 }) / recarga('esfera')).toBeCloseTo(LIMITES.recarga);
  });
  test('vale no quarto botão: o jeito é do poder, e não da tecla', () => {
    expect(dano('lua', { botao: 'quarto', somas: { danoDeProjetil: 0.5 } }) / dano('lua', { botao: 'quarto' })).toBeCloseTo(1.5, 1);
  });
});

describe('Golpe', () => {
  test('o Peso deixa Abalado, com a Troca ou com o Corte', () => {
    for (const poder of ['corteQueAvanca', 'troca'] as const) {
      const { boneco, usar, passar, mundo } = com(poder, { conjunto: 1, regras: ['golpeQueAbala'] });
      boneco(0, 2);
      const outro = boneco(0.8, 1);
      usar();
      let abalou = false;
      for (let i = 0; i < 90; i++) {
        passar(1 / 60);
        abalou ||= outro.abalado > 0 || mundo.inimigos.some((r) => r.abalado > 0);
      }
      expect(abalou, poder).toBe(true);
    }
  });
  test('o Golpe sem fim corta a recarga a cada queda, até um limite', () => {
    const recarga = (regras: Regra[]) => {
      const { jogador, usar, passar, boneco } = com('danca', { conjunto: 1, botao: 'suprema', regras });
      for (let i = 0; i < 14; i++) boneco(Math.sin(i) * 1.5, Math.cos(i) * 1.5, 1);
      usar();
      passar(2);
      return jogador.usos.danca.recarga;
    };
    expect(recarga([]) - recarga(['golpeSemFim'])).toBeCloseTo(NUMEROS.golpeSemFim.maximo, 1);
  });
  test('o Redemoinho traz em vez de empurrar', () => {
    const onde = (regras: Regra[]) => {
      const { usar, passar, mundo, jogador } = com('corteQueAvanca', { conjunto: 1, regras });
      const rato = surgir(mundo, 'rato', 1.3, 3.8, { vida: 5000, vidaMaxima: 5000, atordoado: 5 });
      usar();
      passar(0.5);
      return Math.hypot(rato.x - jogador.x, rato.z - jogador.z);
    };
    expect(onde(['redemoinho'])).toBeLessThan(onde([]) - 0.3);
  });
});

describe('Projétil', () => {
  test('o Primeiro alvo fica marcado, e só ele', () => {
    const { boneco, usar, passar } = com('aurora', { regras: ['primeiroAlvo'] });
    const [perto, longe] = [boneco(0, 2), boneco(0, 5)];
    usar();
    passar(0.3);
    expect(perto.marcado).toBeGreaterThan(3);
    expect(longe.marcado).toBe(0);
  });
  test('a Uma flecha só fere um, com mais do que o dobro do dano', () => {
    const ferir = (regras: Regra[]) => {
      const { boneco, usar, passar, feriu } = com('aurora', { regras });
      // Quem está longe nasceu primeiro: vale a ordem do caminho, e não a da lista
      const [longe, perto] = [boneco(0, 5), boneco(0, 2)];
      usar();
      passar(0.3);
      return [feriu(perto), feriu(longe)] as const;
    };
    const [comum] = ferir([]);
    const [perto, longe] = ferir(['umaFlechaSo']);
    expect(perto / comum).toBeCloseTo(NUMEROS.umaFlechaSo.dano);
    expect(longe).toBe(0);
  });
  test('o Salto longo amarra mais inimigos no Fio', () => {
    const amarrados = (regras: Regra[]) => {
      const { mundo, boneco, usar } = com('fio', { regras });
      for (let i = 0; i < 20; i++) boneco((i % 5) - 2, 3 + Math.floor(i / 5), 5000);
      usar();
      return mundo.poderes.entes.find(({ tipo }) => tipo === 'fio')!.quem.size;
    };
    expect(amarrados(['saltoLongo'])).toBe(amarrados([]) + NUMEROS.saltoLongo.amarrados);
  });
  test('a Aljava de Sopro solta três flechas, e sem Sopro não atira', () => {
    const { mundo, jogador, passar } = com('lua', { conjunto: 2, regras: ['aljavaDeSopro'] });
    jogador.sopro = 50;
    passar(0.4, { atacar: true });
    expect(mundo.projeteis.filter(({ tipo }) => tipo === 'flecha').length).toBeGreaterThanOrEqual(3);
    mundo.projeteis = [];
    jogador.atributos.soproMaximo = 0;
    jogador.sopro = 0;
    passar(1, { atacar: true });
    expect(mundo.projeteis).toEqual([]);
  });
});

describe('Área, Companhia e Constante', () => {
  test('o Rescaldo deixa lento quem a área pega', () => {
    const { boneco, usar, passar } = com('semente', { regras: ['areaLenta'] });
    const rato = boneco(0, 4);
    usar();
    passar(1.5);
    expect(rato.lento).toBeGreaterThan(0);
  });
  test('a Casa cheia chama mais Corvos e guarda mais Sementes', () => {
    const corvos = (regras: Regra[]) => {
      const { mundo, usar } = com('corvos', { regras });
      usar();
      return mundo.poderes.entes.length;
    };
    expect(corvos(['companhiaGrande'])).toBe(corvos([]) + NUMEROS.companhiaGrande.corvos);
    const cargas = (regras: Regra[]) => com('semente', { regras }).jogador.ficha.poderes.semente.cargas;
    expect(cargas(['companhiaGrande'])).toBe(cargas([]) + NUMEROS.companhiaGrande.sementes);
  });
  test('a Companhia que dura fica mais tempo', () => {
    const dura = (somas: Pedido['somas']) => {
      const { mundo, usar } = com('sino', { somas });
      usar();
      return mundo.poderes.entes[0]!.duracao;
    };
    expect(dura({ tempoDeCompanhia: 4 })).toBe(dura({}) + 4);
  });
  test('os Constantes gastam menos Sopro por segundo', () => {
    const gasto = (somas: Pedido['somas']) => {
      const { jogador, usar, passar } = com('inverno', { somas });
      usar();
      const antes = (jogador.sopro = 50);
      passar(1);
      return antes - jogador.sopro;
    };
    expect(gasto({ custoConstante: -0.5 })).toBeLessThan(gasto({}) - 2);
  });
});

describe('o poder que se repete', () => {
  const repete = (cada: number, ao: Gatilho['ao'] = 'projetil'): Gatilho[] => [{ id: 't', ao, acontece: { repete: 0.5 }, cada }];
  test('sai de novo, mais fraco, sem gastar nada', () => {
    const sozinho = com('aurora');
    const dobrado = com('aurora', { gatilhos: repete(1) });
    const feridos = [sozinho, dobrado].map(({ boneco, usar, passar, feriu }) => {
      const rato = boneco(0, 3);
      usar();
      passar(1);
      return feriu(rato);
    });
    expect(feridos[1]! / feridos[0]!).toBeCloseTo(1.5);
    expect(dobrado.jogador.sopro).toBeCloseTo(sozinho.jogador.sopro);
    expect(dobrado.mundo.poderes.repetidos).toEqual([]);
  });
  test('as habilidades de antes também, e a Dança repete o último golpe', () => {
    expect(dano('corteQueAvanca', { conjunto: 1, gatilhos: repete(1, 'golpe') }) / dano('corteQueAvanca', { conjunto: 1 })).toBeCloseTo(1.5, 1);
    // O último golpe empurra longe: só um pesado fica para levar a repetição
    const daDanca = (gatilhos: Gatilho[]) => {
      const { mundo, usar, passar, feriu } = com('danca', { conjunto: 1, botao: 'suprema', gatilhos });
      const pesado = surgir(mundo, 'espantalho', 0, 2, { vida: 5000, vidaMaxima: 5000, preso: 1e6 });
      usar();
      passar(3);
      return feriu(pesado);
    };
    expect(daDanca(repete(1, 'golpe'))).toBeGreaterThan(daDanca([]) + 10);
  });
  test('virar lobo não conta: a vez fica guardada para quem repete', () => {
    const { jogador, usar } = com('pele', { gatilhos: repete(2, 'golpe') });
    usar();
    expect(jogador.poderes.lobo).toBeGreaterThan(0);
    expect(jogador.gatilhos).toEqual({});
  });
});

describe('os juramentos', () => {
  test('a Cera derretida paga com vida, e nunca derruba', () => {
    const { jogador, usar } = com('lua', { regras: ['ceraDerretida'] });
    const { sopro, vida } = jogador;
    usar();
    expect(jogador.sopro).toBeCloseTo(sopro);
    expect(jogador.vida).toBeLessThan(vida - 5);
    const fraco = com('inverno', { regras: ['ceraDerretida'] });
    fraco.usar();
    fraco.jogador.vida = 3;
    fraco.passar(5);
    expect(fraco.jogador.vida).toBeGreaterThan(0);
    expect(fraco.jogador.poderes.inverno).toBe(false);
  });
  test('o Último baile: o grande sai de graça e volta na metade do tempo, e custa vida', () => {
    const { jogador, usar } = com('poco', { botao: 'suprema', regras: ['ultimoBaile'] });
    const { sopro } = jogador;
    usar();
    expect(jogador.sopro).toBeCloseTo(sopro);
    expect(jogador.vida).toBeCloseTo(vidaMaxima(jogador) * 0.85, 0);
    expect(recargaDe(jogador, 'poco') / recargaDe(com('poco', { botao: 'suprema' }).jogador, 'poco')).toBeCloseTo(0.5);
  });
  test('a Vela única deixa a principal com uma carga só, e mais forte', () => {
    const { jogador } = com('semente', { regras: ['velaUnica'] });
    expect(jogador.ficha.poderes.semente.cargas).toBe(1);
    expect(dano('lua', { regras: ['velaUnica'] }) / dano('lua')).toBeCloseTo(1.8, 1);
  });
  test('o Fogo manso atravessa e não queima', () => {
    const { boneco, passar, feriu } = com('lua', { regras: ['fogoManso'] });
    const ratos = [boneco(0, 2), boneco(0, 4)];
    passar(1, { atacar: true });
    for (const rato of ratos) {
      expect(feriu(rato)).toBeGreaterThan(0);
      expect(rato.queimando).toBeLessThanOrEqual(0);
    }
  });
});

test('sem build, nada disto muda quem luta', () => {
  const { jogador } = com('lua');
  expect(jogador.equipamento).toEqual(CONJUNTOS[2]);
  expect(jogador.ficha.poderes.lua).toMatchObject({ custo: 1, recarga: 0, dano: 0 });
  expect(atributosBase().dano).toBe(1);
});
