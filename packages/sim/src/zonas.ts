import type { Obstaculo } from './arena.ts';
import { DT } from './constantes.ts';
import { areaDe, baterNoChao, ferirEmVolta, ferirInimigo, ferirJogador, type Golpe } from './dano.ts';
import { FICHAS, type Inimigo } from './inimigos.ts';
import type { Jogador } from './jogador.ts';
import type { Mundo } from './mundo.ts';
import { abrir, estaAberto } from './vizinhanca.ts';

export const RAIO_DO_TEMPORAL = 3.2;
export const MEIA_LARGURA_DAS_CHAMAS = 3.5;
const TEMPORAL = { duracao: 3, intervalo: 0.25, dano: 8, lento: 0.5, repetido: true };
const CHAMAS = { duracao: 3.2, intervalo: 0.2, velocidade: 4.5, meiaEspessura: 0.9 };
const QUEIMADURA: Golpe = { dano: 7, empurrao: 3, queima: true, repetido: true };

/** Avisos dos inimigos: ficam no chão e só ferem no fim, uma vez. */
export type TipoDeAmeaca = 'vinganca' | 'corte' | 'sentenca' | 'cordas';
export const AMEACAS: Record<TipoDeAmeaca, { duracao: number; dano: number }> = {
  vinganca: { duracao: 2, dano: 24 },
  corte: { duracao: 0.8, dano: 20 },
  sentenca: { duracao: 3, dano: 70 },
  cordas: { duracao: 1, dano: 10 },
};
export const RAIO_DA_VINGANCA = 2.6;
export const RAIO_DAS_CORDAS = 2;
export const CORTE_DO_CARRASCO = { alcance: 4, abertura: (160 * Math.PI) / 180 };
export const SENTENCA = { comprimento: 26, meiaLargura: 1.2 };
/** A linha para de seguir um instante antes de cair. */
const TRAVA_DA_SENTENCA = 0.15;
const SEGUNDOS_PRESO = 1.5;
/** O último pilar sempre fica. */
const MAXIMO_DE_PILARES_QUEBRADOS = 3;

export function ehAmeaca(tipo: Zona['tipo']): tipo is TipoDeAmeaca {
  return tipo in AMEACAS;
}

/** Área no chão: as dos jogadores ferem inimigos de tempo em tempo; as dos inimigos são avisos. */
export interface Zona {
  id: number;
  tipo: 'temporal' | 'chamas' | TipoDeAmeaca;
  /** Id do jogador que a criou, ou zero se foi um inimigo. */
  dono: number;
  x: number;
  z: number;
  xAnterior: number;
  zAnterior: number;
  /** Para onde as chamas andam. */
  dirX: number;
  dirZ: number;
  tempo: number;
  duracao: number;
  proximoPulso: number;
  /** Das ameaças: quanto o dano vale, quem a linha segue e se ela derruba pilares. */
  forca: number;
  alvo: number;
  quebra: boolean;
}

export function cairTemporal(mundo: Mundo, dono: number, x: number, z: number): void {
  criarZona(mundo, 'temporal', dono, x, z, 0, 0, TEMPORAL.duracao);
}

export function acenderChamas(mundo: Mundo, { id, x, z, olharX, olharZ }: Jogador): void {
  criarZona(mundo, 'chamas', id, x + olharX * 1.5, z + olharZ * 1.5, olharX, olharZ, CHAMAS.duracao);
}

function criarZona(
  mundo: Mundo,
  tipo: Zona['tipo'],
  dono: number,
  x: number,
  z: number,
  dirX: number,
  dirZ: number,
  duracao: number,
  resto: Partial<Zona> = {},
): void {
  const id = mundo.proximoId++;
  mundo.zonas.push({ id, tipo, dono, x, z, xAnterior: x, zAnterior: z, dirX, dirZ, tempo: 0, duracao, proximoPulso: 0, forca: 1, alvo: 0, quebra: false, ...resto });
}

// --- As dos inimigos --------------------------------------------------------------------------------

function ameacar(mundo: Mundo, tipo: TipoDeAmeaca, x: number, z: number, dirX: number, dirZ: number, resto: Partial<Zona>): void {
  criarZona(mundo, tipo, 0, x, z, dirX, dirZ, AMEACAS[tipo].duracao, resto);
}

