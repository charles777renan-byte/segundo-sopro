import type { EnteNaFoto } from '@segundo-sopro/rede';
import { PODERES, type Corrente, type Evento, type EventoDePoder, type Jogador } from '@segundo-sopro/sim';
import type { Vista } from '../rede/vista.ts';
import type { Tom } from './hora.ts';
import type { MapaDeLuz } from './mapaDeLuz.ts';

const FOGO: Tom = [1, 0.68, 0.3];
const OURO: Tom = [1, 0.82, 0.42];
const SOPRO: Tom = [0.36, 0.95, 0.88];
/** A luz fraca de quem joga. É clara e fria, para os lampiões continuarem sendo o que aquece a noite. */
const DE_QUEM_JOGA: Tom = [0.8, 0.88, 0.92];

/** De dia uma bola de fogo ainda clareia o chão, mas pouco. */
const PARTE_DE_DIA = 0.45;
/** Um bando inteiro queimando não precisa de uma luz para cada um. */
const MAXIMO_QUEIMANDO = 36;
/** Muitas explosões juntas não podem virar um clarão: a tela nunca pisca. */
const MAXIMO_DE_INSTANTES = 14;

interface Instante {
  x: number;
  z: number;
  raio: number;
  cor: Tom;
  forca: number;
  duracao: number;
  tempo: number;
}

const DA_CORRENTE: Readonly<Record<Corrente, Tom>> = { brasa: FOGO, mare: [0.45, 0.72, 1], vendaval: [0.55, 0.6, 1], raiz: [0.72, 0.9, 0.42], veu: [0.78, 0.5, 1], alvor: [1, 0.9, 0.6] };
/** O que um poder deixa no mundo também clareia em volta. */
const DOS_ENTES: Readonly<Partial<Record<EnteNaFoto['tipo'], { cor: Tom; raio: number; forca: number }>>> = {
  sino: { cor: DA_CORRENTE.alvor, raio: 5, forca: 0.5 },
  poco: { cor: DA_CORRENTE.mare, raio: 6, forca: 0.75 },
  lua: { cor: DA_CORRENTE.veu, raio: 3.6, forca: 0.7 },
  corvo: { cor: DA_CORRENTE.veu, raio: 1.8, forca: 0.25 },
  vacuo: { cor: DA_CORRENTE.vendaval, raio: 4, forca: 0.7 },
  semente: { cor: DA_CORRENTE.raiz, raio: 1.6, forca: 0.25 },
};
const DOS_MOMENTOS: Readonly<Partial<Record<EventoDePoder['tipo'], { corrente: Corrente; raio: number; duracao: number }>>> = {
  brotou: { corrente: 'raiz', raio: 4, duracao: 0.5 }, tocou: { corrente: 'alvor', raio: 7, duracao: 0.7 }, jorro: { corrente: 'mare', raio: 7, duracao: 0.7 },
  batida: { corrente: 'veu', raio: 3, duracao: 0.25 }, vacuo: { corrente: 'vendaval', raio: 6, duracao: 0.5 }, salto: { corrente: 'vendaval', raio: 4, duracao: 0.35 },
  quebrou: { corrente: 'mare', raio: 3.5, duracao: 0.4 }, feixe: { corrente: 'alvor', raio: 7, duracao: 0.6 }, rachou: { corrente: 'alvor', raio: 7, duracao: 0.7 },
};

const DAS_HABILIDADES: Readonly<Record<string, { cor: Tom; raio: number; forca: number; duracao: number }>> = {
  barreira: { cor: SOPRO, raio: 4.5, forca: 0.8, duracao: 0.7 },
  recuperar: { cor: SOPRO, raio: 5.5, forca: 0.9, duracao: 0.9 },
  teleporte: { cor: SOPRO, raio: 4.5, forca: 0.8, duracao: 0.55 },
  instinto: { cor: OURO, raio: 3.5, forca: 0.6, duracao: 0.6 },
};

