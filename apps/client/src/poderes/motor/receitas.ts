import type { IdDeHabilidade, IdDePoder } from '@segundo-sopro/sim';
import { receita, type Receita } from './receita.ts';

// Os poderes que estão no jogo. Só dados: mude um número e o poder muda. O que cada peça aceita está em
// `pecas.ts`, e o que toda peça aceita, em `Comum`, em `receita.ts`. Como criar um: `docs/RECEITAS.md`.

export const RECEITAS = {
  corvos: receita({
    nome: 'Bando de Corvos', cor: 'veu', palavra: 'corvos',
    traco: { peca: 'figura', texto: 'Corvos de tinta que viram um risco ao mergulhar' },
    momentos: {
      usou: [
        { peca: 'estouro', grande: true, dura: 0.34, altura: 1 },
        { peca: 'quadrinho', escuro: false, oco: 60, cunhas: 24, altura: 1 },
        { peca: 'palavra', altura: 1, dx: 50, dy: -66, dura: 0.7 },
        { peca: 'pingos', quantos: 34, forca: 190, sobe: 95, dura: 0.9, lado: 4, altura: 1 },
        { peca: 'mancha', solta: 1, repete: { quantas: 4 } },
        { peca: 'som', qual: 'crocito' },
      ],
      bicou: [
        { peca: 'risco', dura: 0.17, altura: 0.8 },
        { peca: 'pingos', quantos: 5, dura: 0.45, altura: 0.8 },
        { peca: 'mancha', chance: 0.5 },
        { peca: 'corpos', para: 0.07, sobe: 2.4, vulto: 'papel', tempoDoVulto: 0.07, empurra: 1.3 },
        { peca: 'tranco', forca: 1.6 },
        { peca: 'som', qual: 'bico', forca: 0.9 },
      ],
      sumiu: [{ peca: 'pingos', quantos: 6, forca: 50, sobe: 25, dura: 0.8, altura: 1.8 }],
    },
    fases: {
      voa: [{ peca: 'figura', qual: 'corvo', animacao: 'voar' }, { peca: 'sombra' }],
      mergulha: [{ peca: 'cauda' }, { peca: 'figura', qual: 'corvo', animacao: 'descer' }, { peca: 'sombra' }],
    },
  }),

  semente: receita({
    nome: 'Semente Faminta', cor: 'raiz', palavra: 'semente',
    traco: { peca: 'carimbo', texto: 'Pinceladas que furam o chão de baixo para cima' },
    momentos: {
      usou: [{ peca: 'estouro', dura: 0.18, altura: 0.9, frente: 0.6 }, { peca: 'som', qual: 'traco' }],
      plantou: [{ peca: 'mancha', solta: 0 }, { peca: 'pingos', quantos: 6, forca: 60, sobe: 30, cai: 260, dura: 0.4, noChao: true }, { peca: 'som', qual: 'traco' }],
      brotou: [
        { peca: 'carimbo', qual: 'espinhos', dura: 1.9 },
        { peca: 'rachas', vezes: 1, dura: 1.9 },
        { peca: 'pingos', quantos: 20, forca: 150, sobe: 75, cai: 420, noChao: true, altura: 0.2 },
        { peca: 'mancha', solta: 2, repete: { quantas: 3 } },
        { peca: 'palavra', dx: 62, dy: -92, dura: 0.5 },
        { peca: 'corpos', vezes: 1, sobe: 5.2 },
        { peca: 'tranco', forca: 4, para: 'cima' },
        { peca: 'som', qual: 'madeira' },
      ],
    },
    fases: {
      voa: [{ peca: 'figura', qual: 'semente', animacao: 'semente', porSegundo: 24, dy: 6 }, { peca: 'sombra' }, { peca: 'pingos', quantos: 26, forca: 10, sobe: 0, dura: 0.3, tons: 'preto' }],
      dorme: [{ peca: 'figura', qual: 'semente', animacao: 'semente', porSegundo: 6 }, { peca: 'cerco', raio: 1.1 }],
      acorda: [{ peca: 'figura', qual: 'semente', animacao: 'semente', porSegundo: 24, treme: 4 }, { peca: 'cerco', raio: 1.1 }],
    },
  }),

  sino: receita({
    nome: 'Sino de Vigília', cor: 'alvor', palavra: 'sino',
    traco: { peca: 'arcos', texto: 'O som que se vê: arcos dos lados e um círculo de uma pincelada' },
    momentos: {
      chegou: [
        { peca: 'estouro', grande: true, dura: 0.3, dy: -8 },
        { peca: 'pingos', quantos: 22, forca: 150, sobe: 75, cai: 380, noChao: true },
        { peca: 'mancha', solta: 0.8, repete: { quantas: 3 } },
        { peca: 'tranco', forca: 5, para: 'baixo' },
        { peca: 'som', qual: 'taiko' },
      ],
      tocou: [
        { peca: 'quadrinho', oco: 74, cunhas: 26, altura: 1.15 },
        { peca: 'palavra', altura: 1.15, dx: 56, dy: -54, dura: 0.75 },
        { peca: 'arcos', altura: 1.15, dura: 0.4 },
        { peca: 'corpos', vezes: 1, para: 0, treme: 2.5, vulto: 'nenhum' },
        { peca: 'tranco', forca: 3, para: 'cima' },
        { peca: 'som', qual: 'sino' },
      ],
    },
    fases: {
      chega: [{ peca: 'figura', qual: 'sino', animacao: 'chegar', porSegundo: 16, emRoda: false }, { peca: 'sombra', grande: true }, { peca: 'cerco', raio: 6.5, gira: 0.6 }],
      espera: [{ peca: 'figura', qual: 'sino', animacao: 'parado' }, { peca: 'sombra', grande: true }, { peca: 'cerco', raio: 6.5, gira: 0.6 }],
      balanca: [{ peca: 'figura', qual: 'sino', animacao: 'tocar', porSegundo: 10, emRoda: false }, { peca: 'sombra', grande: true }, { peca: 'cerco', raio: 6.5, gira: 0.6 }],
      onda: [{ peca: 'circulo', vezes: 1, grosso: [19, 3], giro: [0, 1], fecha: 0.94 }],
    },
  }),

  forno: receita({
    nome: 'Boca de Forno', cor: 'brasa', palavra: 'forno',
    traco: { peca: 'baforada', texto: 'Fogo em caracóis de gravura, sem parar' },
    momentos: { cresceu: [{ peca: 'palavra', frente: 2.4, altura: 2.4, dura: 0.8 }] },
    fases: {
      sopra: [
        { peca: 'baforada', vezes: 1, frente: 0.75 },
        { peca: 'pingos', quantos: 46, forca: 250, aoRumo: true, abre: 0.8, sobe: 14, cai: 0, freio: 2.4, tons: 'espuma', frente: 1.1, altura: 0.9 },
        { peca: 'mancha', em: 'la', frente: -1.8, solta: 1.2, aCada: 0.22 },
        { peca: 'som', qual: 'fogo', aCada: 0.22 },
      ],
    },
  }),

  aurora: receita({
    nome: 'Lança da Aurora', cor: 'alvor', palavra: 'aurora',
    traco: { peca: 'feixe', texto: 'Uma pincelada só, que atravessa a tela e seca' },
    momentos: {
      subiu: [{ peca: 'estouro', dura: 0.2, frente: 0.7, altura: 1 }, { peca: 'som', qual: 'carimbo', forca: 0.6, porNivel: { forca: 0.2 } }],
      soltou: [
        { peca: 'feixe', dura: 0.32, largura: 30, frente: 0.8, altura: 0.9, porNivel: { largura: 3.6, dura: 0.13 } },
        { peca: 'estouro', dura: 0.3, frente: 0.8, altura: 0.9 },
        { peca: 'estouro', grande: true, dura: 0.3, frente: 0.8, altura: 0.9, se: { nivel: 1 } },
        { peca: 'tranco', forca: 4, porNivel: { forca: 6 } },
        { peca: 'som', qual: 'rasgo', forca: 0.7, porNivel: { forca: 0.15 } },
        { peca: 'som', qual: 'taiko', forca: 0.6, porNivel: { forca: 0.2 }, se: { nivel: 1 } },
        { peca: 'quadrinho', oco: 90, cunhas: 30, frente: 0.8, altura: 0.9, se: { nivel: 2 } },
        { peca: 'palavra', frente: 4, altura: 0.9, dy: -60, dura: 0.65, se: { nivel: 1 } },
        { peca: 'mancha', frente: 1.5, solta: 0.8, repete: { passo: 2 } },
        { peca: 'corpos', frente: 1.5, raio: 1.65, treme: 6, sobe: 3, tempoDoVulto: 0.16, empurra: 1.5, porNivel: { raio: 0.3, para: 0.03, sobe: 1.6, empurra: 0.5 }, repete: { passo: 2 } },
      ],
      rachou: [
        { peca: 'estouro', dura: 0.3, frente: 1.4, altura: 0.5, repete: { passo: 1.6, cada: 0.024 } },
        { peca: 'estouro', grande: true, dura: 0.3, frente: 3, altura: 0.5, quando: 0.024, repete: { passo: 6.4, cada: 0.096 } },
        { peca: 'corpos', frente: 1.4, raio: 1.5, treme: 5, sobe: 6, tempoDoVulto: 0.14, empurra: 1.4, repete: { passo: 1.6, cada: 0.024 } },
        { peca: 'som', qual: 'carimbo', repete: { passo: 1.6, cada: 0.024 } },
        { peca: 'som', qual: 'taiko' },
        { peca: 'tranco', forca: 6, para: 'cima' },
      ],
    },
    fases: {
      carrega: [
        { peca: 'juntam', frente: 0.7, altura: 1, porNivel: { quantos: 5, longe: 26, comprido: 9, grosso: 1 } },
        { peca: 'bola', frente: 0.7, altura: 1, pulsa: 1, porNivel: { raio: 5 } },
        { peca: 'trilhos', frente: 0.6, porNivel: { grosso: 1 } },
      ],
      racha: [{ peca: 'fenda' }],
    },
  }),

  pele: receita({
    nome: 'Pele de Lobo', cor: 'sopro', palavra: 'pele',
    traco: { peca: 'dentes', texto: 'Tinta molhada que corre, e duas fileiras de dentes que se fecham' },
    momentos: {
      virou: [
        { peca: 'estouro', grande: true, dura: 0.32, altura: 0.8 },
        { peca: 'quadrinho', oco: 64, cunhas: 24, altura: 0.8 },
        { peca: 'palavra', altura: 0.8, dx: 54, dy: -66, dura: 0.9 },
        { peca: 'pingos', quantos: 40, forca: 170, sobe: 85, dura: 0.8, lado: 4, altura: 0.8 },
        { peca: 'mancha', solta: 1, repete: { quantas: 4 } },
        { peca: 'som', qual: 'uivo' },
      ],
      voltou: [
        { peca: 'serra', vezes: [0, 1, 'freia'], ponta: [9, 0], dura: 0.5 },
        { peca: 'serra', vezes: [0, 0.86, 'freia'], ponta: [9, 0], tom: 'cor', dura: 0.5, quando: 0.07 },
        { peca: 'serra', vezes: [0, 0.72, 'freia'], ponta: [9, 0], dura: 0.5, quando: 0.14 },
        { peca: 'pingos', quantos: 30, forca: 130, sobe: 65, altura: 0.8 },
        { peca: 'corpos', vezes: 1, sobe: 3.5, tempoDoVulto: 0.1, empurra: 1.4 },
        { peca: 'tranco', forca: 4, para: 'cima' },
        { peca: 'som', qual: 'uivo', forca: 0.7 },
      ],
      bote: [{ peca: 'risco', dura: 0.24, altura: 0.45 }, { peca: 'som', qual: 'traco' }],
      mordeu: [
        { peca: 'dentes', dura: 0.26, altura: 0.7, peso: 1 },
        { peca: 'corpos', vezes: 1, para: 0.08, treme: 5, sobe: 3, empurra: 1.4 },
        { peca: 'pingos', quantos: 8, forca: 140, sobe: 70, altura: 0.7 },
        { peca: 'mancha' },
        { peca: 'tranco', forca: 2.6, para: 'baixo' },
        { peca: 'som', qual: 'mordida' },
      ],
    },
    fases: { corre: [{ peca: 'pingos', quantos: 26, forca: 24, sobe: 14, cai: 240, dura: 0.5, espalha: 14, noChao: true, altura: 0.55 }, { peca: 'sombra', grande: true }] },
  }),

  poco: receita({
    nome: 'Poço da Maré', cor: 'mare', palavra: 'poco',
    traco: { peca: 'espiral', texto: 'A espiral e a onda das gravuras de mar' },
    momentos: {
      usou: [{ peca: 'som', qual: 'redemoinho' }],
      jorrou: [
        { peca: 'carimbo', qual: 'onda', dura: 0.72 },
        { peca: 'quadrinho', oco: 90, cunhas: 24, dy: -50 },
        { peca: 'palavra', dx: 74, dy: -118, dura: 0.7 },
        { peca: 'pingos', quantos: 30, forca: 210, sobe: 105, cai: 420, dura: 0.9, lado: 4, tons: 'espuma', altura: 1 },
        { peca: 'circulo', vezes: [0, 1.3, 'freia'], grosso: [13, 1], fecha: 0.96, dura: 0.45 },
        { peca: 'mancha', solta: 2.4, repete: { quantas: 3 } },
        { peca: 'corpos', vezes: 1.3, para: 0.06, treme: 6, sobe: 7.5, tempoDoVulto: 0.14, empurra: 1.3 },
        { peca: 'tranco', forca: 7, para: 'cima' },
        { peca: 'som', qual: 'agua' },
      ],
    },
    fases: {
      gira: [
        { peca: 'espiral', vezes: 1 },
        { peca: 'pingos', quantos: 26, forca: 50, sobe: 30, cai: 120, dura: 0.5, lado: 4, tons: 'papel', naBeirada: 4.4 },
        { peca: 'som', qual: 'redemoinho', aCada: 0.6 },
      ],
    },
  }),

  lua: receita({
    nome: 'Lua Errante', cor: 'veu', palavra: 'lua',
    traco: { peca: 'rastro', texto: 'Um arco que ricocheteia, com uma pincelada atrás' },
    momentos: {
      usou: [{ peca: 'risco', dura: 0.2, altura: 0.9 }, { peca: 'som', qual: 'rasgo', forca: 0.6 }],
      bateu: [
        { peca: 'estouro', dura: 0.24, altura: 0.8 },
        { peca: 'risco', dura: 0.2, vira: 0.7, alterna: true, altura: 0.8 },
        { peca: 'mancha' },
        { peca: 'corpos', raio: 0.9, para: 0.09, treme: 5, sobe: 3.2, empurra: 1.5 },
        { peca: 'tranco', forca: 2, porVez: { forca: 0.3 } },
        { peca: 'som', qual: 'carimbo', forca: 0.7, porVez: { forca: 0.04 } },
        { peca: 'estouro', grande: true, dura: 0.24, altura: 0.8, se: { aCada: 7 } },
        { peca: 'quadrinho', escuro: false, cunhas: 0, altura: 0.8, se: { aCada: 7 } },
        { peca: 'palavra', altura: 0.8, dx: 46, dy: -54, se: { aCada: 7 } },
        { peca: 'som', qual: 'taiko', forca: 0.8, se: { aCada: 7 } },
      ],
      voltou: [{ peca: 'estouro', dura: 0.22, altura: 0.8 }, { peca: 'som', qual: 'traco' }],
    },
    fases: { voa: [{ peca: 'rastro' }, { peca: 'figura', qual: 'lua', animacao: 'girar', porSegundo: 26, altura: 0.8 }, { peca: 'sombra' }] },
  }),

  fio: receita({
    nome: 'Fio da Tormenta', cor: 'vendaval', palavra: 'fio',
    traco: { peca: 'raio', texto: 'Ângulos duros, de um inimigo em um inimigo' },
    momentos: {
      usou: [{ peca: 'estouro', dura: 0.18, altura: 0.9, frente: 0.6 }, { peca: 'som', qual: 'traco' }],
      saltou: [
        { peca: 'raio', grosso: [13, 2], dura: 0.3, altura: 0.75 },
        { peca: 'estouro', em: 'la', dura: 0.28, altura: 0.75 },
        { peca: 'mancha', em: 'la' },
        { peca: 'corpos', em: 'la', para: 0.14, treme: 5, sobe: 4, vulto: 'papel', tempoDoVulto: 0.13, empurra: 1.4, se: { par: true } },
        { peca: 'corpos', em: 'la', para: 0.14, treme: 5, sobe: 4, tempoDoVulto: 0.13, empurra: 1.4, se: { par: false } },
        { peca: 'tranco', forca: 2.6 },
        { peca: 'som', qual: 'carimbo', forca: 0.8 },
        { peca: 'estouro', grande: true, em: 'la', dura: 0.28, altura: 0.75, se: { vez: 3 } },
        { peca: 'quadrinho', em: 'la', altura: 0.75, se: { vez: 3 } },
        { peca: 'palavra', em: 'la', altura: 0.75, dx: 50, dy: -56, se: { vez: 3 } },
        { peca: 'som', qual: 'taiko', forca: 0.9, se: { vez: 3 } },
      ],
    },
    fases: {
      preso: [{ peca: 'anel' }],
      laco: [{ peca: 'raio', grosso: 2.5, quebra: 0.5, trocas: 7, altura: 0.6 }],
      lacoForte: [{ peca: 'raio', grosso: 7, quebra: 0.9, trocas: 7, altura: 0.6 }],
    },
  }),

  inverno: receita({
    nome: 'Inverno em Volta', cor: 'mare', palavra: 'inverno',
    traco: { peca: 'floco', texto: 'Bico de pena em vez de pincel: geada em hachura e vidro' },
    momentos: {
      usou: [{ peca: 'circulo', vezes: [0, 1, 'freia'], grosso: [6, 1], fecha: 1, papel: false, dura: 0.4 }, { peca: 'som', qual: 'gelo' }],
      congelou: [
        { peca: 'corpos', raio: 0.6, para: 0, treme: 2, vulto: 'papel', tempoDoVulto: 0.1 },
        { peca: 'estrela', dura: 0.22, altura: 0.9, peso: 0.5 },
        { peca: 'som', qual: 'gelo', forca: 0.8 },
      ],
      quebrou: [
        { peca: 'cacos', dura: 0.5, altura: 0.7, peso: 1, se: { raioAcima: 1 } },
        { peca: 'cacos', quantos: 5, forca: 90, tamanho: 5, dura: 0.3, altura: 0.7, peso: 0.4, se: { raioAbaixo: 1 } },
        { peca: 'rachas', vezes: 1.1, quantas: 8, grosso: 1.4, dura: 0.8, se: { raioAcima: 1 } },
        { peca: 'corpos', vezes: 1, sobe: 3.4, vulto: 'papel', tempoDoVulto: 0.08, empurra: 1.3, se: { raioAcima: 1 } },
        { peca: 'tranco', forca: 2.4, para: 'cima', se: { raioAcima: 1 } },
        { peca: 'palavra', altura: 0.7, dx: 48, dy: -54, dura: 0.5, se: { raioAcima: 1 } },
        { peca: 'som', qual: 'vidro', se: { raioAcima: 1 } },
        { peca: 'som', qual: 'vidro', forca: 0.4, se: { raioAbaixo: 1 } },
      ],
    },
    fases: {
      frio: [{ peca: 'floco', vezes: 1 }, { peca: 'hachura', vezes: 1 }, { peca: 'pingos', quantos: 22, forca: 22, sobe: -12, cai: 0, freio: 0.4, dura: 1, espalha: 110, tons: 'papel', dy: -20 }],
      gelo: [{ peca: 'figura', qual: 'gelo', animacao: 'gelo', porSegundo: 20, emRoda: false }],
      racha: [{ peca: 'figura', qual: 'gelo', animacao: 'gelo', porSegundo: 20, emRoda: false, treme: 2 }],
    },
  }),

  sombra: receita({
    nome: 'Sombra Atrasada', cor: 'veu', palavra: 'sombra',
    traco: { peca: 'descola', texto: 'O corpo se descola em dois, como carimbo torto, e escorre' },
    momentos: {
      usou: [
        { peca: 'quadrinho', cunhas: 0, altura: 0.8 },
        { peca: 'palavra', altura: 0.8, dx: 52, dy: -60, dura: 0.9 },
        { peca: 'descola', dura: 0.5, altura: 0.8 },
        { peca: 'pingos', quantos: 26, forca: 90, sobe: 45, dura: 0.9, lado: 4, altura: 0.8 },
        { peca: 'mancha', solta: 0.8, repete: { quantas: 3 } },
        { peca: 'som', qual: 'sussurro' },
      ],
    },
    fases: { escorre: [{ peca: 'pingos', quantos: 20, forca: 6, sobe: 0, cai: 160, dura: 0.7, espalha: 9, noChao: true, tons: 'preto', altura: 0.7 }] },
  }),

  troca: receita({
    nome: 'Troca de Lugar', cor: 'vendaval', palavra: 'troca',
    traco: { peca: 'rasgo', texto: 'Dois cortes no papel, e um buraco que puxa' },
    momentos: {
      usou: [
        { peca: 'rasgo', dura: 0.34, altura: 0.8 },
        { peca: 'rasgo', em: 'la', dura: 0.34, altura: 0.8, quando: 0.04 },
        { peca: 'fita', dura: 0.34, altura: 0.8 },
        { peca: 'tranco', forca: 2 },
        { peca: 'mancha' },
        { peca: 'som', qual: 'estalo', forca: 0.7 },
      ],
      fechou: [
        { peca: 'estouro', grande: true, dura: 0.32, altura: 0.7 },
        { peca: 'quadrinho', escuro: false, oco: 60, cunhas: 24, altura: 0.7 },
        { peca: 'palavra', altura: 0.7, dx: 50, dy: -58 },
        { peca: 'circulo', vezes: [0.4, 1.15, 'freia'], grosso: [12, 1], giro: 2.4, fecha: 0.97, dura: 0.34 },
        { peca: 'mancha', solta: 1.8, repete: { quantas: 4 } },
        { peca: 'corpos', vezes: 1, para: 0.07, treme: 6, sobe: 5, tempoDoVulto: 0.14, empurra: 1.6 },
        { peca: 'tranco', forca: 6, para: 'baixo' },
        { peca: 'som', qual: 'estalo' },
        { peca: 'som', qual: 'taiko', forca: 0.8 },
      ],
    },
    fases: { puxa: [{ peca: 'farpas', vezes: [1, 0.5], grosso: [3, 6] }, { peca: 'bola', buraco: true, raio: [6, 26], altura: 0.7 }] },
  }),
} satisfies Record<IdDePoder, Receita>;

