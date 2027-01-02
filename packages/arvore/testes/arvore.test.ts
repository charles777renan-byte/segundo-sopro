import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { ENTALHES, HABILIDADES, LIMITES, REGRAS, type IdDeHabilidade } from '@segundo-sopro/sim';
import {
  ABERTAS, ARMAS_COM_GALHO, atualizarEscolhas, buildDe, caminhoAte, codigoDe, COMECOS, combina, DESCOBERTAS, devolver, devolvidos,
  DONA_DA_HABILIDADE, encaixesDe, FEITOS, FICHAS_DOS_ENTALHES, lerCodigo, LIGACOES, MAXIMO_NO_TRONCO, PARTES, pegar, PONTO, PONTOS, problemaDe,
  problemaDoEncaixe, saldoDe, semEscolhas, textoDoPonto, VIZINHOS, type Escolhas, type Historia, type Parte, type Saldo,
} from '../src/index.ts';

const MUITO: Saldo = { tronco: 60, espada: 30, arco: 30, cajado: 30 };
const do_ = (nome: string, parte: Parte = 'tronco') => PONTOS.find((p) => p.nome === nome && p.parte === parte)!.id;
const ate = (escolhas: Escolhas, id: string) => pegar(escolhas, caminhoAte(escolhas, id));

describe('o mapa', () => {
  test('tem 150 pontos, com a divisão do design', () => {
    expect(PONTOS).toHaveLength(150);
    expect(new Set(PONTOS.map(({ id }) => id)).size).toBe(150);
    const contar = (parte: Parte, ramo: string) => {
      const dele = PONTOS.filter((p) => p.parte === parte && p.ramo === ramo);
      return ['broto', 'fruto', 'juramento', 'final'].map((tipo) => dele.filter((p) => p.tipo === tipo).length);
    };
    for (const regiao of ABERTAS) expect(contar('tronco', regiao)).toEqual([12, 6, 2, 0]);
    for (const arma of ARMAS_COM_GALHO) for (const c of ['basico', 'principal', 'suprema']) expect(contar(arma, c)).toEqual([6, 3, 0, 1]);
  });

  test('todo ponto pode ser alcançado, e toda ligação é entre pontos que existem', () => {
    for (const { id, parte } of PONTOS) expect(caminhoAte(semEscolhas(), id).length, id).toBeGreaterThan(0), expect(VIZINHOS.get(id), parte).toBeDefined();
    const existe = (id: string) => PONTO.has(id) || Object.values(COMECOS).includes(id);
    for (const [a, b] of LIGACOES) expect(existe(a) && existe(b), `${a} ${b}`).toBe(true);
  });

  test('o primeiro Fruto é o terceiro ponto, o Juramento é o sétimo, e o Fruto final cabe em dez', () => {
    for (const regiao of ABERTAS) {
      expect(caminhoAte(semEscolhas(), `tronco.${regiao}.f1`)).toHaveLength(3);
      expect(caminhoAte(semEscolhas(), `tronco.${regiao}.j1`)).toHaveLength(7);
      expect(caminhoAte(semEscolhas(), `tronco.${regiao}.j2`)).toHaveLength(7);
    }
    for (const arma of ARMAS_COM_GALHO) expect(caminhoAte(semEscolhas(), `${arma}.suprema.x`)).toHaveLength(7);
  });

  test('de um Fruto ao seguinte há no máximo três Brotos', () => {
    const grande = (id: string) => PONTO.get(id)?.tipo !== 'broto';
    for (const { id } of PONTOS.filter((p) => p.tipo !== 'broto')) {
      let [volta, brotos] = [[id], -1];
      const vistos = new Set(volta);
      let achou = false;
      while (!achou) {
        volta = volta.flatMap((v) => VIZINHOS.get(v)!).filter((v) => !vistos.has(v) && vistos.add(v));
        brotos++;
        achou = volta.length === 0 || volta.some(grande);
      }
      expect(brotos, id).toBeLessThanOrEqual(3);
    }
  });

  test('cada regra das regras da luta está em um ponto só, e todo ponto tem texto próprio', () => {
    const usadas = PONTOS.flatMap(({ efeitos }) => efeitos.flatMap((e) => ('regra' in e ? [e.regra] : [])));
    expect(usadas.toSorted()).toEqual([...REGRAS].toSorted());
    for (const ponto of PONTOS) expect(textoDoPonto(ponto), ponto.id).toMatch(/^[^]{8,}\.$/);
    for (const ponto of PONTOS) expect(textoDoPonto(ponto)).not.toMatch(/NaN|undefined|-\d/);
  });

  test('galho não dá vida nem Sopro máximo: trocar de arma nunca cura nem fere', () => {
    for (const { parte, efeitos } of PONTOS) if (parte !== 'tronco') for (const e of efeitos) expect('soma' in e && e.soma === 'vida').toBe(false);
  });
});

