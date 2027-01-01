import type { Letra } from './cores.ts';

// O que é desenhado à mão no rosto, pixel por pixel. As letras são as de `cores.ts`, e ponto é vazio. O
// lugar é contado do meio da cabeça: x para a direita e y para baixo. O rosto olha para baixo, à esquerda:
// o olho da direita é o de perto, e o da esquerda aparece mais estreito.

export type Pintura = readonly (readonly [x: number, y: number, linhas: string])[];

/** As linhas são separadas por espaço. */
const em = (x: number, y: number, linhas: string) => [x, y, linhas] as const;

/** Na ordem da lista de olhos de `docs/conteudo/aparencia.json`. A sobrancelha faz parte da expressão. */
export const OLHOS: readonly Pintura[] = [
  // Abertos: redondos, com a sobrancelha alta
  [
    em(0, 3, '.EEEEE. EEb11bE EB1EE1B .B1BE2B .B2332B ..2332.'),
    em(-11, 2, '.EEEE E11bE 1EE1B 1BE2B 2332. .33..'),
    em(0, -1, '..SSSS. .SS..SS'),
    em(-11, -2, '.SSS. SS..S'),
  ],
  // Puxados: baixos, com o canto de fora para cima
  [
    em(0, 3, '......EE ...EEEEE EEEE11E. .B1EB2.. ..2332..'),
    em(-12, 2, 'E..... EEEE.. .E11EE .EB2B. .332..'),
    em(0, 0, '.....SSS SSSSSS..'),
    em(-12, -1, 'SS.... ..SSSS'),
  ],
  // Caídos: o canto de fora desce, e a sobrancelha também
  [
    em(0, 2, '.EEE.... EEEEEE.. .b111EEE .B1EB2EE .B1BE2.E .B2332.. ..33....'),
    em(-12, 1, '...EEE .EEEEE EEE11b EE1EB. E.1B2. ..233.'),
    em(0, -1, 'SSS..... ..SSSS.. ......SS'),
    em(-12, -2, '...SSS .SSS.. SS....'),
  ],
  // Firmes: pálpebra reta e sobrancelha grossa, apontada para o nariz
  [
    em(0, 4, 'EEEEEEE EE111EE .B1EB2B ..2332. ...EE..'),
    em(-11, 3, 'EEEEE E11EE 1EB2. 233.. .E...'),
    em(0, 0, '....SSSS .SSSSSSS SSSSS...'),
    em(-12, -1, 'SSS... .SSSSS ...SSS'),
  ],
];

/** Nariz, boca e o que mais marca cada forma de rosto, na ordem de `rostos.ts`. */
export const TRACOS: readonly Pintura[] = [
  // Fino: nariz comprido e boca pequena
  [em(-5, 8, '.P .P PP'), em(-5, 13, 'RRR')],
  // Redondo: sorriso e bochechas coradas
  [em(-5, 10, 'PP'), em(-7, 12, 'R....R .RRRR.'), em(4, 11, '.rrr rrr.'), em(-12, 10, 'rr rr')],
  // Quadrado: boca reta e larga, e o furo do queixo
  [em(-5, 9, 'P. PP'), em(-7, 13, 'RRRRRR'), em(-5, 16, 'PP'), em(8, 12, '..Q .QQ QQ.')],
  // Anguloso: maçãs marcadas e um sorriso de lado
  [em(-5, 8, 'P. P. PP'), em(-5, 13, 'RRRR. ....R'), em(3, 11, '.....QQ ...QQP. .QQP... QP.....'), em(-11, 11, 'P.. .P. ..P')],
  // Suave: boca pequena e cheia
  [em(-4, 10, 'P'), em(-5, 12, '.RR. RrrR .QQ.'), em(5, 11, 'rr')],
  // Cansado: olheiras, vinco ao lado do nariz e boca caída
  [em(-5, 9, 'P. PP'), em(1, 9, 'P...PP .PPPP.'), em(-10, 8, 'P..P .PP.'), em(-6, 13, '.RRR. R...R'), em(0, 12, 'P. .P .P')],
];

export interface Marca {
  pintura: Pintura;
  /** Passa por cima dos olhos e da sobrancelha. */
  noOlho?: boolean;
}

