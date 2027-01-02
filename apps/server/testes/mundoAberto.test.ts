import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { caminhoNaTeia, DESCOBERTAS, type ArvoreDaConta, type PedidoDaArvore } from '@segundo-sopro/arvore';
import { itemNovo, type Conta } from '@segundo-sopro/itens';
import { arenaDe, chegadas, type IdDeMapa } from '@segundo-sopro/mapas';
import { lerFoto, type Foto, type Novidade, type Pessoa, type Situacao } from '@segundo-sopro/rede';
import { cabe, colocar, DT, PASSOS_POR_SEGUNDO, surgir, vidaMaxima, type Comandos } from '@segundo-sopro/sim';
import { PARADO } from '../../../packages/sim/testes/apoio.ts';
import { abrirContas, estadoNovo, type Contas, type Estado } from '../src/conta/contas.ts';
import { comConjuntos } from './antigo.ts';
import { MAPAS } from '../src/mapas.ts';
import { criarMundoAberto, type MundoAberto } from '../src/mundoAberto.ts';
import { LUZES, ONDE_SE_ACHA, PODERES_DE_ACHAR, type PedidoDosPoderes, type PoderesDaConta } from '@segundo-sopro/historia';
import { contarPartidas } from '../src/partida.ts';

const APARENCIA = { raca: 'humano', corpo: 0, pele: 2, cabelo: 3, corDoCabelo: 1, barba: 0, orelhas: 0, cauda: 0, pelagem: 0, rosto: 0, olhos: 0, corDosOlhos: 0, marca: 0 } as const;
const personagem = (nome: string) => ({ nome, aparencia: APARENCIA, origem: 'cacador', bencao: 'olho' as const });

let contas: Contas;
const abrir = () => (contas = abrirContas(':memory:', () => 0.5));
const criarSala = () => criarMundoAberto(contas, { sorte: () => 0.5, semente: () => 77, relogio: () => 1.8e12 });
afterEach(() => {
  expect(contas.conferir()).toEqual([]);
  contas.fechar();
});

/** Alguém ligado ao servidor, sem robô: o teste o põe onde quiser. */
function ligar(mundo: MundoAberto, conta: number) {
  const visto = { mapas: [] as string[], avisos: [] as string[], novidades: [] as Novidade[], gente: [] as readonly Pessoa[], vazias: [] as readonly number[] };
  let foto!: Foto;
  let situacao!: Situacao;
  let daConta!: Conta;
  let arvore!: ArvoreDaConta;
  let poderes!: PoderesDaConta;
  let numero = 0;
  let agora = 100;
  const id = mundo.entrar(conta, {
    foto: (bytes) => (foto = lerFoto(bytes)),
    mapa: (m) => visto.mapas.push(m.id),
    situacao: (s) => (situacao = s),
    novidade: (n) => visto.novidades.push(n),
    coletas: (v) => (visto.vazias = v),
    gente: (g) => (visto.gente = g),
    conta: (c) => (daConta = c),
    arvore: (a) => (arvore = a),
    poderes: (p) => (poderes = p),
    achados: () => {},
    aviso: (a) => visto.avisos.push(a),
  });
  const corpo = () => mundo.ver(id)!.mundo.jogadores.find((j) => j.id === id)!;
  const dele = {
    id, visto, corpo, conta,
    get foto() { return foto; },
    get situacao() { return situacao; },
    get daConta() { return daConta; },
    get arvore() { return arvore; },
    get poderes() { return poderes; },
    escolher: (pedido: Omit<PedidoDosPoderes, 'tipo'>) => mundo.pedirNosPoderes(id, `poderes-${++numero}-${id}`, { tipo: 'escolher', ...pedido }),
    onde: () => mundo.ver(id)!.mapa!.id,
    fazer: (pedido: Parameters<MundoAberto['interagir']>[1]) => mundo.interagir(id, pedido),
    pedirNaArvore: (pedido: PedidoDaArvore) => mundo.pedirNaArvore(id, `arvore-${++numero}-${id}`, pedido),
    pedir: (pedido: Parameters<MundoAberto['pedir']>[2]) => mundo.pedir(id, `teste-${++numero}-${id}`, pedido),
    passar(segundos = DT, comandos: Partial<Comandos> = {}): void {
      for (let i = 0; i < Math.round(segundos / DT); i++) {
        agora += DT;
        mundo.receber(id, [{ numero: ++numero + 1e6, comandos: { ...PARADO, ...comandos } }], agora);
      }
    },
    /** Aparece em um lugar livre ao lado de um ponto. */
    ir({ x, z }: { x: number; z: number }, folga = 2): void {
      for (let a = 0; a < 16; a++) {
        const [aqui, ali] = [x + Math.cos(a * 0.4) * folga, z + Math.sin(a * 0.4) * folga];
        if (!cabe(mundo.ver(id)!.mundo, aqui, ali, 0.5)) continue;
        colocar(corpo(), aqui, ali);
        return dele.passar(0.25);
      }
      throw new Error('não há lugar livre');
    },
    /** Tira do mapa quem poderia atrapalhar. */
    sossegar(): void {
      mundo.ver(id)!.mundo.inimigos = [];
    },
  };
  return dele;
}

