import { surgir, FICHAS, type Inimigo, type Visao } from './inimigos.ts';
import { frear, irPara, mudarDeEstado, olharPara } from './locomocao.ts';
import type { Mundo } from './mundo.ts';

const PERTO_DEMAIS = 7;
const LONGE_DEMAIS = 12;
/** Segundos de canto para levantar um morto. */
export const CANTO = 4;
const ALCANCE_DO_CANTO = 14;
const MAXIMO_DE_LEVANTADOS = 6;
/** Por quanto tempo um corpo ainda pode ser levantado. */
export const DURACAO_DO_CORPO = 25;
const PASSOS_POR_SEGUNDO = 60;

/** Quem caiu e ela ainda pode levantar. */
export interface Morto {
  tipo: Inimigo['tipo'];
  x: number;
  z: number;
  passo: number;
  casa: number;
}

/** Fica longe e canta. A cada 4 segundos, um morto por perto se levanta com metade da vida. */
export function agirComoRezadeira(rezadeira: Inimigo, mundo: Mundo, visao: Visao): void {
  const { jogador, distancia } = visao;
  const ficha = FICHAS.rezadeira;
  if (rezadeira.estado === 'cantando') {
    frear(rezadeira);
    olharPara(rezadeira, jogador.x, jogador.z);
    if (rezadeira.tempo < CANTO) return;
    levantar(mundo, rezadeira);
    return mudarDeEstado(rezadeira, 'recuperando');
  }
  if (rezadeira.estado === 'recuperando') {
    frear(rezadeira);
    if (rezadeira.tempo >= ficha.recuperacao) mudarDeEstado(rezadeira, 'perseguindo');
    return;
  }
  if (rezadeira.recarga <= 0 && distancia > PERTO_DEMAIS * 0.6 && escolherMorto(mundo, rezadeira)) return mudarDeEstado(rezadeira, 'cantando');
  if (distancia < PERTO_DEMAIS) return irPara(rezadeira, jogador.x, jogador.z, -ficha.velocidade);
  if (distancia > LONGE_DEMAIS) return irPara(rezadeira, visao.x, visao.z, ficha.velocidade);
  frear(rezadeira);
  olharPara(rezadeira, jogador.x, jogador.z);
}

function escolherMorto({ mortos, inimigos, passo }: Mundo, { id, x, z }: Inimigo): Morto | undefined {
  if (inimigos.filter((i) => i.fase === -id).length >= MAXIMO_DE_LEVANTADOS) return undefined;
  return mortos.find((m) => passo - m.passo < DURACAO_DO_CORPO * PASSOS_POR_SEGUNDO && Math.hypot(m.x - x, m.z - z) < ALCANCE_DO_CANTO);
}

function levantar(mundo: Mundo, rezadeira: Inimigo): void {
  const morto = escolherMorto(mundo, rezadeira);
  if (!morto) return;
  mundo.mortos = mundo.mortos.filter((m) => m !== morto);
  const { tipo, x, z } = morto;
  const vida = (FICHAS[tipo].vida * mundo.forca.vida) / 2;
  // A fase guarda quem o levantou: ela não passa de seis
  surgir(mundo, tipo, x, z, { vida, semSaque: true, casa: rezadeira.casa, alvo: rezadeira.alvo, fase: -rezadeira.id });
  mundo.eventos.push({ tipo: 'levantou', x, z });
}
