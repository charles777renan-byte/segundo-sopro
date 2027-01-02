import { receita } from './receita.ts';

// Três poderes do catálogo que ainda não existem no jogo. Só o efeito, para provar o motor: aparecem na
// página `efeitos.html` e em mais lugar nenhum. Quando um deles entrar no jogo, a receita muda de arquivo.

export const RECEITAS_DE_PROVA = {
  /** Saiu só com peças que já existiam. */
  passoDoTrovao: receita({
    nome: 'Passo do Trovão', cor: 'vendaval', palavra: 'trovao',
    traco: { peca: 'raio', texto: 'Um risco quase reto, silêncio, e o trovão nas duas pontas' },
    momentos: {
      usou: [
        { peca: 'raio', grosso: [20, 3], quebra: 0.12, altura: 0.8, dura: 0.16 },
        { peca: 'rasgo', largo: 11, alto: 60, altura: 0.8, dura: 0.2 },
        { peca: 'som', qual: 'estalo', forca: 0.5 },
        // Meio segundo sem nada: é o silêncio que faz o trovão
        { peca: 'quadrinho', em: 'la', quando: 0.5, oco: 80, cunhas: 34 },
        { peca: 'palavra', em: 'la', quando: 0.5, dx: 60, dy: -84, dura: 0.8 },
        { peca: 'estouro', grande: true, quando: 0.5, dura: 0.34, dy: -8 },
        { peca: 'estouro', grande: true, em: 'la', quando: 0.54, dura: 0.34, dy: -8 },
        { peca: 'rachas', raio: 2.6, quantas: 11, grosso: 3.4, quando: 0.5, dura: 1.3 },
        { peca: 'rachas', em: 'la', raio: 3.2, quantas: 11, grosso: 3.4, quando: 0.54, dura: 1.3 },
        { peca: 'circulo', em: 'la', raio: [0.5, 3.4, 'freia'], grosso: [16, 1], giro: 5, quando: 0.54, dura: 0.4 },
        { peca: 'corpos', raio: 2.6, para: 0.08, treme: 7, sobe: 5, vulto: 'papel', quando: 0.5 },
        { peca: 'corpos', em: 'la', raio: 3.2, para: 0.08, treme: 7, sobe: 6, vulto: 'papel', quando: 0.5 },
        { peca: 'mancha', em: 'la', solta: 1.6, quando: 0.5, repete: { quantas: 4 } },
        { peca: 'tranco', forca: 8, para: 'baixo', quando: 0.5 },
        { peca: 'som', qual: 'taiko', quando: 0.5 },
        { peca: 'som', qual: 'rasgo', quando: 0.52 },
      ],
    },
  }),

  /** Pediu a peça `foice`. */
  colheita: receita({
    nome: 'Colheita', cor: 'raiz', palavra: 'colheita',
    traco: { peca: 'foice', texto: 'Um corte largo rente ao chão, e espigas caindo' },
    momentos: {
      usou: [
        { peca: 'foice', altura: 0.35, dura: 0.42 },
        { peca: 'foice', altura: 0.35, raio: 3.1, grosso: 7, cauda: 0.5, dura: 0.36, quando: 0.05 },
        { peca: 'cacos', quantos: 18, forca: 120, tamanho: 11, fino: 0.16, sobe: 190, cai: 620, dura: 0.8, altura: 0.5, frente: 1.5, quando: 0.08 },
        { peca: 'palavra', altura: 0.8, dx: 64, dy: -60, quando: 0.06 },
        { peca: 'corpos', raio: 2, frente: 1.7, para: 0.09, treme: 5, sobe: 2, quando: 0.06, empurra: 1.3 },
        { peca: 'mancha', frente: 1.7, solta: 1.3, quando: 0.06, repete: { quantas: 3 } },
        { peca: 'tranco', forca: 4, quando: 0.06 },
        { peca: 'som', qual: 'rasgo' },
        { peca: 'som', qual: 'carimbo', quando: 0.06 },
      ],
      // Um para cada um que estava preso, marcado ou congelado: o Sopro que volta
      colheu: [{ peca: 'risco', vira: 1.57, dura: 0.22, altura: 0.7 }, { peca: 'fiapos', quantos: 4, largo: 26, sobe: 52, dura: 0.6 }, { peca: 'som', qual: 'traco' }],
    },
  }),

  /** Pediu a peça `funil`. */
  andarilho: receita({
    nome: 'Andarilho', cor: 'vendaval', palavra: 'andarilho',
    traco: { peca: 'funil', texto: 'Um funil torto feito de voltas de pincel' },
    momentos: {
      usou: [{ peca: 'circulo', raio: [0.2, 1.7, 'freia'], grosso: [3, 1], papel: false, dura: 0.35 }, { peca: 'som', qual: 'redemoinho' }],
      levantou: [{ peca: 'corpos', raio: 1.4, para: 0, treme: 3, sobe: 6.5, tempoDoVulto: 0.2 }, { peca: 'risco', vira: -1.57, dura: 0.2, altura: 0.8 }, { peca: 'som', qual: 'traco' }],
      juntou: [
        { peca: 'quadrinho', oco: 84, cunhas: 22, altura: 1.4 },
        { peca: 'palavra', altura: 1.6, dx: 70, dy: -50, dura: 0.8 },
        { peca: 'serra', raio: [0.8, 3.6, 'freia'], dentes: 14, ponta: [18, 2], grosso: 4, dura: 0.4 },
        { peca: 'corpos', raio: 2.6, treme: 6, sobe: 8 },
        { peca: 'tranco', forca: 6, para: 'cima' },
        { peca: 'som', qual: 'taiko' },
      ],
    },
    fases: {
      anda: [
        { peca: 'funil' },
        { peca: 'hachura', raio: 1.5, quantos: 30, comprido: 0.24, gira: -3 },
        { peca: 'pingos', quantos: 30, forca: 40, sobe: 120, cai: -30, dura: 0.8, tons: 'espuma', naBeirada: 0.9 },
        { peca: 'mancha', aCada: 0.7 },
        { peca: 'som', qual: 'redemoinho', forca: 0.7, aCada: 0.6 },
      ],
    },
  }),
} as const;