/** As luzes que nascem da luta. Só lê o que já aconteceu: nada daqui muda o jogo. */
export function criarClaroes(mapa: Pick<MapaDeLuz, 'clarao' | 'limparClaroes'>): {
  ouvir(evento: Evento, dono: Jogador): void;
  limpar(): void;
  atualizar(vista: Pick<Vista, 'jogador' | 'outros' | 'projeteis' | 'zonas' | 'inimigos' | 'entes'>, aceso: number, segundos: number): void;
} {
  let instantes: Instante[] = [];
  let relogio = 0;
  const acender = ({ x, z }: { x: number; z: number }, cor: Tom, raio: number, forca: number, duracao: number) => {
    if (instantes.length < MAXIMO_DE_INSTANTES) instantes.push({ x, z, cor, raio, forca, duracao, tempo: 0 });
  };
  return {
    ouvir(evento, dono) {
      switch (evento.tipo) {
        case 'explosao':
          return acender(evento, FOGO, evento.raio * 2.3, 1.25, 0.55);
        case 'habilidade': {
          const luz = DAS_HABILIDADES[evento.id];
          if (luz) acender(evento.id === 'teleporte' ? dono : evento, luz.cor, luz.raio, luz.forca, luz.duracao);
          return;
        }
        case 'poder': {
          const { que } = evento;
          if (que.tipo === 'usou') return acender(que, DA_CORRENTE[PODERES[que.poder].corrente], 3.5, 0.6, 0.5);
          const luz = DOS_MOMENTOS[que.tipo];
          if (luz) acender(que, DA_CORRENTE[luz.corrente], luz.raio, 0.8, luz.duracao);
          return;
        }
        case 'queda':
          return acender(evento, SOPRO, 7, 1, 2);
        case 'levantou':
          return acender(evento, [0.7, 0.66, 1], 3, 0.6, 0.8);
        case 'rendeu':
          return acender(evento, OURO, 12, 1, 1.6);
        case 'consumo':
          if (evento.consumivel === 'pocaoDeSopro') return acender(evento, SOPRO, 3.5, 0.6, 0.7);
          if (evento.consumivel === 'oleoDeBrasa') return acender(evento, FOGO, 3.5, 0.7, 0.7);
      }
    },
    limpar: () => void (instantes = []),
    atualizar({ jogador, outros, projeteis, zonas, inimigos, entes }, aceso, segundos) {
      relogio += segundos;
      mapa.limparClaroes();
      const vale = PARTE_DE_DIA + (1 - PARTE_DE_DIA) * aceso;
      const deQuemAnda = (quem: Jogador, forca: number) => {
        if (quem.vida <= 0) return;
        mapa.clarao(quem.x, quem.z, 5.6, DE_QUEM_JOGA, forca * aceso);
        if (quem.barreira > 0) mapa.clarao(quem.x, quem.z, 3.4, SOPRO, 0.5 * vale);
        const { lobo, segurando, inverno } = quem.poderes;
        if (lobo > 0) mapa.clarao(quem.x, quem.z, 4, SOPRO, 0.7 * vale);
        if (inverno) mapa.clarao(quem.x, quem.z, 6, DA_CORRENTE.mare, 0.35 * vale);
        if (segurando?.poder === 'forno') mapa.clarao(quem.x + quem.olharX * 3, quem.z + quem.olharZ * 3, 6.5, FOGO, (1 + 0.1 * Math.sin(relogio * 20)) * vale);
        if (segurando?.poder === 'aurora') mapa.clarao(quem.x, quem.z, 3 + Math.min(2.5, segurando.tempo * 2), DA_CORRENTE.alvor, 0.9 * vale);
        if (quem.instinto > 0) mapa.clarao(quem.x, quem.z, 2.8, OURO, 0.35 * vale);
      };
      deQuemAnda(jogador, 0.36);
      for (const outro of outros) deQuemAnda(outro, 0.24);
      for (const { tipo, dono, x, z } of projeteis) {
        if (tipo === 'esfera') mapa.clarao(x, z, 5, FOGO, 1.05 * vale);
        else if (tipo === 'brasa') mapa.clarao(x, z, 2.8, FOGO, 0.6 * vale);
        else if (tipo === 'lagrima') mapa.clarao(x, z, 2.2, [0.72, 0.7, 1], 0.4 * vale);
        else if (dono > 0) mapa.clarao(x, z, 1.8, SOPRO, 0.3 * vale);
      }
      for (const { tipo, x, z, dirX, dirZ, tempo, duracao } of zonas) {
        const viva = Math.min(1, tempo / 0.2, (duracao - tempo) / 0.4);
        if (viva <= 0) continue;
        if (tipo === 'chamas') {
          for (let i = -1; i <= 1; i++) mapa.clarao(x + dirZ * i * 2.3, z - dirX * i * 2.3, 4.6, FOGO, (0.72 + 0.05 * Math.sin(relogio * 7 + i * 2)) * viva * vale);
        } else if (tipo === 'temporal') mapa.clarao(x, z, 5, SOPRO, 0.32 * viva * vale);
      }
      for (const { tipo, x, z } of entes) {
        const luz = DOS_ENTES[tipo];
        if (luz) mapa.clarao(x, z, luz.raio, luz.cor, luz.forca * vale);
      }
      let queimando = 0;
      for (const { queimando: resta, x, z } of inimigos) {
        if (resta <= 0 || ++queimando > MAXIMO_QUEIMANDO) continue;
        mapa.clarao(x, z, 2.5, FOGO, 0.42 * vale);
      }
      for (const luz of instantes) {
        luz.tempo += segundos;
        const t = luz.tempo / luz.duracao;
        if (t >= 1) continue;
        // Sobe em um instante e desce devagar: nunca é um estalo
        const forca = Math.min(1, t * 6) * (1 - t) * (1 - t) * 1.35;
        mapa.clarao(luz.x, luz.z, luz.raio, luz.cor, luz.forca * forca * vale);
      }
      if (instantes.length) instantes = instantes.filter((luz) => luz.tempo < luz.duracao);
    },
  };
}
