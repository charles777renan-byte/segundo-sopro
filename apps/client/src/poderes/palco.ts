import { Color, Group, type WebGLRenderer } from 'three';
import { COR_DA_TINTA, PAPEL, TINTA, TINTAS, type Tinta } from '@segundo-sopro/arte/tintas';
import type { FolhaAnimada } from '../arte/carregar.ts';
import { quadroDe } from '../arte/folha.ts';
import type { DesenhoDosInimigos, GolpeNoCorpo } from '../inimigos.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA as ALTO } from '../projecao.ts';
import { SEM_SOM, type Som, type SomDoJogo } from '../som/index.ts';
import { CAMADA_DAS_MARCAS, LoteDeSprites } from '../sprites.ts';
import type { Tela } from '../tela.ts';
import { quadroDaFigura, type NomeDeFigura } from './figuras.ts';
import { criarFundo, criarLente } from './lente.ts';
import { Graos, Pincel, type Tom } from './pincel.ts';
import { Ritmo } from './ritmo.ts';
import type { ArteDaTinta } from './tintas.ts';

// As ferramentas do Nanquim: pincéis, carimbos, a câmera, o corpo de quem apanha, o som e a tela inteira em
// tinta. As peças do motor pedem; quem sabe a hora de dizer não é o `Ritmo`.

/** Quantos pixels tem um metro do chão no lado mais largo do losango. */
export const METRO = 24 * Math.SQRT2;
export const VOLTA = Math.PI * 2;
export { PAPEL, TINTA };
/** Por cima do bando, e por baixo dos avisos, das barras e dos números. */
const ORDEM = 4;
const ORDEM_DAS_PALAVRAS = 7;
const MANCHAS = 60;
const SECA = 6;
/** Segundos em que a tela é toda tinta, e os que ela leva para voltar. */
const TELA_CHEIA = 0.085;
const TELA_VOLTA = 0.16;

interface Instante { dura: number; tempo: number; espera: number; visto: boolean; desenhar(t: number, tempo: number): void }
interface Mancha { x: number; y: number; jeito: number; tempo: number; dura: number }

/** Um desenho pronto que as receitas podem mostrar. */
export interface Figura {
  folha: FolhaAnimada;
  /** Com menos do que isto na tela, ela ganha contorno. */
  limite: number;
  /** Tem uma paleta para cada tinta. */
  tinge?: boolean;
  por(x: number, y: number, quadro: number, chao: number, cor: Tinta, poucas: boolean): void;
}
interface Rolo { x: number; z: number; dirX: number; dirZ: number; rapido: number; tempo: number; dura: number; jeito: string; cor: Tinta }

export interface PontoDoPincel { x: number; y: number; grosso: number }

export class Palco {
  readonly grupo = new Group();
  /** O do chão fica embaixo dos avisos de perigo. */
  readonly noChao = new Pincel(CAMADA_DAS_MARCAS - 20);
  readonly noAr = new Pincel(0, 10 + ORDEM);
  readonly graos = new Graos();
  readonly ritmo = new Ritmo();
  readonly lotes: LoteDeSprites[] = [];
  relogio = 0;
  /** Segundos que a imagem ainda fica parada no golpe, e os que faltam para isso. A luta não para. */
  congela = 0;
  atePular = 0;
  som: SomDoJogo = SEM_SOM;
  /** 1 quando é de quem joga. O dos outros é mais baixo, não mexe na câmera e não enche a tela. */
  nosso = true;
  readonly figuras = new Map<NomeDeFigura, Figura>();
  aoSombrear: ((x: number, y: number, grande: boolean) => void) | undefined;
  private contadas = new Map<string, { agora: number; antes: number }>();
  private rolos: Rolo[] = [];
  private instantes: Instante[] = [];
  private manchas: Mancha[] = [];
  private tinta = 0;
  private cheia = { resta: 0, cor: 0, escura: true, nova: false };
  private readonly fundo = criarFundo(-5900);
  private readonly lente = criarLente();
  private readonly tela: Tela;
  private readonly inimigos: DesenhoDosInimigos | undefined;
  readonly tintas: ArteDaTinta;
  private readonly carimbos: Record<'estouro' | 'estouroMenor' | 'risco' | 'espinho' | 'vagalhao' | 'rolo', LoteDeSprites>;
  private readonly palavras: LoteDeSprites;
  private readonly respingos: LoteDeSprites;

