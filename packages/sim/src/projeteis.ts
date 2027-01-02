import { DEIXA_VOAR, type Arena } from './arena.ts';
import type { Corpo } from './colisao.ts';
import { DT } from './constantes.ts';
import { areaDe, ferirEmVolta, ferirInimigo, ferirJogador } from './dano.ts';
import type { Mundo } from './mundo.ts';
import { obstaculosPerto } from './vizinhanca.ts';

export type TipoDeProjetil = 'flecha' | 'flechaDividida' | 'brasa' | 'esfera' | 'lagrima';

export const VELOCIDADE_DA_LAGRIMA = 3.75;
export const ALCANCE_DA_LAGRIMA = 12;
/** Estes atravessam paredes. */
const FANTASMAS: ReadonlySet<TipoDeProjetil> = new Set(['lagrima']);

const FORMAS: Record<TipoDeProjetil, { raio: number; duracao: number; queima: boolean }> = {
  flecha: { raio: 0.15, duracao: 1.6, queima: false },
  flechaDividida: { raio: 0.2, duracao: 0.28, queima: false },
  brasa: { raio: 0.2, duracao: 0.9, queima: true },
  esfera: { raio: 0.35, duracao: 0.95, queima: true },
  // Lenta: some depois de 12 metros
  lagrima: { raio: 0.35, duracao: ALCANCE_DA_LAGRIMA / VELOCIDADE_DA_LAGRIMA, queima: false },
};

export const RAIO_DA_EXPLOSAO = 2.3;
const LEQUE = { flechas: 5, abertura: (56 * Math.PI) / 180, dano: 14, perfura: 2 };
const SAIDA = 0.6;

export interface Projetil extends Corpo {
  id: number;
  tipo: TipoDeProjetil;
  /** Id do jogador que atirou, ou zero se foi um inimigo. */
  dono: number;
  xAnterior: number;
  zAnterior: number;
  velX: number;
  velZ: number;
  dano: number;
  empurrao: number;
  comOleo: boolean;
  /** Quantos inimigos ainda atravessa. */
  perfura: number;
  /** Quem já foi atingido, para não ferir duas vezes ao atravessar. */
  atingidos: number[];
  /** Segundos até perder a força. */
  resta: number;
}

export interface Tiro {
  velocidade: number;
  dano: number;
  empurrao?: number;
  perfura?: number;
  comOleo?: boolean;
}

type Origem = Record<'x' | 'z' | 'olharX' | 'olharZ', number>;

export function atirar(mundo: Mundo, tipo: TipoDeProjetil, dono: number, quem: Origem, tiro: Tiro): void {
  const { olharX: dirX, olharZ: dirZ } = quem;
  const x = quem.x + dirX * SAIDA;
  const z = quem.z + dirZ * SAIDA;
  lancar(mundo, tipo, dono, x, z, dirX, dirZ, tiro, []);
  mundo.eventos.push({ tipo: 'disparo', projetil: tipo, jogador: dono, x, z, dirX, dirZ });
}

function lancar(
  mundo: Mundo,
  tipo: TipoDeProjetil,
  dono: number,
  x: number,
  z: number,
  dirX: number,
  dirZ: number,
  { velocidade, dano, empurrao = 0, perfura = 0, comOleo = false }: Tiro,
  atingidos: number[],
): void {
  const { raio, duracao } = FORMAS[tipo];
  mundo.projeteis.push({
    id: mundo.proximoId++,
    tipo,
    dono,
    x,
    z,
    raio,
    xAnterior: x,
    zAnterior: z,
    velX: dirX * velocidade,
    velZ: dirZ * velocidade,
    dano,
    empurrao,
    comOleo,
    perfura,
    atingidos,
    resta: duracao,
  });
}

