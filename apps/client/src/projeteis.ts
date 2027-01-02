import { Group } from 'three';
import type { ProjetilNaFoto } from '@segundo-sopro/rede';
import type { Arte } from './arte/carregar.ts';
import { quadroDe } from './arte/folha.ts';
import { desenharSombra } from './arte/sombra.ts';
import type { Efeitos } from './efeitos.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from './projecao.ts';
import type { Vista } from './rede/vista.ts';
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

type VistaDosTiros = Pick<Vista, 'projeteis' | 'jogador' | 'outros'>;

export interface DesenhoDosProjeteis {
  grupo: Group;
  atualizar(vista: VistaDosTiros, fracao: number, segundos: number, efeitos: Efeitos): void;
}

export function criarProjeteis(arte: Pick<Arte, 'flechas' | 'bolasDeFogo' | 'lagrima'>): DesenhoDosProjeteis {
  const flechas = new LoteDeSprites(arte.flechas, CAPACIDADE, { luz: 'propria' });
  const bolas = new LoteDeSprites(arte.bolasDeFogo, CAPACIDADE, { luz: 'propria' });
  const sombras = new LoteDeSprites(desenharSombra(8), CAPACIDADE, { transparente: true });
  const lagrimas = new LoteDeSprites(arte.lagrima, CAPACIDADE, { luz: 'propria' });
  const lotes = [flechas, bolas, lagrimas, sombras];
  const grupo = new Group();
  grupo.add(...lotes.map((l) => l.malha));
  let relogio = 0;
  /** Há quantos segundos cada tiro está no ar. As regras não contam, porque só o desenho usa. */
  let idades = new Map<number, number>();

  function idadeAoNascer({ dono, x, z }: ProjetilNaFoto, { jogador, outros }: VistaDosTiros): number {
    const autor = [jogador, ...outros].find(({ id }) => id === dono);
    const longe = autor && Math.hypot(x - autor.x, z - autor.z) > PERTO_DO_JOGADOR;
    return longe ? DURACAO_DA_DESCIDA : 0;
  }

  return {
    grupo,
    atualizar(vista, fracao, segundos, efeitos) {
      relogio += segundos;
      for (const lote of lotes) lote.limpar();
      const agora = new Map<number, number>();
      for (const projetil of vista.projeteis) {
        const { id, tipo, dono, velX, velZ } = projetil;
        const antes = idades.get(id);
        const idade = antes === undefined ? idadeAoNascer(projetil, vista) : antes + segundos;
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
        } else if (tipo === 'lagrima') {
          lagrimas.por(tela.x, y + Math.sin(relogio * 6 + id) * 2, quadroDe(arte.lagrima, 'voando', relogio * 8 + id), tela.y);
        } else if (tipo === 'onda') {
          // A Lâmina de Sopro é só um risco largo de Sopro: o desenho dela é feito de partículas
          const longe = Math.hypot(velX, velZ) || 1;
          for (const lado of [-0.8, -0.4, 0, 0.4, 0.8]) {
            const recuo = Math.abs(lado) * 0.5;
            efeitos.brilho(segundos * 45, x + (velZ * lado - velX * recuo) / longe, z - (velX * lado + velZ * recuo) / longe, 0.5);
          }
        } else {
          const nome = tipo === 'flechaDividida' ? 'dividida' : dono > 0 ? 'jogador' : 'inimiga';
          flechas.por(tela.x, y, quadroDe(arte.flechas, nome, 0, para), tela.y);
        }
      }
      idades = agora;
      for (const lote of lotes) lote.enviar();
    },
  };
}
