import type { Arena } from './arena.ts';
import { estaAberto } from './vizinhanca.ts';

// O mapa de direções é um só para todos os inimigos. Ele divide a arena em ladrilhos de 1 metro e
// guarda, para cada um, qual é o próximo ladrilho no caminho até o jogador. Só é refeito quando o
// jogador muda de ladrilho; cada inimigo apenas consulta, sem procurar caminho nenhum.

const DIRETO = -1;
const A_CALCULAR = -2;
/** Folga para cada lado ao decidir se dá para ir em linha reta, para ninguém raspar nas quinas. */
const FOLGA = 0.38;
const PASSO_DA_VISAO = 0.4;
/** Metros de caminho calculados em volta do jogador. Quem está mais longe não o persegue. */
const ALCANCE_DO_CAMINHO = 60;
const VIZINHOS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

export interface MapaDeDirecoes {
  colunas: number;
  linhas: number;
  /** Canto da arena onde começa o primeiro ladrilho. */
  origemX: number;
  origemZ: number;
  bloqueado: Uint8Array;
  custo: Float32Array;
  /**
   * Índice do próximo ladrilho, ou -1 quando dá para ir direto ao jogador. Cada ladrilho só é
   * calculado quando o primeiro inimigo pisa nele (-2 até lá), e os seguintes aproveitam.
   */
  proximo: Int32Array;
  /** Os obstáculos que já estavam abertos quando ele foi feito. */
  abertos: readonly number[] | undefined;
  /** Ladrilho onde o jogador estava na última vez que o mapa foi refeito. */
  alvo: number;
}

export function criarMapa(arena: Arena): MapaDeDirecoes {
  const colunas = Math.ceil(arena.meiaLargura * 2);
  const linhas = Math.ceil(arena.meiaProfundidade * 2);
  const mapa: MapaDeDirecoes = {
    colunas,
    linhas,
    origemX: -arena.meiaLargura,
    origemZ: -arena.meiaProfundidade,
    bloqueado: new Uint8Array(colunas * linhas),
    custo: new Float32Array(colunas * linhas),
    proximo: new Int32Array(colunas * linhas).fill(DIRETO),
    alvo: -1,
    abertos: arena.abertos,
  };
  for (const [i, o] of arena.obstaculos.entries()) {
    if (estaAberto(arena, i)) continue;
    const x0 = Math.floor(o.x - o.meiaLargura - mapa.origemX);
    const x1 = Math.ceil(o.x + o.meiaLargura - mapa.origemX);
    const z0 = Math.floor(o.z - o.meiaProfundidade - mapa.origemZ);
    const z1 = Math.ceil(o.z + o.meiaProfundidade - mapa.origemZ);
    for (let z = Math.max(0, z0); z < Math.min(linhas, z1); z++) mapa.bloqueado.fill(1, z * colunas + Math.max(0, x0), z * colunas + Math.min(colunas, x1));
  }
  return mapa;
}

export function atualizarMapa(mapa: MapaDeDirecoes, x: number, z: number): void {
  const alvo = ladrilhoEm(mapa, x, z);
  if (alvo === mapa.alvo) return;
  mapa.alvo = alvo;
  calcularCustos(mapa);
  mapa.proximo.fill(A_CALCULAR);
}

function calcularProximo(mapa: MapaDeDirecoes, i: number): number {
  const { alvo } = mapa;
  const direto =
    mapa.bloqueado[i] ||
    caminhoLivre(mapa, centroX(mapa, i), centroZ(mapa, i), centroX(mapa, alvo), centroZ(mapa, alvo));
  return direto ? DIRETO : melhorVizinho(mapa, i);
}

