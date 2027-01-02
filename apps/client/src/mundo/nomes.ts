import { no } from '../bolsa/pecas.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA } from '../projecao.ts';
import type { Tela } from '../tela.ts';

const DURACAO_DA_FRASE = 3.2;

export interface Nomes {
  /** Chamar uma vez por quadro, antes de pôr os nomes. */
  comecar(): void;
  /** Um nome em cima de alguém. A chave é a mesma de um quadro para o outro. */
  por(chave: string, x: number, z: number, altura: number, texto: string, resto?: { titulo?: string | undefined; sinal?: '!' | '?' | undefined }): void;
  /** Uma frase solta no mundo, que sobe e some. */
  dizer(texto: string, x: number, z: number, altura: number): void;
  terminar(segundos: number): void;
  limpar(): void;
}

/** O que se escreve em cima das pessoas: letras da página, no lugar certo do mundo. */
export function criarNomes(caixa: HTMLElement, tela: Tela): Nomes {
  const feitos = new Map<string, { elemento: HTMLElement; dito: string; visto: boolean }>();
  let frases: { elemento: HTMLElement; x: number; z: number; altura: number; tempo: number }[] = [];
  const mover = (elemento: HTMLElement, x: number, z: number, altura: number) => {
    const ponto = paraTela(x, z);
    const { x: px, y: py } = tela.naPagina(ponto.x, ponto.y - altura * PIXELS_POR_METRO_DE_ALTURA);
    elemento.style.transform = `translate(${Math.round(px)}px, ${Math.round(py)}px)`;
  };
  return {
    comecar() {
      for (const nome of feitos.values()) nome.visto = false;
    },
    por(chave, x, z, altura, texto, { titulo, sinal } = {}) {
      let nome = feitos.get(chave);
      if (!nome) {
        nome = { elemento: no('p'), dito: '', visto: true };
        feitos.set(chave, nome);
        caixa.append(nome.elemento);
      }
      const dito = `${texto}|${titulo ?? ''}|${sinal ?? ''}`;
      if (nome.dito !== dito) {
        nome.dito = dito;
        nome.elemento.replaceChildren(...[sinal && no('b', {}, sinal), no('span', {}, texto), titulo && no('small', {}, titulo)].filter((parte) => !!parte));
      }
      nome.visto = true;
      mover(nome.elemento, x, z, altura);
    },
    dizer(texto, x, z, altura) {
      const elemento = no('q', {}, texto);
      caixa.append(elemento);
      frases.push({ elemento, x, z, altura, tempo: 0 });
    },
    terminar(segundos) {
      for (const [chave, { elemento, visto }] of feitos) {
        if (visto) continue;
        elemento.remove();
        feitos.delete(chave);
      }
      for (const frase of frases) {
        frase.tempo += segundos;
        mover(frase.elemento, frase.x, frase.z, frase.altura + frase.tempo * 0.25);
        frase.elemento.style.opacity = String(Math.min(1, frase.tempo * 4, (DURACAO_DA_FRASE - frase.tempo) * 2));
        if (frase.tempo >= DURACAO_DA_FRASE) frase.elemento.remove();
      }
      frases = frases.filter(({ tempo }) => tempo < DURACAO_DA_FRASE);
    },
    limpar() {
      feitos.clear();
      frases = [];
      caixa.replaceChildren();
    },
  };
}
