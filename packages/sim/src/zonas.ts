import { atravessa } from './colisao.ts';
import { DT, LIMITE_DE_ALVOS } from './constantes.ts';
import { NUMEROS } from './build.ts';
import { baterNoChao, ferirEmVolta, ferirInimigo, ferirJogador, type Golpe } from './dano.ts';
import { areaDa, FORCA_DE_NINGUEM, type Forca } from './ficha.ts';
import { FICHAS, type Inimigo } from './inimigos.ts';
import { pontoDaMira, type Jogador } from './jogador.ts';
import type { Mundo } from './mundo.ts';
import { abrir, estaAberto } from './vizinhanca.ts';

export const RAIO_DO_TEMPORAL = 3.2;
export const MEIA_LARGURA_DAS_CHAMAS = 3.5;
const TEMPORAL = { duracao: 3, intervalo: 0.25, dano: 8, lento: 0.5, repetido: true };
const CHAMAS = { duracao: 3.2, intervalo: 0.2, velocidade: 4.5, meiaEspessura: 0.9 };
/** O fogo que a Esfera deixa no chão. */
const RESCALDO = { intervalo: 0.5, dano: 4, queima: true, repetido: true, parteDoRaio: 0.8 };
/** Nuvem viva: metros por segundo atrás da mira. */
const PASSO_DA_NUVEM = { velocidade: 2.6, alcance: 14 };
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
  tipo: 'temporal' | 'chamas' | 'rescaldo' | TipoDeAmeaca;
  /** Id do jogador que a criou, ou zero se foi um inimigo. */
  dono: number;
  x: number;
  z: number;
  xAnterior: number;
  zAnterior: number;
  /** Para onde as chamas andam. */
  dirX: number;
  dirZ: number;
  /** O raio do círculo, ou metade da largura das chamas. */
  raio: number;
  tempo: number;
  duracao: number;
  proximoPulso: number;
  /** De quem a criou, naquela hora: trocar de arma não muda a área que já caiu. */
  golpe: Forca;
  /** Das ameaças: quanto o dano vale, quem a linha segue e se ela derruba pilares. */
  forca: number;
  alvo: number;
  quebra: boolean;
}

export function cairTemporal(mundo: Mundo, dono: number, x: number, z: number, golpe: Forca): void {
  const duracao = TEMPORAL.duracao + golpe.ficha.habilidades.temporal.duracao;
  criarZona(mundo, 'temporal', dono, x, z, 0, 0, duracao, { golpe, raio: RAIO_DO_TEMPORAL * areaDa(golpe, 'temporal') });
}

export function acenderChamas(mundo: Mundo, { id, x, z, olharX, olharZ }: Jogador, golpe: Forca): void {
  const duas = golpe.ficha.tem.has('duasMuralhas');
  const duracao = CHAMAS.duracao + golpe.ficha.habilidades.chamas.duracao;
  const raio = MEIA_LARGURA_DAS_CHAMAS * areaDa(golpe, 'chamas');
  const dela = duas ? { ...golpe, fator: golpe.fator * NUMEROS.duasMuralhas.dano } : golpe;
  for (const lado of duas ? [1, -1] : [1]) {
    const [dirX, dirZ] = [olharX * lado, olharZ * lado];
    criarZona(mundo, 'chamas', id, x + dirX * 1.5, z + dirZ * 1.5, dirX, dirZ, duracao, { golpe: dela, raio });
  }
}