/** Na ordem da lista de marcas de `docs/conteudo/aparencia.json`, sem a primeira, que é nenhuma. */
export const MARCAS: readonly Marca[] = [
  // Corte na sobrancelha
  { noOlho: true, pintura: [em(3, -1, '..KK ..KK .KK. .KK. KK..')] },
  // Corte no rosto: atravessa o nariz, de uma bochecha à outra
  { pintura: [em(-11, 6, 'KK.............. kKKKK........... ..kkkKKKKK...... ......kkkKKKKK.. ..........kkkKKK ..............kk')] },
  // Sardas
  { pintura: [em(0, 9, 'F..F.... ..F..F.F F..F.F.. .F..F...'), em(-12, 9, '.F..F. F..F.. ..F..F'), em(-5, 7, 'F')] },
  // Queimadura: do lado do rosto até o pescoço
  {
    pintura: [
      em(-1, 1, '......zZZZZZ .....zZZzZZZ .....ZZZZZZZ ....zZZZZZZZ ....ZZZZzZZZ ...zZZZZZZZZ ..zZZZZZzZZZ .zZZZZzZZZZZ zZZzZZZZZZZZ .zZZZZZZzZZZ ..zZZzZZZZZZ ...zZZZZZzZZ ....zzZZZZZZ ......zzzZZZ'),
    ],
  },
  // Tatuagem de aldeia: faixas e pontas embaixo dos olhos e uma linha no queixo
  {
    pintura: [
      em(0, 9, 'TTTTTTTTT TTTTTTTTT ......... .TTTTTTT. ...TTTT.. .....T...'),
      em(-12, 8, 'TTTTT TTTTT ..... .TTT. ..TT.'),
      em(-5, 15, 'TT TT'),
    ],
  },
  // Olho cego: a íris sem cor e o corte que a atravessa
  { noOlho: true, pintura: [em(1, 4, '.vvvv. VVVVVV VVVVVV VVvvVV .VVVV.'), em(4, -1, '.Kk .Kk Kk. Kk. Kk.'), em(3, 9, 'Kk Kk Kk K. K.')] },
  // Marca do Farol: uma estrela de luz na bochecha
  { pintura: [em(0, 8, '...O... ..OoO.. OOoooOO ..ooo.. .OoOoO. .O...O.')] },
];

/** O pelo que entra pelo rosto dos Kharu, na ordem da lista de pelagens. O cabelo cobre quase todo o lado do rosto. */
const TUFO = em(5, 8, '...HHHHH ....HHHH ..HHHHHH ...HHHHH .HHHHHH. ..HHHH..');
const TUFO_DE_LONGE = em(-13, 6, 'HHH. HH.. HHHH HHH. .HHH');
export const PELAGENS: readonly Pintura[] = [
  // Lisa
  [TUFO, TUFO_DE_LONGE],
  // Pintada
  [TUFO, TUFO_DE_LONGE, em(-1, 9, '..GG.... ..GG.GG. .....GG. GG..G... GG..GG.. ......GG'), em(-12, 8, 'GG... GG.GG ...GG .GG..'), em(-5, 4, 'GG GG')],
  // Listrada
  [TUFO, TUFO_DE_LONGE, em(-1, 9, '..GGGGGGG GGGG..... ......... ..GGGGGG. .GGG..... ......... ..GGGG...'), em(-13, 8, 'GGGG. ..... GGGGG ..... .GGGG'), em(-6, 1, 'G..G G..G GG.G .GG. .GG.')],
  // Ponta escura: o nariz e a ponta do pelo
  [em(3, 8, '.....GGG ...GGGGG ..GGGGGG ....GGGG ..GGGGG. ....GG..'), em(-13, 6, 'GGG. GG.. GGGG GGG. .GGG'), em(-6, 8, '.GGG GGGG GGGG .GG.')],
  // Mesclada: as duas cores em manchas
  [
    em(-1, 9, '...ggggggg .ggggggHHH ggggggHHHH .gggggHHHH ...ggHHHH. ....HHHH..'),
    em(-14, 1, '.HHHHHHH. .HHHHHHH. .HHHHHHHH .HHHHHHHH .HHHHHHHH ..HHHHHH. ..HHHHH.. ..HHHH... ..gggg... ..ggggg..'),
  ],
  // Clara no rosto: máscara clara em volta da boca, subindo pelo nariz até a testa
  [
    TUFO,
    em(-6, -2, 'gggg gggg gggg gggg gggg gggg gggg gggg gggg gggg'),
    em(-13, 9, '......gggggg....... gg..ggggggggg..ggg. ggggggggggggggggggg gggggggggggggggggg. .gggggggggggggggg.. ..gggggggggggggg... ...ggggggggggg..... ....ggggggggg...... .....ggggggg.......'),
  ],
];

/** Barba por fazer: uma sombra no queixo, com a beira pontilhada. A boca é desenhada depois. */
export const BARBA_POR_FAZER: Pintura = [
  em(-14, 10, '.......q.q.q.q........q.q q.....qqqqqqqq.....q.q.qq .q.q.qqqqqqqqqq.q.q.qqqqq q.qqqqqqqqqqqqqqqqqqqqqqq .qqqqqqqqqqqqqqqqqqqqqqqq qqqqqqqqqqqqqqqqqqqqqqqqq qqqqqqqqqqqqqqqqqqqqqqqqq qqqqqqqqqqqqqqqqqqqqqqqqq qqqqqqqqqqqqqqqqqqqqqqqqq qqqqqqqqqqqqqqqqqqqqqqqqq'),
];

/** Só as letras que existem na tabela. Serve ao teste e ao gerador. */
export const letrasDe = (pintura: Pintura): Set<Letra> => new Set(pintura.flatMap(([, , linhas]) => [...linhas.replace(/[. ]/g, '')] as Letra[]));
