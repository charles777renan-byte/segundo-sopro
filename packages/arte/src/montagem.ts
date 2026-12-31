import type { Area } from './desenhar.ts';
import type { Folha } from './folhas.ts';
import type { GuiaDaFolha } from './guia.ts';
import type { Imagem } from './png.ts';

/** Placas de vídeo simples aceitam texturas deste tamanho. */
const MAIOR_LADO = 4096;

/** Junta os quadros em uma imagem, todos cortados no mesmo retângulo: o menor em que nenhum perde nada. */
export function montarFolha(folha: Folha, desenhos: readonly Int32Array[]): { imagem: Imagem; guia: GuiaDaFolha } {
  const { area } = folha;
  const corte = folha.inteira
    ? { x0: 0, y0: 0, x1: area.largura - 1, y1: area.altura - 1 }
    : recorte(area, desenhos);
  const larguraDoQuadro = corte.x1 - corte.x0 + 1;
  const alturaDoQuadro = corte.y1 - corte.y0 + 1;
  const quadrada = Math.ceil(Math.sqrt((desenhos.length * alturaDoQuadro) / larguraDoQuadro));
  const colunas = Math.max(1, Math.min(desenhos.length, quadrada, Math.floor(MAIOR_LADO / larguraDoQuadro)));
  const linhas = Math.ceil(desenhos.length / colunas);
  const [largura, altura] = [larguraDoQuadro * colunas, alturaDoQuadro * linhas];
  if (altura > MAIOR_LADO) throw new Error(`A imagem ficou com ${altura} pixels de altura; o máximo é ${MAIOR_LADO}`);

  const indices = new Uint8Array(largura * altura);
  // O zero é o vazio
  const paleta = [0];
  const numeroDa = new Map<number, number>();
  desenhos.forEach((cores, i) => {
    const x = (i % colunas) * larguraDoQuadro;
    const y = Math.floor(i / colunas) * alturaDoQuadro;
    for (let b = 0; b < alturaDoQuadro; b++) {
      for (let a = 0; a < larguraDoQuadro; a++) {
        const cor = cores[(corte.y0 + b) * area.largura + corte.x0 + a]!;
        if (cor < 0) continue;
        let numero = numeroDa.get(cor);
        if (numero === undefined) {
          numero = paleta.push(cor) - 1;
          numeroDa.set(cor, numero);
        }
        indices[(y + b) * largura + x + a] = numero;
      }
    }
  });

  let porDirecao = 0;
  const animacoes: GuiaDaFolha['animacoes'] = {};
  for (const [nome, quantos] of Object.entries(folha.animacoes)) {
    animacoes[nome] = [porDirecao, quantos];
    porDirecao += quantos;
  }
  return {
    imagem: { largura, altura, indices, paleta },
    guia: {
      larguraDoQuadro,
      alturaDoQuadro,
      colunas,
      linhas,
      ancoraX: area.ancoraX - corte.x0,
      ancoraY: area.ancoraY - corte.y0,
      porDirecao,
      animacoes,
      outrasPaletas: (folha.variacoes ?? []).map((troca) => paleta.map((cor) => troca.get(cor) ?? cor)),
    },
  };
}

function recorte({ largura, altura }: Area, desenhos: readonly Int32Array[]) {
  const corte = { x0: largura, y0: altura, x1: 0, y1: 0 };
  for (const cores of desenhos) {
    cores.forEach((cor, o) => {
      if (cor < 0) return;
      const [x, y] = [o % largura, Math.floor(o / largura)];
      corte.x0 = Math.min(corte.x0, x);
      corte.x1 = Math.max(corte.x1, x);
      corte.y0 = Math.min(corte.y0, y);
      corte.y1 = Math.max(corte.y1, y);
    });
  }
  const encostou = corte.x0 === 0 || corte.y0 === 0 || corte.x1 === largura - 1 || corte.y1 === altura - 1;
  if (encostou) throw new Error('Um desenho encostou na beirada e pode ter sido cortado: aumente a área da folha');
  return corte;
}
