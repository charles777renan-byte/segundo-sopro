import { expect, test, describe, vi } from 'vitest';
import listas from '../../../docs/conteudo/aparencia.json' with { type: 'json' };
import pecas from '../../../packages/itens/src/catalogo/pecas.json' with { type: 'json' };
import guia from '../src/arte/boneco/guia.json' with { type: 'json' };
import antigo from '../src/arte/imagens/guia.json' with { type: 'json' };
import { camadasDe, chaveDe } from '../src/boneco/camadasDe.ts';
import { deOklab, paletaDe, paraOklab, tonsEmVolta } from '../src/boneco/cores.ts';
import { Guardados } from '../src/boneco/guardados.ts';
import { criarBonecos, type Juntador } from '../src/boneco/index.ts';
import type { FolhaJunta } from '../src/boneco/juntar.ts';
import { BARBAS, CABELOS, CAUDAS, CORES_DO_CABELO, ORELHAS, PELAGENS, PELES } from '../src/boneco/opcoes.ts';
import { APARENCIA_PADRAO, type Aparencia, type PecasDoVisual, type Visual } from '../src/boneco/visual.ts';

const MILICIA: PecasDoVisual = { arma: 'espadaLonga1', peito: 'guardiaoPeito1', elmo: 'guardiaoElmo1', botas: 'guardiaoBotas1' };
const visual = (deles: Partial<PecasDoVisual> = {}, aparencia: Partial<Aparencia> = {}, mostrarElmo = true): Visual => ({
  aparencia: { ...APARENCIA_PADRAO, ...aparencia },
  pecas: { ...MILICIA, ...deles },
  mostrarElmo,
});
const nomes = (v: Visual) => camadasDe(v, guia.camadas).camadas.map(({ nome }) => nome);

describe('as listas', () => {
  const opcoes = (id: string) => listas.comum.find((lista) => lista.id === id)!.opcoes;
  const doKharu = (id: string) => listas.racas.find((r) => r.id === 'kharu')!.proprio.find((p) => p.id === id)!.opcoes;
  const hex = (cores: readonly number[]) => cores.map((cor) => `#${cor.toString(16).padStart(6, '0')}`);

  test('têm o mesmo tamanho e as mesmas cores do conteúdo do jogo', () => {
    expect(CABELOS).toHaveLength(opcoes('cabelo').length);
    expect(BARBAS).toHaveLength(opcoes('barba').length);
    expect([ORELHAS, CAUDAS, PELAGENS].map((l) => l.length)).toEqual(['orelhas', 'cauda', 'pelagem'].map((id) => doKharu(id).length));
    expect(hex(CORES_DO_CABELO)).toEqual(opcoes('corDoCabelo'));
    expect(hex(PELES)).toEqual(listas.racas[0]!.peles);
  });

  test('toda opção e toda peça do catálogo que aparece no corpo têm desenho', () => {
    const esperadas = [
      ...CABELOS.map((c) => `cabelo-${c}`),
      ...BARBAS.flatMap((b) => (b ? [`barba-${b}`] : [])),
      ...ORELHAS.map((o) => `kharu-orelhas-${o}`),
      ...CAUDAS.map((c) => `kharu-cauda-${c}`),
      ...pecas.bases.filter(({ lugar }) => lugar !== 'anel' && lugar !== 'amuleto').map(({ id }) => id),
    ];
    expect(esperadas.filter((nome) => !(nome in guia.camadas))).toEqual([]);
  });

  test('os quadros são os mesmos das folhas antigas', () => {
    for (const [arma, folha] of [['espada', 'guardiao'], ['arco', 'cacador'], ['cajado', 'arcanista']] as const) {
      const { direcoes, porDirecao, animacoes } = antigo[folha];
      expect(guia.movimentos[arma]).toEqual({ direcoes, porDirecao, animacoes });
    }
  });
});