/** Entra já com personagem, no mapa e com o diário que o teste pedir. */
function chegar(mundo: MundoAberto, nome: string, mapa: IdDeMapa = 'halmere', resto: Partial<Estado> = {}) {
  const conta = contas.entrar(nome);
  const criado = contas.criarPersonagem(conta, 'criar', personagem(nome));
  if (!criado.ok) throw new Error(criado.porque);
  const { chegadaX: x, chegadaZ: z } = MAPAS[mapa].portais.find(({ fechado }) => !fechado)!;
  contas.guardar(conta, '', { ...estadoNovo(), lugar: { mapa, x, z, mao: 1 }, ...resto });
  return ligar(mundo, conta);
}
const ponto = (mapa: IdDeMapa, id: string) => MAPAS[mapa].pontos.find((p) => p.id === id)!;
const morador = (id: string) => MAPAS.halmere.moradores.find((m) => m.id === id)!;
/** Um diário com estas missões feitas. */
const diario = (feitas: string[], andamento = {}): Partial<Estado> => ({ jornada: { feitas, andamento, escolhas: {}, contratos: [] } });

describe('portais', () => {
  const abertos = Object.values(MAPAS).flatMap(({ id, portais }) => portais.filter(({ fechado }) => !fechado).map((p) => ({ de: id as IdDeMapa, para: p.para as IdDeMapa })));
  test.each(abertos)('de $de a $para, e de volta ao mesmo portal', ({ de, para }) => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana', de);
    ana.passar();
    ana.sossegar();
    for (const [aqui, ali] of [[de, para], [para, de]] as const) {
      const portal = MAPAS[aqui].portais.find((p) => p.para === ali)!;
      ana.corpo().vida = 61;
      colocar(ana.corpo(), portal.chegadaX, portal.chegadaZ);
      // Quem acabou de chegar não volta sem querer
      ana.passar(0.2);
      expect(ana.onde()).toBe(aqui);
      const longe = Math.hypot(portal.x - portal.chegadaX, portal.z - portal.chegadaZ);
      const anda = { moverX: (portal.x - portal.chegadaX) / longe, moverZ: (portal.z - portal.chegadaZ) / longe };
      for (let i = 0; i < 60 && ana.onde() === aqui; i++) ana.passar(DT, anda);
      expect(ana.onde()).toBe(ali);
      const volta = MAPAS[ali].portais.find((p) => p.para === aqui)!;
      expect(Math.hypot(ana.corpo().x - volta.chegadaX, ana.corpo().z - volta.chegadaZ)).toBeLessThan(0.5);
      // Na cidade ela já começa a voltar
      expect(ana.corpo().vida).toBeGreaterThanOrEqual(61);
      expect(ana.corpo().vida).toBeLessThan(75);
      ana.sossegar();
    }
    expect(ana.visto.mapas).toEqual([de, para, de]);
  });

  test('um portal fechado não leva a lugar nenhum', () => {
    abrir();
    const ana = chegar(criarSala(), 'Ana', 'trigais');
    const fechado = MAPAS.trigais.portais.find((p) => p.fechado)!;
    ana.sossegar();
    colocar(ana.corpo(), fechado.chegadaX, fechado.chegadaZ);
    ana.passar(2, { moverX: 1 });
    expect(ana.onde()).toBe('trigais');
  });
});

describe('o Farol', () => {
  test('cair gasta a roupa, e levantar volta ao último Farol visitado, com tudo cheio', () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana', 'trigais');
    const farol = ponto('trigais', 'farol');
    ana.ir(farol, 4);
    expect(ana.situacao.farol).toBe('trigais');
    ana.sossegar();
    ana.ir(ponto('trigais', 'fenda'), 3);
    expect(ana.fazer({ tipo: 'levantar' })).toMatchObject({ ok: false });

    Object.assign(ana.corpo(), { vida: 1, pocoes: 0, sopro: 5 });
    surgir(mundo.ver(ana.id)!.mundo, 'rato', ana.corpo().x + 1.2, ana.corpo().z, { alvo: ana.id });
    for (let i = 0; i < 20 && ana.corpo().vida > 0; i++) ana.passar(0.25);
    expect(ana.corpo().vida).toBe(0);
    expect(ana.fazer({ tipo: 'descansar' })).toMatchObject({ ok: false });
    const { itens, vestidos } = ana.daConta;
    for (const { id, durabilidade } of itens) expect(durabilidade).toBe(Object.values(vestidos).includes(id) ? 90 : 100);

    expect(ana.fazer({ tipo: 'levantar' })).toEqual({ ok: true });
    ana.passar();
    const eu = ana.corpo();
    expect(ana.onde()).toBe('trigais');
    expect(Math.hypot(eu.x - farol.x, eu.z - farol.z)).toBeLessThan(9);
    expect(eu).toMatchObject({ vida: vidaMaxima(eu), pocoes: 3 });
    expect(eu.sopro).toBeGreaterThan(99);
  });

  test('visitar outro muda o ponto de volta, e fica salvo', () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana', 'bosque');
    expect(ana.situacao).toMatchObject({ farol: 'halmere', farois: ['halmere'] });
    // Cai antes de visitar: volta a Halmere, que é outro mapa
    ana.corpo().vida = 0;
    expect(ana.fazer({ tipo: 'levantar' })).toEqual({ ok: true });
    expect(ana.onde()).toBe('halmere');
    expect(ana.corpo().vida).toBe(100);
    mundo.sair(ana.id);

    contas.guardar(ana.conta, '', { ...estadoNovo(), lugar: { mapa: 'bosque', x: 138.4, z: 0, mao: 1 } });
    const denovo = ligar(mundo, ana.conta);
    denovo.ir(ponto('bosque', 'farol'), 4);
    expect(denovo.situacao).toMatchObject({ farol: 'bosque', farois: ['halmere', 'bosque'] });
    expect(denovo.visto.avisos).toEqual([expect.stringContaining('Farol da Divisa aceso'), expect.stringContaining('mais 3 pontos na teia')]);
    expect(contas.personagem(ana.conta)!.estado).toMatchObject({ farol: 'bosque', farois: ['halmere', 'bosque'] });
    denovo.corpo().vida = 0;
    denovo.fazer({ tipo: 'levantar' });
    expect(denovo.onde()).toBe('bosque');
    expect(Math.hypot(denovo.corpo().x - ponto('bosque', 'farol').x, denovo.corpo().z)).toBeLessThan(9);
  });
});