export function deixarRescaldo(mundo: Mundo, dono: number, x: number, z: number, raio: number, golpe: Forca): void {
  criarZona(mundo, 'rescaldo', dono, x, z, 0, 0, NUMEROS.rescaldo.tempo, { golpe, raio: raio * RESCALDO.parteDoRaio });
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
  mundo.zonas.push({ id, tipo, dono, x, z, xAnterior: x, zAnterior: z, dirX, dirZ, tempo: 0, duracao, raio: 0, proximoPulso: 0, golpe: FORCA_DE_NINGUEM, forca: 1, alvo: 0, quebra: false, ...resto });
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
        ferirJogador(mundo, jogador, dano, undefined, true);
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
        if (distancia < alcance + jogador.raio && dentro) ferirJogador(mundo, jogador, dano, undefined, true);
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
    else if (!guardado) ferirJogador(mundo, jogador, dano, undefined, true);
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
      apressarQuemAtravessa(mundo, zona);
    } else if (zona.tipo === 'temporal' && zona.golpe.ficha.tem.has('nuvemViva')) seguirAMira(mundo, zona);
    zona.tempo += DT;
    zona.proximoPulso -= DT;
    if (zona.proximoPulso > 0) continue;
    if (zona.tipo === 'temporal') {
      zona.proximoPulso += TEMPORAL.intervalo;
      ferirEmVolta(mundo, zona.dono, { ...TEMPORAL, forca: zona.golpe, ...puxando(zona, 'temporal') }, zona.x, zona.z, zona.raio);
    } else if (zona.tipo === 'rescaldo') {
      zona.proximoPulso += RESCALDO.intervalo;
      // É da Esfera, mas não conta como outro golpe dela: sem isto, o Laço e a Rajada valeriam a cada pulso
      ferirEmVolta(mundo, zona.dono, { ...RESCALDO, forca: { ...zona.golpe, origem: 'reacao' } }, zona.x, zona.z, zona.raio);
    } else {
      zona.proximoPulso += CHAMAS.intervalo;
      queimarFaixa(mundo, zona);
    }
  }
  mundo.zonas = mundo.zonas.filter((zona) => zona.tempo < zona.duracao);
}

const puxando = ({ x, z, golpe }: Zona, id: 'temporal' | 'chamas') => golpe.ficha.habilidades[id].entalhes.has('puxar') && { puxa: { x, z, quanto: 0.5 } };

function seguirAMira({ jogadores }: Mundo, zona: Zona): void {
  const dono = jogadores.find(({ id, vida }) => id === zona.dono && vida > 0);
  if (!dono) return;
  const para = pontoDaMira(dono, PASSO_DA_NUVEM.alcance);
  const [dx, dz] = [para.x - zona.x, para.z - zona.z];
  const longe = Math.hypot(dx, dz);
  const passo = Math.min(longe, PASSO_DA_NUVEM.velocidade * DT);
  if (longe < 0.05) return;
  zona.x += (dx / longe) * passo;
  zona.z += (dz / longe) * passo;
}

/** A Passagem: quem acendeu a muralha corre mais depois de atravessá-la. */
function apressarQuemAtravessa({ jogadores }: Mundo, zona: Zona): void {
  if (!zona.golpe.ficha.tem.has('passagem')) return;
  const dono = jogadores.find(({ id }) => id === zona.dono);
  if (dono && naFaixa(zona, dono)) dono.ligeiro = Math.max(dono.ligeiro, NUMEROS.passagem.tempo);
}

function naFaixa({ x, z, dirX, dirZ, raio: meiaLargura }: Zona, quem: { x: number; z: number; raio: number }): boolean {
  const [dx, dz] = [quem.x - x, quem.z - z];
  return Math.abs(dx * dirX + dz * dirZ) <= CHAMAS.meiaEspessura + quem.raio && Math.abs(dx * dirZ - dz * dirX) <= meiaLargura + quem.raio;
}

function queimarFaixa(mundo: Mundo, zona: Zona): void {
  const { dono, dirX, dirZ, golpe: forca } = zona;
  const golpe = { ...QUEIMADURA, forca, ...puxando(zona, 'chamas') };
  let restam = LIMITE_DE_ALVOS;
  for (let i = mundo.inimigos.length - 1; i >= 0 && restam > 0; i--) {
    const inimigo = mundo.inimigos[i]!;
    if (!naFaixa(zona, inimigo)) continue;
    restam--;
    ferirInimigo(mundo, dono, inimigo, golpe, dirX, dirZ);
  }
}