export function avancarProjeteis(mundo: Mundo): void {
  const voando = mundo.projeteis;
  // A flecha dividida lança outras durante a volta: elas entram direto na lista nova
  mundo.projeteis = [];
  for (const projetil of voando) {
    projetil.xAnterior = projetil.x;
    projetil.zAnterior = projetil.z;
    projetil.x += projetil.velX * DT;
    projetil.z += projetil.velZ * DT;
    projetil.resta -= DT;
    const parou = projetil.dono > 0 ? acertarInimigos(mundo, projetil) : acertarJogador(mundo, projetil);
    const bateu = !parou && !FANTASMAS.has(projetil.tipo) && naParede(projetil.x, projetil.z, mundo.arena);
    if (!parou && !bateu && projetil.resta > 0) mundo.projeteis.push(projetil);
    else terminar(mundo, projetil, bateu);
  }
}

/** Responde se o projétil parou em alguém. */
function acertarInimigos(mundo: Mundo, projetil: Projetil): boolean {
  const { dono, x, z, raio, atingidos, velX, velZ, dano, empurrao, comOleo, tipo } = projetil;
  for (let i = mundo.inimigos.length - 1; i >= 0; i--) {
    const inimigo = mundo.inimigos[i]!;
    const alcance = raio + inimigo.raio;
    const dx = inimigo.x - x;
    const dz = inimigo.z - z;
    if (dx * dx + dz * dz > alcance * alcance || atingidos.includes(inimigo.id)) continue;
    if (tipo === 'esfera') return true;
    atingidos.push(inimigo.id);
    const velocidade = Math.hypot(velX, velZ);
    ferirInimigo(mundo, dono, inimigo, { dano, empurrao, comOleo, queima: FORMAS[tipo].queima }, velX / velocidade, velZ / velocidade);
    if (projetil.perfura-- <= 0) return true;
  }
  return false;
}

function acertarJogador(mundo: Mundo, { x, z, raio, dano }: Projetil): boolean {
  for (const jogador of mundo.jogadores) {
    if (jogador.vida <= 0 || jogador.invulneravel > 0) continue;
    if (Math.hypot(x - jogador.x, z - jogador.z) >= raio + jogador.raio) continue;
    ferirJogador(mundo, jogador, dano);
    return true;
  }
  return false;
}

function terminar(mundo: Mundo, projetil: Projetil, naParede: boolean): void {
  const { dono, x, z, tipo, dano, empurrao } = projetil;
  if (tipo === 'esfera') {
    const raio = RAIO_DA_EXPLOSAO * areaDe(mundo, dono);
    mundo.eventos.push({ tipo: 'explosao', x, z, raio });
    ferirEmVolta(mundo, dono, { dano, empurrao, queima: true }, x, z, raio);
    return;
  }
  mundo.eventos.push({ tipo: 'estilhaco', projetil: tipo, x, z });
  if (tipo === 'flechaDividida' && !naParede) abrirLeque(mundo, projetil);
}

function abrirLeque(mundo: Mundo, { dono, x, z, velX, velZ, atingidos }: Projetil): void {
  const velocidade = Math.hypot(velX, velZ);
  const centro = Math.atan2(velX, velZ);
  for (let i = 0; i < LEQUE.flechas; i++) {
    const angulo = centro + (i / (LEQUE.flechas - 1) - 0.5) * LEQUE.abertura;
    const tiro = { velocidade, dano: LEQUE.dano, empurrao: 4, perfura: LEQUE.perfura };
    lancar(mundo, 'flecha', dono, x, z, Math.sin(angulo), Math.cos(angulo), tiro, [...atingidos]);
  }
}

function naParede(x: number, z: number, arena: Arena): boolean {
  if (Math.abs(x) > arena.meiaLargura || Math.abs(z) > arena.meiaProfundidade) return true;
  return obstaculosPerto(arena, x, z).some(
    (o) => !DEIXA_VOAR.has(o.tipo) && Math.abs(x - o.x) < o.meiaLargura && Math.abs(z - o.z) < o.meiaProfundidade,
  );
}
