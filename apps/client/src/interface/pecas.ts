import { ALGARISMO } from '@segundo-sopro/arte/interface';
import type { FolhaAnimada } from '../arte/carregar.ts';
import { pixelsDoQuadro, quadroDe } from '../arte/folha.ts';

/** Um endereço de imagem por peça da folha, para o estilo da página usar. */
export function recortar(folha: FolhaAnimada): Record<string, string> {
  return Object.fromEntries(
    Object.keys(folha.animacoes).map((nome) => [nome, `url(${pintarQuadro(folha, nome).toDataURL()})`]),
  );
}

export function pintarQuadro(folha: FolhaAnimada, nome: string, paleta = 0): HTMLCanvasElement {
  const tela = document.createElement('canvas');
  tela.width = folha.larguraDoQuadro;
  tela.height = folha.alturaDoQuadro;
  const pixels = pixelsDoQuadro(folha, quadroDe(folha, nome), paleta);
  tela.getContext('2d')!.putImageData(new ImageData(pixels, tela.width, tela.height), 0, 0);
  return tela;
}

export type EscreverNumeros = (tela: HTMLCanvasElement, frase: string) => void;

/** Escreve algarismos, `+` e `/` em pixels. Só pinta de novo quando a frase muda. */
export function criarNumeros(folha: FolhaAnimada, cor: 'claro' | 'dourado'): EscreverNumeros {
  const desenhos = new Map(
    Object.keys(folha.animacoes).map((nome) => {
      const letra = nome === 'mais' ? '+' : nome === 'barra' ? '/' : nome;
      return [letra, pintarQuadro(folha, nome, cor === 'claro' ? 0 : 1)];
    }),
  );
  return (tela, frase) => {
    if (tela.dataset['frase'] === frase) return;
    tela.dataset['frase'] = frase;
    tela.width = frase.length * ALGARISMO.passo + 1;
    tela.height = ALGARISMO.altura;
    tela.style.setProperty('--largura', String(tela.width));
    const pincel = tela.getContext('2d')!;
    [...frase].forEach((letra, i) => pincel.drawImage(desenhos.get(letra)!, i * ALGARISMO.passo, 0));
  };
}

/** Só mexe na página quando algo muda: a interface é conferida em todo quadro. */
export function escrever(elemento: HTMLElement, texto: string): void {
  if (elemento.textContent !== texto) elemento.textContent = texto;
}

export function marcar(elemento: Element, atributo: string, ligado: boolean): void {
  if (elemento.hasAttribute(atributo) !== ligado) elemento.toggleAttribute(atributo, ligado);
}

/** Guarda o último valor, porque ler de volta do estilo é lento. */
export function criarMedida(elemento: HTMLElement, nome: string): (valor: number) => void {
  let ultimo: number | undefined;
  return (valor) => {
    if (valor === ultimo) return;
    ultimo = valor;
    elemento.style.setProperty(nome, String(valor));
  };
}
