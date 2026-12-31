import { Group } from 'three';
import type { Mundo, Projetil } from '@segundo-sopro/sim';
import { desenharFlechas, DIRECOES_DA_FLECHA, FLECHAS } from './arte/armas.ts';
import { desenharBrasa, QUADROS_DO_FOGO } from './arte/fogo.ts';
import { desenharSombra } from './arte/sombra.ts';
import { linhaDaDirecao } from './direcao.ts';
import type { Efeitos } from './efeitos.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from './projecao.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from './sprites.ts';

const CAPACIDADE = 300;
const ALTURA_DO_VOO = 0.85;

export interface DesenhoDosProjeteis {
  grupo: Group;
  atualizar(mundo: Mundo, fracao: number, segundos: number, efeitos: Efeitos): void;
}

export function criarProjeteis(): DesenhoDosProjeteis {
  const flechas = new LoteDeSprites(desenharFlechas(), CAPACIDADE);
  const brasas = new LoteDeSprites(desenharBrasa(12), CAPACIDADE);
  const esferas = new LoteDeSprites(desenharBrasa(26), 16);
  const sombras = new LoteDeSprites(desenharSombra(5), CAPACIDADE, { transparente: true });
  const lotes = [flechas, brasas, esferas, sombras];
  const grupo = new Group();
  grupo.add(...lotes.map((l) => l.malha));
  let relogio = 0;

  function linhaDaFlecha({ tipo, doJogador }: Projetil): number {
    if (tipo === 'flechaDividida') return FLECHAS.dividida;
    return doJogador ? FLECHAS.jogador : FLECHAS.inimiga;
  }

  return {
    grupo,
    atualizar(mundo, fracao, segundos, efeitos) {
      relogio += segundos;
      for (const lote of lotes) lote.limpar();
      for (const projetil of mundo.projeteis) {
        const x = projetil.xAnterior + (projetil.x - projetil.xAnterior) * fracao;
        const z = projetil.zAnterior + (projetil.z - projetil.zAnterior) * fracao;
        const tela = paraTela(x, z);
        const y = tela.y - ALTURA_DO_VOO * PIXELS_POR_METRO_DE_ALTURA;
        const quadroDoFogo = Math.floor(relogio * 16 + projetil.id) % QUADROS_DO_FOGO;
        sombras.por(tela.x, tela.y, 0, CAMADA_DAS_SOMBRAS);
        if (projetil.tipo === 'esfera') {
          esferas.por(tela.x, y, quadroDoFogo, tela.y);
          efeitos.faiscas(segundos * 130, x, z, ALTURA_DO_VOO, 0.35);
        } else if (projetil.tipo === 'brasa') {
          brasas.por(tela.x, y, quadroDoFogo, tela.y);
          efeitos.faiscas(segundos * 45, x, z, ALTURA_DO_VOO, 0.12);
        } else {
          const coluna = linhaDaDirecao(projetil.velX, projetil.velZ, DIRECOES_DA_FLECHA);
          flechas.por(tela.x, y, linhaDaFlecha(projetil) * DIRECOES_DA_FLECHA + coluna, tela.y);
        }
      }
      for (const lote of lotes) lote.enviar();
    },
  };
}
