import { podeUsar, type Jornada, type Luz, type Passo } from '@segundo-sopro/historia';
import type { IdDeMapa, MapaPronto } from '@segundo-sopro/mapas';
import type { Interacao, SalaNaFoto } from '@segundo-sopro/rede';
import { vidaMaxima, type Jogador } from '@segundo-sopro/sim';
import { ehMapa, MAPAS, portalPara } from '../mapas.ts';
import { MORADORES } from '@segundo-sopro/historia';

/** Um pouco menos do que o servidor aceita, para o pedido nunca ser recusado por um passo. */
const ALCANCE = { conversa: 3.4, uso: 2.9, coleta: 2.2, luz: 2.8, farol: 6, fenda: 4.5 };
const COLETAS = { cobre: 'Minerar cobre', ferro: 'Minerar ferro', linho: 'Colher linho', ervas: 'Colher ervas', la: 'Juntar lã' };
const USOS: readonly [comeco: string, texto: string][] = [
  ['enxada', 'Olhar a enxada'], ['vela', 'Acender a vela'], ['chave', 'Abrir o baú do posto'], ['alavanca', 'Puxar a alavanca'],
  ['bau', 'Abrir o baú: alguém o guarda'], ['fonte', 'Beber da fonte'], ['fim', 'Sair da fenda'],
];

export interface AlvoPerto {
  x: number;
  z: number;
  /** O que a tecla G faz agora. */
  texto: string;
  fazer: Interacao | { tipo: 'escolherFenda' };
}

export interface Arredores {
  mapa: MapaPronto;
  jogador: Jogador;
  jornada: Jornada;
  coletasVazias: ReadonlySet<number>;
  salas: readonly SalaNaFoto[];
  /** As luzes deste mapa que guardam um poder ainda não aprendido. */
  luzes: readonly Luz[];
}

/** O que a tecla G faria agora: o que estiver mais perto. O Farol é grande, e só ganha quando não há mais nada. */
export function oQueHaPerto({ mapa, jogador, jornada, coletasVazias, salas, luzes }: Arredores): AlvoPerto | undefined {
  if (jogador.vida <= 0) return undefined;
  let achado: AlvoPerto | undefined;
  let menor = Infinity;
  const olhar = (x: number, z: number, alcance: number, texto: string, fazer: AlvoPerto['fazer'], demora = 0) => {
    const longe = Math.hypot(x - jogador.x, z - jogador.z);
    if (longe > alcance || longe + demora >= menor) return;
    menor = longe + demora;
    achado = { x, z, texto, fazer };
  };
  for (const { id, x, z } of mapa.moradores) {
    const nome = MORADORES.find((m) => m.id === id)?.nome;
    if (nome) olhar(x, z, ALCANCE.conversa, `Falar com ${nome}`, { tipo: 'falar', com: id });
  }
  mapa.coletas.forEach(({ tipo, x, z }, qual) => {
    if (!coletasVazias.has(qual)) olhar(x, z, ALCANCE.coleta, COLETAS[tipo], { tipo: 'colher', qual });
  });
  // Aprender pede calma: com alguém atrás, o servidor recusa
  if (jogador.emCombate <= 0) for (const { poder, x, z } of luzes) olhar(x, z, ALCANCE.luz, 'Aprender o que a luz guarda', { tipo: 'aprender', poder });
  const ferido = jogador.vida < vidaMaxima(jogador) || jogador.pocoes < 3;
  for (const { id, x, z, tipo } of mapa.pontos) {
    if (tipo === 'farol' && ferido && jogador.emCombate <= 0) olhar(x, z, ALCANCE.farol, 'Descansar no Farol', { tipo: 'descansar' }, 10);
    if (tipo === 'fenda') olhar(x, z, ALCANCE.fenda, 'Entrar na Fenda de Caça', { tipo: 'escolherFenda' });
    if (tipo !== 'uso') continue;
    const daFenda = mapa.salas && podeNaFenda(id, mapa.salas, salas);
    if (mapa.salas ? daFenda : podeUsar(jornada, id)) {
      olhar(x, z, ALCANCE.uso, USOS.find(([comeco]) => id.startsWith(comeco))?.[1] ?? 'Usar', { tipo: 'usar', alvo: id });
    }
  }
  return achado;
}

function podeNaFenda(id: string, fichas: NonNullable<MapaPronto['salas']>, salas: readonly SalaNaFoto[]): boolean {
  if (id === 'fim') return salas[fichas.findIndex(({ tipo }) => tipo === 'chefe')]?.estado === 'limpa';
  const escolha = salas[fichas.findIndex(({ tipo }) => tipo === 'escolha')];
  return escolha !== undefined && !escolha.escolha;
}

export interface Destino {
  mapa: IdDeMapa;
  x: number;
  z: number;
}

/** Onde fica o que um passo do diário pede. Vazio quando pode ser em qualquer lugar. */
export function lugaresDoPasso(passo: Passo, feitos: readonly string[] = []): Destino[] {
  const achar = (lista: 'moradores' | 'pontos' | 'acampamentos', serve: (coisa: { id: string; tipo?: string }) => boolean): Destino[] =>
    Object.values(MAPAS).flatMap((mapa) => mapa[lista].filter(serve).map(({ x, z }) => ({ mapa: mapa.id as IdDeMapa, x, z })));
  switch (passo.tipo) {
    case 'falar':
      return achar('moradores', ({ id }) => id === passo.com);
    case 'restaurar':
      return achar('moradores', ({ id }) => id === 'gorete');
    case 'limpar':
      return achar('acampamentos', ({ id }) => id === passo.alvo);
    case 'chegar':
      return achar('pontos', ({ id }) => id === passo.alvo);
    case 'usar':
      return achar('pontos', ({ id }) => (passo.alvos ?? [passo.alvo]).includes(id) && !feitos.includes(id));
    case 'fenda':
      return achar('pontos', ({ tipo }) => tipo === 'fenda');
    default:
      return [];
  }
}

/** Para onde andar agora: o lugar mais perto neste mapa ou, se for em outro, o portal que leva até lá. */
export function rumo(lugares: readonly Destino[], aqui: string, { x, z }: { x: number; z: number }): { x: number; z: number } | undefined {
  const longe = (a: { x: number; z: number }) => Math.hypot(a.x - x, a.z - z);
  const daqui = lugares.filter(({ mapa }) => mapa === aqui).sort((a, b) => longe(a) - longe(b));
  if (daqui[0] || !ehMapa(aqui)) return daqui[0];
  const portais = lugares.map(({ mapa }) => portalPara(aqui, mapa)).filter((p) => p !== undefined);
  return portais.sort((a, b) => longe(a) - longe(b))[0];
}
