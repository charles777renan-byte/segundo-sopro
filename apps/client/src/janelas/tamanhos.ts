import { escolherZoom } from '../interface/zoom.ts';

/** Em pixels da arte: abaixo disto, a janela cheia não cabe acima da barra, e pode ficar por cima dela. */
const CABE_COM_A_BARRA = 530;
/** Abaixo disto, o personagem encolhe e a arma sobe para o lado dele. */
const CABE_INTEIRA = 462;
/** A barra com as corujas, e o que o menu de sete botões ocupa ao lado. */
const METADE_DA_BARRA = 210;
const LARGURA_DO_MENU = 7 * 38 - 2 + 5;
/** A letra que se lê bem: 17 em uma tela de 1080, e nunca menos que 15. */
const LINHAS_POR_TELA = 63.5;
const MENOR_LETRA = 15;

export interface Tamanhos {
  /** Pixels da tela por pixel da arte da interface. */
  zoom: number;
  /** Em pontos da página. */
  letra: number;
  baixa: boolean;
  muitoBaixa: boolean;
  /** Falta largura ao lado da barra: o menu e as armas encolhem. */
  apertada: boolean;
}

/** Tudo que depende do tamanho da janela do navegador e do que a pessoa escolheu nas opções. */
export function escolherTamanhos(largura: number, altura: number, densidade: number, { interface: passo, letra }: { interface: number; letra: number }): Tamanhos {
  const normal = escolherZoom(largura, altura);
  const zoom = Math.max(1, Math.min(normal + passo, Math.max(normal, Math.floor(largura / 400))));
  return {
    zoom,
    letra: Math.max(MENOR_LETRA, altura / densidade / LINHAS_POR_TELA) * letra,
    baixa: altura / zoom < CABE_COM_A_BARRA,
    muitoBaixa: altura / zoom < CABE_INTEIRA,
    apertada: largura / zoom / 2 - METADE_DA_BARRA < LARGURA_DO_MENU,
  };
}
