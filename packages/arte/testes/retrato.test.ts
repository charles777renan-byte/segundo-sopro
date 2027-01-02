import { describe, expect, test } from 'vitest';
import { CAMADAS } from '../src/boneco/camadas.ts';
import { CAMADAS_DO_RETRATO } from '../src/retrato/camadas.ts';
import { LETRAS, PALETA_DO_RETRATO } from '../src/retrato/cores.ts';
import { desenharParteDoRetrato, SOBRA_EM_CIMA } from '../src/retrato/desenharRetrato.ts';
import { BARBA_POR_FAZER, letrasDe, MARCAS, OLHOS, PELAGENS, TRACOS } from '../src/retrato/pinturas.ts';
import { FEICOES, QUANTOS_ROSTOS } from '../src/retrato/rostos.ts';

const PINTURAS = [...OLHOS, ...TRACOS, ...MARCAS.map(({ pintura }) => pintura), ...PELAGENS, BARBA_POR_FAZER];

describe('retrato em camadas', () => {
  test('os desenhos à mão só usam letras da tabela, com linhas do mesmo tamanho', () => {
    for (const pintura of PINTURAS) {
      expect([...letrasDe(pintura)].filter((letra) => !(letra in LETRAS))).toEqual([]);
      for (const [x, y, linhas] of pintura) {
        expect(new Set(linhas.split(' ').map((linha) => linha.length)).size, `em ${x}, ${y}: ${linhas}`).toBe(1);
      }
    }
    expect(PALETA_DO_RETRATO.cores.length).toBeLessThanOrEqual(256);
  });

  test('há um rosto para cada forma nos dois corpos, e nenhum é igual a outro', () => {
    expect(FEICOES).toHaveLength(QUANTOS_ROSTOS * 2);
    const { imagens, quadros } = desenharParteDoRetrato(CAMADAS_DO_RETRATO['rosto']!['pele']!);
    expect(quadros.map(({ imagem }) => imagem)).toEqual(FEICOES.map((_, i) => i));
    expect(new Set(imagens.map(({ cores, largura }) => `${largura} ${cores.join()}`)).size).toBe(FEICOES.length);
    for (const { y, altura } of imagens) expect(y >= -24 - SOBRA_EM_CIMA && y + altura <= 24).toBe(true);
  }, 20_000);

  test('todos os cabelos, barbas, orelhas, peitos, elmos e capas do boneco estão nele', () => {
    const aparecem = Object.keys(CAMADAS).filter((nome) => /^(cabelo|barba|kharu-orelhas)-|Peito|Elmo|^capaDe|^cachecol/.test(nome));
    expect(aparecem.filter((nome) => !CAMADAS_DO_RETRATO[nome])).toEqual([]);
  });
});
