import type { Evento, Jogador } from '@segundo-sopro/sim';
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
  atualizar(vista: Pick<Vista, 'jogador' | 'outros' | 'projeteis' | 'zonas' | 'inimigos'>, aceso: number, segundos: number): void;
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
    atualizar({ jogador, outros, projeteis, zonas, inimigos }, aceso, segundos) {
      relogio += segundos;
      mapa.limparClaroes();
      const vale = PARTE_DE_DIA + (1 - PARTE_DE_DIA) * aceso;
      const deQuemAnda = (quem: Jogador, forca: number) => {
        if (quem.vida <= 0) return;
        mapa.clarao(quem.x, quem.z, 5.6, DE_QUEM_JOGA, forca * aceso);
        if (quem.barreira > 0) mapa.clarao(quem.x, quem.z, 3.4, SOPRO, 0.5 * vale);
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
