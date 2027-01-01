import { separarFala } from '@segundo-sopro/historia';
import type { Novidade } from '@segundo-sopro/rede';
import { no } from '../bolsa/pecas.ts';

const NOMES: Record<string, string> = { voce: 'Você', antigo: 'O Antigo', carrasco: 'Carrasco de Halmere', sussurro: 'Sussurro' };
/** Milissegundos por fala: um mínimo, e mais um tanto por letra. */
const DURACAO = { minima: 2200, porLetra: 48 };
const DURACAO_DA_FAIXA = 4200;

export interface Legenda {
  mostrar(novidade: Novidade): void;
  /** Um nome de lugar no alto da tela. */
  anunciar(titulo: string, detalhe?: string): void;
  /** Esquece as faixas do lugar de onde se saiu. As vozes continuam: elas vêm junto. */
  limparFaixas(): void;
}

/** O que acontece sem parar o jogo: as vozes, embaixo, e as faixas do diário, no alto. */
export function criarLegenda(vozes: HTMLElement, faixa: HTMLElement): Legenda {
  let falas: string[] = [];
  let faixas: HTMLElement[] = [];
  let falando: ReturnType<typeof setTimeout> | undefined;
  let mostrando: ReturnType<typeof setTimeout> | undefined;

  function falar(): void {
    const fala = falas.shift();
    vozes.hidden = fala === undefined;
    if (fala === undefined) return void (falando = undefined);
    const { quem, texto } = separarFala(fala, '');
    vozes.replaceChildren(...(NOMES[quem] ? [no('b', { dados: { quem } }, NOMES[quem])] : []), no('span', {}, texto));
    falando = setTimeout(falar, DURACAO.minima + texto.length * DURACAO.porLetra);
  }

  function passar(): void {
    const proxima = faixas.shift();
    faixa.hidden = proxima === undefined;
    if (!proxima) return void (mostrando = undefined);
    faixa.replaceChildren(proxima);
    faixa.animate([{ opacity: 0, translate: '-50% 10px' }, { opacity: 1, translate: '-50% 0', offset: 0.08 }, { opacity: 1, translate: '-50% 0', offset: 0.88 }, { opacity: 0, translate: '-50% 0' }], DURACAO_DA_FAIXA);
    mostrando = setTimeout(passar, DURACAO_DA_FAIXA);
  }

  function enfileirar(titulo: string, ...linhas: (string | undefined)[]): void {
    faixas.push(no('div', {}, no('strong', {}, titulo), ...linhas.map((linha) => linha !== undefined && no('span', {}, linha))));
    if (!mostrando) passar();
  }

  return {
    mostrar({ falas: novas, missao, passo, premio }) {
      if (novas?.length) {
        falas.push(...novas);
        if (!falando) falar();
      }
      const ganhou = premio?.length ? premio.join(', ') : undefined;
      if (missao && passo) enfileirar(missao, passo);
      else if (missao) enfileirar(missao, 'Concluída', ganhou);
    },
    anunciar: (titulo, detalhe) => enfileirar(titulo, detalhe),
    limparFaixas() {
      clearTimeout(mostrando);
      mostrando = undefined;
      faixas = [];
      faixa.hidden = true;
    },
  };
}