describe('quais camadas', () => {
  test('uma de cada lugar, e a capa puxa o cachecol para fora', () => {
    expect(nomes(visual())).toEqual(
      ['corpo', 'orelhasHumanas', 'guardiaoBotas1', 'guardiaoPeito1', 'cabelo-curtoEspetado', 'cachecol', 'guardiaoElmo1', 'espadaLonga1'],
    );
    expect(nomes(visual({ capa: 'capaDeViagem2' }))).toContain('cachecolSobreACapa');
    expect(nomes(visual({ capa: 'capaDeViagem2' }))).not.toContain('cachecol');
  });

  test('a arma escolhe o movimento', () => {
    const arma = (id: string) => camadasDe(visual({ arma: id }), guia.camadas).arma;
    expect(['espadaLonga2', 'arco1', 'cajadoDeBrasa2'].map(arma)).toEqual(['espada', 'arco', 'cajado']);
  });

  test('o capuz guarda o cabelo; sem mostrar o elmo, ele volta inteiro', () => {
    const cabelo = (v: Visual) => camadasDe(v, guia.camadas).camadas.find(({ nome }) => nome.startsWith('cabelo-'))!.partes;
    expect(cabelo(visual({ elmo: 'cacadorElmo2' }))).toEqual(['raiz']);
    expect(cabelo(visual({ elmo: 'arcanistaElmo2' }))).toEqual(['raiz', 'atras']);
    expect(cabelo(visual({ elmo: 'cacadorElmo2' }, {}, false))).toBeUndefined();
    expect(nomes(visual({ elmo: 'cacadorElmo2' }, {}, false))).not.toContain('cacadorElmo2');
  });

  test('o Kharu tem orelhas e cauda no lugar das orelhas humanas, e o chapéu cobre as orelhas', () => {
    const kharu = { raca: 'kharu', orelhas: 3, cauda: 1 } as const;
    expect(nomes(visual({}, kharu))).toEqual(expect.arrayContaining(['kharu-orelhas-raposa', 'kharu-cauda-fina']));
    expect(nomes(visual({}, kharu))).not.toContain('orelhasHumanas');
    expect(nomes(visual({ elmo: 'arcanistaElmo2' }, kharu))).not.toContain('kharu-orelhas-raposa');
    expect(nomes(visual({ elmo: 'arcanistaElmo1' }, kharu))).toContain('kharu-orelhas-raposa');
  });

  test('o corpo B usa o peito largo, e a aljava muda de lugar com a capa', () => {
    expect(nomes(visual({}, { corpo: 1 }))).toContain('guardiaoPeito1-largo');
    expect(nomes(visual({ peito: 'cacadorPeito2' }))).toContain('cacadorPeito2-aljava');
    expect(nomes(visual({ peito: 'cacadorPeito2', capa: 'capaDeRonda1' }, { corpo: 1 }))).toContain('cacadorPeito2-aljavaComCapa');
  });

  test('sem roupa, ou com uma peça que ainda não tem desenho, o personagem aparece', () => {
    expect(nomes(visual({ arma: '', peito: 'x', elmo: 'x', botas: '', capa: 'x' }))).toEqual(
      ['corpo', 'orelhasHumanas', 'descalco', 'camisa', 'cabelo-curtoEspetado', 'cachecol'],
    );
    expect(nomes(visual({}, { cabelo: 99, barba: -1 }))).toContain('cabelo-raspado');
  });

  test('a chave muda com o que aparece, e só com isso', () => {
    const chave = (v: Visual) => chaveDe(v, guia.camadas);
    expect(chave(visual({}, { rosto: 3, olhos: 2, marca: 5, orelhas: 2, pelagem: 4 }))).toBe(chave(visual()));
    const outras = [visual({ capa: 'capaDeRonda1' }), visual({}, { pele: 4 }), visual({}, { corDoCabelo: 0 }), visual({}, { corpo: 1 }), visual({}, {}, false)];
    expect(new Set([visual(), ...outras].map(chave)).size).toBe(6);
  });
});