/** Para onde ir a partir de (x, z): o próprio alvo, se o caminho está livre, ou o próximo ladrilho. */
export function proximoPonto(
  mapa: MapaDeDirecoes,
  x: number,
  z: number,
  alvoX: number,
  alvoZ: number,
): { x: number; z: number; direto: boolean } {
  const ladrilho = ladrilhoEm(mapa, x, z);
  if (mapa.proximo[ladrilho] === A_CALCULAR) mapa.proximo[ladrilho] = calcularProximo(mapa, ladrilho);
  const proximo = mapa.proximo[ladrilho]!;
  if (proximo === DIRETO) return { x: alvoX, z: alvoZ, direto: true };
  return { x: centroX(mapa, proximo), z: centroZ(mapa, proximo), direto: false };
}

function calcularCustos(mapa: MapaDeDirecoes): void {
  const { custo, alvo } = mapa;
  custo.fill(Infinity);
  custo[alvo] = 0;
  const fila = [alvo];
  for (let lido = 0; lido < fila.length; lido++) {
    const atual = fila[lido]!;
    for (const [dx, dz] of VIZINHOS) {
      const vizinho = vizinhoLivre(mapa, atual, dx, dz);
      const novo = custo[atual]! + (dx && dz ? Math.SQRT2 : 1);
      if (vizinho === undefined || novo > ALCANCE_DO_CAMINHO || novo >= custo[vizinho]! - 1e-3) continue;
      custo[vizinho] = novo;
      fila.push(vizinho);
    }
  }
}

function melhorVizinho(mapa: MapaDeDirecoes, i: number): number {
  let melhor = DIRETO;
  let menor = Infinity;
  for (const [dx, dz] of VIZINHOS) {
    const vizinho = vizinhoLivre(mapa, i, dx, dz);
    if (vizinho === undefined) continue;
    const total = mapa.custo[vizinho]! + (dx && dz ? Math.SQRT2 : 1);
    if (total >= menor) continue;
    menor = total;
    melhor = vizinho;
  }
  return melhor;
}

/** Na diagonal, os dois lados também precisam estar livres: ninguém corta a quina de um muro. */
function vizinhoLivre(mapa: MapaDeDirecoes, i: number, dx: number, dz: number): number | undefined {
  const { colunas, linhas, bloqueado } = mapa;
  const x = (i % colunas) + dx;
  const z = Math.floor(i / colunas) + dz;
  if (x < 0 || z < 0 || x >= colunas || z >= linhas) return undefined;
  const vizinho = z * colunas + x;
  if (bloqueado[vizinho]) return undefined;
  if (dx && dz && (bloqueado[i + dx] || bloqueado[i + dz * colunas])) return undefined;
  return vizinho;
}

function caminhoLivre(mapa: MapaDeDirecoes, x0: number, z0: number, x1: number, z1: number): boolean {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const distancia = Math.hypot(dx, dz);
  if (distancia === 0) return true;
  const ladoX = (-dz / distancia) * FOLGA;
  const ladoZ = (dx / distancia) * FOLGA;
  const passos = Math.ceil(distancia / PASSO_DA_VISAO);
  for (let p = 0; p <= passos; p++) {
    const x = x0 + (dx * p) / passos;
    const z = z0 + (dz * p) / passos;
    if (mapa.bloqueado[ladrilhoEm(mapa, x + ladoX, z + ladoZ)]) return false;
    if (mapa.bloqueado[ladrilhoEm(mapa, x - ladoX, z - ladoZ)]) return false;
  }
  return true;
}

function ladrilhoEm(mapa: MapaDeDirecoes, x: number, z: number): number {
  const coluna = Math.max(0, Math.min(mapa.colunas - 1, Math.floor(x - mapa.origemX)));
  const linha = Math.max(0, Math.min(mapa.linhas - 1, Math.floor(z - mapa.origemZ)));
  return linha * mapa.colunas + coluna;
}

function centroX(mapa: MapaDeDirecoes, i: number): number {
  return (i % mapa.colunas) + 0.5 + mapa.origemX;
}

function centroZ(mapa: MapaDeDirecoes, i: number): number {
  return Math.floor(i / mapa.colunas) + 0.5 + mapa.origemZ;
}