  constructor(tintas: ArteDaTinta, tela: Tela, inimigos?: DesenhoDosInimigos) {
    [this.tintas, this.tela, this.inimigos] = [tintas, tela, inimigos];
    const lote = (nome: keyof ArteDaTinta, quantos: number, porCima?: number) => {
      const novo = new LoteDeSprites(tintas[nome], quantos, { luz: 'propria', ...(porCima !== undefined && { porCima }) });
      this.lotes.push(novo);
      this.grupo.add(novo.malha);
      return novo;
    };
    this.carimbos = {
      estouro: lote('estouro', 12, ORDEM), estouroMenor: lote('estouroMenor', 40, ORDEM), risco: lote('risco', 50, ORDEM),
      espinho: lote('espinho', 30), vagalhao: lote('vagalhao', 10), rolo: lote('rolo', 260),
    };
    this.palavras = lote('palavras', 8, ORDEM_DAS_PALAVRAS);
    this.respingos = lote('respingo', MANCHAS);
    this.grupo.add(this.noChao.malha, this.noAr.malha, this.fundo);
  }

  limpar(): void {
    this.instantes = [];
    this.manchas = [];
    this.rolos = [];
    this.graos.limpar();
    this.cheia.resta = 0;
    this.congela = 0;
  }

  /** Um lote de fora que aparece e se limpa junto com os daqui. */
  acrescentar(...lotes: LoteDeSprites[]): void {
    this.lotes.push(...lotes);
    this.grupo.add(...lotes.map((l) => l.malha));
  }
  /** Quantos desenhos soltos há agora. O motor usa para saber se cabe mais um. */
  get quantos(): number {
    return this.instantes.length;
  }

  // --- Lugares ---------------------------------------------------------------------------------------

  ponto(x: number, z: number, altura = 0): { x: number; y: number; chao: number } {
    const p = paraTela(x, z);
    return { x: p.x, y: p.y - altura * ALTO, chao: p.y };
  }
  rumo(dirX: number, dirZ: number): number {
    const p = paraTela(dirX, dirZ);
    return Math.atan2(p.y, p.x);
  }

  // --- Tempo, câmera e som ---------------------------------------------------------------------------

  por(dura: number, desenhar: Instante['desenhar'], espera = 0): void {
    this.instantes.push({ dura, tempo: 0, espera, visto: false, desenhar });
  }
  depois(espera: number, fazer: () => void): void {
    const nosso = this.nosso;
    let feito = false;
    this.por(0.05, () => {
      if (feito) return;
      feito = true;
      const antes = this.nosso;
      this.nosso = nosso;
      fazer();
      this.nosso = antes;
    }, espera);
  }
  /** O tranco na câmera, para um lado. */
  chutar(rumo: number, forca: number): void {
    if (!this.nosso || this.ritmo.intensidade === 'minima') return;
    const f = forca * this.ritmo.tranco();
    this.tela.chutar(Math.cos(rumo) * f, Math.sin(rumo) * f);
  }
  tocar(som: Som, forca = 1): void {
    this.som.tocar(som, this.nosso ? forca : forca * 0.35);
  }
  bater(x: number, z: number, raio: number, golpe: GolpeNoCorpo): void {
    this.inimigos?.bater(x, z, raio, golpe);
  }

  // --- Carimbos --------------------------------------------------------------------------------------