describe('sair e entrar de novo', () => {
  test('volta ao mesmo lugar, com a mesma arma na mão e no mesmo passo do diário', () => {
    abrir();
    const antes = criarSala();
    const ana = chegar(antes, 'Ana', 'halmere', diario(['acordar', 'coelho', 'trigo'], { dentro: { passo: 1, feito: 0 } }));
    ana.ir(morador('zita'), 3);
    const { item } = contas.pegar(ana.conta, 'cajado', itemNovo('cajadoDeBrasa1', 'comum')) as { item: number };
    ana.pedir({ tipo: 'vestir', mao: 2, item });
    ana.passar(DT, { trocar: true });
    ana.passar(0.5);
    const { x, z } = ana.corpo();
    antes.sair(ana.id);

    // Outro servidor, com as mesmas contas
    const volta = ligar(criarSala(), ana.conta);
    expect(volta.onde()).toBe('halmere');
    expect(volta.corpo().x).toBeCloseTo(x, 5);
    expect(volta.corpo().z).toBeCloseTo(z, 5);
    expect(volta.corpo().equipamento.arma).toBe('cajado');
    expect(volta.situacao.jornada).toEqual(ana.situacao.jornada);
    expect(volta.situacao.jornada.andamento['dentro']).toEqual({ passo: 1, feito: 0 });
  });

  test('de dentro da fenda, volta à porta por onde entrou, e a fenda vazia some', () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana', 'trigais');
    ana.sossegar();
    ana.ir(ponto('trigais', 'fenda'), 3);
    const { x, z } = ana.corpo();
    expect(ana.fazer({ tipo: 'entrarNaFenda', nivel: 1 })).toEqual({ ok: true });
    ana.passar(1, { moverX: 1 });
    expect(ana.onde()).toBe('fenda');
    expect(mundo.lugares()).toHaveLength(2);
    mundo.sair(ana.id);
    expect(mundo.lugares()).toEqual(['trigais']);
    const volta = ligar(mundo, ana.conta);
    expect(volta.onde()).toBe('trigais');
    expect(volta.corpo().x).toBeCloseTo(x, 5);
    expect(volta.corpo().z).toBeCloseTo(z, 5);
  });
});

test('fenda de nível 2 só depois da 1, e só perto da porta', () => {
  abrir();
  const ana = chegar(criarSala(), 'Ana', 'trigais');
  expect(ana.fazer({ tipo: 'entrarNaFenda', nivel: 1 })).toMatchObject({ ok: false, porque: 'Não há fenda aqui.' });
  ana.ir(ponto('trigais', 'fenda'), 3);
  expect(ana.fazer({ tipo: 'entrarNaFenda', nivel: 2 })).toMatchObject({ ok: false, porque: expect.stringContaining('nível anterior') });
  expect(ana.onde()).toBe('trigais');

  const bia = chegar(criarSala(), 'Bia', 'trigais', { fenda: 1 });
  bia.ir(ponto('trigais', 'fenda'), 3);
  expect(bia.fazer({ tipo: 'entrarNaFenda', nivel: 3 })).toMatchObject({ ok: false });
  expect(bia.fazer({ tipo: 'entrarNaFenda', nivel: 2 })).toEqual({ ok: true });
});

describe('coleta', () => {
  const cobre = MAPAS.trigais.coletas.findIndex(({ tipo }) => tipo === 'cobre');
  const noCobre = () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana', 'trigais');
    ana.sossegar();
    ana.ir(MAPAS.trigais.coletas[cobre]!, 1.8);
    return { mundo, ana };
  };

  test('leva um segundo, dá uma vez só, some e volta', () => {
    const { mundo, ana } = noCobre();
    expect(ana.fazer({ tipo: 'colher', qual: cobre })).toEqual({ ok: true });
    ana.passar(0.9);
    expect(ana.daConta.pilhas['cobre'] ?? 0).toBe(0);
    ana.passar(0.2);
    const tem = ana.daConta.pilhas['cobre']!;
    expect(tem).toBeGreaterThanOrEqual(2);
    expect(ana.visto.vazias).toEqual([cobre]);
    expect(ana.visto.novidades.at(-1)).toMatchObject({ premio: [`+${tem} Cobre`] });

    expect(ana.fazer({ tipo: 'colher', qual: cobre })).toMatchObject({ ok: false, porque: 'Não sobrou nada aqui.' });
    ana.passar(1.5);
    expect(ana.daConta.pilhas['cobre']).toBe(tem);

    // Dois minutos e meio depois ela está lá de novo
    mundo.ver(ana.id)!.mundo.passo += 149 * PASSOS_POR_SEGUNDO;
    ana.passar(0.5);
    expect(ana.visto.vazias).toEqual([]);
    expect(ana.fazer({ tipo: 'colher', qual: cobre })).toEqual({ ok: true });
  });

  test('andar cancela, e longe demais nem começa', () => {
    const { ana } = noCobre();
    const { x, z } = ana.corpo();
    ana.fazer({ tipo: 'colher', qual: cobre });
    ana.passar(0.5);
    const { x: cx, z: cz } = MAPAS.trigais.coletas[cobre]!;
    ana.passar(0.3, { moverX: x - cx, moverZ: z - cz });
    ana.passar(1.5);
    expect(ana.daConta.pilhas['cobre'] ?? 0).toBe(0);
    expect(ana.visto.vazias).toEqual([]);
    expect(ana.fazer({ tipo: 'colher', qual: cobre })).toMatchObject({ ok: false, porque: 'Chegue mais perto.' });
  });

  test('dois na mesma planta: só o primeiro leva', () => {
    const { mundo, ana } = noCobre();
    const bia = chegar(mundo, 'Bia', 'trigais');
    colocar(bia.corpo(), ana.corpo().x, ana.corpo().z);
    ana.fazer({ tipo: 'colher', qual: cobre });
    bia.fazer({ tipo: 'colher', qual: cobre });
    ana.passar(2);
    bia.passar(2);
    const quantos = [ana, bia].map(({ conta }) => contas.ver(conta).pilhas['cobre'] ?? 0);
    expect(quantos.filter((n) => n > 0)).toHaveLength(1);
  });
});

