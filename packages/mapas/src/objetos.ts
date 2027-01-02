import { PREDIOS, type NomeDePredio } from '@segundo-sopro/arte/predios';
import type { TipoDeObstaculo } from '@segundo-sopro/sim';

export interface FichaDeObjeto {
  /** Onde está o desenho, entre as imagens do jogo. */
  folha: string;
  animacao: string;
  quadros: number;
  /** Metros que ele ocupa no chão. Zero não atrapalha ninguém. */
  largura: number;
  fundo: number;
  obstaculo: TipoDeObstaculo;
  /** A animação é movimento, e não variações do mesmo objeto. */
  mexe?: boolean;
  predio?: NomeDePredio;
}

const de = (folha: string) => (animacao: string, quadros: number, largura = 0, fundo = largura, obstaculo: TipoDeObstaculo = 'objeto', mexe = false): FichaDeObjeto =>
  ({ folha, animacao, quadros, largura, fundo, obstaculo, ...(mexe ? { mexe } : {}) });
const coisa = de('coisas');
const planta = de('arvoresNovas');
const portal = de('portais');
const pedaco = de('pedacos');
const muralha = de('muralha');

const predios = Object.fromEntries(
  (Object.entries(PREDIOS) as [NomeDePredio, (typeof PREDIOS)[NomeDePredio]][]).map(([nome, { largura, fundo, colunas }]) => [
    nome,
    { folha: `predios_${nome}`, animacao: 'fatias', quadros: colunas, largura, fundo, obstaculo: 'parede', predio: nome } satisfies FichaDeObjeto,
  ]),
) as Record<NomeDePredio, FichaDeObjeto>;

const SOLTOS = {
  barril: coisa('barril', 2, 0.7),
  caixote: coisa('caixote', 2, 0.9),
  carroca: coisa('carroca', 1, 1.8, 2.8),
  carrocaQuebrada: coisa('carrocaQuebrada', 1, 1.8, 2.8),
  poco: coisa('poco', 1, 1.6),
  banca: coisa('banca', 3, 2.8, 1.8),
  lapide: coisa('lapide', 3, 0.7, 0.4),
  caixao: coisa('caixao', 1, 0.9, 1.9),
  cepo: coisa('cepo', 1, 0.9),
  vela: coisa('vela', 2),
  barricada: coisa('barricada', 1, 2, 0.8, 'cerca'),
  tenda: coisa('tenda', 1, 2.6),
  fogueira: coisa('fogueira', 4, 0.9, 0.9, 'cerca', true),
  placa: coisa('placa', 1, 0.3),
  saco: coisa('saco', 2, 0.6),
  boneco: coisa('boneco', 1, 0.5),
  banco: coisa('banco', 1, 1.4, 0.5, 'cerca'),
  flores: coisa('flores', 2, 0.6),
  bandeira: coisa('bandeira', 4, 0.3, 0.3, 'objeto', true),
  paMoinho: coisa('paMoinho', 1, 2.6, 1, 'cerca'),
  pilar: coisa('pilar', 1, 1.6, 1.6, 'pilar'),
  pilarQuebrado: coisa('pilarQuebrado', 1),
  altar: coisa('altar', 1, 2, 1),
  mesa: coisa('mesa', 1, 3, 1.5, 'cerca'),
  bau: coisa('bau', 1, 1, 0.8),
  fonte: coisa('fonte', 1, 2.8),
  bigorna: coisa('bigorna', 1, 0.7),
  ossos: coisa('ossos', 1),

  arvore: planta('arvore', 4, 0.8),
  pinheiro: planta('pinheiro', 3, 0.8),
  morta: planta('morta', 3, 0.6),
  toco: planta('toco', 2, 0.7),
  arbusto: planta('arbusto', 4),
  milho: planta('milho', 3),
  espinheiro: planta('espinheiro', 2, 1),
  rocha: planta('rocha', 4, 1.2),

  portal: portal('portal', 8, 0, 0, 'objeto', true),
  portalZ: portal('portalZ', 8, 0, 0, 'objeto', true),
  portalFechado: portal('fechado', 1, 3, 1),
  portalFechadoZ: portal('fechadoZ', 1, 1, 3),
  fenda: portal('fenda', 8, 0, 0, 'objeto', true),

  muralhaX: muralha('aoLongoDeX', 4),
  muralhaZ: muralha('aoLongoDeZ', 4),
  muralhaCanto: muralha('canto', 1),
  cercaX: pedaco('cercaX', 3),
  cercaZ: pedaco('cercaZ', 3),
  muroX: pedaco('muroX', 4),
  muroZ: pedaco('muroZ', 4),
  paredeX: pedaco('paredeX', 4),
  paredeZ: pedaco('paredeZ', 4),
  portaX: pedaco('portaX', 1),
  portaZ: pedaco('portaZ', 1),
} satisfies Record<string, FichaDeObjeto>;