  private animar(nome: keyof Palco['carimbos'], animacao: string, x: number, y: number, dura: number, cor: Tinta, camada = y): void {
    const folha = this.tintas[nome];
    const quantos = folha.animacoes[animacao]![1]!;
    this.por(dura, (t) => this.carimbos[nome].por(x, y, quadroDe(folha, animacao, Math.min(quantos - 1, t * quantos)), camada, 0, TINTAS.indexOf(cor)));
  }
  /** O golpe: pontas de papel com borda de tinta. Sem lugar para ele, vira um pingo. */
  estourar(x: number, y: number, cor: Tinta, { dura = 0.26, grande = false } = {}): void {
    if (this.ritmo.cabe(grande ? 2 : 1)) this.animar(grande ? 'estouro' : 'estouroMenor', ['um', 'dois', 'tres'][Math.floor(Math.random() * 3)]!, x, y, dura, cor);
    else this.graos.soltar(3, x, y, { tons: [PAPEL, TINTA], forca: 90, dura: 0.2, lado: 3 });
  }
  riscar(x: number, y: number, rumo: number, cor: Tinta, dura = 0.22): void {
    if (!this.ritmo.cabe(0.6)) return;
    const folha = this.tintas.risco;
    const direcao = ((Math.round((rumo / VOLTA) * 16) % 16) + 16) % 16;
    this.por(dura, (t) => this.carimbos.risco.por(x, y, direcao * folha.porDirecao + Math.min(4, Math.floor(t * 5)), y, 0, TINTAS.indexOf(cor)));
  }
  espinhar(x: number, y: number, dura: number, cor: Tinta): void {
    const folha = this.tintas.espinho;
    this.por(dura, (_, tempo) => {
      const resta = dura - tempo;
      const i = tempo < 0.15 ? tempo / 0.05 : resta > 0.24 ? 3 : resta > 0.12 ? 4 : 5;
      this.carimbos.espinho.por(x, y, quadroDe(folha, 'brotar', i), y + 3, 0, TINTAS.indexOf(cor));
    });
  }
  subirOnda(x: number, y: number, dura: number, cor: Tinta): void {
    this.animar('vagalhao', 'subir', x, y, dura, cor, y + 4);
  }
  figura(nome: NomeDeFigura, animacao: string, tempo: number, repete: boolean, x: number, y: number, chao: number, olhar: { dirX: number; dirZ: number }, cor: Tinta): void {
    const figura = this.figuras.get(nome);
    if (!figura) return;
    const conta = this.contadas.get(nome) ?? { agora: 0, antes: 0 };
    this.contadas.set(nome, conta);
    conta.agora++;
    figura.por(x, y, quadroDaFigura(figura.folha, animacao, tempo, repete, olhar), chao, cor, conta.antes < figura.limite);
  }
  sombrear(x: number, y: number, grande: boolean): void {
    this.aoSombrear?.(x, y, grande);
  }
  /** Caracóis de fogo que saem em leque e viram fumaça. */
  soltarRolos(quantos: number, { x, z, dirX, dirZ }: { x: number; z: number; dirX: number; dirZ: number }, abre: number, alcance: number, cor: Tinta): void {
    for (let k = Math.random(); k < quantos && this.rolos.length < 240; k++) {
      const a = Math.atan2(dirX, dirZ) + (Math.random() - 0.5) * abre;
      const dura = 0.34 + Math.random() * 0.18;
      this.rolos.push({ x, z, dirX: Math.sin(a), dirZ: Math.cos(a), rapido: alcance / dura, tempo: 0, dura, jeito: ['um', 'dois', 'tres'][Math.floor(Math.random() * 3)]!, cor });
    }
  }
  /** A onomatopeia bate grande, encolhe e treme. Uma por vez. */
  falar(qual: string, x: number, y: number, cor: Tinta, dura = 0.6): void {
    if (!this.nosso || !this.tintas.palavras.animacoes[qual] || !this.ritmo.falar(qual)) return;
    // Perto da beirada ela encosta para dentro: letra cortada não se lê
    const { x: x0, y: y0, largura, altura } = this.tela.quadro();
    const [px, py] = [Math.min(x0 + largura - 90, Math.max(x0 + 90, x)), Math.min(y0 + altura - 50, Math.max(y0 + 50, y))];
    this.por(dura, (t, tempo) => {
      if (t > 0.86 && Math.floor(tempo * 30) % 2) return;
      const i = tempo < 0.05 ? 0 : tempo < 0.1 ? 1 : 2 + (Math.floor(tempo * 9) % 2);
      this.palavras.por(px, py - t * 6, quadroDe(this.tintas.palavras, qual, i), 7000, 0, TINTAS.indexOf(cor));
    });
  }
  manchar(x: number, z: number, solta = 0.4): void {
    if (this.ritmo.intensidade === 'minima' && Math.random() < 0.6) return;
    const p = this.ponto(x + (Math.random() - 0.5) * solta * 2, z + (Math.random() - 0.5) * solta * 2);
    this.manchas.push({ x: p.x, y: p.y, jeito: Math.floor(Math.random() * 6), tempo: 0, dura: SECA * (0.7 + Math.random() * 0.5) });
    if (this.manchas.length > MANCHAS) this.manchas.shift();
  }

  // --- A tela inteira --------------------------------------------------------------------------------