test('a oficina recusa quem está longe da Gorete', () => {
  abrir();
  const ana = chegar(criarSala(), 'Ana');
  contas.receber(ana.conta, 'prata', { prata: 500, pilhas: { cobre: 50, presaPequena: 20 } });
  const item = contas.pegar(ana.conta, 'item', { ...itemNovo('espadaLonga1', 'incomum', [{ id: 'danoDaArma', valor: 4 }]), quebrada: true });
  if (!item.ok) throw new Error(item.porque);
  const pedidos = [{ tipo: 'restaurar', item: item.item! }, { tipo: 'criar', base: 'espadaLonga1', raridade: 'comum' }, { tipo: 'consertarTudo' }, { tipo: 'desmancharVarias', itens: [item.item!] as number[] }, { tipo: 'comprar', id: 'cobre', quantos: 1 }] as const;
  for (const pedido of pedidos) expect(ana.pedir(pedido), pedido.tipo).toMatchObject({ ok: false });
  expect(contas.ver(ana.conta)).toMatchObject({ prata: 500, pilhas: { cobre: 50 } });

  // A Zita vende, mas não conserta
  ana.ir(morador('zita'), 2);
  expect(ana.pedir({ tipo: 'comprar', id: 'cobre', quantos: 1 })).toMatchObject({ ok: true });
  expect(ana.pedir(pedidos[0])).toMatchObject({ ok: false, porque: expect.stringContaining('Gorete') });
  ana.ir(morador('gorete'), 2);
  expect(ana.pedir(pedidos[0])).toMatchObject({ ok: true });
  expect(ana.pedir(pedidos[1])).toMatchObject({ ok: true });
});

test('criar recusa um nome que só muda no acento, e um segundo personagem', () => {
  abrir();
  const mundo = criarSala();
  const ana = ligar(mundo, contas.entrar('uma'));
  expect(ana.situacao.personagem).toBeUndefined();
  expect(ana.fazer({ tipo: 'falar', com: 'odalia' })).toMatchObject({ ok: false });
  expect(ana.fazer({ tipo: 'criar', personagem: personagem('Ana Júlia') })).toEqual({ ok: true });
  expect(ana.onde()).toBe('halmere');
  expect(ana.fazer({ tipo: 'criar', personagem: personagem('Outra') })).toMatchObject({ ok: false });

  const bia = ligar(mundo, contas.entrar('outra'));
  for (const nome of ['Ana Julia', 'ana júlia', 'ANÁ-JULIA']) expect(bia.fazer({ tipo: 'criar', personagem: personagem(nome) }), nome).toMatchObject({ ok: false, porque: expect.stringContaining('já é de alguém') });
  expect(mundo.ver(bia.id)).toBeUndefined();
  expect(bia.fazer({ tipo: 'criar', personagem: personagem('Ana Júlio') })).toEqual({ ok: true });
});

describe('as três velas', () => {
  const noBosque = () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana', 'bosque', diario(['acordar', 'coelho', 'trigo', 'dentro', 'assinar'], { velas: { passo: 1, feito: 0 } }));
    ana.sossegar();
    const acender = (qual: string) => {
      ana.ir(ponto('bosque', qual), 1.8);
      const resposta = ana.fazer({ tipo: 'usar', alvo: qual });
      ana.passar(0.1);
      ana.sossegar();
      return resposta;
    };
    return { mundo, ana, acender, andamento: () => ana.situacao.jornada.andamento['velas']! };
  };

  test('acesas a tempo, contam', () => {
    const { acender, andamento } = noBosque();
    for (const vela of ['vela1', 'vela2', 'vela3']) expect(acender(vela)).toEqual({ ok: true });
    expect(andamento()).toEqual({ passo: 2, feito: 0 });
  });

  test('depois de 60 segundos se apagam, e dá para tentar de novo', () => {
    const { ana, acender, andamento } = noBosque();
    acender('vela1');
    expect(acender('vela1')).toMatchObject({ ok: false });
    ana.passar(58);
    acender('vela2');
    expect(andamento()).toMatchObject({ passo: 1, feito: 2 });
    ana.passar(2);
    expect(andamento()).toEqual({ passo: 1, feito: 0 });
    expect(ana.visto.avisos.at(-1)).toContain('se apagaram');
    acender('vela3');
    expect(andamento()).toMatchObject({ passo: 1, feito: 1 });
    expect(acender('vela1')).toEqual({ ok: true });
  });

  test('mudar de mapa ou sair do jogo não segura as velas acesas', () => {
    const { mundo, ana, acender, andamento } = noBosque();
    acender('vela1');
    const portal = MAPAS.bosque.portais.find(({ para }) => para === 'halmere')!;
    colocar(ana.corpo(), portal.x, portal.z);
    ana.passar(0.1);
    expect(ana.onde()).toBe('halmere');
    expect(andamento()).toEqual({ passo: 1, feito: 0 });

    const volta = MAPAS.halmere.portais.find(({ para }) => para === 'bosque')!;
    colocar(ana.corpo(), volta.x, volta.z);
    ana.passar(0.1);
    acender('vela1');
    expect(andamento()).toMatchObject({ feito: 1 });
    mundo.sair(ana.id);
    expect(ligar(mundo, ana.conta).situacao.jornada.andamento['velas']).toEqual({ passo: 1, feito: 0 });
  });
});

