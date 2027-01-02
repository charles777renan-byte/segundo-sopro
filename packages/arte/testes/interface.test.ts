import { describe, expect, test } from 'vitest';
import { FOLHAS } from '../src/folhas.ts';
import { MIOLO_DO_RETRATO, QUADRO, RETRATO, VAO_DA_VIDA, VAO_DO_SOPRO } from '../src/interface/medidas.ts';

const NOMES = ['retratos', 'corujas', 'placa', 'molduras', 'quadros', 'aro', 'algarismos', 'teclas'];
// Os retratos levam segundos para desenhar: cada folha é feita uma vez e serve a todos os testes
const prontas = new Map<string, (readonly [peca: string, cores: Int32Array])[]>();
function quadros(nome: string) {
  const folha = FOLHAS[nome]!;
  const daFolha = prontas.get(nome) ?? Object.keys(folha.animacoes).map((peca) => [peca, folha.desenhar(peca, 0, 0)] as const);
  prontas.set(nome, daFolha);
  return daFolha;
}

describe('interface', { timeout: 60_000 }, () => {
  test('o retrato não tem buraco: o jogo não aparece atrás do rosto', () => {
    for (const [quem, cores] of quadros('retratos')) {
      const vazios = cores.filter((cor, i) => {
        const [x, y] = [(i % RETRATO) + 0.5 - RETRATO / 2, Math.floor(i / RETRATO) + 0.5 - RETRATO / 2];
        return cor < 0 && Math.hypot(x, y) <= MIOLO_DO_RETRATO;
      });
      expect(vazios, quem).toHaveLength(0);
    }
  });

  test('a moldura deixa livre só o vão de cada barra', () => {
    const vaos = { voce: [VAO_DA_VIDA, VAO_DO_SOPRO], alvo: [VAO_DA_VIDA] };
    for (const [de, cores] of quadros('quadros')) {
      const noVao = vaos[de as keyof typeof vaos].map(({ x, y, largura, altura }) =>
        cores.filter((_, i) => {
          const [a, b] = [i % QUADRO.largura, Math.floor(i / QUADRO.largura)];
          return a >= x && a < x + largura && b >= y && b < y + altura;
        }),
      );
      for (const pixels of noVao) expect(pixels.every((cor) => cor < 0), de).toBe(true);
    }
  });

  test('retratos, algarismos e teclas não se repetem', () => {
    for (const [nome, quantos] of [['retratos', 12], ['algarismos', 12], ['teclas', 8]] as const) {
      expect(new Set(quadros(nome).map(([, cores]) => cores.join())).size, nome).toBe(quantos);
    }
  });

  test('nenhuma peça usa a cor do perigo', () => {
    for (const nome of NOMES) {
      for (const [peca, cores] of quadros(nome)) {
        for (const cor of new Set(cores)) {
          if (cor < 0) continue;
          const longe = Math.hypot((cor >> 16) - 0xff, ((cor >> 8) & 255) - 0x5a, (cor & 255) - 0x36);
          expect(longe, `${nome} ${peca} #${cor.toString(16)}`).toBeGreaterThan(60);
        }
      }
    }
  });
});
