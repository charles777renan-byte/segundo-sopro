import type { Tinta } from '@segundo-sopro/arte/tintas';
import type { Marcas } from '../../marcas.ts';
import { sorte, type Palco } from '../palco.ts';
import { PECAS, type Momento, type Peca } from './pecas.ts';
import type { Comum, PecaDaReceita, Receita, Valor } from './receita.ts';

// O motor toca as receitas. O que vale para todos os poderes mora aqui e no palco, e não nas receitas: o
// limite de telas cheias, a opção de reduzir, o volume, o perigo por cima e quantos efeitos cabem de uma vez.

/** Onde e como aconteceu. Quase tudo é das regras: o motor só lê. */
export interface Onde {
  x: number;
  z: number;
  dirX?: number;
  dirZ?: number;
  paraX?: number;
  paraZ?: number;
  raio?: number;
  nivel?: number;
  /** Quantas vezes isto já aconteceu na mesma sequência, a partir de 1. */
  vez?: number;
  /** Nas fases: há quanto tempo dura, e quanto vai durar. */
  tempo?: number;
  duracao?: number;
  /** Diferencia um do outro: dois corvos não batem asa juntos. */
  id?: number;
  caminho?: readonly { x: number; y: number }[];
  /** Metros do chão somados aos de cada peça: quem voa diz o seu. */
  altura?: number;
  cor?: Tinta;
  fartura?: number;
  /** Multiplica os raios escritos na receita: um golpe aumentado pela teia aparece maior. */
  area?: number;
  /** Multiplica o que é `largura`. */
  largura?: number;
}

/** Desenhos soltos ao mesmo tempo. Daqui para cima, só os do próprio jogador, e até o dobro. */
export const TETO = 70;

export class Motor {
  marcas: Marcas | undefined;
  private readonly palco: Palco;

  constructor(palco: Palco) {
    this.palco = palco;
  }

  /** Um momento: aconteceu agora, uma vez. */
  tocar(receita: Receita, momento: string, onde: Onde): void {
    for (const peca of receita.momentos[momento] ?? []) if (this.vale(peca, onde)) this.comecar(receita, peca, onde);
  }

  /** Uma fase: chame a cada quadro, enquanto durar. */
  manter(receita: Receita, fase: string, onde: Onde, segundos: number): void {
    for (const peca of receita.fases?.[fase] ?? []) {
      if (!this.vale(peca, onde)) continue;
      const tempo = onde.tempo ?? 0;
      if (peca.aCada && Math.floor(tempo / peca.aCada) === Math.floor((tempo - segundos) / peca.aCada)) continue;
      const t = onde.duracao ? Math.min(1, tempo / onde.duracao) : 0;
      this.fazer(receita, peca, onde, { t, tempo, segundos, semente: onde.id ?? 0, continua: !peca.aCada, k: 0 });
    }
  }

  private vale({ se, chance }: Comum, { nivel = 0, vez = 1, raio = 0 }: Onde): boolean {
    if (chance !== undefined && Math.random() >= chance) return false;
    if (!se) return true;
    return !(nivel < (se.nivel ?? 0) || (se.vez !== undefined && vez !== se.vez) || (se.aCada && vez % se.aCada) || (se.par !== undefined && (vez % 2 === 0) !== se.par)
      || raio <= (se.raioAcima ?? -1) || raio > (se.raioAbaixo ?? Infinity));
  }

