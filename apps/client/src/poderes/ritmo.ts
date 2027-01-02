// Quem segura a tinta. O Nanquim é forte, e forte o tempo todo cansa: aqui se decide quando ele pode encher a
// tela, quando fala e quantos golpes se desenham de uma vez. Só contas, com teste.

/** `cheia`: a tela inteira vira tinta nos golpes fortes. `leve`: só em volta do golpe. `minima`: também sem letras. */
export type Intensidade = 'cheia' | 'leve' | 'minima';

/** Segundos entre duas telas inteiras. O limite seguro é de três clarões por segundo: aqui é um a cada dois e meio. */
export const ENTRE_TELAS = 2.5;
const ENTRE_PALAVRAS = 1.1;
/** A mesma palavra cansa antes das outras. */
const ENTRE_IGUAIS = 5;
/** Golpes grandes que cabem de uma vez, e quantos voltam por segundo. O resto vira só um pingo. */
const CABEM = 9;
const VOLTAM = 11;
const CANSA = 0.34;
const DESCANSA = 0.22;

export class Ritmo {
  intensidade: Intensidade = 'cheia';
  private relogio = 0;
  private ultimaTela = -ENTRE_TELAS;
  private ultimaPalavra = -ENTRE_PALAVRAS;
  private readonly ditas = new Map<string, number>();
  private lugares = CABEM;
  private cansaco = 0;

  andar(segundos: number): void {
    this.relogio += segundos;
    this.lugares = Math.min(CABEM, this.lugares + segundos * (this.intensidade === 'minima' ? VOLTAM / 2 : VOLTAM));
    this.cansaco = Math.max(0, this.cansaco - DESCANSA * segundos);
  }

  /** Pergunta e já gasta: quem ouviu sim desenha. */
  telaInteira(): boolean {
    if (this.intensidade !== 'cheia' || this.relogio - this.ultimaTela < ENTRE_TELAS) return false;
    this.ultimaTela = this.relogio;
    return true;
  }

  falar(palavra: string): boolean {
    if (this.intensidade === 'minima' || this.relogio - this.ultimaPalavra < ENTRE_PALAVRAS) return false;
    if (this.relogio - (this.ditas.get(palavra) ?? -ENTRE_IGUAIS) < ENTRE_IGUAIS) return false;
    this.ditas.set(palavra, this.relogio);
    this.ultimaPalavra = this.relogio;
    return true;
  }

  /** Há lugar para mais um golpe desenhado? Com a horda inteira apanhando, só os primeiros aparecem. */
  cabe(peso = 1): boolean {
    if (this.lugares < peso) return false;
    this.lugares -= peso;
    return true;
  }

  /** Cada golpe forte empurra a câmera menos do que o anterior, até a luta respirar. De 1 a 0,4. */
  tranco(): number {
    const forca = 1 - 0.6 * this.cansaco;
    this.cansaco = Math.min(1, this.cansaco + CANSA * 0.3);
    return forca;
  }
  pesar(): void {
    this.cansaco = Math.min(1, this.cansaco + CANSA);
  }
}
