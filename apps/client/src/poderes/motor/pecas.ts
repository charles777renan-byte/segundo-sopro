import { COR_DA_TINTA, PAPEL, TINTA, type Tinta } from '@segundo-sopro/arte/tintas';
import type { GolpeNoCorpo, Vulto } from '../../inimigos.ts';
import type { Marcas } from '../../marcas.ts';
import type { Som } from '../../som/index.ts';
import type { NomeDeFigura } from '../figuras.ts';
import type { Jato } from '../pincel.ts';
import { METRO, sorte, VOLTA, type Palco, type PontoDoPincel } from '../palco.ts';

// As peças do motor. Uma peça é um gesto: uma pincelada, um estouro, um som, um tranco. Ela não sabe de qual
// poder é: recebe onde, quando e os números da receita. Os valores de `padrao` são também a lista do que a
// receita pode mudar, e é com eles que a página de testes monta os controles.
//   agir: acontece uma vez, e quem a continua é o palco.    desenhar: é pintada de novo a cada quadro.
// Tamanhos no chão em metros; `grosso` e `dx` em pixels de arte; ângulos em voltas de radianos.

/** Tudo o que uma peça precisa saber do momento. */
export interface Momento {
  palco: Palco;
  marcas: Marcas | undefined;
  cor: Tinta;
  /** Onde, na tela. `chao` é o y dos pés. */
  x: number;
  y: number;
  chao: number;
  /** O outro lado de um salto, de uma troca ou de um fio. */
  ate: { x: number; y: number; chao: number };
  /** O mesmo lugar em metros. */
  noMapa: { x: number; z: number; dirX: number; dirZ: number };
  rumo: number;
  /** De 0 a 1 e em segundos. */
  t: number;
  tempo: number;
  segundos: number;
  /** Uma sorte que não muda enquanto a peça vive. */
  semente: number;
  /** Conta por onde a coisa passou, do mais novo ao mais velho. */
  caminho: readonly { x: number; y: number }[];
  /** Multiplica o que se solta aos poucos. */
  fartura: number;
  /** Chamada a cada quadro, e não uma vez só. */
  continua: boolean;
  palavra: string | undefined;
}
type Padrao = Readonly<Record<string, number | boolean | string>>;
export interface Peca<P extends Padrao = Padrao> {
  jeito: 'agir' | 'desenhar';
  padrao: P;
  /** Só para os textos: o que cada opção escrita aceita. */
  opcoes?: Readonly<Partial<Record<keyof P, readonly string[]>>>;
  faz(p: { [K in keyof P]: P[K] }, m: Momento): void;
}
const agir = <P extends Padrao>(padrao: P, faz: Peca<P>['faz'], opcoes?: Peca<P>['opcoes']): Peca<P> => ({ jeito: 'agir', padrao, faz, ...(opcoes && { opcoes }) });
const desenhar = <P extends Padrao>(padrao: P, faz: Peca<P>['faz'], opcoes?: Peca<P>['opcoes']): Peca<P> => ({ jeito: 'desenhar', padrao, faz, ...(opcoes && { opcoes }) });

const SONS: readonly Som[] = ['traco', 'carimbo', 'taiko', 'rasgo', 'bico', 'crocito', 'madeira', 'sino', 'fogo', 'uivo', 'mordida', 'agua', 'redemoinho', 'gelo', 'vidro', 'sussurro', 'estalo', 'escudo'];
const FIGURAS: readonly NomeDeFigura[] = ['corvo', 'lua', 'semente', 'sino', 'gelo'];
export type Tintura = 'tinta' | 'cor' | 'papel';
const TINTURAS: readonly Tintura[] = ['tinta', 'cor', 'papel'];
const tomDe = (qual: Tintura, m: Momento) => (qual === 'tinta' ? TINTA : qual === 'papel' ? PAPEL : COR_DA_TINTA[m.cor]);
const em = (m: Momento, a: number, d: number, lado = 0): [number, number] => [m.x + Math.cos(a) * d - Math.sin(a) * lado, m.chao + (Math.sin(a) * d + Math.cos(a) * lado) / 2];
const roda = (m: Momento, a: number, d: number): [number, number] => [m.x + Math.cos(a) * d, m.y + Math.sin(a) * d];