describe('mais de um jogador', () => {
  test('em mapas diferentes não se atrapalham, e no mesmo se veem', () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana');
    const bia = chegar(mundo, 'Bia', 'trigais');
    expect(ana.id).not.toBe(bia.id);
    ana.passar(1);
    const { passo } = mundo.ver(bia.id)!.mundo;
    // O mapa de quem não manda nada fica parado, e o do outro anda
    ana.passar(2, { moverZ: 1 });
    expect(mundo.ver(bia.id)!.mundo.passo).toBe(passo);
    expect(ana.foto.jogadores.map(({ id }) => id)).toEqual([ana.id]);
    expect(ana.visto.gente.map(({ nome }) => nome)).toEqual(['Ana']);
    expect(bia.visto.gente.map(({ nome }) => nome)).toEqual(['Bia']);

    const portal = MAPAS.trigais.portais.find(({ para }) => para === 'halmere')!;
    colocar(bia.corpo(), portal.x, portal.z);
    bia.passar(0.1);
    expect(bia.onde()).toBe('halmere');
    ana.passar(0.1);
    for (const quem of [ana, bia]) {
      expect(quem.visto.gente.map(({ nome }) => nome).sort()).toEqual(['Ana', 'Bia']);
      expect(quem.foto.jogadores.map(({ id }) => id).sort()).toEqual([ana.id, bia.id].sort());
    }
    mundo.sair(bia.id);
    ana.passar(0.1);
    expect(ana.visto.gente.map(({ nome }) => nome)).toEqual(['Ana']);
    expect(ana.foto.jogadores).toHaveLength(1);
  });

  test('cada um entra na sua fenda', () => {
    abrir();
    const mundo = criarSala();
    const [ana, bia] = [chegar(mundo, 'Ana', 'trigais'), chegar(mundo, 'Bia', 'trigais')];
    for (const quem of [ana, bia]) {
      quem.ir(ponto('trigais', 'fenda'), 3);
      expect(quem.fazer({ tipo: 'entrarNaFenda', nivel: 1 })).toEqual({ ok: true });
    }
    expect(mundo.ver(ana.id)!.mundo).not.toBe(mundo.ver(bia.id)!.mundo);
    expect(mundo.lugares()).toHaveLength(3);
  });
});

test('o banco da versão 1 ganha as tabelas novas, guarda os itens e deixa uma cópia ao lado', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'sopro-'));
  const caminho = join(pasta, 'contas.sqlite');
  try {
    // A versão 1 é a atual sem os personagens
    contas = abrirContas(caminho);
    const numero = contas.entrar('antiga');
    contas.receber(numero, 'luta', { prata: 321, pilhas: { cobre: 7 }, pontos: { arco: 90 } });
    contas.pegar(numero, 'item', itemNovo('arco1', 'rara', [{ id: 'danoDaArma', valor: 4 }]));
    contas.pedir(numero, 'vistas', { tipo: 'vistas' });
    const antes = contas.ver(numero);
    contas.fechar();
    const velho = new DatabaseSync(caminho);
    comConjuntos(velho);
    velho.exec('DROP TABLE personagens; DROP TABLE arvores; DROP TABLE entalhes; DROP TABLE poderes; DROP TABLE cintos; ALTER TABLE contas DROP COLUMN botoes_das_pecas; ALTER TABLE itens DROP COLUMN trancada; ALTER TABLE itens DROP COLUMN nova; PRAGMA user_version = 1;');
    velho.close();

    contas = abrirContas(caminho);
    expect(contas.entrar('antiga')).toBe(numero);
    expect(contas.ver(numero)).toEqual(antes);
    expect(antes.itens).toHaveLength(5);
    expect(contas.personagem(numero)).toBeUndefined();
    const ana = ligar(criarSala(), numero);
    expect(ana.fazer({ tipo: 'criar', personagem: personagem('Antiga') })).toEqual({ ok: true });
    expect(ana.onde()).toBe('halmere');

    const copia = new DatabaseSync(`${caminho}.versao1`, { readOnly: true });
    expect(copia.prepare('PRAGMA user_version').get()).toEqual({ user_version: 1 });
    expect(copia.prepare('SELECT count(*) AS quantos FROM itens').get()).toEqual({ quantos: 5 });
    expect(copia.prepare("SELECT count(*) AS quantos FROM sqlite_master WHERE name = 'personagens'").get()).toEqual({ quantos: 0 });
    copia.close();
    expect(existsSync(`${caminho}.versao2`)).toBe(false);
  } finally {
    contas.fechar();
    rmSync(pasta, { recursive: true, force: true });
    abrir();
  }
});

test('na cidade a vida volta aos poucos; nos campos, não', () => {
  abrir();
  const mundo = criarSala();
  const ana = chegar(mundo, 'Ana');
  const bia = chegar(mundo, 'Bia', 'trigais');
  bia.sossegar();
  ana.corpo().vida = 20;
  bia.corpo().vida = 20;
  ana.passar(5);
  bia.passar(5);
  expect(ana.corpo().vida).toBeGreaterThan(40);
  expect(ana.corpo().vida).toBeLessThan(60);
  expect(bia.corpo().vida).toBe(20);
  ana.passar(20);
  expect(ana.corpo().vida).toBe(vidaMaxima(ana.corpo()));
});

