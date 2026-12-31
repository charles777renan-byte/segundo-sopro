import { VAO_DA_VIDA } from '@segundo-sopro/arte/interface';
import { FICHAS, soproMaximo, vidaMaxima, type Jogador, type TipoDeArma, type TipoDeInimigo } from '@segundo-sopro/sim';
import type { Alvo } from './alvo.ts';
import { fraseDoMedidor, seguirRastro, VIDA_BAIXA } from './medidor.ts';
import { criarMedida, escrever, marcar, type EscreverNumeros } from './pecas.ts';

const CONJUNTOS: Record<TipoDeArma, string> = { espada: 'Guardião', arco: 'Caçador', cajado: 'Arcanista' };
const INIMIGOS: Record<TipoDeInimigo, string> = {
  rato: 'Rato de celeiro',
  espantalho: 'Espantalho',
  arqueiro: 'Desertor',
};

const achar = (seletor: string) => document.querySelector<HTMLElement>(seletor)!;

function criarBarra(elemento: HTMLElement, escreverNumeros: EscreverNumeros) {
  const numeros = elemento.querySelector('canvas')!;
  const [cheio, rastro, protegido] = ['--cheio', '--rastro', '--protegido'].map((nome) => criarMedida(elemento, nome));
  /** Em pixels inteiros da arte: a barra anda de um em um, e a página só muda quando ela anda. */
  const emPixels = (parte: number) => Math.round(Math.min(1, Math.max(0, parte)) * VAO_DA_VIDA.largura);
  let dita = '';
  return (valor: number, maximo: number, doRastro: number, extra = 0) => {
    cheio!(emPixels(valor / maximo));
    rastro!(emPixels(doRastro));
    protegido!(emPixels(extra / maximo));
    const frase = fraseDoMedidor(valor, maximo, extra);
    escreverNumeros(numeros, frase);
    if (frase === dita) return;
    dita = frase;
    elemento.setAttribute('aria-valuemax', String(maximo));
    elemento.setAttribute('aria-valuenow', String(Math.ceil(Math.max(0, valor))));
    elemento.setAttribute(
      'aria-valuetext',
      `${Math.ceil(Math.max(0, valor))} de ${maximo}${extra > 0 ? `, mais ${Math.ceil(extra)} de barreira` : ''}`,
    );
  };
}

/** Seu retrato, com Vida e Sopro. */
export function criarQuadroDoJogador(retratos: Record<string, string>, escreverNumeros: EscreverNumeros) {
  const [vida, sopro] = ['#vida', '#sopro'].map(achar) as [HTMLElement, HTMLElement];
  const [nome, retrato] = ['#voce .nome', '#voce .retrato'].map(achar) as [HTMLElement, HTMLElement];
  const [mostrarVida, mostrarSopro] = [criarBarra(vida, escreverNumeros), criarBarra(sopro, escreverNumeros)];
  const rastros = { vida: 1, sopro: 1 };
  let arma: TipoDeArma | undefined;

  return {
    atualizar(jogador: Jogador, segundos: number) {
      const [vidaCheia, soproCheio] = [vidaMaxima(jogador), soproMaximo(jogador)];
      const parte = jogador.vida / vidaCheia;
      rastros.vida = seguirRastro(rastros.vida, parte, segundos);
      rastros.sopro = seguirRastro(rastros.sopro, jogador.sopro / soproCheio, segundos);
      mostrarVida(jogador.vida, vidaCheia, rastros.vida, jogador.barreira);
      mostrarSopro(jogador.sopro, soproCheio, rastros.sopro);
      marcar(vida, 'data-baixa', parte < VIDA_BAIXA);
      if (jogador.equipamento.arma === arma) return;
      arma = jogador.equipamento.arma;
      nome.textContent = CONJUNTOS[arma];
      retrato.style.backgroundImage = retratos[arma]!;
    },
    /** O Sopro pisca quando não dá para usar o que foi pedido. */
    faltouSopro: () => void sopro.animate([{ filter: 'brightness(2.2)' }, { filter: 'none' }], { duration: 350 }),
  };
}

/** O inimigo perto da mira. */
export function criarQuadroDoAlvo(retratos: Record<string, string>, escreverNumeros: EscreverNumeros) {
  const quadro = achar('#alvo');
  const [nome, retrato] = ['#alvo .nome', '#alvo .retrato'].map(achar) as [HTMLElement, HTMLElement];
  const mostrarVida = criarBarra(achar('#vida-do-alvo'), escreverNumeros);
  let tipo: TipoDeInimigo | undefined;

  return {
    atualizar(alvo: Alvo | undefined) {
      marcar(quadro, 'hidden', !alvo);
      if (!alvo) return;
      mostrarVida(alvo.vida, FICHAS[alvo.inimigo.tipo].vida, alvo.rastro);
      if (alvo.inimigo.tipo === tipo) return;
      tipo = alvo.inimigo.tipo;
      escrever(nome, INIMIGOS[tipo]);
      retrato.style.backgroundImage = retratos[tipo]!;
    },
  };
}
