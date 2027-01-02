import { Group } from 'three';
import { emAndamento, MORADORES, type Jornada } from '@segundo-sopro/historia';
import type { MapaPronto } from '@segundo-sopro/mapas';
import type { Jogador } from '@segundo-sopro/sim';
import type { Arte } from '../arte/carregar.ts';
import { quadroDe } from '../arte/folha.ts';
import { desenharSombra } from '../arte/sombra.ts';
import { paraTela } from '../projecao.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from '../sprites.ts';
import type { Nomes } from './nomes.ts';

/** Metros em que alguém olha para você, e em que se lê o nome. */
const OLHA = 5.5;
const LE_O_NOME = 11;
const ALTURA_DO_NOME = 2.15;
/** Parado, cada um olha para quem joga. */
const PARA_A_TELA = { x: 1, z: 1 };

export interface DesenhoDosMoradores {
  grupo: Group;
  atualizar(mapa: MapaPronto | undefined, jornada: Jornada | undefined, jogador: Jogador, segundos: number, nomes: Nomes): void;
}

export function criarMoradores(arte: Pick<Arte, 'moradores'>): DesenhoDosMoradores {
  const lote = new LoteDeSprites(arte.moradores, 32);
  const sombras = new LoteDeSprites(desenharSombra(16), 32, { transparente: true });
  const grupo = new Group();
  grupo.add(lote.malha, sombras.malha);
  let relogio = 0;
  return {
    grupo,
    atualizar(mapa, jornada, jogador, segundos, nomes) {
      relogio += segundos;
      lote.limpar();
      sombras.limpar();
      const meus = jornada ? emAndamento(jornada) : [];
      mapa?.moradores.forEach(({ id, x, z }, i) => {
        const tela = paraTela(x, z);
        const [dx, dz] = [jogador.x - x, jogador.z - z];
        const longe = Math.hypot(dx, dz);
        const olhar = longe < OLHA && longe > 0.3 ? { x: dx, z: dz } : PARA_A_TELA;
        lote.por(tela.x, tela.y, quadroDe(arte.moradores, id, relogio * 2.6 + i * 1.3, olhar));
        sombras.por(tela.x, tela.y, 0, CAMADA_DAS_SOMBRAS);
        const assunto = meus.find(({ passo }) => passo.tipo === 'falar' && passo.com === id);
        const sinal = !assunto ? undefined : assunto.andamento.passo === 0 ? '!' : '?';
        if (!sinal && longe > LE_O_NOME) return;
        const morador = MORADORES.find((m) => m.id === id);
        if (morador) nomes.por(`morador-${id}`, x, z, ALTURA_DO_NOME, longe > LE_O_NOME ? '' : morador.nome, { sinal, titulo: longe > OLHA ? undefined : morador.papel });
      });
      lote.enviar();
      sombras.enviar();
    },
  };
}
