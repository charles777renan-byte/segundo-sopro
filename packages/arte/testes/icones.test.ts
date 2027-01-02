import { describe, expect, test } from 'vitest';
import { CONJUNTOS, CONSUMIVEIS, HABILIDADES } from '@segundo-sopro/sim';
import { FOLHAS } from '../src/folhas.ts';

const folha = FOLHAS.icones!;
const nomes = Object.keys(folha.animacoes);
const desenhos = new Map(nomes.map((nome) => [nome, folha.desenhar(nome, 0, 0)]));

describe('ícones', () => {
  test('toda ação da barra e toda peça da bolsa têm o seu', () => {
    const acoes = [...Object.keys(HABILIDADES), ...CONJUNTOS.map((c) => c.arma), 'pocao', ...Object.keys(CONSUMIVEIS)];
    const pecas = ['elmo', 'peito', 'botas'].flatMap((p) => CONJUNTOS.map((c) => `${p}-${c.peito}`));
    expect([...nomes].sort()).toEqual([...acoes, ...pecas, 'capa', 'anel', 'amuleto'].sort());
  });

  test('enchem o quadrado inteiro, sem buraco', () => {
    for (const [nome, cores] of desenhos) expect(cores.filter((cor) => cor < 0), nome).toHaveLength(0);
  });

  test('não se confundem: dois ícones quaisquer têm mais de um terço diferente', () => {
    const lista = [...desenhos];
    lista.forEach(([a, umas], i) => {
      for (const [b, outras] of lista.slice(i + 1)) {
        const diferentes = umas.filter((cor, p) => cor !== outras[p]).length / umas.length;
        expect(diferentes, `${a} e ${b}`).toBeGreaterThan(0.33);
      }
    });
  });

  test('nenhum usa a cor do perigo', () => {
    const perigo = [0xff, 0x5a, 0x36];
    for (const [nome, cores] of desenhos) {
      for (const cor of new Set(cores)) {
        const longe = Math.hypot(...[cor >> 16, (cor >> 8) & 255, cor & 255].map((c, i) => c - perigo[i]!));
        expect(longe, `${nome} #${cor.toString(16)}`).toBeGreaterThan(60);
      }
    }
  });
});