  /** Um instante em que só há papel, tinta e a cor do golpe. Responde se aconteceu. */
  encher(cor: Tinta, escura = true): boolean {
    if (!this.nosso || !this.ritmo.telaInteira()) return false;
    Object.assign(this.cheia, { resta: TELA_CHEIA + TELA_VOLTA, cor: COR_DA_TINTA[cor], escura, nova: true });
    // Já neste quadro: é nele que a imagem para
    if (this.inimigos) this.inimigos.silhuetas = escura ? 'papel' : 'tinta';
    // O golpe cresce por dois quadros, e é no maior dele que a imagem para
    [this.congela, this.atePular] = [0.06, 0.03];
    this.ritmo.pesar();
    return true;
  }
  /** Cunhas que vêm da beirada da tela e apontam para o golpe. Só junto com a tela inteira. */
  cunhas(x: number, y: number, oco: number, tom: Tom, quantas = 28): void {
    const semente = Math.random() * 99;
    this.por(0.17, (t, tempo) => {
      const passo = Math.floor(tempo * 12);
      for (let k = 0; k < quantas; k++) {
        const r = (n: number) => sorte(k, n, passo + semente);
        const a = ((k + r(1)) / quantas) * VOLTA;
        const de = oco * (0.9 + r(2) * 0.7) * (1 + t * 0.4);
        const [c, s] = [Math.cos(a), Math.sin(a) * 0.8];
        const meia = 1 + r(3) * 3.4;
        // Em ponta perto do golpe, larga na beirada
        for (let d = de; d < 430; ) {
          const grosso = Math.max(0.8, Math.min(meia * ((d - de) / 120), 9));
          this.noAr.disco(x + c * d, y + s * d, grosso, tom);
          d += Math.min(4, grosso);
        }
      }
    });
  }

  // --- Pincel ----------------------------------------------------------------------------------------

