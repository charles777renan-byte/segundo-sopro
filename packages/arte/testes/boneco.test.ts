import { readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { lerCamada } from '../../../apps/client/src/boneco/arquivo.ts';
import { escreverCamada } from '../src/boneco/arquivo.ts';
import { CAMADAS } from '../src/boneco/camadas.ts';
import { desenharParte, mirandoAndando, MOVIMENTOS, posesDe } from '../src/boneco/desenharParte.ts';
import { cameraDe, centrar, diferenca, lugarDe, prenderAosPixels } from '../src/boneco/encaixe.ts';
import { numerar, PALETA } from '../src/boneco/paleta.ts';
import { ESCALA } from '../src/desenhar.ts';
import { montar } from '../src/heroi/esqueleto.ts';
import { COURO, PELE } from '../src/heroi/materiais.ts';
import { Modelo } from '../src/modelo.ts';
import { escalar, sub, tam } from '../src/vetores.ts';

const PASTA = fileURLToPath(new URL('../../../apps/client/src/arte/boneco/', import.meta.url));
const ARMAS = ['espada', 'arco', 'cajado'] as const;

describe('encaixe nos pixels', () => {
  test('peito e cabeça andam menos de um pixel, e a mão não solta a arma', () => {
    for (const arma of ARMAS) {
      for (const pose of posesDe(arma).filter((_, i) => i % 7 === 0)) {
        const camera = cameraDe(0.785);
        const antes = montar(pose);
        const depois = prenderAosPixels(antes, camera);
        for (const parte of ['peito', 'cabeca'] as const) {
          const d = sub(depois[parte].o, antes[parte].o);
          expect(Math.abs(escalar(d, camera.direita) * ESCALA)).toBeLessThan(1.01);
          expect(Math.abs(escalar(d, camera.cima) * ESCALA)).toBeLessThan(1.4);
          const pixel = escalar(depois[parte].o, camera.direita) * ESCALA;
          expect(Math.abs(pixel - Math.round(pixel))).toBeLessThan(1e-6);
          expect(Math.round(pixel) + 0).toBe(lugarDe(depois[parte].o, camera).x);
        }
        expect(tam(sub(sub(depois.maoD, depois.arma.o), sub(antes.maoD, antes.arma.o)))).toBeLessThan(1e-9);
      }
    }
  });

  test('a diferença entre dois modelos é o maior deslocamento, e peças diferentes nunca se igualam', () => {
    const com = (x: number, material = COURO) => new Modelo().cone(material, [0, 0, 0], [x, 1, 0], 0.1, 0.1).ovo(COURO, { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [1, 1, 1]);
    expect(diferenca(com(0), com(0))).toBe(0);
    expect(diferenca(com(0), com(0.03))).toBeCloseTo(0.03);
    expect(diferenca(com(0), com(0, PELE))).toBe(Infinity);
    expect(diferenca(com(0), new Modelo())).toBe(Infinity);
    expect(diferenca(com(0), centrar(com(0), [0, 0, 2]))).toBeCloseTo(2);
  });
});

describe('camadas', () => {
  test('todas se vestem com materiais da tabela, em todos os movimentos', () => {
    for (const [nome, { arma, partes }] of Object.entries(CAMADAS)) {
      for (const movimento of arma ? [arma] : ARMAS) {
        for (const { desenhar } of Object.values(partes)) {
          const pose = posesDe(movimento).at(-1)!;
          const m = new Modelo();
          desenhar(m, montar(pose), pose);
          expect(numerar(m).pecas.length, nome).toBeGreaterThan(0);
        }
      }
    }
    expect(PALETA.cores.length).toBeLessThanOrEqual(256);
  });

  test('só o cachecol e a pena da flecha usam a cor do Sopro, e ninguém usa a do perigo', () => {
    const doSopro = Object.entries(CAMADAS).filter(([, { arma = 'espada', partes }]) =>
      Object.values(partes).some(({ desenhar }) => {
        const pose = MOVIMENTOS[arma][arma === 'arco' ? 'tiro' : 'parado']!.pose(0);
        const m = new Modelo();
        desenhar(m, montar(pose), pose);
        return m.pecas.some(({ material }) => material.tons.includes(0x2bbcb4));
      }),
    );
    expect(doSopro.map(([nome]) => nome).sort()).toEqual(['arco1', 'arco2', 'cachecol', 'cachecolSobreACapa']);
    expect(PALETA.cores).not.toContain(0xff5a36);
  });

  test('a mesma cabeça serve em muitos quadros atirando e andando', () => {
    const poses = posesDe('arco').slice(...mirandoAndando('arco'));
    const { imagens, quadros } = desenharParte(CAMADAS['guardiaoElmo1']!.partes['tudo']!, poses, 1);
    expect(quadros).toHaveLength(192);
    expect(imagens.length).toBeLessThan(8);
  }, 20_000);

  test('a espada não mira andando: os panos dela mudam em todos os passos', () => {
    expect(mirandoAndando('espada')).toEqual([0, 0]);
  });

  test('mirando andando, o pano solto só muda a cada dois passos, e acompanha o peito em todos', () => {
    const [de, ate] = mirandoAndando('arco');
    const poses = posesDe('arco').slice(de, de + 24);
    expect(ate - de).toBe(192);
    const { quadros } = desenharParte(CAMADAS['capaDeViagem1']!.partes['tudo']!, poses, 1, [0, 24]);
    for (let i = 0; i < 24; i++) if (Math.floor(i / 3) % 2) expect(quadros[i]!.imagem).toBe(quadros[i - 3]!.imagem);
    expect(new Set(quadros.map(({ x, y }) => `${x} ${y}`)).size).toBeGreaterThan(1);
  }, 20_000);

  test('o que se grava é o que se lê, no outro lado', () => {
    const parte = desenharParte(CAMADAS['guardiaoElmo1']!.partes['tudo']!, posesDe('espada').slice(0, 2), 3);
    const { quadros, partes } = lerCamada(escreverCamada([parte]));
    expect(quadros).toBe(2);
    const junta = <T extends Uint8Array | Int8Array>(listas: T[]) => listas.flatMap((l) => [...l]);
    expect([...partes[0]!.cores]).toEqual(junta(parte.imagens.map((i) => i.cores)));
    expect([...partes[0]!.profundidades]).toEqual(junta(parte.imagens.map((i) => i.profundidades)));
  }, 20_000);

  test('todas as camadas foram geradas, e um conjunto de grau 2 com capa baixa menos de 2 MB', () => {
    const CONJUNTOS = {
      espada: ['guardiao', 'espadaLonga2'],
      arco: ['cacador', 'arco2'],
      cajado: ['arcanista', 'cajadoDeBrasa2'],
    } as const;
    for (const arma of ARMAS) {
      const peso = new Map(readdirSync(`${PASTA}${arma}`).map((a) => [a.slice(0, -4), statSync(`${PASTA}${arma}/${a}`).size]));
      const faltam = Object.entries(CAMADAS).filter(([nome, camada]) => (camada.arma ?? arma) === arma && !peso.has(nome));
      expect(faltam.map(([nome]) => nome), 'rode "npm run boneco"').toEqual([]);
      const [linha, daMao] = CONJUNTOS[arma];
      const vestido = ['corpo', 'cabelo-curtoEspetado', 'cachecolSobreACapa', 'capaDeViagem2', daMao, ...['Peito2', 'Elmo2', 'Botas2'].map((p) => linha + p)];
      expect(vestido.reduce((soma, nome) => soma + peso.get(nome)!, 0), arma).toBeLessThan(2 * 1024 * 1024);
    }
  });
});