/** Um raio a pincel: poucos ângulos, todos duros. */
function relampago(m: Momento, grosso: number, semente: number, quebra: number): void {
  const { x, y, ate } = m;
  const [dx, dy] = [ate.x - x, ate.y - y];
  const longe = Math.hypot(dx, dy) || 1;
  const quantos = Math.max(2, Math.round(longe / 26));
  const pontos: PontoDoPincel[] = [{ x, y, grosso: grosso * 0.7 }];
  for (let k = 1; k < quantos; k++) {
    const u = (k + (sorte(k, 1, semente) - 0.5) * 0.5) / quantos;
    const d = (k % 2 ? 1 : -1) * (6 + 9 * sorte(k, 2, semente)) * quebra;
    pontos.push({ x: x + dx * u - (dy / longe) * d, y: y + dy * u + (dx / longe) * d, grosso: grosso * (0.75 + 0.5 * sorte(k, 3, semente)) });
  }
  m.palco.pincelada([...pontos, { x: ate.x, y: ate.y, grosso: grosso * 0.6 }], m.cor);
}

export const PECAS = {
  // --- O golpe -----------------------------------------------------------------------------------------

  estouro: agir({ grande: false, dura: 0.26 }, ({ grande, dura }, m) => m.palco.estourar(m.x, m.y, m.cor, { dura, grande })),
  risco: agir({ dura: 0.22 }, ({ dura }, m) => m.palco.riscar(m.x, m.y, m.rumo, m.cor, dura)),
  /** Em um momento, quantos saem de uma vez; em uma fase, quantos por segundo. */
  pingos: agir({ quantos: 12, forca: 110, sobe: 55, cai: 170, freio: 1.5, dura: 0.6, lado: 3, espalha: 2, abre: VOLTA, aoRumo: false, noChao: false, tons: 'tinta', naBeirada: 0 },
    ({ quantos, tons, aoRumo, noChao, naBeirada, ...resto }, m) => {
      const a = m.palco.relogio * 7;
      m.palco.graos.soltar(quantos * (m.continua ? m.segundos * m.fartura : 1), m.x + Math.cos(a) * naBeirada * METRO, m.y + (Math.sin(a) * naBeirada * METRO) / 2, {
        ...(resto as Omit<Jato, 'tons'>),
        tons: tons === 'papel' ? [PAPEL] : tons === 'espuma' ? [PAPEL, COR_DA_TINTA[m.cor], TINTA] : tons === 'preto' ? [TINTA] : [TINTA, TINTA, COR_DA_TINTA[m.cor]],
        rumo: aoRumo ? m.rumo : undefined, chao: noChao ? m.chao + 6 : Infinity,
      });
    }, { tons: ['tinta', 'espuma', 'papel', 'preto'] }),
  mancha: agir({ solta: 0.4 }, ({ solta }, m) => m.palco.manchar(m.noMapa.x, m.noMapa.z, solta)),
  palavra: agir({ dura: 0.6 }, ({ dura }, m) => void (m.palavra && m.palco.falar(m.palavra, m.x, m.y, m.cor, dura))),
  /** A tela inteira vira papel e tinta, a imagem para, e cunhas apontam para o golpe. O ritmo pode recusar. */
  quadrinho: agir({ escuro: true, oco: 70, cunhas: 26 }, ({ escuro, oco, cunhas }, m) => {
    if (m.palco.encher(m.cor, escuro) && cunhas > 0) m.palco.cunhas(m.x, m.y, oco, escuro ? PAPEL : TINTA, cunhas);
  }),
  tranco: agir({ forca: 3, para: 'golpe' }, ({ forca, para }, m) => m.palco.chutar(para === 'golpe' ? m.rumo : para === 'cima' ? -Math.PI / 2 : Math.PI / 2, forca), { para: ['golpe', 'cima', 'baixo'] }),
  corpos: agir({ raio: 0.7, para: 0.05, treme: 4, sobe: 0, vulto: 'tinta', tempoDoVulto: 0.12, empurra: 1 }, ({ raio, vulto, tempoDoVulto, ...resto }, m) =>
    m.palco.bater(m.noMapa.x, m.noMapa.z, raio, { ...(resto as GolpeNoCorpo), ...(vulto !== 'nenhum' && { vulto: vulto as Vulto, tempoDoVulto }) }), { vulto: ['tinta', 'papel', 'nenhum'] }),
  som: agir({ qual: 'traco', forca: 1 }, ({ qual, forca }, m) => m.palco.tocar(qual as Som, forca), { qual: SONS }),
  /** Um carimbo que tem a sua própria animação. */
  carimbo: agir({ qual: 'espinhos', dura: 1 }, ({ qual, dura }, m) => (qual === 'onda' ? m.palco.subirOnda(m.x, m.chao, dura, m.cor) : m.palco.espinhar(m.x, m.chao, dura, m.cor)), { qual: ['espinhos', 'onda'] }),
  /** Rolos de fogo que saem em leque, até `raio` metros. */
  baforada: agir({ quantos: 44, abre: 0.85, raio: 3.2 }, ({ quantos, abre, raio }, m) => m.palco.soltarRolos(quantos * (m.continua ? m.segundos * m.fartura : 1), m.noMapa, abre, raio, m.cor)),

  // --- Pinceladas --------------------------------------------------------------------------------------

  /** Um círculo de uma pincelada só, que não se fecha. */
  circulo: desenhar({ raio: 1.5, grosso: 8, giro: 0.6, fecha: 0.9, papel: true, emPe: false }, ({ raio, grosso, giro, fecha, papel, emPe }, m) =>
    m.palco.enso(m.x, emPe ? m.y : m.chao, raio * METRO, grosso, m.cor, giro + (m.continua ? m.semente * 2.1 : 0), { fecha, papel, pincel: emPe ? m.palco.noAr : m.palco.noChao, deitado: emPe ? 1 : 0.5 })),
  /** Um arco largo no ar, que varre de um lado ao outro na direção do golpe. */
  foice: desenhar({ raio: 2.6, grosso: 22, abre: 3.4, deitada: 0.5, cauda: 0.75 }, ({ raio, grosso, abre, deitada, cauda }, m) => {
    const ponta = Math.min(1, m.t * 2.4);
    const pe = Math.max(0, ponta - cauda, (m.t - 0.45) * 1.8);
    if (ponta - pe < 0.02) return;
    m.palco.pincelada(Array.from({ length: 19 }, (_, k) => {
      const u = k / 18;
      const a = m.rumo + (pe + (ponta - pe) * u - 0.5) * abre;
      return { x: m.x + Math.cos(a) * raio * METRO, y: m.y + Math.sin(a) * raio * METRO * deitada, grosso: grosso * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62) ** 1.4 * (1 - m.t * 0.5) + 0.4 };
    }), m.cor);
  }),
  raio: desenhar({ grosso: 11, quebra: 1, trocas: 0 }, ({ grosso, quebra, trocas }, m) => relampago(m, grosso, trocas ? m.semente + Math.floor(m.palco.relogio * trocas) : m.semente, quebra)),
  /** Uma fita curva de um ponto ao outro. */
  fita: desenhar({ grosso: 6, arco: 24 }, ({ grosso, arco }, m) => {
    const [de, ate] = [Math.max(0, m.t * 1.5 - 0.5), Math.min(1, m.t * 2)];
    m.palco.pincelada(Array.from({ length: 9 }, (_, k) => {
      const u = de + ((ate - de) * k) / 8;
      return { x: m.x + (m.ate.x - m.x) * u, y: m.y + (m.ate.y - m.y) * u - Math.sin(u * Math.PI) * arco, grosso: grosso * Math.sin((k / 8) * Math.PI) + 0.5 };
    }), m.cor, { papel: false, folga: 1.8 });
  }),
  /** O rastro de uma coisa que anda: uma pincelada que afina. */
  rastro: desenhar({ grosso: 26, afina: 1.3, papel: false }, ({ grosso, afina, papel }, m) =>
    m.palco.pincelada(m.caminho.map((c, k) => ({ ...c, grosso: grosso * (1 - k / m.caminho.length) ** afina })).reverse(), m.cor, { papel })),
  /** Discos de tinta atrás de quem mergulha. */
  cauda: desenhar({ comprimento: 42, grosso: 6 }, ({ comprimento, grosso }, m) => {
    for (let k = 0; k < comprimento; k += 3) m.palco.noAr.disco(m.x - Math.cos(m.rumo) * k, m.y - Math.sin(m.rumo) * k - k * 0.25, grosso * (1 - k / comprimento), TINTA);
  }),
  /** Uma pincelada só que atravessa a tela: entra de uma vez e seca do começo para o fim. */
  feixe: desenhar({ largura: 30 }, ({ largura }, m) => {
    const { x, y, ate, t, cor } = m;
    const a = Math.atan2(ate.y - y, ate.x - x);
    const [c, s, longe] = [Math.cos(a), Math.sin(a), Math.hypot(ate.x - x, ate.y - y)];
    const meia = largura * (t < 0.1 ? 0.6 + t * 4 : 1 - ((t - 0.1) / 0.9) ** 3 * 0.75);
    const seco = Math.max(0, (t - 0.3) / 0.7);
    const folga = meia + 12;
    m.palco.noAr.pintar(Math.min(x, ate.x) - folga, Math.min(y, ate.y) - folga, Math.abs(ate.x - x) + folga * 2, Math.abs(ate.y - y) + folga * 2, (px, py) => {
      const ao = (px - x) * c + (py - y) * s;
      const lado = (py - y) * c - (px - x) * s;
      const largo = Math.abs(lado);
      if (largo > meia + 2 || ao < -meia * 0.5 || ao > longe) return undefined;
      const fio = Math.sin(lado * 1.9) * 0.5 + Math.sin(lado * 0.73 + 2) * 0.5;
      if (ao > longe * (0.9 + fio * 0.1)) return undefined;
      const u = Math.max(0, ao / longe);
      if (u < seco * (1.15 + fio * 0.5) - 0.12) return undefined;
      const boca = ao < meia ? Math.sqrt(Math.max(0, 1 - ((meia - ao) / (meia * 1.5)) ** 2)) : 1;
      const fundo = meia * boca * (1 - u ** 4 * 0.55) + Math.sin(ao * 0.09) * 1.6 - largo;
      if (fundo < 0 || (u > 0.55 && fio > 1.6 - u)) return undefined;
      return fundo < 4 ? TINTA : fundo < 7.5 ? COR_DA_TINTA[cor] : PAPEL;
    });
  }),
  /** Arcos que saem para os dois lados: o som que aparece. */
  arcos: desenhar({ de: 24, anda: 62, pares: 2, abre: 1.3, grosso: 5 }, ({ de, anda, pares, abre, grosso }, m) => {
    for (const lado of [-1, 1]) for (let k = 0; k < pares; k++) {
      const r = de + m.t * anda + k * 15;
      m.palco.pincelada(Array.from({ length: 8 }, (_, i) => {
        const a = (i / 7 - 0.5) * abre;
        return { x: m.x + lado * Math.cos(a) * r, y: m.y + Math.sin(a) * r, grosso: grosso * Math.cos(a * 2) * (1 - m.t) + 0.6 };
      }), m.cor, { folga: 1.4, papel: false });
    }
  }),
  /** Traços curtos que fogem do meio, em volta inteira. */
  grito: desenhar({ quantos: 14, de: 26, anda: 60, comprido: 24, grosso: 6 }, ({ quantos, de, anda, comprido, grosso }, m) => {
    for (let k = 0; k < quantos; k++) {
      const a = (k / quantos) * VOLTA;
      const d = de + m.t * anda + sorte(k, 4, m.semente) * 12;
      const ponta = (r: number, g: number) => ({ x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r * 0.7, grosso: g });
      m.palco.pincelada([ponta(d, 1), ponta(d + comprido, grosso * (1 - m.t) + 1)], m.cor, { papel: false, folga: 1.6 });
    }
  }),
  /** Dois vultos de tinta em pé, que se separam. */
  descola: desenhar({ afasta: 34, alto: 66, grosso: 11 }, ({ afasta, alto, grosso }, m) => {
    for (const lado of [-1, 1]) {
      const d = lado * afasta * (1 - (1 - m.t) ** 3);
      m.palco.pincelada([{ x: m.x + d, y: m.y - alto * 0.64, grosso: 1 }, { x: m.x + d * 1.15, y: m.y - alto * 0.1, grosso: grosso * (1 - m.t) + 1 }, { x: m.x + d, y: m.y + alto * 0.36, grosso: 1 }], m.cor, { papel: false });
    }
  }),
  /** Fiapos que sobem, soltos, em volta de um lugar. */
  fiapos: desenhar({ quantos: 6, largo: 56, sobe: 66, grosso: 5 }, ({ quantos, largo, sobe, grosso }, m) => {
    for (let k = 0; k < quantos; k++) {
      const u = (m.t * 1.3 + sorte(k, 2)) % 1;
      const [cx, cy] = [m.x + (sorte(k, 1) - 0.5) * largo, m.chao - u * sobe];
      m.palco.pincelada([{ x: cx, y: cy, grosso: 1 }, { x: cx + 3, y: cy - 10, grosso: grosso * (1 - u) }, { x: cx, y: cy - 20, grosso: 1 }], m.cor, { papel: false, folga: 1.5 });
    }
  }),
  /** Chuva de gravura: riscos finos e retos, todos no mesmo sentido. */
  chuva: desenhar({ quantos: 26, largo: 190, alto: 150, comprido: 30 }, ({ quantos, largo, alto, comprido }, m) => {
    for (let k = 0; k < quantos; k++) {
      const [x, y] = [m.x + (sorte(k, 1) - 0.5) * largo, m.chao + (sorte(k, 2) - 0.5) * 90 - alto + ((m.t * 2.2 + sorte(k, 3)) % 1) * alto];
      m.palco.noAr.linha(x + comprido * 0.23, y - comprido, x, y, TINTA, 2);
    }
  }),
  /** Um funil de vento: voltas de pincel, mais largas em cima, que giram e balançam. */
  funil: desenhar({ alto: 128, largo: 1.7, pe: 0.14, voltas: 12, grosso: 11, giro: 1.9, torto: 12 }, ({ alto, largo, pe, voltas, grosso, giro, torto }, m) => {
    const r = m.palco.relogio;
    const cresce = Math.min(1, m.tempo / 0.35);
    for (let k = 0; k < voltas; k++) {
      const u = (k + 0.5) / voltas;
      const raio = (pe + (largo - pe) * u ** 1.5) * METRO * cresce;
      const [cx, cy] = [m.x + Math.sin(r * 2.1 + u * 3.4) * torto * u, m.chao - u * alto * cresce];
      const de = -r * giro * VOLTA * (1.25 - u * 0.5) + k * 2.2;
      // Cada volta é um arco aberto: entre uma e outra se vê através do vento
      m.palco.pincelada(Array.from({ length: 11 }, (_, i) => {
        const a = de + (i / 10) * VOLTA * 0.68;
        return { x: cx + Math.cos(a) * raio, y: cy + Math.sin(a) * raio * 0.34, grosso: grosso * (0.5 + u * 0.7) * Math.sin(Math.min(1, (i / 10) * 1.2 + 0.1) * Math.PI * 0.8) + 0.6 };
      }), m.cor, { papel: k % 3 === 1, folga: 1.7 });
    }
  }),

  // --- No chão -----------------------------------------------------------------------------------------

  /** Rachaduras que nascem no meio e afinam. */
  rachas: desenhar({ raio: 2.4, quantas: 7, grosso: 2.4 }, ({ raio, quantas, grosso }, m) => {
    const abre = Math.min(1, m.tempo * 11);
    for (let k = 0; k < quantas; k++) {
      let a = ((k + sorte(k, 1, m.semente) * 0.7) / quantas) * VOLTA;
      let [cx, cy] = [m.x, m.chao];
      for (let j = 0; j < 5 * abre; j++) {
        const passo = ((raio * METRO) / 5) * (0.6 + 0.5 * sorte(k, j + 9, m.semente));
        const [nx, ny] = [cx + Math.cos(a) * passo, cy + (Math.sin(a) * passo) / 2];
        m.palco.noChao.linha(cx, cy, nx, ny, TINTA, Math.max(1, Math.round(grosso * (1 - j / 5) + 1)), m.t > 0.75 ? (1 - m.t) * 4 : 1);
        [cx, cy] = [nx, ny];
        a += (sorte(k, j, m.semente) - 0.5) * 1.3;
      }
    }
  }),
  /** Uma fenda reta, de um ponto ao outro. */
  fenda: desenhar({ grosso: 11 }, ({ grosso }, m) => {
    for (const [parte, tom] of [[1, TINTA], [0.45, COR_DA_TINTA[m.cor]], [0.18, PAPEL]] as const) m.palco.noChao.linha(m.x, m.chao, m.ate.x, m.ate.chao, tom, Math.max(1, Math.round(grosso * parte)));
  }),
  /** Um anel de pelo arrepiado. */
  serra: desenhar({ raio: 3, dentes: 22, ponta: 9, grosso: 3, tom: 'tinta' }, ({ raio, dentes, ponta, grosso, tom }, m) => {
    const r = raio * METRO;
    for (let i = 0; i < dentes * 2; i++) {
      const [a, b] = [(i / dentes / 2) * VOLTA, ((i + 1) / dentes / 2) * VOLTA];
      m.palco.noChao.linha(...em(m, a, r + (i % 2 ? ponta : 0)), ...em(m, b, r + (i % 2 ? 0 : ponta)), tomDe(tom as Tintura, m), grosso);
    }
  }, { tom: TINTURAS }),
  anel: desenhar({ raio: 0.45, grosso: 3, tom: 'tinta' }, ({ raio, grosso, tom }, m) => m.palco.noChao.anel(m.x, m.chao, raio * METRO, grosso, tomDe(tom as Tintura, m)), { tom: TINTURAS }),
  /** Braços de espiral, como redemoinho de gravura. */
  espiral: desenhar({ raio: 4.6, bracos: 3, aperta: 1.9, gira: 1.5 }, ({ raio, bracos, aperta, gira }, m) => {
    const r = raio * METRO;
    const relogio = m.palco.relogio;
    m.palco.noChao.pintar(m.x - r - 4, m.chao - r / 2 - 3, r * 2 + 8, r + 6, (a, b) => {
      const i = casaDaEspiral((a - m.x) / r, ((b - m.chao) * 2) / r);
      if (i < 0) return undefined;
      const u = ESPIRAL.longe[i]!;
      const beirada = 1 + 0.035 * ONDULA[(Math.floor(ESPIRAL.volta[i]! * 9 * 64 + relogio * 51) % 64 + 64) % 64]!;
      if (u > beirada) return undefined;
      if (u > beirada - 0.045 || u < 0.09) return TINTA;
      const w = ESPIRAL.volta[i]! * Math.round(bracos) + ESPIRAL.fundo[i]! * aperta + relogio * gira;
      const v = w - Math.floor(w);
      return v < 0.2 * (1.3 - u * 0.5) ? TINTA : v < 0.2 + 0.26 * u ? PAPEL : COR_DA_TINTA[m.cor];
    });
  }),
  /** Um floco a bico de pena, e não a pincel. */
  floco: desenhar({ raio: 4.4, pontas: 6, gira: 0.3 }, ({ raio, pontas, gira }, m) => {
    const r = raio * METRO;
    const ramo = (a: number, de: number, l1: number, ate: number, l2: number, miolo: number) => {
      m.palco.noChao.linha(...em(m, a, de, l1), ...em(m, a, ate, l2), TINTA, 3);
      m.palco.noChao.linha(...em(m, a, de, l1), ...em(m, a, ate, l2), miolo);
    };
    for (let k = 0; k < pontas; k++) {
      const a = (k / pontas) * VOLTA + m.palco.relogio * gira;
      ramo(a, r * 0.16, 0, r * 0.92, 0, PAPEL);
      for (const onde of [0.34, 0.54, 0.72]) for (const s of [-1, 1]) ramo(a, r * onde, 0, r * (onde + 0.14), s * r * (0.17 - onde * 0.08), COR_DA_TINTA[m.cor]);
    }
  }),
  /** Uma beirada em hachura: riscos curtos, todos para o mesmo lado. */
  hachura: desenhar({ raio: 4.4, quantos: 72, comprido: 0.1, gira: -0.08 }, ({ raio, quantos, comprido, gira }, m) => {
    const r = raio * METRO;
    for (let k = 0; k < quantos; k++) {
      const a = (k / quantos) * VOLTA + m.palco.relogio * gira;
      m.palco.noChao.linha(...em(m, a, r * (1 - 0.1 * sorte(k, 3))), ...em(m, a + 0.07, r * (1 - comprido - 0.07 * sorte(k, 5))), k % 3 ? TINTA : PAPEL, k % 3 ? 2 : 1);
    }
  }),
  /** O chão puxado para dentro em farpas. */
  farpas: desenhar({ raio: 3, quantas: 22, fundo: 0.4, grosso: 4.5, torce: 0.4 }, ({ raio, quantas, fundo, grosso, torce }, m) => {
    const passo = Math.floor(m.palco.relogio * 9);
    for (let k = 0; k < quantas; k++) {
      const a = ((k + sorte(k, passo)) / quantas) * VOLTA;
      const [p, q] = [em(m, a, raio * METRO), em(m, a + torce, raio * METRO * fundo)];
      m.palco.pincelada([{ x: p[0], y: p[1], grosso: 0.6 }, { x: q[0], y: q[1], grosso }], m.cor, { pincel: m.palco.noChao, papel: false, folga: 1.2 });
    }
  }),
  /** Até onde vai: uma linha suave no chão, das mesmas marcas do jogo. */
  cerco: desenhar({ raio: 2, gira: 0.5 }, ({ raio, gira }, m) => {
    const cor = COR_DA_TINTA[m.cor];
    m.marcas?.cerco(m.noMapa.x, m.noMapa.z, raio, m.palco.relogio * gira + m.semente, [cor >> 16, (cor >> 8) & 255, cor & 255], 0);
  }),
  /** Duas linhas que mostram por onde o golpe vai passar. */
  trilhos: desenhar({ largura: 1, grosso: 1 }, ({ largura, grosso }, m) => {
    const { dirX, dirZ } = m.noMapa;
    for (const s of [-1, 1]) {
      const [lx, ly] = [(-dirZ - dirX) * largura * s * 24, (-dirZ + dirX) * largura * s * 12];
      m.palco.noChao.linha(m.x + lx, m.chao + ly, m.ate.x + lx, m.ate.chao + ly, TINTA, Math.round(grosso), 0.8);
    }
  }),

  // --- No ar -------------------------------------------------------------------------------------------

  /** Duas fileiras de dentes que se fecham. */
  dentes: desenhar({ abre: 30, tamanho: 15, quantos: 7 }, ({ abre, tamanho, quantos }, m) => {
    const vao = abre * (1 - Math.min(1, m.t * 3.2));
    const some = m.t > 0.7 ? (1 - m.t) / 0.3 : 1;
    const meio = (Math.round(quantos) - 1) / 2;
    for (const s of [-1, 1]) for (let k = -meio; k <= meio; k++) {
      const [cx, pe] = [m.x + k * 9, m.y + s * (vao + 13 - k * k * 0.9)];
      const dente = tamanho * ((k + meio) % 2 ? 1 : 0.67) * some;
      for (const [folga, tom] of [[2.4, TINTA], [0, PAPEL]] as const) {
        for (let d = -folga * 0.6; d < dente + folga; d++) {
          const meia = Math.max(0.5, (1 - Math.max(0, d) / (dente + folga)) * 4.6 + folga);
          m.palco.noAr.linha(cx - meia, pe - s * d, cx + meia, pe - s * d, tom);
        }
      }
      m.palco.noAr.linha(cx - 5, pe + s * 2, cx + 5, pe + s * 2, COR_DA_TINTA[m.cor], 3, some);
    }
  }),
  /** Seis riscos finos que abrem: o instante em que congela. */
  estrela: desenhar({ pontas: 6, de: 6, anda: 20, comprido: 6 }, ({ pontas, de, anda, comprido }, m) => {
    for (let k = 0; k < pontas; k++) {
      const a = (k / pontas) * VOLTA + 0.26;
      const d = de + m.t * anda;
      for (const [tom, grosso] of [[TINTA, 3], [PAPEL, 1]] as const) m.palco.noAr.linha(...roda(m, a, d), ...roda(m, a, d + comprido + m.t * 6), tom, grosso, 1 - m.t * 0.4);
    }
  }),
  /** Triângulos que voam e giram: vidro, gelo, lasca. */
  cacos: desenhar({ quantos: 13, forca: 210, tamanho: 9, sobe: 90, cai: 660, fino: 0.6 }, ({ quantos, forca, tamanho, sobe, cai, fino }, m) => {
    for (let k = 0; k < quantos; k++) {
      const s = (n: number) => sorte(k, n, m.semente);
      const [a, v] = [s(1) * VOLTA, forca * (0.4 + 0.7 * s(2))];
      const [cx, cy] = [m.x + Math.cos(a) * v * m.tempo * (1 - m.t * 0.35), m.y + Math.sin(a) * v * m.tempo * 0.6 - sobe * m.tempo + (cai / 2) * m.tempo ** 2];
      const r = tamanho * (0.6 + s(3)) * (1 - m.t * 0.5);
      const gira = s(4) * 9 + m.tempo * 9;
      const canto = (n: number, folga: number): [number, number] => [cx + Math.cos(gira + n * 2.3) * (r + folga) * (n ? fino : 1.3), cy + Math.sin(gira + n * 2.3) * (r + folga) * (n ? fino : 1.3)];
      for (const [folga, tom] of [[2.2, TINTA], [0, k % 3 ? PAPEL : COR_DA_TINTA[m.cor]]] as const) triangulo(m.palco, canto(0, folga), canto(1, folga), canto(2, folga), tom);
    }
  }),
  /** Um corte em pé no papel, em forma de olho, que abre e fecha. */
  rasgo: desenhar({ largo: 15, alto: 46 }, ({ largo, alto }, m) => {
    const meia = largo * Math.sin(Math.min(1, m.t * 1.5) * Math.PI);
    if (meia < 0.5) return;
    m.palco.noAr.pintar(m.x - meia - 4, m.y - alto, meia * 2 + 8, alto * 2, (a, b) => {
      const v = (b - m.y) / alto;
      const fundo = meia * (1 - v * v) + Math.sin(b * 0.7) * 0.9 - Math.abs(a - m.x);
      return fundo < -3 || Math.abs(v) > 0.97 ? undefined : fundo < 0 ? TINTA : fundo < 3.5 ? COR_DA_TINTA[m.cor] : PAPEL;
    });
  }),
  /** Uma bola de três camadas. `buraco` põe a tinta no meio. */
  bola: desenhar({ raio: 6, buraco: false, pulsa: 0 }, ({ raio, buraco, pulsa }, m) => {
    const r = raio + Math.sin(m.palco.relogio * 9) * pulsa;
    const camadas = buraco ? ([[6, PAPEL], [3.5, COR_DA_TINTA[m.cor]], [0, TINTA]] as const) : ([[3, TINTA], [0, COR_DA_TINTA[m.cor]], [-3, PAPEL]] as const);
    for (const [mais, tom] of camadas) m.palco.noAr.disco(m.x, m.y, r + mais, tom);
  }),
  /** Riscos que correm para o meio. Oito desenhos por segundo, para não piscar. */
  juntam: desenhar({ quantos: 8, longe: 40, comprido: 14, grosso: 1 }, ({ quantos, longe, comprido, grosso }, m) => {
    const passo = Math.floor(m.palco.relogio * 8);
    for (let k = 0; k < quantos; k++) {
      const a = sorte(k, 1, passo) * VOLTA;
      const d = 24 + sorte(k, 2, passo) * longe;
      m.palco.noAr.linha(...roda(m, a, d), ...roda(m, a, d + comprido), TINTA, Math.round(grosso));
    }
  }),
  /** Um desenho pronto: bicho, totem, lâmina. `porSegundo` é a velocidade dele; sem `emRoda`, ele para no último quadro. */
  figura: desenhar({ qual: 'corvo', animacao: '', porSegundo: 12, emRoda: true, treme: 0 }, ({ qual, animacao, porSegundo, emRoda, treme }, m) => {
    const tempo = emRoda ? m.palco.relogio * porSegundo + m.semente * 2 : m.tempo * porSegundo;
    m.palco.figura(qual as NomeDeFigura, animacao, tempo, emRoda, m.x + (treme ? (Math.random() - 0.5) * treme : 0), m.y, m.chao, m.noMapa, m.cor);
  }, { qual: FIGURAS }),
  sombra: desenhar({ grande: false }, ({ grande }, m) => m.palco.sombrear(m.x, m.chao, grande)),
} as const;

