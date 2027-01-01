import type { InimigoNaFoto } from '@segundo-sopro/rede';
import type { Vista } from '../rede/vista.ts';
import { seguirRastro } from './medidor.ts';

/** Metros em volta da mira. */
const ALCANCE = 1.6;
/** Vantagem de quem já é o alvo, em metros: sem ela, o quadro pularia entre dois inimigos colados. */
const APEGO = 0.5;
/** Segundos que o último alvo ainda aparece. */
const DESPEDIDA = 1.5;

export interface Alvo {
  inimigo: InimigoNaFoto;
  /** Nunca menor que zero. */
  vida: number;
  /** Parte da vida que o rastro mostra, de 0 a 1. */
  rastro: number;
}

/** O inimigo mais perto da mira. Só informa: não muda em quem o golpe acerta. */
export function criarAlvo() {
  let alvo: (Alvo & { semVer: number }) | undefined;

  return {
    atualizar({ inimigos, jogador }: Pick<Vista, 'inimigos' | 'jogador'>, segundos: number): Alvo | undefined {
      let perto: InimigoNaFoto | undefined;
      let menor = ALCANCE;
      for (const inimigo of inimigos) {
        const apego = inimigo === alvo?.inimigo ? APEGO : 0;
        const longe = Math.hypot(inimigo.x - jogador.miraX, inimigo.z - jogador.miraZ) - apego;
        if (longe < menor) [menor, perto] = [longe, inimigo];
      }
      // Sem ninguém na mira, o quadro é do chefe: a luta com ele é sempre o assunto
      perto ??= inimigos.find(({ tipo, estado }) => tipo === 'carrasco' && estado !== 'rendido');
      if (perto && perto !== alvo?.inimigo) alvo = { inimigo: perto, vida: 0, rastro: 0, semVer: 0 };
      if (!alvo) return undefined;
      alvo.semVer = perto ? 0 : alvo.semVer + segundos;
      if (alvo.semVer > DESPEDIDA) return (alvo = undefined);
      alvo.vida = Math.max(0, alvo.inimigo.vida);
      alvo.rastro = seguirRastro(alvo.rastro, alvo.vida / alvo.inimigo.vidaMaxima, segundos);
      return alvo;
    },
    limpar: () => (alvo = undefined),
  };
}
