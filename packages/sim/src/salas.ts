import { cabe, promover } from './acampamentos.ts';
import { surgir, type TipoDeInimigo } from './inimigos.ts';
import { vidaMaxima } from './jogador.ts';
import type { Mundo } from './mundo.ts';
import { sortear } from './sorteio.ts';
import { abrir } from './vizinhanca.ts';

export type Leva = Partial<Record<TipoDeInimigo, number>>;
/** Um cômodo da fenda: tranca quando alguém entra e abre o próximo quando fica vazio. */
export interface FichaDeSala {
  nome: string;
  tipo: 'entrada' | 'luta' | 'escolha' | 'chefe';
  x: number;
  z: number;
  meiaLargura: number;
  meiaProfundidade: number;
  levas: readonly Leva[];
  /** Quantos da última leva são elites. */
  elites: number;
  /** De onde os inimigos saem. */
  bocas: readonly { x: number; z: number }[];
  /** Obstáculos que somem quando a sala fica vazia: a porta para a próxima. */
  portas: readonly number[];
}
export interface Sala extends FichaDeSala {
  estado: 'fechada' | 'lutando' | 'limpa';
  /** Quantas levas já saíram. */
  leva: number;
  escolha: 'bau' | 'fonte' | undefined;
}

/** Metros para dentro da porta até a sala acordar: ninguém luta com um pé fora. */
const DENTRO = 1.5;
const LONGE_DE_QUEM_ENTRA = 5;

export function criarSalas(fichas: readonly FichaDeSala[]): Sala[] {
  return fichas.map((ficha) => ({ ...ficha, estado: ficha.tipo === 'entrada' ? 'limpa' : 'fechada', leva: 0, escolha: undefined }));
}

export function avancarSalas(mundo: Mundo): void {
  mundo.salas.forEach((sala, i) => {
    if (sala.estado === 'limpa') return;
    if (sala.estado === 'fechada') {
      const entrou = mundo.jogadores.some(
        ({ x, z, vida }) => vida > 0 && Math.abs(x - sala.x) < sala.meiaLargura - DENTRO && Math.abs(z - sala.z) < sala.meiaProfundidade - DENTRO,
      );
      if (!entrou || (sala.tipo === 'escolha' && !sala.escolha)) return;
      sala.estado = 'lutando';
      mundo.eventos.push({ tipo: 'sala', qual: i, estado: 'lutando' });
      return chamarLeva(mundo, sala);
    }
    if (mundo.inimigos.some(({ estado }) => estado !== 'rendido')) return;
    if (sala.leva < sala.levas.length) return chamarLeva(mundo, sala);
    limpar(mundo, i);
  });
}

function limpar(mundo: Mundo, qual: number): void {
  const sala = mundo.salas[qual]!;
  sala.estado = 'limpa';
  abrir(mundo.arena, sala.portas);
  mundo.eventos.push({ tipo: 'sala', qual, estado: 'limpa' });
}

function chamarLeva(mundo: Mundo, sala: Sala): void {
  const leva = sala.levas[sala.leva++];
  if (!leva) return;
  const tipos = Object.entries(leva).flatMap(([tipo, quantos]) => new Array<TipoDeInimigo>(quantos).fill(tipo as TipoDeInimigo));
  const elites = sala.leva === sala.levas.length ? sala.elites : 0;
  tipos.forEach((tipo, i) => {
    const { x, z } = tipo === 'carrasco' ? sala : lugarPara(mundo, sala, i);
    const inimigo = surgir(mundo, tipo, x, z, { larX: x, larZ: z });
    // Os últimos da lista são os mais fortes de cada leva
    if (tipo !== 'carrasco' && i >= tipos.length - elites) promover(mundo, inimigo);
    if (tipo !== 'carrasco') mundo.eventos.push({ tipo: 'levantou', x, z });
  });
}

function lugarPara(mundo: Mundo, sala: Sala, i: number): { x: number; z: number } {
  const longe = (x: number, z: number) => mundo.jogadores.every((j) => Math.hypot(j.x - x, j.z - z) >= LONGE_DE_QUEM_ENTRA);
  for (let tentativa = 0; tentativa < 40; tentativa++) {
    const boca = sala.bocas[(i + tentativa) % sala.bocas.length]!;
    const espalha = 1 + tentativa * 0.1;
    const x = boca.x + (sortear(mundo) - 0.5) * 3 * espalha;
    const z = boca.z + (sortear(mundo) - 0.5) * 3 * espalha;
    const dentro = Math.abs(x - sala.x) < sala.meiaLargura - 0.7 && Math.abs(z - sala.z) < sala.meiaProfundidade - 0.7;
    if (dentro && cabe(mundo, x, z, 0.7) && (longe(x, z) || tentativa > 25)) return { x, z };
  }
  return sala.bocas[i % sala.bocas.length]!;
}

/** O baú chama um elite antes de abrir; a fonte cura todos na hora. Só um dos dois. Responde se valeu. */
export function escolherNaSala(mundo: Mundo, qual: number, escolha: 'bau' | 'fonte'): boolean {
  const sala = mundo.salas[qual];
  if (!sala || sala.tipo !== 'escolha' || sala.escolha) return false;
  sala.escolha = escolha;
  if (escolha === 'bau') return true;
  for (const jogador of mundo.jogadores) {
    if (jogador.vida <= 0) continue;
    const quanto = vidaMaxima(jogador) - jogador.vida;
    jogador.vida += quanto;
    jogador.pocoes = Math.min(3, jogador.pocoes + 1);
    mundo.eventos.push({ tipo: 'cura', jogador: jogador.id, x: jogador.x, z: jogador.z, quanto });
  }
  limpar(mundo, qual);
  return true;
}

/** A fenda acabou: o chefe se rendeu. */
export function fendaVencida({ salas }: Mundo): boolean {
  return salas.some(({ tipo, estado }) => tipo === 'chefe' && estado === 'limpa');
}