  private comecar(receita: Receita, peca: PecaDaReceita, onde: Onde): void {
    const { repete, quando = 0, peso = 0 } = peca;
    const passo = repete?.passo ?? 0;
    const vezes = !repete ? 1 : repete.quantas ?? (passo > 0 ? Math.ceil((onde.raio ?? 0) / passo) : 1);
    const { jeito, padrao } = PECAS[peca.peca] as Peca;
    for (let k = 0; k < vezes; k++) {
      const espera = quando + k * (repete?.cada ?? 0);
      const semente = Math.random() * 999;
      const agora = { semente, continua: false, k };
      if (jeito === 'agir') {
        const faz = () => this.fazer(receita, peca, onde, { ...agora, t: 0, tempo: 0, segundos: 0 });
        if (espera > 0) this.palco.depois(espera, faz);
        else faz();
        continue;
      }
      if (this.palco.quantos >= (this.palco.nosso ? TETO * 2 : TETO) || (peso > 0 && !this.palco.ritmo.cabe(peso))) continue;
      const dura = (peca.dura ?? Number(padrao['dura'] ?? 0.35)) + (peca.porNivel?.['dura'] ?? 0) * (onde.nivel ?? 0);
      this.palco.por(dura, (t, tempo) => this.fazer(receita, peca, onde, { ...agora, t, tempo, segundos: 0 }), espera);
    }
  }

  private fazer(receita: Receita, peca: PecaDaReceita, onde: Onde, agora: Pick<Momento, 't' | 'tempo' | 'segundos' | 'semente' | 'continua'> & { k: number }): void {
    const { palco } = this;
    const { dirX = 0, dirZ = 0, nivel = 0, vez = 1, raio = 0, area = 1, largura = 1 } = onde;
    const { k, t } = agora;
    const { repete } = peca;
    const altura = (peca.altura ?? 0) + (onde.altura ?? 0);
    const frente = (peca.frente ?? 0) + k * (repete?.passo ?? 0);
    const la = { x: onde.paraX ?? onde.x + dirX * raio, z: onde.paraZ ?? onde.z + dirZ * raio };
    const base = peca.em === 'la' ? la : onde;
    const noMapa = { x: base.x + dirX * frente, z: base.z + dirZ * frente, dirX, dirZ };
    const p = palco.ponto(noMapa.x, noMapa.z, altura);
    const ate = palco.ponto(la.x, la.z, altura);
    const solta = repete?.espalha ?? 0;
    const dx = (peca.dx ?? 0) + (solta && (sorte(k, 1) - 0.5) * solta);
    const dy = (peca.dy ?? 0) + (solta && (sorte(k, 2) - 0.5) * solta * 0.6);
    const vira = ((peca.vira ?? 0) + k * (repete?.vira ?? 0)) * (peca.alterna && vez % 2 === 0 ? -1 : 1);
    // Saltos e raios apontam para o outro lado; o resto, para onde o golpe foi
    const rumo = onde.paraX === undefined ? palco.rumo(dirX, dirZ) : palco.rumo(la.x - onde.x, la.z - onde.z);

    const { padrao, faz } = PECAS[peca.peca] as Peca;
    const dela = peca as unknown as Record<string, Valor | boolean | string>;
    const pronta: Record<string, number | boolean | string> = {};
    for (const campo in padrao) {
      const normal = padrao[campo]!;
      const v = campo === 'dura' ? peca.dura ?? normal : dela[campo] ?? normal;
      if (typeof normal !== 'number') {
        pronta[campo] = v as boolean | string;
        continue;
      }
      let n = medir(v as Valor, t) + (peca.porNivel?.[campo] ?? 0) * nivel + (peca.porVez?.[campo] ?? 0) * Math.min(10, vez - 1);
      if (campo === 'raio') n = (peca.vezes !== undefined ? medir(peca.vezes, t) * raio : n * area) * (repete?.encolhe ?? 1) ** k;
      else if (campo === 'largura') n *= largura;
      pronta[campo] = n;
    }
    faz(pronta, {
      palco, marcas: this.marcas, cor: onde.cor ?? receita.cor, palavra: receita.palavra, x: p.x + dx, y: p.y + dy, chao: p.chao + (altura ? 0 : dy), ate, noMapa, rumo: rumo + vira,
      caminho: onde.caminho ?? [], fartura: onde.fartura ?? 1, ...agora,
    });
  }
}

export function medir(v: Valor, t: number): number {
  if (typeof v === 'number') return v;
  const u = v[2] === 'freia' ? 1 - (1 - t) ** 3 : t;
  return v[0] + (v[1] - v[0]) * u;
}