export function marcarVinganca(mundo: Mundo, x: number, z: number, forca: number): void {
  ameacar(mundo, 'vinganca', x, z, 0, 0, { forca });
}

export function marcarCorte(mundo: Mundo, { x, z, olharX, olharZ, forca }: Inimigo): void {
  ameacar(mundo, 'corte', x, z, olharX, olharZ, { forca });
}

export function marcarSentenca(mundo: Mundo, { x, z, olharX, olharZ, forca }: Inimigo, alvo: number, quebra: boolean): void {
  ameacar(mundo, 'sentenca', x, z, olharX, olharZ, { forca, alvo, quebra });
}

/** Um círculo embaixo do jogador e um de cada lado. */
export function marcarCordas(mundo: Mundo, { forca }: Inimigo, { x, z }: Jogador, angulo: number): void {
  for (const lado of [0, -1, 1]) {
    ameacar(mundo, 'cordas', x + Math.cos(angulo) * lado * 3.6, z + Math.sin(angulo) * lado * 3.6, 0, 0, { forca });
  }
}

export function apagarAmeacas(mundo: Mundo): void {
  for (const zona of mundo.zonas) if (ehAmeaca(zona.tipo)) zona.tempo = zona.duracao + DT;
}

function avancarAmeaca(mundo: Mundo, zona: Zona, tipo: TipoDeAmeaca): void {
  if (zona.tempo > zona.duracao) return;
  if (tipo === 'sentenca' && zona.tempo < zona.duracao - TRAVA_DA_SENTENCA) seguir(mundo, zona);
  zona.tempo += DT;
  if (zona.tempo < zona.duracao) return;
  const { x, z, dirX, dirZ, forca } = zona;
  const dano = AMEACAS[tipo].dano * forca;
  switch (tipo) {
    case 'vinganca':
      return baterNoChao(mundo, x, z, RAIO_DA_VINGANCA, dano);
    case 'cordas':
      mundo.eventos.push({ tipo: 'impacto', x, z, raio: RAIO_DAS_CORDAS });
      for (const jogador of mundo.jogadores) {
        if (Math.hypot(jogador.x - x, jogador.z - z) >= RAIO_DAS_CORDAS + jogador.raio || jogador.invulneravel > 0) continue;
        ferirJogador(mundo, jogador, dano);
        if (jogador.vida > 0) jogador.preso = SEGUNDOS_PRESO;
      }
      return;
    case 'corte': {
      const { alcance, abertura } = CORTE_DO_CARRASCO;
      mundo.eventos.push({ tipo: 'impacto', x: x + dirX * 2, z: z + dirZ * 2, raio: 2 });
      for (const jogador of mundo.jogadores) {
        const [dx, dz] = [jogador.x - x, jogador.z - z];
        const distancia = Math.hypot(dx, dz);
        const dentro = distancia < FICHAS.carrasco.raio + 0.5 || (dx * dirX + dz * dirZ) / distancia > Math.cos(abertura / 2);
        if (distancia < alcance + jogador.raio && dentro) ferirJogador(mundo, jogador, dano);
      }
      return;
    }
    case 'sentenca':
      return cumprirSentenca(mundo, zona, dano);
  }
}

function seguir({ jogadores }: Mundo, zona: Zona): void {
  const alvo = jogadores.find(({ id, vida }) => id === zona.alvo && vida > 0);
  if (!alvo) return;
  const [dx, dz] = [alvo.x - zona.x, alvo.z - zona.z];
  const distancia = Math.hypot(dx, dz);
  if (distancia < 0.1) return;
  zona.dirX = dx / distancia;
  zona.dirZ = dz / distancia;
}