describe('escolher', () => {
  test('o caminho mais curto sai do que já é seu, e na ordem certa', () => {
    const comecou = ate(semEscolhas(), do_('Faísca'));
    const caminho = caminhoAte(comecou, do_('Pira'));
    expect(caminho.map((id) => PONTO.get(id)!.nome)).toEqual(['Sopro de fole', 'Lenha seca', 'Carvão vivo', 'Pira']);
    expect(problemaDe(pegar(comecou, caminho), { ...MUITO, tronco: 7 })).toBeUndefined();
    expect(caminhoAte(comecou, do_('Faísca'))).toEqual([]);
  });

  test('passa de uma região a outra pela borda', () => {
    const naBorda = ate(semEscolhas(), do_('Fornalha'));
    expect(caminhoAte(naBorda, do_('Pés inquietos'))).toEqual([do_('Pés inquietos')]);
  });

  test('recusa o que passa do saldo, o solto, o repetido e o que não existe', () => {
    const faisca = ate(semEscolhas(), do_('Faísca'));
    expect(problemaDe(faisca, { ...MUITO, tronco: 2 })).toMatch(/Faltam 1/);
    expect(problemaDe({ ...semEscolhas(), tronco: [do_('Faísca')] }, MUITO)).toMatch(/solto/);
    expect(problemaDe({ ...semEscolhas(), tronco: ['tronco.brasa.b1', 'tronco.brasa.b1'] }, MUITO)).toMatch(/duas vezes/);
    expect(problemaDe({ ...semEscolhas(), tronco: ['espada.basico.b1'] }, MUITO)).toMatch(/não existe/);
    expect(problemaDe({ ...semEscolhas(), arco: ['nada'] }, MUITO)).toMatch(/não existe/);
  });

  test('só dois Juramentos, e Corpo em brasa não combina com Última seiva', () => {
    const tres = ['Pira', 'Sem parar', 'Plantado'].reduce((e, nome) => ate(e, do_(nome)), semEscolhas());
    expect(problemaDe(tres, MUITO)).toMatch(/Juramentos/);
    const dois = ['Corpo em brasa', 'Última seiva'].reduce((e, nome) => ate(e, do_(nome)), semEscolhas());
    expect(problemaDe(dois, MUITO)).toMatch(/não combinam/);
    expect(LIMITES.juramentos).toBe(2);
  });

  test('não devolve um ponto que deixaria outros soltos', () => {
    const pira = ate(semEscolhas(), do_('Pira'));
    expect(devolver(pira, do_('Faísca'))).toBeUndefined();
    const sem = devolver(pira, do_('Pira'))!;
    expect(sem.tronco).toHaveLength(6);
    expect(devolvidos(pira, sem)).toBe(1);
    expect(devolvidos(sem, pira)).toBe(0);
  });

  test('com um caminho pela outra ponta, o do meio pode sair', () => {
    const volta = pegar(semEscolhas(), ['b1', 'b2', 'f1', 'b3', 'f2', 'b5', 'x', 'b6', 'f3', 'b4'].map((l) => `espada.basico.${l}`));
    expect(problemaDe(volta, MUITO)).toBeUndefined();
    expect(devolver(volta, 'espada.basico.b5')).toBeDefined();
  });

  test('builds sorteadas sempre valem, e o código leva e traz a mesma', () => {
    let semente = 7;
    const sorte = (n: number) => (semente = (semente * 48271) % 2147483647) % n;
    for (let vez = 0; vez < 300; vez++) {
      let minhas = semEscolhas();
      for (let i = 0; i < 9; i++) {
        const novas = ate(minhas, PONTOS[sorte(150)]!.id);
        if (!problemaDe(novas, { tronco: 12, espada: 10, arco: 10, cajado: 10 })) minhas = novas;
      }
      const lida = lerCodigo(codigoDe(minhas))!;
      for (const parte of PARTES) expect(lida[parte].toSorted()).toEqual(minhas[parte].toSorted());
    }
    for (const ruim of ['', 'S1', 'oi', `${codigoDe(semEscolhas())}A`, `S1${'!'.repeat(25)}`]) expect(lerCodigo(ruim)).toBeUndefined();
  });

  test('de uma versão antiga, o que sumiu volta para gastar, com o que ficou solto', () => {
    expect(atualizarEscolhas({ tronco: ['tronco.brasa.b1', 'tronco.brasa.velho', 'tronco.brasa.f1'], machado: ['x'] })).toEqual({
      ...semEscolhas(), tronco: ['tronco.brasa.b1'],
    });
  });

  test('a build soma os Brotos e separa o galho de cada arma', () => {
    const build = buildDe(ate(ate(semEscolhas(), do_('Fornalha')), do_('Fio longo', 'espada')));
    expect(build.tronco.somas.area).toBeCloseTo(0.04 + 0.04 + 0.05 + 0.15);
    expect(build.tronco.regras).toEqual(['faisca']);
    expect(build.galhos.espada!.somas.alcanceDoBasico).toBe(0.15);
    expect(build.galhos.arco).toEqual({ somas: {}, regras: [] });
  });

  test('a busca acha por nome, efeito e palavra de quem joga, sem ligar para acento', () => {
    const achados = (busca: string) => PONTOS.filter((p) => combina(p, busca)).map(({ nome }) => nome);
    expect(achados('faisca')).toEqual(['Faísca']);
    expect(achados('fogo')).toContain('Fagulha');
    expect(achados('esquiva')).toContain('Pés inquietos');
    expect(achados('  ')).toEqual([]);
  });
});