describe('cores', () => {
  const [inicio, quantos] = guia.paleta.materiais.PELE as [number, number];
  const claridades = (cores: readonly number[]) => cores.map((cor) => paraOklab(cor).claridade);

  test('ida e volta não muda a cor', () => {
    for (const cor of [...PELES, ...CORES_DO_CABELO, 0, 0xffffff]) expect(deOklab(paraOklab(cor))).toBe(cor);
  });

  test('todo tom de pele e de cabelo vai do escuro ao claro, com a cor escolhida no meio', () => {
    for (const [nome, cores] of [['PELE', PELES], ['CABELO', CORES_DO_CABELO]] as const) {
      const [de, n] = guia.paleta.materiais[nome] as [number, number];
      for (const cor of cores) {
        const tons = tonsEmVolta(cor, guia.paleta.cores.slice(de, de + n), 3);
        expect(tons[3]).toBe(cor);
        const c = claridades(tons);
        for (let i = 1; i < c.length; i++) expect(c[i]! - c[i - 1]!, `${nome} ${cor.toString(16)}, tom ${i}`).toBeGreaterThan(0.002);
      }
    }
  });

  test('cinza continua cinza, e nenhuma cor vira a do Sopro', () => {
    const [de, n] = guia.paleta.materiais.CABELO as [number, number];
    for (const cor of tonsEmVolta(0xd8d6dc, guia.paleta.cores.slice(de, de + n), 3)) {
      const { a, b } = paraOklab(cor);
      expect(Math.hypot(a, b)).toBeLessThan(0.03);
    }
  });

  test('só mudam a pele, o cabelo, a barba e o pelo', () => {
    const nova = paletaDe(guia.paleta, { ...APARENCIA_PADRAO, raca: 'kharu', pele: 7, corDoCabelo: 10, pelagem: 2 });
    const mudou = (i: number) => nova[i] !== guia.paleta.cores[i];
    expect(Array.from({ length: quantos }, (_, i) => inicio + i).every(mudou)).toBe(true);
    for (const [nome, [de, n]] of Object.entries(guia.paleta.materiais) as [string, [number, number]][]) {
      if (/^(PELE|CABELO|BARBA_RALA|PELO.*)$/.test(nome)) continue;
      expect(nova.slice(de, de + n), nome).toEqual(guia.paleta.cores.slice(de, de + n));
    }
  });
});

describe('guardados', () => {
  test('sai primeiro o que está há mais tempo sem uso, e os últimos ficam mesmo pesados', () => {
    const g = new Guardados<number>((v) => v, 10, 2);
    g.por('a', 4);
    g.por('b', 4);
    g.pegar('a');
    g.por('c', 4);
    expect([g.pegar('a'), g.pegar('b'), g.pegar('c')]).toEqual([4, undefined, 4]);
    g.por('d', 50);
    expect([g.pegar('c'), g.pegar('d')]).toEqual([4, 50]);
  });
});

describe('criarBonecos', () => {
  const folha = (): FolhaJunta => ({ largura: 1, altura: 1, larguraDoQuadro: 1, alturaDoQuadro: 1, colunas: 1, linhas: 1, ancoraX: 0, ancoraY: 0, indices: new Uint8Array(1) });

  test('monta uma vez só, e outra cor de pele aproveita os mesmos pixels', async () => {
    const juntar = vi.fn<Juntador>(async () => folha());
    const bonecos = criarBonecos(juntar);
    expect(bonecos.pedir(visual())).toBeUndefined();
    bonecos.preparar(visual());
    const primeira = await bonecos.esperar(visual());
    expect(bonecos.pedir(visual())).toBe(primeira);
    expect(primeira.porDirecao).toBe(guia.movimentos.espada.porDirecao);
    const morena = bonecos.pedir(visual({}, { pele: 6 }))!;
    expect(morena.indices).toBe(primeira.indices);
    expect(morena.paletas).not.toEqual(primeira.paletas);
    expect(juntar).toHaveBeenCalledTimes(1);
  });

  test('pede só as camadas em uso, cada uma com endereço', async () => {
    const juntar = vi.fn<Juntador>(async () => folha());
    await criarBonecos(juntar).esperar(visual({ arma: 'arco2' }));
    const { camadas } = juntar.mock.calls[0]![0];
    expect(camadas).toHaveLength(8);
    for (const { nome, endereco } of camadas) expect(endereco, nome).toMatch(/^(http.*arco.*bin|data:)/);
  });

  test('sem o arquivo de uma camada, falha em vez de mostrar alguém sem um pedaço', async () => {
    const juntar = vi.fn<Juntador>(async () => folha());
    const semMovimento = { ...visual(), pecas: { ...MILICIA, arma: 'espadaLonga1' } };
    await expect(criarBonecos(juntar, {}).esperar(semMovimento)).rejects.toThrow(/não carregou/);
    expect(juntar).not.toHaveBeenCalled();
  });

  test('sem conexão, avisa quem espera e não fica pedindo a cada quadro', async () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const juntar = vi.fn<Juntador>(() => Promise.reject(new Error('caiu')));
    const bonecos = criarBonecos(juntar);
    await expect(bonecos.esperar(visual())).rejects.toThrow(/conexão/);
    for (let i = 0; i < 10; i++) expect(bonecos.pedir(visual())).toBeUndefined();
    expect(juntar).toHaveBeenCalledTimes(1);
    aviso.mockRestore();
  });
});
