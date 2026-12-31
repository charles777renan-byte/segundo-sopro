import { Group } from 'three';
import type { Mundo, Projetil } from '@segundo-sopro/sim';
import type { Arte } from './arte/carregar.ts';
import { quadroDe } from './arte/folha.ts';
import { desenharSombra } from './arte/sombra.ts';
import type { Efeitos } from './efeitos.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from './projecao.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from './sprites.ts';

const CAPACIDADE = 300;
/** Onde ficam a mão do arco e a brasa do cajado, em metros. */
const ALTURA_DA_ARMA = 1.2;
const ALTURA_DO_ALVO = 0.75;
const DURACAO_DA_DESCIDA = 0.3;
/** O que nasce mais longe do que isto veio de uma flecha que se dividiu, e já está embaixo. */
const PERTO_DO_JOGADOR = 2;

/** O tiro sai da arma e desce até a altura do bando, para não parecer que passa por cima dele. */
export function alturaDoVoo(idade: number): number {
  const t = Math.min(1, idade / DURACAO_DA_DESCIDA);
  return ALTURA_DA_ARMA + (ALTURA_DO_ALVO - ALTURA_DA_ARMA) * t * t * (3 - 2 * t);
}

export interface DesenhoDosProjeteis {
  grupo: Group;
  atualizar(mundo: Mundo, fracao: number, segundos: number, efeitos: Efeitos): void;
}

export function criarProjeteis(arte: Pick<Arte, 'flechas' | 'bolasDeFogo'>): DesenhoDosProjeteis {
  const flechas = new LoteDeSprites(arte.flechas, CAPACIDADE);
  const bolas = new LoteDeSprites(arte.bolasDeFogo, CAPACIDADE);
  const sombras = new LoteDeSprites(desenharSombra(8), CAPACIDADE, { transparente: true });
  const lotes = [flechas, bolas, sombras];
  const grupo = new Group();
  grupo.add(...lotes.map((l) => l.malha));
  let relogio = 0;
  /** Há quantos segundos cada tiro está no ar. As regras não contam, porque só o desenho usa. */
  let idades = new Map<number, number>();

  function idadeAoNascer({ doJogador, x, z }: Projetil, { jogador }: Mundo): number {
    const longe = Math.hypot(x - jogador.x, z - jogador.z) > PERTO_DO_JOGADOR;
    return doJogador && longe ? DURACAO_DA_DESCIDA : 0;
  }

  return {
    grupo,
    atualizar(mundo, fracao, segundos, efeitos) {
      relogio += segundos;
      for (const lote of lotes) lote.limpar();
      const agora = new Map<number, number>();
      for (const projetil of mundo.projeteis) {
        const { id, tipo, doJogador, velX, velZ } = projetil;
        const antes = idades.get(id);
        const idade = antes === undefined ? idadeAoNascer(projetil, mundo) : antes + segundos;
        agora.set(id, idade);
        const altura = alturaDoVoo(idade);
        const x = projetil.xAnterior + (projetil.x - projetil.xAnterior) * fracao;
        const z = projetil.zAnterior + (projetil.z - projetil.zAnterior) * fracao;
        const tela = paraTela(x, z);
        const y = tela.y - altura * PIXELS_POR_METRO_DE_ALTURA;
        const para = { x: velX, z: velZ };
        sombras.por(tela.x, tela.y, 0, CAMADA_DAS_SOMBRAS);
        if (tipo === 'esfera' || tipo === 'brasa') {
          bolas.por(tela.x, y, quadroDe(arte.bolasDeFogo, tipo, relogio * 16 + id, para), tela.y);
          const [quantas, espalha] = tipo === 'esfera' ? [110, 0.35] : [35, 0.12];
          efeitos.faiscas(segundos * quantas, x, z, altura, espalha);
        } else {
          const nome = tipo === 'flechaDividida' ? 'dividida' : doJogador ? 'jogador' : 'inimiga';
          flechas.por(tela.x, y, quadroDe(arte.flechas, nome, 0, para), tela.y);
        }
      }
      idades = agora;
      for (const lote of lotes) lote.enviar();
    },
  };
}