describe('os entalhes', () => {
  const TODOS = [...ENTALHES];
  test('são 18, e cada um serve em alguma habilidade', () => {
    expect(TODOS).toHaveLength(18);
    for (const entalhe of TODOS) {
      const onde = (Object.keys(HABILIDADES) as IdDeHabilidade[]).filter((id) => FICHAS_DOS_ENTALHES[entalhe].cabe(id, DONA_DA_HABILIDADE[id].botao));
      expect(onde.length, entalhe).toBeGreaterThan(0);
    }
  });
  test('os encaixes se abrem com a Maestria', () => {
    expect([1, 24, 25, 60].map((m) => encaixesDe('principal', m))).toEqual([1, 1, 2, 3]);
    expect([1, 40].map((m) => encaixesDe('botas', m))).toEqual([1, 2]);
  });
  test('recusa o que não cabe, não é seu, se repete ou não combina', () => {
    expect(problemaDoEncaixe('esfera', ['alargar'], TODOS, 1)).toBeUndefined();
    expect(problemaDoEncaixe('esfera', ['alargar', 'partir'], TODOS, 1)).toMatch(/1 encaixe/);
    expect(problemaDoEncaixe('esfera', ['alargar', 'alargar'], TODOS, 30)).toMatch(/duas vezes/);
    expect(problemaDoEncaixe('esfera', ['alargar', 'apertar'], TODOS, 30)).toMatch(/não ficam juntos/);
    expect(problemaDoEncaixe('esfera', ['alargar'], [], 30)).toMatch(/ainda não tem/);
    expect(problemaDoEncaixe('danca', ['guardar'], TODOS, 30)).toMatch(/não serve/);
    // O preço dele é Sopro, e o rolamento não custa nada
    expect(problemaDoEncaixe('rolamento', ['apressar'], TODOS, 30)).toMatch(/não serve/);
    // Os que não pedem tipo servem até em quem não tem nenhum
    expect(problemaDoEncaixe('recuperar', ['guardar'], TODOS, 1)).toBeUndefined();
    expect(problemaDoEncaixe('corteQueAvanca', ['reagir'], TODOS, 1)).toMatch(/não serve/);
  });
});

describe('os feitos', () => {
  const nada: Historia = { farois: [], fenda: 0, missoes: [], descobertas: [] };
  const inicio = { espada: 1, arco: 1, cajado: 1 };
  test('são 17 para gastar 12, e quem já jogou recebe na hora', () => {
    expect(FEITOS).toHaveLength(17);
    expect(new Set(FEITOS.map(({ id }) => id)).size).toBe(17);
    expect(saldoDe(nada, inicio)).toEqual({ tronco: 0, espada: 0, arco: 0, cajado: 0 });
    expect(saldoDe({ ...nada, farois: ['halmere'], fenda: 2, missoes: ['trigo', 'cofre'] }, { espada: 9, arco: 40, cajado: 100 })).toEqual({
      tronco: 5, espada: 2, arco: 10, cajado: 10,
    });
    const tudo: Historia = {
      farois: ['halmere', 'trigais', 'moinhos', 'bosque'], fenda: 3, descobertas: DESCOBERTAS.map(({ id }) => id),
      missoes: ['trigo', 'assinar', 'carrasco', 'ferramenta', 'receita', 'velas'],
    };
    expect(FEITOS.every(({ feito }) => feito(tudo))).toBe(true);
    expect(saldoDe(tudo, inicio).tronco).toBe(MAXIMO_NO_TRONCO);
  });
  test('os lugares, os Faróis e as missões existem no jogo', () => {
    const ler = (arquivo: string) => readFileSync(new URL(arquivo, import.meta.url), 'utf8');
    for (const { mapa, x, z } of DESCOBERTAS) {
      const { pontos } = JSON.parse(ler(`../../mapas/prontos/${mapa}.json`)) as { pontos: { x: number; z: number }[] };
      expect(pontos.some((p) => p.x === x && p.z === z), mapa).toBe(true);
    }
    const missoes = ler('../../historia/textos/missoes.json');
    for (const id of ['trigo', 'assinar', 'carrasco', 'ferramenta', 'receita', 'velas']) expect(missoes, id).toContain(`"id": "${id}"`);
  });
});