export const OBJETOS: Readonly<Record<string, FichaDeObjeto>> = { ...predios, ...SOLTOS };

/** Cenas pequenas, para haver sempre algo que ver no caminho. Metros a partir do meio. */
export const CENAS: Readonly<Record<string, readonly (readonly [tipo: string, dx: number, dz: number])[]>> = {
  carrocaVirada: [['carrocaQuebrada', 0, 0], ['saco', 1.9, 0.8], ['barril', -1.8, 1], ['caixote', 1.8, -1.4]],
  descanso: [['fogueira', 0, 0], ['banco', 0, 2], ['toco', -2, 0.3], ['saco', 2, -0.6]],
  tumulos: [['lapide', -1.5, 0], ['lapide', 0, 0], ['lapide', 1.5, 0], ['vela', 0, 1], ['flores', -1.5, 0.9], ['morta', 2.8, -1.4]],
  pocoVelho: [['poco', 0, 0], ['flores', 1.5, 0.8], ['caixote', -1.7, 0.4]],
  enxada: [['toco', 0, 0], ['saco', 1.3, 0.3], ['placa', -1.1, 0.6]],
  pedras: [['rocha', 0, 0], ['rocha', 1.9, 0.9], ['arbusto', -1.4, 0.8], ['arbusto', 0.8, 1.8]],
  forcado: [['caixao', 0, 0], ['vela', 1.1, 0.9], ['vela', -1.1, 0.9], ['ossos', 1.5, -1]],
  paCaida: [['paMoinho', 0, 0], ['arbusto', 2, 0.9], ['caixote', -2.1, 0.4]],
  velas: [['vela', -0.8, 0], ['vela', 0.8, 0], ['vela', 0, 0.9], ['ossos', 0, -1]],
  arvoreSo: [['arvore', 0, 0], ['banco', 0.4, 1.6], ['flores', -1.4, 0.9]],
  // Os acampamentos
  celeiroTomado: [['caixote', -5, -3], ['saco', -4, -4], ['barril', 5, -4], ['carrocaQuebrada', 6, 3], ['saco', 4.8, 4.9]],
  espantalhos: [['morta', -6, -5], ['cepo', 6, -4], ['ossos', -3, 5], ['placa', 5, 5]],
  saque: [['carroca', 0, -6], ['caixote', 3, -6], ['saco', -2.4, -5.4], ['fogueira', -5, 3], ['barril', 6, 2]],
  tendas: [['tenda', -6, -4], ['tenda', 6, -5], ['fogueira', 0, -6], ['barricada', 6.5, 5], ['caixote', -6, 2], ['bandeira', 0, -7.6]],
  sepulturas: [['lapide', -5, -4], ['lapide', -3, -5], ['lapide', 4, -5], ['lapide', 6, -3], ['vela', -4, -3], ['vela', 5, -3.6], ['caixao', -6, 2]],
  toca: [['rocha', -5, -4], ['rocha', -3.4, -5.4], ['ossos', -2, -3], ['ossos', 3, 2], ['toco', 6, -2]],
  reza: [['altar', 0, -6], ['vela', -1.6, -5.4], ['vela', 1.6, -5.4], ['lapide', -5, -3], ['lapide', 5, -3], ['morta', 6.6, -5.6]],
};