/** As que vieram da arma e da armadura: o mesmo pincel, com menos tinta. */
export const RECEITAS_DAS_HABILIDADES = {
  corteQueAvanca: receita({
    nome: 'Corte que Avança', cor: 'sopro', traco: { peca: 'risco', texto: 'Um traço que anda para a frente, em três tempos' },
    momentos: { usou: [{ peca: 'risco', dura: 0.26, altura: 0.8, frente: 1, repete: { quantas: 3, cada: 0.045, passo: 1.7 } }, { peca: 'tranco', forca: 2 }, { peca: 'som', qual: 'rasgo', forca: 0.6 }] },
  }),
  danca: receita({
    nome: 'Dança de Lâminas', cor: 'sopro', palavra: 'danca', traco: { peca: 'risco', texto: 'Sete traços, um atrás do outro' },
    momentos: {
      usou: [
        { peca: 'risco', dura: 0.22, altura: 0.9, repete: { quantas: 7, cada: 0.07, vira: 2.4, espalha: 60 } },
        { peca: 'som', qual: 'traco', repete: { quantas: 7, cada: 0.07 } },
        { peca: 'palavra', altura: 0.9, dx: 60, dy: -66, dura: 0.7 },
        { peca: 'som', qual: 'rasgo', forca: 0.7 },
      ],
    },
  }),
  muralha: receita({
    nome: 'Muralha', cor: 'alvor', palavra: 'muralha', traco: { peca: 'circulo', texto: 'Um círculo grosso em volta dos pés' },
    momentos: { usou: [{ peca: 'circulo', raio: [0, 1.83, 'freia'], grosso: [13, 2], giro: 2.2, dura: 0.45 }, { peca: 'palavra', dx: 54, dy: -80, dura: 0.55 }, { peca: 'som', qual: 'escudo' }] },
  }),
  provocar: receita({
    nome: 'Provocar', cor: 'brasa', palavra: 'provocar', traco: { peca: 'grito', texto: 'As linhas do grito, em volta da boca' },
    momentos: { usou: [{ peca: 'grito', dura: 0.34, altura: 1.5 }, { peca: 'palavra', altura: 1.5, dx: 46, dy: -46 }, { peca: 'som', qual: 'taiko', forca: 0.7 }] },
  }),
  flechaDividida: receita({
    nome: 'Flecha Dividida', cor: 'sopro', traco: { peca: 'risco', texto: 'Três traços em leque' },
    momentos: { usou: [{ peca: 'risco', dura: 0.18, altura: 1.1, frente: 1.2, vira: -0.28, repete: { quantas: 3, vira: 0.28 } }, { peca: 'som', qual: 'traco' }] },
  }),
  temporal: receita({
    nome: 'Temporal', cor: 'sopro', traco: { peca: 'chuva', texto: 'Chuva de gravura, toda no mesmo sentido' },
    momentos: { usou: [{ peca: 'chuva', em: 'la', dura: 0.7 }, { peca: 'som', qual: 'traco' }] },
  }),
  instinto: receita({
    nome: 'Instinto', cor: 'alvor', traco: { peca: 'circulo', texto: 'Um arco aberto que se fecha em você' },
    momentos: { usou: [{ peca: 'circulo', raio: [2.4, 1.6, 'freia'], grosso: 5, giro: [0, 2], fecha: 0.7, dura: 0.5 }, { peca: 'som', qual: 'gelo', forca: 0.6 }] },
  }),
  marcar: receita({
    nome: 'Marcar', cor: 'alvor', traco: { peca: 'risco', texto: 'Um X de duas pinceladas lentas' },
    momentos: { usou: [{ peca: 'risco', em: 'la', dura: 0.5, altura: 0.9, vira: 0.8, repete: { quantas: 2, cada: 0.12, vira: 1.57 } }, { peca: 'som', qual: 'traco', repete: { quantas: 2, cada: 0.12 } }] },
  }),
  esfera: receita({
    nome: 'Esfera de Fogo', cor: 'brasa', palavra: 'esfera', traco: { peca: 'baforada', texto: 'Uma roda de caracóis que se abre de uma vez' },
    momentos: {
      usou: [{ peca: 'estouro', dura: 0.18, altura: 1.1, frente: 1 }, { peca: 'som', qual: 'fogo' }],
      estourou: [
        { peca: 'estouro', grande: true, dura: 0.32, altura: 0.5 },
        { peca: 'baforada', quantos: 16, abre: 6.28, vezes: 0.9 },
        { peca: 'palavra', altura: 0.5, dx: 48, dy: -56 },
        { peca: 'mancha', solta: 1.4, repete: { quantas: 3 } },
        { peca: 'corpos', vezes: 1, treme: 5, sobe: 4, empurra: 1.4 },
        { peca: 'som', qual: 'taiko', forca: 0.8 },
      ],
    },
  }),
  chamas: receita({
    nome: 'Chamas', cor: 'brasa', traco: { peca: 'circulo', texto: 'Um círculo que nasce fino e engrossa' },
    momentos: { usou: [{ peca: 'circulo', raio: [0.2, 1.5, 'freia'], grosso: [2, 9], giro: 0.4, dura: 0.3 }, { peca: 'pingos', quantos: 10, forca: 60, sobe: 90, cai: -40 }, { peca: 'som', qual: 'fogo' }] },
  }),
  barreira: receita({
    nome: 'Barreira', cor: 'sopro', traco: { peca: 'circulo', texto: 'Um círculo em pé, na frente do corpo' },
    momentos: { usou: [{ peca: 'circulo', emPe: true, raio: [0, 1.3, 'freia'], grosso: [8, 1], giro: 4, fecha: 0.94, altura: 0.9, dura: 0.4 }, { peca: 'som', qual: 'escudo', forca: 0.7 }] },
  }),
  recuperar: receita({
    nome: 'Recuperar', cor: 'sopro', traco: { peca: 'fiapos', texto: 'Fiapos que sobem, sem pressa' },
    momentos: { usou: [{ peca: 'fiapos', dura: 0.7 }, { peca: 'som', qual: 'gelo', forca: 0.5 }] },
  }),
} satisfies Partial<Record<IdDeHabilidade, Receita>>;