describe('quando o banco falha no pior momento', () => {
  const trancado = () => {
    throw new Error('database is locked');
  };
  /** O banco recusa gravar enquanto `fazer` roda. */
  function semBanco(quais: ('guardar' | 'receber')[], fazer: () => void): void {
    const calar = vi.spyOn(console, 'error').mockImplementation(() => {});
    const presos = quais.map((qual) => vi.spyOn(contas, qual).mockImplementation(trancado));
    fazer();
    for (const preso of presos) preso.mockRestore();
    calar.mockRestore();
  }

  test('o prêmio do chefe e o passo do diário esperam o banco voltar, e vêm uma vez só', () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana', 'trigais', diario(['acordar', 'coelho', 'trigo', 'dentro'], { assinar: { passo: 1, feito: 0 } }));
    ana.sossegar();
    ana.ir(ponto('trigais', 'fenda'), 3);
    ana.fazer({ tipo: 'entrarNaFenda', nivel: 1 });
    const { mundo: luta } = mundo.ver(ana.id)!;
    for (const sala of luta.salas.slice(0, -1)) sala.estado = 'limpa';
    const patio = luta.salas.at(-1)!;
    colocar(ana.corpo(), patio.x, patio.z + 5);
    ana.passar(0.2);
    const carrasco = luta.inimigos.find(({ tipo }) => tipo === 'carrasco')!;
    Object.assign(carrasco, { queimando: 3, queimandoPor: ana.id, proximaQueimadura: 0, vida: 1 });
    semBanco(['guardar'], () => ana.passar(0.2));
    ana.corpo().vida = 100;
    expect(ana.visto.novidades).toEqual([]);

    ana.passar(3);
    const { prata } = contas.ver(ana.conta);
    expect(prata).toBeGreaterThan(0);
    expect(ana.visto.novidades.filter(({ missao }) => missao === 'Fenda de Caça I vencida')).toHaveLength(1);
    expect(ana.situacao).toMatchObject({ fenda: 1, jornada: { andamento: { assinar: { passo: 2 } } } });
    ana.passar(3);
    expect(contas.ver(ana.conta).prata).toBe(prata);
  });

  test('a troca de mapa acontece mesmo assim, e o portal seguinte funciona', () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana', 'trigais');
    ana.sossegar();
    const portal = MAPAS.trigais.portais.find(({ para }) => para === 'halmere')!;
    colocar(ana.corpo(), portal.x, portal.z);
    semBanco(['guardar', 'receber'], () => ana.passar(0.1));
    expect(ana.onde()).toBe('halmere');
    expect(ana.fazer({ tipo: 'falar', com: 'odalia' })).toMatchObject({ porque: 'Chegue mais perto.' });
    const volta = MAPAS.halmere.portais.find(({ para }) => para === 'trigais')!;
    colocar(ana.corpo(), volta.x, volta.z);
    ana.passar(0.1);
    expect(ana.onde()).toBe('trigais');
  });

  test('o que a luta rendeu no último segundo não se perde ao mudar de mapa', () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana', 'trigais');
    ana.sossegar();
    const { mundo: luta } = mundo.ver(ana.id)!;
    luta.passo = Math.ceil(luta.passo / 60) * 60 + 1;
    const rato = surgir(luta, 'rato', ana.corpo().x + 6, ana.corpo().z);
    Object.assign(rato, { queimando: 3, queimandoPor: ana.id, proximaQueimadura: 0, vida: 1 });
    ana.passar(0.1);
    expect(contas.ver(ana.conta).maestrias).toEqual({});
    const portal = MAPAS.trigais.portais.find(({ para }) => para === 'halmere')!;
    colocar(ana.corpo(), portal.x, portal.z);
    semBanco(['receber'], () => ana.passar(0.1));
    expect(ana.onde()).toBe('halmere');
    ana.passar(3);
    expect(Object.values(contas.ver(ana.conta).maestrias).some((pontos) => pontos > 0)).toBe(true);
  });
});

describe('a relíquia de Bento', () => {
  const comReliquia = (passo: number, quebrada: boolean) => {
    abrir();
    const ana = chegar(criarSala(), 'Ana', 'halmere', diario(['acordar', 'coelho', 'trigo'], { dentro: { passo, feito: 0 } }));
    contas.receber(ana.conta, 'material', { prata: 500, pilhas: { cobre: 50, presaPequena: 20 } });
    const { item } = contas.pegar(ana.conta, 'item', { ...itemNovo('espadaLonga1', 'incomum', [{ id: 'danoDaArma', valor: 4 }]), quebrada }) as { item: number };
    ana.ir(morador('gorete'), 2);
    return { ana, item, passo: () => ana.situacao.jornada.andamento['dentro']?.passo };
  };
  test('restaurar e vestir antes de conversar não trava a missão', () => {
    const { ana, item, passo } = comReliquia(0, true);
    expect(ana.pedir({ tipo: 'restaurar', item })).toMatchObject({ ok: true });
    expect(ana.pedir({ tipo: 'vestir', mao: 1, item })).toMatchObject({ ok: true });
    expect(passo()).toBe(0);
    ana.fazer({ tipo: 'ouvi', com: 'gorete' });
    expect(passo()).toBe(3);
  });
  test('com a relíquia ainda quebrada, o diário espera a oficina', () => {
    const { ana, item, passo } = comReliquia(0, true);
    ana.fazer({ tipo: 'ouvi', com: 'gorete' });
    expect(passo()).toBe(1);
    ana.pedir({ tipo: 'restaurar', item });
    expect(passo()).toBe(2);
    ana.pedir({ tipo: 'vestir', mao: 2, item });
  });
  test('quem já tinha travado destrava ao entrar', () => {
    const { ana } = comReliquia(1, false);
    const volta = ligar(criarSala(), ana.conta);
    expect(volta.situacao.jornada.andamento['dentro']).toEqual({ passo: 2, feito: 0 });
  });
});