/** O machado cai em linha. Quem está atrás de um pilar, ou de alguém com a Muralha, não recebe. */
function cumprirSentenca(mundo: Mundo, { x, z, dirX, dirZ, quebra }: Zona, dano: number): void {
  const { arena, jogadores } = mundo;
  mundo.eventos.push({ tipo: 'sentenca', x, z, dirX, dirZ });
  const usados = new Set<number>();
  const noCaminho = jogadores
    .map((jogador) => ({ jogador, longe: (jogador.x - x) * dirX + (jogador.z - z) * dirZ, lado: Math.abs((jogador.x - x) * dirZ - (jogador.z - z) * dirX) }))
    .filter(({ jogador, longe, lado }) => jogador.vida > 0 && longe > 0 && longe < SENTENCA.comprimento && lado < SENTENCA.meiaLargura + jogador.raio)
    .sort((a, b) => a.longe - b.longe);
  let guardado = false;
  for (const { jogador } of noCaminho) {
    const pilar = arena.obstaculos.findIndex((o, i) => o.tipo === 'pilar' && !estaAberto(arena, i) && atravessa(o, x, z, jogador.x, jogador.z));
    if (pilar >= 0) usados.add(pilar);
    else if (!guardado) ferirJogador(mundo, jogador, dano);
    if (jogador.muralha > 0) guardado = true;
  }
  if (!quebra) return;
  for (const pilar of usados) {
    const quebrados = arena.obstaculos.filter((o, i) => o.tipo === 'pilar' && estaAberto(arena, i)).length;
    if (quebrados >= MAXIMO_DE_PILARES_QUEBRADOS) return;
    abrir(arena, [pilar]);
    const { x: ondeX, z: ondeZ } = arena.obstaculos[pilar]!;
    mundo.eventos.push({ tipo: 'quebrou', x: ondeX, z: ondeZ });
  }
}

/** Se a linha entre dois pontos passa pelo obstáculo. */
function atravessa({ x, z, meiaLargura, meiaProfundidade }: Obstaculo, x0: number, z0: number, x1: number, z1: number): boolean {
  let [de, ate] = [0, 1];
  for (const [inicio, fim, centro, meia] of [[x0, x1, x, meiaLargura], [z0, z1, z, meiaProfundidade]] as const) {
    const anda = fim - inicio;
    if (Math.abs(anda) < 1e-6) {
      if (Math.abs(inicio - centro) > meia) return false;
      continue;
    }
    const [a, b] = [(centro - meia - inicio) / anda, (centro + meia - inicio) / anda];
    de = Math.max(de, Math.min(a, b));
    ate = Math.min(ate, Math.max(a, b));
  }
  return de <= ate;
}

export function avancarZonas(mundo: Mundo): void {
  for (const zona of mundo.zonas) {
    zona.xAnterior = zona.x;
    zona.zAnterior = zona.z;
    if (ehAmeaca(zona.tipo)) {
      avancarAmeaca(mundo, zona, zona.tipo);
      continue;
    }
    if (zona.tipo === 'chamas') {
      zona.x += zona.dirX * CHAMAS.velocidade * DT;
      zona.z += zona.dirZ * CHAMAS.velocidade * DT;
    }
    zona.tempo += DT;
    zona.proximoPulso -= DT;
    if (zona.proximoPulso > 0) continue;
    if (zona.tipo === 'temporal') {
      zona.proximoPulso += TEMPORAL.intervalo;
      ferirEmVolta(mundo, zona.dono, TEMPORAL, zona.x, zona.z, RAIO_DO_TEMPORAL * areaDe(mundo, zona.dono));
    } else {
      zona.proximoPulso += CHAMAS.intervalo;
      queimarFaixa(mundo, zona);
    }
  }
  mundo.zonas = mundo.zonas.filter((zona) => zona.tempo < zona.duracao);
}

function queimarFaixa(mundo: Mundo, { dono, x, z, dirX, dirZ }: Zona): void {
  const meiaLargura = MEIA_LARGURA_DAS_CHAMAS * areaDe(mundo, dono);
  for (let i = mundo.inimigos.length - 1; i >= 0; i--) {
    const inimigo = mundo.inimigos[i]!;
    const dx = inimigo.x - x;
    const dz = inimigo.z - z;
    if (Math.abs(dx * dirX + dz * dirZ) > CHAMAS.meiaEspessura + inimigo.raio) continue;
    if (Math.abs(dx * dirZ - dz * dirX) > meiaLargura + inimigo.raio) continue;
    ferirInimigo(mundo, dono, inimigo, QUEIMADURA, dirX, dirZ);
  }
}