export type NomeDePeca = keyof typeof PECAS;

function triangulo(palco: Palco, a: [number, number], b: [number, number], c: [number, number], tom: number): void {
  const [x0, y0] = [Math.min(a[0], b[0], c[0]), Math.min(a[1], b[1], c[1])];
  const lado = (p: [number, number], q: [number, number], x: number, y: number) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
  palco.noAr.pintar(x0, y0, Math.max(a[0], b[0], c[0]) - x0 + 1, Math.max(a[1], b[1], c[1]) - y0 + 1, (x, y) => {
    const [u, v, w] = [lado(a, b, x, y), lado(b, c, x, y), lado(c, a, x, y)];
    return (u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0) ? tom : undefined;
  });
}

/** A conta da espiral, feita uma vez: por pixel e por quadro ela pesaria. Vai de -1,1 a 1,1 nos dois lados. */
const LADO = 256;
const ESPIRAL = (() => {
  const criar = () => new Float32Array(LADO ** 2);
  const [longe, volta, fundo] = [criar(), criar(), criar()];
  for (let i = 0; i < longe.length; i++) {
    const [x, y] = [(((i % LADO) + 0.5) / LADO) * 2.2 - 1.1, ((Math.floor(i / LADO) + 0.5) / LADO) * 2.2 - 1.1];
    longe[i] = Math.hypot(x, y);
    volta[i] = Math.atan2(y, x) / VOLTA;
    fundo[i] = Math.log(longe[i]! + 0.05);
  }
  return { longe, volta, fundo };
})();
const ONDULA = Array.from({ length: 64 }, (_, i) => Math.sin((i / 64) * VOLTA));
function casaDaEspiral(x: number, y: number): number {
  const [c, l] = [Math.floor(((x + 1.1) / 2.2) * LADO), Math.floor(((y + 1.1) / 2.2) * LADO)];
  return c < 0 || l < 0 || c >= LADO || l >= LADO ? -1 : l * LADO + c;
}