test('a mesa de Corva muda na virada do turno, sem precisar sair do jogo', () => {
  abrir();
  let agora = 1.8e12;
  const mundo = criarMundoAberto(contas, { sorte: () => 0.5, semente: () => 77, relogio: () => agora });
  const ana = chegar(mundo, 'Ana', 'halmere', diario(['acordar', 'coelho', 'trigo', 'dentro', 'assinar']));
  ana.ir(morador('corva'), 2);
  const velha = ana.situacao.ofertas.map(({ id }) => id);
  agora += 6 * 3600 * 1000;
  ana.fazer({ tipo: 'falar', com: 'corva' });
  const nova = ana.situacao.ofertas.map(({ id }) => id);
  expect(nova).not.toEqual(velha);
  agora += 6 * 3600 * 1000;
  expect(ana.fazer({ tipo: 'aceitar', contrato: nova[0]! })).toMatchObject({ ok: false });
  expect(ana.situacao.ofertas.map(({ id }) => id)).not.toEqual(nova);
});

test('os lobos de uma tentativa das velas não se somam aos da outra', () => {
  abrir();
  const mundo = criarSala();
  const ana = chegar(mundo, 'Ana', 'bosque', diario(['acordar', 'coelho', 'trigo', 'dentro', 'assinar'], { velas: { passo: 1, feito: 0 } }));
  ana.sossegar();
  for (let i = 0; i < 3; i++) {
    ana.ir(ponto('bosque', 'vela1'), 1.8);
    expect(ana.fazer({ tipo: 'usar', alvo: 'vela1' })).toEqual({ ok: true });
    ana.passar(0.1);
    const lobos = mundo.ver(ana.id)!.mundo.inimigos.filter(({ tipo }) => tipo === 'lobo');
    expect(lobos).toHaveLength(3);
    for (const lobo of lobos) Object.assign(lobo, { x: 0, z: 0 });
    for (let s = 0; s < 61; s++) {
      ana.corpo().vida = 100;
      ana.passar(1);
    }
  }
});

test('o número de uma partida nunca é o de outra que está aberta', () => {
  abrir();
  const numero = contarPartidas((n) => n === 0 || n === 7);
  const todos = Array.from({ length: 600 }, () => numero());
  expect(todos).not.toContain(0);
  expect(todos).not.toContain(7);
  expect(Math.max(...todos)).toBe(255);
});

describe('a árvore no mundo', () => {
  const FAISCA = caminhoNaTeia(new Set(), 'brasa.r0.f');
  const plantar: PedidoDaArvore = { tipo: 'plantar', pontos: FAISCA };
  const viajada: Partial<Estado> = { farois: ['halmere', 'trigais', 'moinhos'] };

  test('na cidade dá para mexer, e já vale na luta, na troca de mapa e na volta', () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana', 'halmere', viajada);
    ana.passar();
    expect(ana.pedirNaArvore(plantar)).toEqual({ ok: true });
    expect(ana.arvore.plantas[0].pontos).toEqual(FAISCA);
    expect(ana.corpo().ficha.tem.has('faisca')).toBe(true);
    const portal = MAPAS.halmere.portais.find((p) => p.para === 'trigais')!;
    colocar(ana.corpo(), portal.x, portal.z);
    ana.passar(0.1);
    expect(ana.onde()).not.toBe('halmere');
    expect(ana.corpo().ficha.tem.has('faisca')).toBe(true);
    mundo.sair(ana.id);
    expect(ligar(mundo, ana.conta).corpo().ficha.tem.has('faisca')).toBe(true);
  });

  test('longe da cidade e do Farol, ou no meio de uma luta, não', () => {
    abrir();
    const ana = chegar(criarSala(), 'Ana', 'trigais', viajada);
    ana.passar();
    ana.sossegar();
    const farol = MAPAS.trigais.pontos.find((p) => p.tipo === 'farol')!;
    ana.ir({ x: -96, z: 57 });
    expect(ana.pedirNaArvore(plantar)).toMatchObject({ ok: false });
    ana.sossegar();
    ana.ir(farol);
    ana.corpo().emCombate = 2;
    expect(ana.pedirNaArvore(plantar)).toEqual({ ok: false, porque: 'Espere a luta acabar.' });
    ana.corpo().emCombate = 0;
    expect(ana.pedirNaArvore(plantar)).toEqual({ ok: true });
  });

  test('achar um lugar escondido vale um ponto, uma vez', () => {
    abrir();
    const mundo = criarSala();
    for (const { mapa, x, z, id } of DESCOBERTAS) {
      const ana = chegar(mundo, `Ana ${id}`.slice(0, 12), mapa as IdDeMapa);
      ana.passar();
      const antes = ana.arvore.saldo;
      ana.ir({ x, z });
      ana.passar(0.5);
      expect(ana.arvore.feitos, id).toContain(`descoberta-${id}`);
      expect(ana.arvore.saldo, id).toBeGreaterThan(antes);
      expect(ana.visto.avisos.filter((a) => a.startsWith('Descobrir'))).toHaveLength(1);
      mundo.sair(ana.id);
    }
  });

  test('entalhe partido só cai depois do primeiro Fruto', () => {
    const cacar = (comFruto: boolean) => {
      contas = abrirContas(':memory:', () => 0.5);
      const mundo = criarMundoAberto(contas, { sorte: () => 0.001, semente: () => 77, relogio: () => 1.8e12 });
      const ana = chegar(mundo, 'Ana', 'halmere', viajada);
      ana.passar();
      if (comFruto) ana.pedirNaArvore(plantar);
      const { x, z } = ana.corpo();
      Object.assign(surgir(mundo.ver(ana.id)!.mundo, 'espantalho', x, z + 1.5), { vida: 1, atordoado: 99 });
      ana.passar(2, { atacar: true, miraX: x, miraZ: z + 50 });
      return Object.keys(contas.ver(ana.conta).pilhas).filter((id) => id.startsWith('partido-'));
    };
    expect(cacar(false)).toEqual([]);
    expect(contas.conferir()).toEqual([]);
    contas.fechar();
    expect(cacar(true)).toHaveLength(1);
  });
});