  /** Uma pincelada por vários pontos: tinta por fora, a cor no meio, e papel onde ela é mais grossa. */
  pincelada(pontos: readonly PontoDoPincel[], cor: Tinta, { pincel = this.noAr, folga = 2.6, papel = true, achata = 1 }: { pincel?: Pincel; folga?: number; papel?: boolean; achata?: number } = {}): void {
    const camadas: [number, Tom][] = [[folga, TINTA], [0, COR_DA_TINTA[cor]]];
    if (papel) camadas.push([-2.4, PAPEL]);
    for (const [mais, tom] of camadas) {
      for (let k = 1; k < pontos.length; k++) {
        const [a, b] = [pontos[k - 1]!, pontos[k]!];
        const passos = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1.5, Math.min(a.grosso, b.grosso) * 0.45)) || 1;
        for (let i = 0; i <= passos; i++) {
          const u = i / passos;
          const r = (a.grosso + (b.grosso - a.grosso) * u) / 2 + mais;
          if (r > 0.3) pincel.disco(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, r, tom, 1, achata);
        }
      }
    }
  }
  /** Um círculo de uma pincelada só: começa grosso, afina e não se fecha. O gesto é o desenho. */
  enso(x: number, y: number, raio: number, grosso: number, cor: Tinta, giro: number, { fecha = 0.9, pincel = this.noChao, papel = true, deitado = 0.5 }: { fecha?: number; pincel?: Pincel; papel?: boolean; deitado?: number } = {}): void {
    const quantos = Math.max(14, Math.ceil(raio / 7));
    this.pincelada(Array.from({ length: quantos + 1 }, (_, k) => {
      const u = k / quantos;
      const a = giro + u * fecha * VOLTA;
      const treme = 1 + Math.sin(u * 17 + giro * 3) * 0.012;
      return { x: x + Math.cos(a) * raio * treme, y: y + Math.sin(a) * raio * treme * deitado, grosso: grosso * (0.25 + 0.95 * Math.sin(Math.min(1, u * 3.2 + 0.12) * Math.PI * 0.5) * (1 - u ** 2.6)) };
    }), cor, { pincel, papel, folga: Math.min(2.6, 0.8 + grosso * 0.2), achata: pincel === this.noChao ? 0.7 : 1 });
  }

  // --- Quadro ----------------------------------------------------------------------------------------

  comecar(segundos: number): void {
    this.relogio += segundos;
    this.ritmo.andar(segundos);
    for (const lote of this.lotes) lote.limpar();
    const quadro = this.tela.quadro();
    this.noChao.comecar(quadro);
    this.noAr.comecar(quadro);
    // O primeiro quadro sai sempre inteiro, mesmo em um computador que desenha devagar
    if (this.cheia.nova) this.cheia.nova = false;
    else this.cheia.resta -= segundos;
    const cheia = this.cheia.resta > TELA_VOLTA;
    this.fundo.visible = cheia;
    (this.fundo.material.uniforms['uCor']!.value as Color).setStyle(this.cheia.escura ? '#140c1c' : '#e2d7be', '');
    if (this.inimigos) this.inimigos.silhuetas = cheia ? (this.cheia.escura ? 'papel' : 'tinta') : undefined;
    for (const m of this.manchas) {
      m.tempo += segundos;
      this.respingos.por(m.x, m.y, quadroDe(this.tintas.respingo, `r${m.jeito}`, Math.min(3, Math.max(0, (m.tempo / m.dura) * 5 - 1))), CAMADA_DAS_MARCAS - 30);
    }
    this.manchas = this.manchas.filter((m) => m.tempo < m.dura);
  }

  /** Os instantes guardados e as partículas. Depois deles, tudo vai para a placa de vídeo. */
  acabar(segundos: number): void {
    const agora = this.instantes;
    this.instantes = [];
    for (const i of agora) {
      i.espera -= segundos;
      if (i.espera > 0) continue;
      i.tempo += Math.min(segundos, -i.espera);
      // Um quadro demorado não pode engolir um golpe curto: cada um aparece ao menos uma vez
      const tempo = i.visto ? i.tempo : Math.min(i.tempo, i.dura * 0.5);
      i.visto = true;
      if (tempo < i.dura) i.desenhar(tempo / i.dura, tempo);
    }
    this.instantes.push(...agora.filter((i) => i.espera > 0 || i.tempo < i.dura));
    for (const r of this.rolos) {
      r.tempo += segundos;
      const t = r.tempo / r.dura;
      if (t >= 1) continue;
      const p = this.ponto(r.x + r.dirX * r.rapido * r.tempo, r.z + r.dirZ * r.rapido * r.tempo, 0.95 - t * 0.2);
      this.carimbos.rolo.por(p.x, p.y, quadroDe(this.tintas.rolo, r.jeito, t * 7), p.chao + 4, 0, TINTAS.indexOf(r.cor));
    }
    this.rolos = this.rolos.filter((r) => r.tempo < r.dura);
    this.graos.desenhar(this.noAr, segundos);
    this.noChao.enviar();
    this.noAr.enviar();
    for (const lote of this.lotes) lote.enviar();
    // Há tinta no ar? Os avisos sobem na hora, e descem devagar para não piscarem
    const ha = this.noAr.pintou || (['estouro', 'estouroMenor', 'risco'] as const).some((n) => this.carimbos[n].malha.geometry.instanceCount > 0) || this.contou('corvo') || this.contou('lua');
    for (const conta of this.contadas.values()) [conta.antes, conta.agora] = [conta.agora, 0];
    this.tinta = ha ? 1 : Math.max(0, this.tinta - segundos * 3);
  }

  private contou(nome: NomeDeFigura): boolean {
    return (this.contadas.get(nome)?.agora ?? 0) > 0;
  }

  /** O golpe segura a imagem por um instante. Verdadeiro: não desenhe este quadro. */
  congelado(segundos: number): boolean {
    if (this.congela <= 0) return false;
    if (this.atePular > 0) {
      this.atePular -= segundos;
      return false;
    }
    this.congela -= segundos;
    return this.congela > 0;
  }

  get telaCheia(): boolean {
    return this.cheia.resta > TELA_VOLTA;
  }

  /** Quanto os avisos de perigo precisam aparecer por cima da tinta. */
  get avisos(): number {
    return this.cheia.resta > TELA_VOLTA ? 1 : this.tinta * 0.72;
  }

  revelar(renderizador: WebGLRenderer): void {
    const { resta, cor, escura } = this.cheia;
    if (resta > 0) this.lente(renderizador, cor, escura, Math.min(1, resta / TELA_VOLTA));
  }
}

/** O mesmo lugar dá sempre a mesma sorte, de 0 a 1. */
export function sorte(a: number, b: number, c = 0): number {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5;
  return v - Math.floor(v);
}