test('trocar de poder dá em qualquer lugar fora da luta, vale na hora e fica guardado', () => {
  abrir();
  const mundo = criarSala();
  const ana = chegar(mundo, 'Ana', 'trigais');
  ana.sossegar();
  ana.passar(1);
  contas.acharPoder(ana.conta, 'lua');
  const cinto = { quarto: 'lua' } as const;
  ana.corpo().emCombate = 2;
  expect(ana.escolher({ mao: 1, cinto })).toMatchObject({ ok: false });
  ana.corpo().emCombate = 0;
  expect(ana.escolher({ mao: 1, cinto })).toEqual({ ok: true });
  expect(ana.poderes.cintos[0]).toEqual(cinto);
  // Na luta, a tecla sem nada fica vazia: a habilidade não vem mais da peça
  const naLuta = { principal: null, suprema: null, peito: null, elmo: null, quarto: 'lua' };
  expect(ana.corpo().cinto).toEqual(naLuta);
  ana.passar(DT, { quarto: true, miraX: ana.corpo().x, miraZ: ana.corpo().z + 5 });
  ana.passar(0.1);
  expect(ana.foto.entes).toMatchObject([{ tipo: 'lua', dono: ana.id }]);
  // Ir para outro mapa leva os botões junto, e a recarga também
  const { chegadaX: x, chegadaZ: z } = MAPAS.halmere.portais.find(({ fechado }) => !fechado)!;
  contas.guardar(ana.conta, '', { ...estadoNovo(), lugar: { mapa: 'halmere', x, z, mao: 1 } });
  mundo.sair(ana.id);
  const deNovo = ligar(mundo, ana.conta);
  deNovo.passar();
  expect(deNovo.corpo().cinto).toEqual(naLuta);
});

describe('achar poderes', () => {
  test('toda luz fica em chão livre, e se chega a ela a pé', () => {
    abrir();
    for (const { poder, mapa: id, x, z } of LUZES) {
      const mapa = MAPAS[id as IdDeMapa];
      const arena = arenaDe(mapa);
      expect(cabe({ arena }, x, z, 0.5), poder).toBe(true);
      for (const portal of mapa.portais) expect(chegadas(arena, portal.chegadaX, portal.chegadaZ).chega(x, z, 0.5), poder).toBe(true);
    }
    expect(PODERES_DE_ACHAR).toHaveLength(24);
  });

  test('a luz ensina quem chega perto e sem ninguém atrás, uma vez só', () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana', 'trigais');
    const luz = LUZES.find(({ mapa }) => mapa === 'trigais')!;
    const aprender = () => ana.fazer({ tipo: 'aprender', poder: luz.poder });
    ana.sossegar();
    expect(aprender()).toMatchObject({ ok: false, porque: 'Chegue mais perto.' });
    ana.ir(luz);
    ana.sossegar();
    ana.corpo().emCombate = 3;
    expect(aprender()).toMatchObject({ ok: false });
    ana.corpo().emCombate = 0;
    expect(aprender()).toEqual({ ok: true });
    expect(ana.poderes.achados).toContain(luz.poder);
    // O Q estava livre: o grande já sai dele
    expect(ana.corpo().cinto.suprema).toBe(luz.poder);
    expect(aprender()).toMatchObject({ ok: false, porque: 'Você já aprendeu este.' });
    // Uma luz de outro mapa não atende daqui
    expect(ana.fazer({ tipo: 'aprender', poder: 'pele' }).ok).toBe(false);
  });

  test('quem já tinha feito as missões e as fendas recebe na hora o que mereceu', () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana');
    mundo.sair(ana.id);
    contas.guardar(ana.conta, '', { ...estadoNovo(), fenda: 2, jornada: { ...estadoNovo().jornada, feitas: ['acordar', 'coelho', 'trigo', 'velas'] } });
    const { achados } = ligar(mundo, ana.conta).poderes;
    expect(achados).toEqual(expect.arrayContaining(['muralha', 'provocar', 'danca', 'temporal', 'chamas', 'lua', 'sino', 'poco']));
    for (const id of ['sombra', 'forno', 'aurora', 'troca', 'corvos'] as const) expect(achados, id).not.toContain(id);
  });

  test('um inimigo de nome próprio guarda um, e no quarto ele vem com certeza', () => {
    abrir();
    const mundo = criarSala();
    const ana = chegar(mundo, 'Ana', 'trigais');
    ana.sossegar();
    const derrubar = () => {
      const { x, z } = ana.corpo();
      Object.assign(surgir(mundo.ver(ana.id)!.mundo, 'espantalho', x, z + 1.5), { vida: 1, atordoado: 99, elite: true });
      ana.passar(1, { atacar: true, miraX: x, miraZ: z + 50 });
    };
    const guardado = PODERES_DE_ACHAR.find((id) => ONDE_SE_ACHA[id].tipo === 'elite')!;
    for (let i = 0; i < 3; i++) derrubar();
    expect(ana.poderes.achados).not.toContain(guardado);
    derrubar();
    expect(ana.poderes.achados).toContain(guardado);
  });
});
