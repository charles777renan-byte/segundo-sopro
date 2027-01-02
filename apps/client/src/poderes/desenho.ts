import { Group, type WebGLRenderer } from 'three';
import { COR_DA_TINTA, type Tinta } from '@segundo-sopro/arte/tintas';
import { alcanceDoForno, areaDoPoder, DOS_PODERES as N, nivelDaAurora, PODERES, type Evento, type EventoDePoder, type IdDeHabilidade, type Jogador } from '@segundo-sopro/sim';
import type { EnteNaFoto as Ente } from '@segundo-sopro/rede';
import type { Arte, FolhaAnimada } from '../arte/carregar.ts';
import { cor } from '../arte/cores.ts';
import { quadroDe } from '../arte/folha.ts';
import { desenharSombra } from '../arte/sombra.ts';
import type { DesenhoDosInimigos } from '../inimigos.ts';
import type { Marcas } from '../marcas.ts';
import { animarHeroi, ROUPA_DA_ARMA } from '../quadros.ts';
import type { Vista } from '../rede/vista.ts';
import type { SomDoJogo } from '../som/index.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from '../sprites.ts';
import type { Tela } from '../tela.ts';
import { METRO, Palco, PAPEL, sorte, TINTA, VOLTA } from './palco.ts';
import type { Intensidade } from './ritmo.ts';
import type { ArteDaTinta } from './tintas.ts';

// Os poderes em Nanquim. Cada um tem o seu traço, o seu ritmo e a sua palavra:
//   Corvos, bicadas secas e soltas.            Semente, pinceladas que furam o chão de baixo para cima.
//   Sino, um círculo de uma pincelada só.      Forno, caracóis de fogo sem parar.
//   Aurora, um traço que atravessa a tela.     Lobo, tinta molhada que corre e dentes que fecham.
//   Poço, a espiral e a onda de gravura.       Lua, arco e ricochete.
//   Fio, ângulos duros de um em um.            Inverno, pena fina em vez de pincel.
//   Sombra, tudo ao contrário: o vulto.        Troca, dois rasgos no papel e um buraco.
// O que enche a tela: sino, aurora cheia, corvos, lobo, poço, sombra, troca, o terceiro salto do fio e a sétima
// batida da lua. Semente, forno e inverno se usam o tempo todo, e nunca enchem.

type DoPoder<T extends EventoDePoder['tipo']> = Extract<EventoDePoder, { tipo: T }>;

/** Os que só dizem onde aconteceu e para que lado. */
type NoPonto = Extract<EventoDePoder, { raio: number }>;

export interface DesenhoDosPoderes {
  grupo: Group;
  limpar(): void;
  /** O dono pode já ter saído: o que ele deixou continua aparecendo. `nosso` é de quem está jogando aqui. */
  ouvir(evento: EventoDePoder, dono?: Jogador, nosso?: boolean): void;
  /** O resto da luta que também vira tinta: as habilidades da arma e da armadura. */
  ouvirLuta(evento: Evento, nosso: boolean): void;
  atualizar(vista: NoDesenho, fracao: number, segundos: number, marcas: Marcas): void;
  /** Depois da cena pronta: nos golpes fortes, a tela vira papel e tinta por um instante. */
  revelar(renderizador: WebGLRenderer): void;
  /** O golpe segura a imagem por um instante. Verdadeiro: não desenhe este quadro. */
  congelado(segundos: number): boolean;
  configurar(opcoes: { tinta: Intensidade }): void;
  /** A tela está toda em papel e tinta agora. */
  readonly telaCheia: boolean;
}
export type NoDesenho = Pick<Vista, 'jogador' | 'outros' | 'inimigos' | 'entes' | 'gelos'>;
/** O que o desenho lembra de cada um, de um quadro para o outro. */
interface Lembrado {
  andou: number;
  nivel: number;
  falouDoForno: boolean;
  animar: ReturnType<typeof animarHeroi>;
}

/** A conta da espiral, feita uma vez: por pixel e por quadro ela pesaria. Vai de -1,1 a 1,1 nos dois lados. */
const LADO_DA_ESPIRAL = 256;
const ESPIRAL = (() => {
  const criar = () => new Float32Array(LADO_DA_ESPIRAL ** 2);
  const [longe, volta, braco] = [criar(), criar(), criar()];
  for (let i = 0; i < longe.length; i++) {
    const [x, y] = [(((i % LADO_DA_ESPIRAL) + 0.5) / LADO_DA_ESPIRAL) * 2.2 - 1.1, ((Math.floor(i / LADO_DA_ESPIRAL) + 0.5) / LADO_DA_ESPIRAL) * 2.2 - 1.1];
    longe[i] = Math.hypot(x, y);
    volta[i] = Math.atan2(y, x) / VOLTA;
    braco[i] = volta[i]! * 3 + Math.log(longe[i]! + 0.05) * 1.9;
  }
  return { longe, volta, braco };
})();
const ONDULA = Array.from({ length: 64 }, (_, i) => Math.sin((i / 64) * VOLTA));
function casaDaEspiral(x: number, y: number): number {
  const [c, l] = [Math.floor(((x + 1.1) / 2.2) * LADO_DA_ESPIRAL), Math.floor(((y + 1.1) / 2.2) * LADO_DA_ESPIRAL)];
  return c < 0 || l < 0 || c >= LADO_DA_ESPIRAL || l >= LADO_DA_ESPIRAL ? -1 : l * LADO_DA_ESPIRAL + c;
}

/** Cada cor da folha vira tinta, destaque ou papel, pela claridade. */
function emTinta(folha: FolhaAnimada, qual: Tinta, escuro = 0.4, claro = 0.74): FolhaAnimada {
  return { ...folha, paletas: [folha.paletas[0]!.map((c, i) => {
    if (i === 0) return c;
    const l = ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
    return l < escuro ? TINTA : l < claro ? COR_DA_TINTA[qual] : PAPEL;
  })] };
}

/** Tudo o que os poderes mostram. Só lê as regras: nada daqui muda a luta. */
export function criarDesenhoDosPoderes(arte: Arte, tela: Tela, tintas: ArteDaTinta, { inimigos, som }: { inimigos?: DesenhoDosInimigos; som?: SomDoJogo } = {}): DesenhoDosPoderes {
  const palco = new Palco(tintas, tela, inimigos);
  if (som) palco.som = som;
  const { noChao, noAr, graos } = palco;
  const grupo = new Group();
  grupo.add(palco.grupo);
  /** Um sprite do jogo em tinta, com um fio de papel em volta para se soltar do fundo. */
  const criar = (folha: FolhaAnimada, quantos: number) => {
    const lote = new LoteDeSprites(folha, quantos, { luz: 'propria' });
    const fio = lote.criarVultos('#fffaec', quantos * 4);
    palco.lotes.push(lote, fio);
    grupo.add(lote.malha, fio.malha);
    return (x: number, y: number, quadro: number, camada: number, contorno = true) => {
      lote.por(x, y, quadro, camada);
      if (contorno) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) fio.por(x + a, y + b, quadro, camada - 0.5, 1);
    };
  };
  const semente = criar(emTinta(arte.semente, 'raiz'), 40);
  const sino = criar(emTinta(arte.sino, 'alvor'), 12);
  const gelo = criar(emTinta(arte.gelo, 'mare', 0.56, 0.9), 200);
  const lobo = criar(emTinta(arte.lobo, 'sopro', 0.5, 0.86), 4);
  const daSombra = (raio: number, quantos: number) => {
    const lote = new LoteDeSprites(desenharSombra(raio), quantos, { transparente: true });
    palco.lotes.push(lote);
    grupo.add(lote.malha);
    return lote;
  };
  const [sombras, sombraGrande] = [daSombra(7, 90), daSombra(20, 24)];
  const atrasadas = Object.values(ROUPA_DA_ARMA).map((linha) => {
    const corpo = new LoteDeSprites(arte[linha], 4, { luz: 'propria' });
    const daqui = { linha, contorno: corpo.criarVultos('#fffaec', 20), borda: corpo.criarVultos('#d17cf0', 20), corpo: corpo.criarVultos('#140c1c', 4) };
    for (const lote of [daqui.contorno, daqui.borda, daqui.corpo]) (palco.lotes.push(lote), grupo.add(lote.malha));
    return daqui;
  });
  const rastrosDoLobo = new LoteDeSprites(arte.lobo, 30, { luz: 'propria' }).criarVultos('#140c1c', 30);
  palco.lotes.push(rastrosDoLobo);
  grupo.add(rastrosDoLobo.malha);

  let tocando = new Map<string, number>();
  let rolos: { x: number; z: number; dirX: number; dirZ: number; rapido: number; tempo: number; dura: number; jeito: string; longe: number }[] = [];
  let pegadas: { x: number; y: number; quadro: number; camada: number; tempo: number }[] = [];
  const caminhos = new Map<number, { x: number; y: number }[]>();
  const lembrados = new Map<number, Lembrado>();
  const lembrar = (id: number): Lembrado => {
    let dele = lembrados.get(id);
    if (!dele) lembrados.set(id, (dele = { andou: 0, nivel: 0, falouDoForno: false, animar: animarHeroi(arte) }));
    return dele;
  };
  let saltos = { ultimo: -9, quantos: 0 };
  let desdeABrasa = 0;
  const chave = (x: number, z: number) => `${x.toFixed(1)},${z.toFixed(1)}`;
  const facil = (t: number) => 1 - (1 - t) ** 3;
  const pingos = (quantos: number, x: number, y: number, qual: Tinta, forca = 110, resto: Parameters<typeof graos.soltar>[3] | object = {}) =>
    graos.soltar(quantos, x, y, { tons: [TINTA, TINTA, COR_DA_TINTA[qual]], forca, sobe: forca * 0.5, cai: 170, dura: 0.6, lado: 3, ...resto });

  // --- Corvos ------------------------------------------------------------------------------------------

  function chamarCorvos(x: number, z: number): void {
    const p = palco.ponto(x, z, 1);
    palco.estourar(p.x, p.y, 'veu', { dura: 0.34, grande: true });
    if (palco.encher('veu', false)) palco.cunhas(p.x, p.y, 60, TINTA, 24);
    palco.falar('corvos', p.x + 50, p.y - 66, 'veu', 0.7);
    pingos(34, p.x, p.y, 'veu', 190, { dura: 0.9, lado: 4 });
    for (let k = 0; k < 4; k++) palco.manchar(x, z, 1);
    palco.tocar('crocito');
  }
  function bicar({ x, z, dirX, dirZ }: NoPonto): void {
    const p = palco.ponto(x, z, 0.8);
    const a = palco.rumo(dirX, dirZ);
    palco.riscar(p.x, p.y, a, 'veu', 0.17);
    pingos(5, p.x, p.y, 'veu', 110, { dura: 0.45 });
    if (Math.random() < 0.5) palco.manchar(x, z);
    palco.bater(x, z, 0.7, { para: 0.07, treme: 4, sobe: 2.4, vulto: 'papel', tempoDoVulto: 0.07, empurra: 1.3 });
    palco.chutar(a, 1.6);
    palco.tocar('bico', 0.9);
  }
  function voar(e: Ente, x: number, z: number): void {
    const desce = e.fase === 1;
    const p = palco.ponto(x, z, desce ? 0.95 : 2 + Math.sin(palco.relogio * 2.4 + e.id) * 0.2);
    sombras.por(p.x, p.chao, 0, CAMADA_DAS_SOMBRAS);
    if (desce) {
      // Mergulhando ele é quase só um traço
      const a = palco.rumo(e.velX, e.velZ);
      for (let k = 0; k < 42; k += 3) noAr.disco(p.x - Math.cos(a) * k, p.y - Math.sin(a) * k - k * 0.25, 6 * (1 - k / 42), TINTA);
    }
    palco.sprite('corvoDeTinta', quadroDe(tintas.corvoDeTinta, desce ? 'descer' : 'voar', Math.floor(palco.relogio * 12) + e.id * 2, { x: e.velX, z: e.velZ }), p.x, p.y, p.chao + 6, 'veu');
  }

  // --- Semente -----------------------------------------------------------------------------------------

  function brotar({ x, z, raio }: NoPonto): void {
    const p = palco.ponto(x, z);
    palco.espinhar(p.x, p.y, 1.9, 'raiz');
    rachar(x, z, raio, 1.9, 7, 2.4);
    pingos(20, p.x, p.y - 6, 'raiz', 150, { chao: p.y + 8, cai: 420 });
    for (let k = 0; k < 3; k++) palco.manchar(x, z, raio * 0.8);
    palco.falar('semente', p.x + 62, p.y - 92, 'raiz', 0.5);
    palco.bater(x, z, raio, { para: 0.05, treme: 4, sobe: 5.2, vulto: 'tinta', tempoDoVulto: 0.12 });
    palco.chutar(-Math.PI / 2, 4);
    palco.tocar('madeira');
  }
  /** Rachaduras de pincel, que nascem no meio e afinam. */
  function rachar(x: number, z: number, raio: number, dura: number, quantas: number, grosso: number, tom = TINTA): void {
    const p = palco.ponto(x, z);
    const semente = Math.random() * 999;
    palco.por(dura, (t, tempo) => {
      const abre = Math.min(1, tempo * 11);
      for (let k = 0; k < quantas; k++) {
        let a = ((k + sorte(k, 1, semente) * 0.7) / quantas) * VOLTA;
        let [cx, cy] = [p.x, p.y];
        for (let j = 0; j < 5 * abre; j++) {
          const passo = ((raio * METRO) / 5) * (0.6 + 0.5 * sorte(k, j + 9, semente));
          const [nx, ny] = [cx + Math.cos(a) * passo, cy + (Math.sin(a) * passo) / 2];
          noChao.linha(cx, cy, nx, ny, tom, Math.max(1, Math.round(grosso * (1 - j / 5) + 1)), t > 0.75 ? (1 - t) * 4 : 1);
          [cx, cy] = [nx, ny];
          a += (sorte(k, j, semente) - 0.5) * 1.3;
        }
      }
    });
  }

  // --- Sino --------------------------------------------------------------------------------------------

  function plantarSino(x: number, z: number): void {
    const p = palco.ponto(x, z);
    palco.estourar(p.x, p.y - 8, 'alvor', { dura: 0.3, grande: true });
    pingos(22, p.x, p.y, 'alvor', 150, { chao: p.y + 6, cai: 380 });
    for (let k = 0; k < 3; k++) palco.manchar(x, z, 0.8);
    palco.chutar(Math.PI / 2, 5);
    palco.tocar('taiko');
  }
  function badalar({ x, z, raio }: NoPonto): void {
    tocando.set(chave(x, z), 0.9);
    const p = palco.ponto(x, z, 1.15);
    if (palco.encher('alvor')) palco.cunhas(p.x, p.y, 74, PAPEL, 26);
    palco.falar('sino', p.x + 56, p.y - 54, 'alvor', 0.75);
    palco.bater(x, z, raio || N.sino.raio, { treme: 2.5 });
    palco.chutar(-Math.PI / 2, 3);
    palco.tocar('sino');
    // O som aparece: arcos de tinta que saem do bronze para os lados
    palco.por(0.4, (t) => {
      for (const s of [-1, 1]) for (const k of [0, 1]) {
        const r = 24 + t * 62 + k * 15;
        const arco = Array.from({ length: 8 }, (_, i) => {
          const a = (i / 7 - 0.5) * 1.3;
          return { x: p.x + s * Math.cos(a) * r, y: p.y + Math.sin(a) * r, grosso: 5 * Math.cos(a * 2) * (1 - t) + 0.6 };
        });
        palco.pincelada(arco, 'alvor', { folga: 1.4, papel: false });
      }
    });
  }

  // --- Aurora ------------------------------------------------------------------------------------------

  function lancar(e: DoPoder<'feixe'>): void {
    const de = palco.ponto(e.x + e.dirX * 0.8, e.z + e.dirZ * 0.8, 0.9);
    const ate = palco.ponto(e.x + e.dirX * e.comprimento, e.z + e.dirZ * e.comprimento, 0.9);
    const rumo = Math.atan2(ate.y - de.y, ate.x - de.x);
    const [c, s, longe] = [Math.cos(rumo), Math.sin(rumo), Math.hypot(ate.x - de.x, ate.y - de.y)];
    const cheia = e.largura * 30 * (1 + e.nivel * 0.12);
    palco.por(0.32 + e.nivel * 0.13, (t) => {
      // Uma pincelada só: entra de uma vez e seca do começo para o fim
      const meia = cheia * (t < 0.1 ? 0.6 + t * 4 : 1 - ((t - 0.1) / 0.9) ** 3 * 0.75);
      const seco = Math.max(0, (t - 0.3) / 0.7);
      const folga = meia + 12;
      noAr.pintar(Math.min(de.x, ate.x) - folga, Math.min(de.y, ate.y) - folga, Math.abs(ate.x - de.x) + folga * 2, Math.abs(ate.y - de.y) + folga * 2, (x, y) => {
        const ao = (x - de.x) * c + (y - de.y) * s;
        const lado = (y - de.y) * c - (x - de.x) * s;
        const largura = Math.abs(lado);
        if (largura > meia + 2 || ao < -meia * 0.5 || ao > longe) return undefined;
        const fio = Math.sin(lado * 1.9) * 0.5 + Math.sin(lado * 0.73 + 2) * 0.5;
        if (ao > longe * (0.9 + fio * 0.1)) return undefined;
        const u = Math.max(0, ao / longe);
        if (u < seco * (1.15 + fio * 0.5) - 0.12) return undefined;
        const boca = ao < meia ? Math.sqrt(Math.max(0, 1 - ((meia - ao) / (meia * 1.5)) ** 2)) : 1;
        const fundo = meia * boca * (1 - u ** 4 * 0.55) + Math.sin(ao * 0.09) * 1.6 - largura;
        if (fundo < 0 || (u > 0.55 && fio > 1.6 - u)) return undefined;
        return fundo < 4 ? TINTA : fundo < 7.5 ? COR_DA_TINTA.alvor : PAPEL;
      });
    });
    palco.estourar(de.x, de.y, 'alvor', { dura: 0.3, grande: e.nivel > 0 });
    palco.chutar(rumo, 4 + e.nivel * 6);
    palco.tocar('rasgo', 0.7 + e.nivel * 0.15);
    if (e.nivel > 0) palco.tocar('taiko', 0.6 + e.nivel * 0.2);
    if (e.nivel > 1 && palco.encher('alvor')) palco.cunhas(de.x, de.y, 90, PAPEL, 30);
    if (e.nivel > 0) palco.falar('aurora', de.x + c * longe * 0.3, de.y + s * longe * 0.3 - 60, 'alvor', 0.65);
    for (let k = 1.5; k < e.comprimento; k += 2) {
      palco.manchar(e.x + e.dirX * k, e.z + e.dirZ * k, e.largura);
      palco.bater(e.x + e.dirX * k, e.z + e.dirZ * k, 1.2 + e.largura, { para: 0.05 + e.nivel * 0.03, treme: 6, sobe: 3 + e.nivel * 1.6, vulto: 'tinta', tempoDoVulto: 0.16, empurra: 1.5 + e.nivel * 0.5 });
    }
  }
  function abrirORasgo({ x, z, dirX, dirZ, raio }: NoPonto): void {
    for (let k = 0; k * 1.6 + 1.4 < raio; k++) {
      const [qx, qz] = [x + dirX * (1.4 + k * 1.6), z + dirZ * (1.4 + k * 1.6)];
      const q = palco.ponto(qx, qz, 0.5);
      palco.depois(k * 0.024, () => {
        palco.estourar(q.x, q.y, 'alvor', { dura: 0.3, grande: k % 4 === 1 });
        palco.bater(qx, qz, 1.5, { para: 0.05, treme: 5, sobe: 6, vulto: 'tinta', tempoDoVulto: 0.14, empurra: 1.4 });
        palco.tocar('carimbo');
      });
    }
    palco.chutar(-Math.PI / 2, 6);
    palco.tocar('taiko');
  }
  function carregar(jogador: Jogador, dele: Lembrado, x: number, z: number): void {
    const nivel = nivelDaAurora(jogador.poderes.segurando!.tempo);
    const { olharX, olharZ } = jogador;
    const p = palco.ponto(x + olharX * 0.7, z + olharZ * 0.7, 1);
    if (nivel > dele.nivel) {
      palco.estourar(p.x, p.y, 'alvor', { dura: 0.2 });
      palco.tocar('carimbo', 0.6 + nivel * 0.2);
    }
    dele.nivel = nivel;
    // Riscos que correm para a mão: quanto mais carga, mais grossos. Oito desenhos por segundo, para não piscar
    const passo = Math.floor(palco.relogio * 8);
    for (let k = 0; k < 8 + nivel * 5; k++) {
      const a = sorte(k, 1, passo) * VOLTA;
      const d = 24 + sorte(k, 2, passo) * (40 + nivel * 26);
      noAr.linha(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, p.x + Math.cos(a) * (d + 14 + nivel * 9), p.y + Math.sin(a) * (d + 14 + nivel * 9), TINTA, 1 + nivel);
    }
    const raio = 6 + nivel * 5 + Math.sin(palco.relogio * 9);
    for (const [mais, tom] of [[3, TINTA], [0, COR_DA_TINTA.alvor], [-3, PAPEL]] as const) noAr.disco(p.x, p.y, raio + mais, tom);
    const [longe, largo] = [N.aurora.alcance[nivel]!, N.aurora.largura[nivel]! * areaDoPoder(jogador, 'aurora')];
    for (const s of [-1, 1]) {
      const beirada = (u: number) => palco.ponto(x + olharX * (0.6 + longe * u) - olharZ * largo * s, z + olharZ * (0.6 + longe * u) + olharX * largo * s);
      const [a, b] = [beirada(0), beirada(1)];
      noChao.linha(a.x, a.y, b.x, b.y, TINTA, 1 + nivel, 0.8);
    }
  }

  // --- Lobo --------------------------------------------------------------------------------------------

  function virar({ tipo, x, z, raio }: NoPonto): void {
    const p = palco.ponto(x, z, 0.8);
    if (tipo === 'virouLobo') {
      palco.estourar(p.x, p.y, 'sopro', { dura: 0.32, grande: true });
      if (palco.encher('sopro')) palco.cunhas(p.x, p.y, 64, PAPEL, 24);
      palco.falar('pele', p.x + 54, p.y - 66, 'sopro', 0.9);
      pingos(40, p.x, p.y, 'sopro', 170, { lado: 4, dura: 0.8 });
      for (let k = 0; k < 4; k++) palco.manchar(x, z, 1);
      return palco.tocar('uivo');
    }
    // O uivo do fim: três anéis serrilhados, como pelo arrepiado
    for (const k of [0, 1, 2]) palco.por(0.5, (t) => {
      const r = raio * METRO * facil(t) * (1 - k * 0.14);
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * VOLTA;
        const fora = r + (i % 2 ? 9 : 0) * (1 - t);
        const b = ((i + 1) / 44) * VOLTA;
        const dentro = r + (i % 2 ? 0 : 9) * (1 - t);
        noChao.linha(p.x + Math.cos(a) * fora, p.chao + (Math.sin(a) * fora) / 2, p.x + Math.cos(b) * dentro, p.chao + (Math.sin(b) * dentro) / 2, k === 1 ? COR_DA_TINTA.sopro : TINTA, 3);
      }
    }, k * 0.07);
    pingos(30, p.x, p.y, 'sopro', 130);
    palco.bater(x, z, raio, { para: 0.05, treme: 4, sobe: 3.5, vulto: 'tinta', tempoDoVulto: 0.1, empurra: 1.4 });
    palco.chutar(-Math.PI / 2, 4);
    palco.tocar('uivo', 0.7);
  }
  /** Duas fileiras de dentes de papel que se fecham. */
  function morder({ x, z, raio }: NoPonto): void {
    const p = palco.ponto(x, z, 0.7);
    palco.bater(x, z, Math.max(1, raio), { para: 0.08, treme: 5, sobe: 3, vulto: 'tinta', tempoDoVulto: 0.12, empurra: 1.4 });
    pingos(8, p.x, p.y, 'sopro', 140);
    palco.manchar(x, z);
    palco.chutar(Math.PI / 2, 2.6);
    palco.tocar('mordida');
    if (!palco.ritmo.cabe()) return;
    palco.por(0.26, (t) => {
      const abre = 30 * (1 - Math.min(1, t * 3.2));
      const some = t > 0.7 ? (1 - t) / 0.3 : 1;
      for (const s of [-1, 1]) for (let k = -3; k <= 3; k++) {
        const [cx, pe] = [p.x + k * 9, p.y + s * (abre + 13 - k * k * 0.9)];
        const dente = (k % 2 ? 10 : 15) * some;
        for (const [folga, tom] of [[2.4, TINTA], [0, PAPEL]] as const) {
          for (let d = -folga * 0.6; d < dente + folga; d++) {
            const meia = Math.max(0.5, (1 - Math.max(0, d) / (dente + folga)) * 4.6 + folga);
            noAr.linha(cx - meia, pe - s * d, cx + meia, pe - s * d, tom);
          }
        }
        noAr.linha(cx - 5, pe + s * 2, cx + 5, pe + s * 2, COR_DA_TINTA.sopro, 3, some);
      }
    });
  }
  function correrDeLobo(jogador: Jogador, dele: Lembrado, x: number, z: number, segundos: number): void {
    const { bote } = jogador.poderes;
    const p = palco.ponto(x, z);
    const rapido = Math.hypot(jogador.velX, jogador.velZ) * (1 + N.pele.velocidade);
    dele.andou += rapido * segundos;
    const olhar = bote ? { x: bote.dirX, z: bote.dirZ } : rapido > 0.5 ? { x: jogador.velX, z: jogador.velZ } : { x: jogador.olharX, z: jogador.olharZ };
    const pulo = bote && bote.tempo < N.pele.bote ? Math.sin((bote.tempo / N.pele.bote) * Math.PI) * 14 : 0;
    const quadro = bote
      ? quadroDe(arte.lobo, 'bote', Math.min(arte.lobo.animacoes.bote![1]! - 1, bote.tempo / 0.14), olhar)
      : quadroDe(arte.lobo, rapido > 0.5 ? 'correr' : 'parado', rapido > 0.5 ? (dele.andou / 3.1) * arte.lobo.animacoes.correr![1]! : palco.relogio * 4, olhar);
    lobo(p.x, p.y - pulo, quadro, p.y);
    sombraGrande.por(p.x, p.y, 0, CAMADA_DAS_SOMBRAS);
    if (rapido > 4 || bote) pegadas.push({ x: p.x, y: p.y - pulo, quadro, camada: p.y - 3, tempo: 0 });
    // A tinta ainda está molhada: pinga de quem corre
    graos.soltar(segundos * (rapido > 1 ? 26 : 8) * (jogador.poderes.lobo < 2 ? 2 : 1), p.x, p.y - 16 - pulo, { tons: [TINTA, TINTA, COR_DA_TINTA.sopro], forca: 24, sobe: 14, cai: 240, chao: p.y, dura: 0.5, espalha: 14, lado: 3 });
  }

  // --- Poço --------------------------------------------------------------------------------------------

  function girarOPoco(e: Ente, x: number, z: number, segundos: number): void {
    const p = palco.ponto(x, z);
    const abre = facil(Math.min(1, e.tempo / 0.25));
    const fecha = Math.min(1, Math.max(0, (e.duracao - e.tempo) / 0.28));
    const raio = e.raio * METRO * (0.15 + 0.85 * abre) * (0.35 + 0.65 * fecha);
    // Três braços de espiral, como redemoinho de gravura
    noChao.pintar(p.x - raio - 4, p.y - raio / 2 - 3, raio * 2 + 8, raio + 6, (a, b) => {
      const i = casaDaEspiral((a - p.x) / raio, ((b - p.y) * 2) / raio);
      if (i < 0) return undefined;
      const u = ESPIRAL.longe[i]!;
      const beirada = 1 + 0.035 * ONDULA[(Math.floor(ESPIRAL.volta[i]! * 9 * 64 + palco.relogio * 51) % 64 + 64) % 64]!;
      if (u > beirada) return undefined;
      if (u > beirada - 0.045 || u < 0.09) return TINTA;
      const w = ESPIRAL.braco[i]! + palco.relogio * 1.5;
      const v = w - Math.floor(w);
      return v < 0.2 * (1.3 - u * 0.5) ? TINTA : v < 0.2 + 0.26 * u ? PAPEL : COR_DA_TINTA.mare;
    });
    graos.soltar(segundos * 26, p.x + Math.cos(palco.relogio * 7) * raio, p.y + (Math.sin(palco.relogio * 7) * raio) / 2, { tons: [PAPEL, PAPEL, COR_DA_TINTA.mare], forca: 50, sobe: 30, cai: 120, dura: 0.5, lado: 4 });
    if (Math.floor(e.tempo / 0.6) !== Math.floor((e.tempo - segundos) / 0.6)) palco.tocar('redemoinho');
  }
  function jorrar({ x, z, raio }: NoPonto): void {
    const p = palco.ponto(x, z);
    palco.subirOnda(p.x, p.y, 0.72, 'mare');
    if (palco.encher('mare')) palco.cunhas(p.x, p.y - 50, 90, PAPEL, 24);
    palco.falar('poco', p.x + 74, p.y - 118, 'mare', 0.7);
    pingos(30, p.x, p.y - 30, 'mare', 210, { tons: [PAPEL, COR_DA_TINTA.mare, TINTA], chao: p.y + 16, cai: 420, dura: 0.9, lado: 4 });
    palco.por(0.45, (t) => palco.enso(p.x, p.y, raio * METRO * 1.3 * facil(t), 12 * (1 - t) + 1, 'mare', 0.6, { fecha: 0.96 }));
    for (let k = 0; k < 3; k++) palco.manchar(x, z, raio * 0.7);
    palco.bater(x, z, raio * 1.3, { para: 0.06, treme: 6, sobe: 7.5, vulto: 'tinta', tempoDoVulto: 0.14, empurra: 1.3 });
    palco.chutar(-Math.PI / 2, 7);
    palco.tocar('agua');
  }

  // --- Lua ---------------------------------------------------------------------------------------------

  function luar(e: Ente, x: number, z: number, vivas: Set<number>): void {
    vivas.add(e.id);
    const p = palco.ponto(x, z, 0.8);
    sombras.por(p.x, p.chao, 0, CAMADA_DAS_SOMBRAS);
    const caminho = caminhos.get(e.id) ?? [];
    caminhos.set(e.id, caminho);
    caminho.unshift({ x: p.x, y: p.y });
    if (caminho.length > 11) caminho.pop();
    // O rastro é uma pincelada que afina, não uma nuvem de pontos
    palco.pincelada(caminho.map((c, k) => ({ ...c, grosso: 26 * (1 - k / caminho.length) ** 1.3 })).reverse(), 'veu', { papel: false });
    palco.sprite('luaDeTinta', Math.floor(palco.relogio * 26) % 12, p.x, p.y, p.chao + 8, 'veu');
  }
  function bater({ x, z, dirX, dirZ, raio: vezes }: NoPonto): void {
    const p = palco.ponto(x, z, 0.8);
    const a = palco.rumo(dirX, dirZ);
    const setima = vezes > 0 && vezes % 7 === 0;
    palco.estourar(p.x, p.y, 'veu', { dura: 0.24, grande: setima });
    palco.riscar(p.x, p.y, a + (vezes % 2 ? 0.7 : -0.7), 'veu', 0.2);
    palco.manchar(x, z);
    palco.bater(x, z, 0.9, { para: 0.09, treme: 5, sobe: 3.2, vulto: 'tinta', tempoDoVulto: 0.12, empurra: 1.5 });
    palco.chutar(a, 2 + Math.min(3, vezes * 0.3));
    palco.tocar('carimbo', 0.7 + Math.min(0.4, vezes * 0.04));
    if (!setima) return;
    palco.encher('veu', false);
    palco.tocar('taiko', 0.8);
    palco.falar('lua', p.x + 46, p.y - 54, 'veu');
  }

  // --- Fio ---------------------------------------------------------------------------------------------

  /** Um raio desenhado a pincel: poucos ângulos, todos duros. */
  function relampago(x0: number, y0: number, x1: number, y1: number, grosso: number, semente: number, quebra = 1): void {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const longe = Math.hypot(dx, dy) || 1;
    const quantos = Math.max(2, Math.round(longe / 26));
    const pontos = [{ x: x0, y: y0, grosso: grosso * 0.7 }];
    for (let k = 1; k < quantos; k++) {
      const u = (k + (sorte(k, 1, semente) - 0.5) * 0.5) / quantos;
      const d = (k % 2 ? 1 : -1) * (6 + 9 * sorte(k, 2, semente)) * quebra;
      pontos.push({ x: x0 + dx * u - (dy / longe) * d, y: y0 + dy * u + (dx / longe) * d, grosso: grosso * (0.75 + 0.5 * sorte(k, 3, semente)) });
    }
    palco.pincelada([...pontos, { x: x1, y: y1, grosso: grosso * 0.6 }], 'vendaval');
  }
  function saltar({ x, z, paraX, paraZ }: DoPoder<'salto'>): void {
    // Os saltos chegam um por passo: a conta atravessa os passos e recomeça quando o raio descansa
    if (palco.relogio - saltos.ultimo > 0.25) saltos.quantos = 0;
    const qual = saltos.quantos++;
    saltos.ultimo = palco.relogio;
    const [p, q] = [palco.ponto(x, z, 0.8), palco.ponto(paraX, paraZ, 0.7)];
    const semente = Math.random() * 99;
    palco.por(0.3, (t) => relampago(p.x, p.y, q.x, q.y, 11 * (1 - t) ** 0.6 + 2, semente));
    palco.estourar(q.x, q.y, 'vendaval', { dura: 0.28, grande: qual === 2 });
    palco.manchar(paraX, paraZ);
    palco.bater(paraX, paraZ, 0.7, { para: 0.14, treme: 5, sobe: 4, vulto: qual % 2 ? 'papel' : 'tinta', tempoDoVulto: 0.13, empurra: 1.4 });
    palco.chutar(palco.rumo(paraX - x, paraZ - z), 2.6);
    palco.tocar('carimbo', 0.8);
    if (qual !== 2) return;
    if (palco.encher('vendaval')) palco.cunhas(q.x, q.y, 70, PAPEL);
    palco.tocar('taiko', 0.9);
    palco.falar('fio', q.x + 50, q.y - 56, 'vendaval');
  }
  function amarrar(e: Ente, vivos: NoDesenho['inimigos']): void {
    const presos = e.amarrados.flatMap((id) => vivos.find((i) => i.id === id) ?? []);
    const passo = Math.floor(palco.relogio * 7);
    const forte = e.espera > 0;
    if (e.duracao - e.tempo < 0.4 && Math.floor(palco.relogio * 8) % 2) return;
    presos.forEach((i, k) => {
      const p = palco.ponto(i.x, i.z, 0.6);
      noChao.anel(p.x, p.chao, 15, 3, TINTA);
      const outro = presos[k + 1];
      if (!outro) return;
      const q = palco.ponto(outro.x, outro.z, 0.6);
      relampago(p.x, p.y, q.x, q.y, forte ? 7 : 2.5, i.id + passo, forte ? 0.9 : 0.5);
    });
  }

  // --- Inverno -----------------------------------------------------------------------------------------

  /** Pena fina, e não pincel: geada em hachuras e um floco que gira devagar. */
  function frio(x: number, z: number, segundos: number, area: number): void {
    const p = palco.ponto(x, z);
    const r = N.inverno.raio * area * METRO;
    const em = (a: number, d: number, lado: number): [number, number] => [p.x + Math.cos(a) * d - Math.sin(a) * lado, p.y + (Math.sin(a) * d + Math.cos(a) * lado) / 2];
    const ramo = (a: number, de: number, l1: number, ate: number, l2: number, miolo: number) => {
      const [u, v] = [em(a, de, l1), em(a, ate, l2)];
      noChao.linha(...u, ...v, TINTA, 3);
      noChao.linha(...u, ...v, miolo);
    };
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * VOLTA + palco.relogio * 0.3;
      ramo(a, r * 0.16, 0, r * 0.92, 0, PAPEL);
      for (const onde of [0.34, 0.54, 0.72]) for (const s of [-1, 1]) ramo(a, r * onde, 0, r * (onde + 0.14), s * r * (0.17 - onde * 0.08), COR_DA_TINTA.mare);
    }
    // A beirada é hachura: riscos curtos, todos para o mesmo lado
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * VOLTA - palco.relogio * 0.08;
      const fora = r * (1 - 0.1 * sorte(k, 3));
      noChao.linha(...em(a, fora, 0), ...em(a + 0.07, r * (0.9 - 0.07 * sorte(k, 5)), 0), k % 3 ? TINTA : PAPEL, k % 3 ? 2 : 1);
    }
    graos.soltar(segundos * 22, p.x + (Math.random() - 0.5) * r * 1.6, p.y + (Math.random() - 0.5) * r * 0.8 - 20, { tons: [PAPEL], forca: 22, sobe: -12, freio: 0.4, dura: 1, lado: 3 });
  }
  function congelar({ x, z }: NoPonto): void {
    const p = palco.ponto(x, z, 0.9);
    palco.bater(x, z, 0.6, { treme: 2, vulto: 'papel', tempoDoVulto: 0.1 });
    palco.tocar('gelo', 0.8);
    if (!palco.ritmo.cabe(0.5)) return;
    palco.por(0.22, (t) => {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * VOLTA + 0.26;
        const [de, ate] = [6 + t * 20, 12 + t * 26];
        for (const [tom, grosso] of [[TINTA, 3], [PAPEL, 1]] as const) noAr.linha(p.x + Math.cos(a) * de, p.y + Math.sin(a) * de, p.x + Math.cos(a) * ate, p.y + Math.sin(a) * ate, tom, grosso, 1 - t * 0.4);
      }
    });
  }
  /** Cacos de vidro: triângulos de papel com borda de tinta, que voam e giram. */
  function estilhacar({ x, z, raio }: NoPonto): void {
    const p = palco.ponto(x, z, 0.7);
    const forte = raio > 1;
    palco.tocar('vidro', forte ? 1 : 0.4);
    if (!palco.ritmo.cabe(forte ? 1 : 0.4)) return;
    const semente = Math.random() * 99;
    palco.por(forte ? 0.5 : 0.3, (t, tempo) => {
      for (let k = 0; k < (forte ? 13 : 5); k++) {
        const a = sorte(k, 1, semente) * VOLTA;
        const v = (forte ? 210 : 90) * (0.4 + 0.7 * sorte(k, 2, semente));
        const [cx, cy] = [p.x + Math.cos(a) * v * tempo * (1 - t * 0.35), p.y + Math.sin(a) * v * tempo * 0.6 - 90 * tempo + 330 * tempo * tempo];
        const r = (forte ? 9 : 5) * (0.6 + sorte(k, 3, semente)) * (1 - t * 0.5);
        const gira = sorte(k, 4, semente) * 9 + tempo * 9;
        const canto = (n: number, folga: number): [number, number] => [cx + Math.cos(gira + n * 2.3) * (r + folga) * (n ? 0.6 : 1.3), cy + Math.sin(gira + n * 2.3) * (r + folga) * (n ? 0.6 : 1.3)];
        for (const [folga, tom] of [[2.2, TINTA], [0, k % 3 ? PAPEL : COR_DA_TINTA.mare]] as const) triangulo(canto(0, folga), canto(1, folga), canto(2, folga), tom);
      }
    });
    if (!forte) return;
    rachar(x, z, raio * 1.1, 0.8, 8, 1.4);
    palco.bater(x, z, raio, { para: 0.05, treme: 4, sobe: 3.4, vulto: 'papel', tempoDoVulto: 0.08, empurra: 1.3 });
    palco.chutar(-Math.PI / 2, 2.4);
    palco.falar('inverno', p.x + 48, p.y - 54, 'mare', 0.5);
  }
  function triangulo(a: [number, number], b: [number, number], c: [number, number], tom: number): void {
    const [x0, y0] = [Math.min(a[0], b[0], c[0]), Math.min(a[1], b[1], c[1])];
    const lado = (p: [number, number], q: [number, number], x: number, y: number) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    noAr.pintar(x0, y0, Math.max(a[0], b[0], c[0]) - x0 + 1, Math.max(a[1], b[1], c[1]) - y0 + 1, (x, y) => {
      const [u, v, w] = [lado(a, b, x, y), lado(b, c, x, y), lado(c, a, x, y)];
      return (u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0) ? tom : undefined;
    });
  }

  // --- Sombra ------------------------------------------------------------------------------------------

  /** O corpo se descola em dois, como carimbo torto. */
  function soltarASombra(x: number, z: number): void {
    const p = palco.ponto(x, z, 0.8);
    palco.encher('veu');
    palco.falar('sombra', p.x + 52, p.y - 60, 'veu', 0.9);
    palco.por(0.5, (t) => {
      for (const s of [-1, 1]) {
        const d = s * 34 * facil(t);
        palco.pincelada([{ x: p.x + d, y: p.y - 42, grosso: 1 }, { x: p.x + d * 1.15, y: p.y - 6, grosso: 11 * (1 - t) + 1 }, { x: p.x + d, y: p.y + 24, grosso: 1 }], 'veu', { papel: false });
      }
    });
    pingos(26, p.x, p.y, 'veu', 90, { dura: 0.9, lado: 4 });
    for (let k = 0; k < 3; k++) palco.manchar(x, z, 0.8);
    palco.tocar('sussurro');
  }
  function atrasada(jogador: Jogador, dele: Lembrado, segundos: number): void {
    const meu = jogador.poderes;
    if (!meu.atrasada) return;
    const { x, z, dirX, dirZ, velX, velZ, acao, forno } = meu.atrasada;
    const p = palco.ponto(x, z);
    const quem = atrasadas.find(({ linha }) => linha === ROUPA_DA_ARMA[jogador.equipamento.arma])!;
    Object.assign(fantasma, jogador, { olharX: dirX, olharZ: dirZ, velX, velZ, acao: acao?.arma === jogador.equipamento.arma ? acao : undefined, impulso: undefined, vida: 1 });
    const quadro = dele.animar(fantasma as Jogador, segundos);
    for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]] as const) quem.contorno.por(p.x + a, p.y + b, quadro, p.y - 1, 1);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) quem.borda.por(p.x + a, p.y + b, quadro, p.y - 0.6, 1);
    quem.corpo.por(p.x, p.y, quadro, p.y, 1);
    // Ela escorre para baixo, e não para cima como as outras coisas do Sopro
    graos.soltar(segundos * 20, p.x, p.y - 20, { tons: [TINTA], forca: 6, cai: 160, chao: p.y + 2, dura: 0.7, espalha: 9, lado: 3 });
    if (forno >= 0) soprar(x, z, dirX, dirZ, forno, segundos, areaDoPoder(jogador, 'forno'), 'veu');
  }
  const fantasma: Partial<Jogador> = {};

  // --- Troca -------------------------------------------------------------------------------------------

  /** Um rasgo em pé no papel, em forma de olho, que abre e fecha. */
  function rasgo(x: number, y: number, t: number): void {
    const meia = 15 * Math.sin(Math.min(1, t * 1.5) * Math.PI);
    if (meia < 0.5) return;
    noAr.pintar(x - meia - 4, y - 46, meia * 2 + 8, 92, (a, b) => {
      const v = (b - y) / 46;
      const largo = meia * (1 - v * v) + Math.sin(b * 0.7) * 0.9;
      const fundo = largo - Math.abs(a - x);
      return fundo < -3 || Math.abs(v) > 0.97 ? undefined : fundo < 0 ? TINTA : fundo < 3.5 ? COR_DA_TINTA.vendaval : PAPEL;
    });
  }
  function trocar(x: number, z: number, quem: Jogador | undefined): void {
    palco.tocar('estalo', 0.7);
    if (!quem) return;
    const [p, q] = [palco.ponto(x, z, 0.8), palco.ponto(quem.x, quem.z, 0.8)];
    palco.por(0.34, (t) => {
      rasgo(p.x, p.y, t);
      rasgo(q.x, q.y, Math.max(0, t - 0.12));
      const [de, ate] = [Math.max(0, t * 1.5 - 0.5), Math.min(1, t * 2)];
      palco.pincelada(Array.from({ length: 9 }, (_, k) => {
        const u = de + ((ate - de) * k) / 8;
        return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u - Math.sin(u * Math.PI) * 24, grosso: 6 * Math.sin((k / 8) * Math.PI) + 0.5 };
      }), 'vendaval', { papel: false, folga: 1.8 });
    });
    palco.chutar(palco.rumo(quem.x - x, quem.z - z), 2);
    palco.manchar(x, z);
  }
  function esvaziar(e: Ente, x: number, z: number): void {
    const p = palco.ponto(x, z, 0.7);
    const t = e.tempo / e.duracao;
    const r = e.raio * METRO;
    // O chão é puxado para dentro em farpas, e o buraco cresce
    const passo = Math.floor(palco.relogio * 9);
    for (let k = 0; k < 22; k++) {
      const a = ((k + sorte(k, passo)) / 22) * VOLTA;
      const [fora, dentro] = [r * (1 - t * 0.5), r * (0.4 - t * 0.2)];
      palco.pincelada([{ x: p.x + Math.cos(a) * fora, y: p.chao + (Math.sin(a) * fora) / 2, grosso: 0.6 }, { x: p.x + Math.cos(a + 0.4) * dentro, y: p.chao + (Math.sin(a + 0.4) * dentro) / 2, grosso: 3 + t * 3 }], 'vendaval', { pincel: noChao, papel: false, folga: 1.2 });
    }
    for (const [mais, tom] of [[6, PAPEL], [3.5, COR_DA_TINTA.vendaval], [0, TINTA]] as const) noAr.disco(p.x, p.y, 6 + t * 20 + mais, tom);
  }
  function implodir({ x, z, raio }: NoPonto): void {
    const p = palco.ponto(x, z, 0.7);
    palco.estourar(p.x, p.y, 'vendaval', { dura: 0.32, grande: true });
    if (palco.encher('vendaval', false)) palco.cunhas(p.x, p.y, 60, TINTA, 24);
    palco.falar('troca', p.x + 50, p.y - 58, 'vendaval');
    palco.por(0.34, (t) => palco.enso(p.x, p.chao, raio * METRO * (0.4 + 0.75 * facil(t)), 11 * (1 - t) + 1, 'vendaval', 2.4, { fecha: 0.97 }));
    for (let k = 0; k < 4; k++) palco.manchar(x, z, raio * 0.6);
    palco.bater(x, z, raio, { para: 0.07, treme: 6, sobe: 5, vulto: 'tinta', tempoDoVulto: 0.14, empurra: 1.6 });
    palco.chutar(Math.PI / 2, 6);
    palco.tocar('estalo');
    palco.tocar('taiko', 0.8);
  }

  // --- Forno -------------------------------------------------------------------------------------------

  function soprar(x: number, z: number, dirX: number, dirZ: number, tempo: number, segundos: number, area: number, qual: Tinta = 'brasa'): void {
    const alcance = alcanceDoForno(tempo) * area;
    const quantos = segundos * 44 + Math.random();
    for (let k = 1; k <= quantos; k++) {
      const a = Math.atan2(dirX, dirZ) + (Math.random() - 0.5) * N.forno.abertura * 0.9;
      const dura = 0.34 + Math.random() * 0.18;
      rolos.push({ x: x + dirX * 0.75, z: z + dirZ * 0.75, dirX: Math.sin(a), dirZ: Math.cos(a), rapido: (alcance - 1) / dura, tempo: 0, dura, jeito: ['um', 'dois', 'tres'][Math.floor(Math.random() * 3)]!, longe: qual === 'brasa' ? 0 : 1 });
    }
    if ((desdeABrasa += segundos) > 0.22) {
      desdeABrasa = 0;
      palco.manchar(x + dirX * alcance * 0.6, z + dirZ * alcance * 0.6, alcance * 0.3);
      palco.tocar('fogo');
    }
    const p = palco.ponto(x + dirX * 1.1, z + dirZ * 1.1, 0.9);
    graos.soltar(segundos * 46, p.x, p.y, { tons: [PAPEL, COR_DA_TINTA[qual], TINTA], forca: 250, rumo: palco.rumo(dirX, dirZ), abre: 0.8, sobe: 14, freio: 2.4, dura: 0.6, lado: 3 });
  }

  // --- O que aconteceu ---------------------------------------------------------------------------------

  function comecou({ poder, x, z, dirX, dirZ, daSombra }: DoPoder<'usou'>, quem: Jogador | undefined): void {
    const p = palco.ponto(x, z, 0.9);
    const qual: Tinta = daSombra ? 'veu' : PODERES[poder].corrente;
    switch (poder) {
      case 'corvos': return chamarCorvos(x, z);
      case 'sombra': return soltarASombra(x, z);
      case 'troca': return trocar(x, z, quem);
      case 'pele': case 'sino': return;
      case 'inverno': {
        const r = N.inverno.raio * (quem ? areaDoPoder(quem, 'inverno') : 1) * METRO;
        palco.por(0.4, (t) => palco.enso(p.x, p.chao, r * facil(t), 5 * (1 - t) + 1, 'mare', 1, { fecha: 1, papel: false }));
        return palco.tocar('gelo');
      }
      case 'lua':
        palco.riscar(p.x, p.y, palco.rumo(dirX, dirZ), qual, 0.2);
        return palco.tocar('rasgo', 0.6);
      case 'poco': return palco.tocar('redemoinho');
      case 'aurora': case 'forno': return;
      default:
        palco.estourar(p.x + (dirX - dirZ) * 14, p.y + (dirX + dirZ) * 7, qual, { dura: 0.18 });
        palco.tocar('traco');
    }
  }

  function ouvir(evento: EventoDePoder, dono: Jogador | undefined): void {
    const p = palco.ponto(evento.x, evento.z, 0.8);
    switch (evento.tipo) {
      case 'usou': return comecou(evento, dono);
      case 'bicada': return bicar(evento);
      case 'sumiu': return pingos(6, p.x, p.y - 30, 'veu', 50, { dura: 0.8 });
      case 'plantou':
        palco.manchar(evento.x, evento.z, 0);
        pingos(6, p.x, p.chao, 'raiz', 60, { chao: p.chao, cai: 260, dura: 0.4 });
        return palco.tocar('traco');
      case 'brotou': return brotar(evento);
      case 'tocou': return badalar(evento);
      case 'jorro': return jorrar(evento);
      case 'batida': return bater(evento);
      case 'pegou':
        palco.estourar(p.x, p.y, 'veu', { dura: 0.22 });
        return palco.tocar('traco');
      case 'vacuo': return implodir(evento);
      case 'congelou': return congelar(evento);
      case 'quebrou': return estilhacar(evento);
      case 'rachou': return abrirORasgo(evento);
      case 'virouLobo': case 'virouGente': return virar(evento);
      case 'bote':
        palco.riscar(p.x, p.y + 10, palco.rumo(evento.dirX, evento.dirZ), 'sopro', 0.24);
        return palco.tocar('traco');
      case 'mordida': return morder(evento);
      case 'salto': return saltar(evento);
      case 'feixe': return lancar(evento);
      case 'naoDeu':
    }
  }

  /** As habilidades que vieram da arma e da armadura: o mesmo pincel, com menos tinta. */
  const HABILIDADES: Partial<Record<IdDeHabilidade, (x: number, z: number, dirX: number, dirZ: number, alvoX: number, alvoZ: number) => void>> = {
    corteQueAvanca(x, z, dirX, dirZ) {
      const p = palco.ponto(x + dirX, z + dirZ, 0.8);
      palco.riscar(p.x, p.y, palco.rumo(dirX, dirZ), 'sopro', 0.26);
      palco.chutar(palco.rumo(dirX, dirZ), 2);
      palco.tocar('rasgo', 0.6);
    },
    danca(x, z) {
      const p = palco.ponto(x, z, 0.9);
      for (let k = 0; k < 7; k++) palco.depois(k * 0.07, () => {
        palco.riscar(p.x + (sorte(k, 1) - 0.5) * 60, p.y + (sorte(k, 2) - 0.5) * 36, k * 2.4, 'sopro', 0.22);
        palco.tocar('traco');
      });
      palco.falar('danca', p.x + 60, p.y - 66, 'sopro', 0.7);
      palco.tocar('rasgo', 0.7);
    },
    muralha(x, z) {
      const p = palco.ponto(x, z);
      palco.por(0.45, (t) => palco.enso(p.x, p.y, 62 * facil(Math.min(1, t * 1.6)), 11 * (1 - t) + 2, 'alvor', 2.2));
      palco.falar('muralha', p.x + 54, p.y - 80, 'alvor', 0.55);
      palco.tocar('escudo');
    },
    provocar(x, z) {
      const p = palco.ponto(x, z, 1.5);
      // As linhas do grito, em volta da boca
      palco.por(0.34, (t) => {
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * VOLTA;
          const de = 26 + t * 60 + sorte(k, 4) * 12;
          palco.pincelada([{ x: p.x + Math.cos(a) * de, y: p.y + Math.sin(a) * de * 0.7, grosso: 1 }, { x: p.x + Math.cos(a) * (de + 24), y: p.y + Math.sin(a) * (de + 24) * 0.7, grosso: 6 * (1 - t) + 1 }], 'brasa', { papel: false, folga: 1.6 });
        }
      });
      palco.falar('provocar', p.x + 46, p.y - 46, 'brasa', 0.6);
      palco.tocar('taiko', 0.7);
    },
    flechaDividida(x, z, dirX, dirZ) {
      const p = palco.ponto(x + dirX * 1.2, z + dirZ * 1.2, 1.1);
      for (const k of [-0.28, 0, 0.28]) palco.riscar(p.x, p.y, palco.rumo(dirX, dirZ) + k, 'sopro', 0.18);
      palco.tocar('traco');
    },
    temporal(_x, _z, _dx, _dz, alvoX, alvoZ) {
      const p = palco.ponto(alvoX, alvoZ);
      // Chuva de gravura: riscos finos e retos, todos no mesmo sentido
      palco.por(0.7, (t) => {
        for (let k = 0; k < 26; k++) {
          const [x, y] = [p.x + (sorte(k, 1) - 0.5) * 190, p.y + (sorte(k, 2) - 0.5) * 90 - 150 + ((t * 2.2 + sorte(k, 3)) % 1) * 150];
          noAr.linha(x + 7, y - 30, x, y, TINTA, 2);
        }
      });
      palco.tocar('traco');
    },
    instinto(x, z) {
      const p = palco.ponto(x, z);
      palco.por(0.5, (t) => palco.enso(p.x, p.y, 54 * (1.5 - 0.5 * facil(t)), 5, 'alvor', palco.relogio, { fecha: 0.7 }));
      palco.tocar('gelo', 0.6);
    },
    marcar(_x, _z, _dx, _dz, alvoX, alvoZ) {
      const p = palco.ponto(alvoX, alvoZ, 0.9);
      // Um X de duas pinceladas, uma depois da outra
      [0.8, -0.8].forEach((a, k) => palco.depois(k * 0.09, () => {
        palco.riscar(p.x, p.y, a, 'alvor', 0.4);
        palco.tocar('traco');
      }));
    },
    esfera(x, z, dirX, dirZ) {
      const p = palco.ponto(x + dirX, z + dirZ, 1.1);
      palco.estourar(p.x, p.y, 'brasa', { dura: 0.18 });
      palco.tocar('fogo');
    },
    chamas(x, z) {
      const p = palco.ponto(x, z);
      palco.por(0.35, (t) => palco.enso(p.x, p.y, 50 * facil(t), 8 * (1 - t) + 1, 'brasa', 0.4));
      palco.tocar('fogo');
    },
    barreira(x, z) {
      const p = palco.ponto(x, z, 0.9);
      palco.por(0.4, (t) => palco.enso(p.x, p.y, 44 * facil(Math.min(1, t * 1.8)), 7 * (1 - t) + 1, 'sopro', 4, { pincel: noAr, deitado: 1, fecha: 0.94 }));
      palco.tocar('escudo', 0.7);
    },
    recuperar(x, z) {
      const p = palco.ponto(x, z);
      palco.por(0.7, (t) => {
        for (let k = 0; k < 6; k++) {
          const u = (t * 1.3 + sorte(k, 2)) % 1;
          const [cx, cy] = [p.x + (sorte(k, 1) - 0.5) * 56, p.y - u * 66];
          palco.pincelada([{ x: cx, y: cy, grosso: 1 }, { x: cx + 3, y: cy - 10, grosso: 5 * (1 - u) }, { x: cx, y: cy - 20, grosso: 1 }], 'sopro', { papel: false, folga: 1.5 });
        }
      });
      palco.tocar('gelo', 0.5);
    },
  };

  const DESENHAR: Record<Ente['tipo'], (e: Ente, x: number, z: number, segundos: number, marcas: Marcas, vivos: NoDesenho['inimigos'], luas: Set<number>) => void> = {
    corvo: voar,
    lua: (e, x, z, _s, _m, _v, luas) => luar(e, x, z, luas),
    poco: girarOPoco,
    vacuo: esvaziar,
    fio: (e, _x, _z, _s, _m, vivos) => void (e.fase && amarrar(e, vivos)),
    semente(e, x, z, segundos, marcas) {
      const voo = e.tempo / N.semente.voo;
      if (voo < 1) {
        const p = palco.ponto(e.deX + (x - e.deX) * voo, e.deZ + (z - e.deZ) * voo, 1 - voo + Math.sin(voo * Math.PI) * 1.9);
        semente(p.x, p.y + 6, quadroDe(arte.semente, 'semente', palco.relogio * 24), p.chao + 2);
        sombras.por(p.x, p.chao, 0, CAMADA_DAS_SOMBRAS);
        return graos.soltar(segundos * 26, p.x, p.y, { tons: [TINTA], forca: 10, dura: 0.3, lado: 3 });
      }
      const p = palco.ponto(x, z);
      const acordada = e.fase === 2;
      semente(p.x + (acordada ? (Math.random() - 0.5) * 4 : 0), p.y, quadroDe(arte.semente, 'semente', palco.relogio * (acordada ? 24 : 6) + e.id), p.y);
      marcas.cerco(x, z, N.semente.gatilho, palco.relogio * 0.5 + e.id, cor('#b9dc62'), 0);
    },
    sino(e, x, z, segundos, marcas) {
      const p = palco.ponto(x, z);
      const resta = tocando.get(chave(x, z)) ?? 0;
      tocando.set(chave(x, z), Math.max(0, resta - segundos));
      if (e.tempo <= segundos * 1.5) plantarSino(x, z);
      sino(p.x, p.y, e.tempo < 0.3 ? quadroDe(arte.sino, 'chegar', e.tempo / 0.06) : resta > 0 ? quadroDe(arte.sino, 'tocar', Math.min(7, (0.9 - resta) / 0.1)) : quadroDe(arte.sino, 'parado'), p.y);
      sombraGrande.por(p.x, p.y, 0, CAMADA_DAS_SOMBRAS);
      marcas.cerco(x, z, N.sino.raio * e.area, palco.relogio * 0.6, cor('#f4d06a'), 0);
    },
    onda(e, x, z) {
      const p = palco.ponto(x, z);
      const t = e.tempo / e.duracao;
      palco.enso(p.x, p.y, e.raio * METRO, 16 * (1 - t) + 3, 'alvor', e.id * 2.1 + t, { fecha: 0.94 });
    },
    racha(e) {
      const [a, b] = [palco.ponto(e.x + e.velX, e.z + e.velZ), palco.ponto(e.x + e.velX * e.deX, e.z + e.velZ * e.deX)];
      for (const [grosso, tom] of [[11, TINTA], [5, COR_DA_TINTA.alvor], [2, PAPEL]] as const) noChao.linha(a.x, a.y, b.x, b.y, tom, grosso);
    },
  };

  return {
    grupo,
    limpar() {
      palco.limpar();
      tocando = new Map();
      rolos = [];
      pegadas = [];
      caminhos.clear();
      lembrados.clear();
      saltos = { ultimo: -9, quantos: 0 };
    },
    ouvir(evento, dono, nosso = true) {
      palco.nosso = nosso;
      ouvir(evento, dono);
      palco.nosso = true;
    },
    ouvirLuta(evento, nosso) {
      palco.nosso = nosso;
      if (evento.tipo === 'habilidade') HABILIDADES[evento.id]?.(evento.x, evento.z, evento.dirX, evento.dirZ, evento.alvoX, evento.alvoZ);
      else if (evento.tipo === 'explosao') {
        const p = palco.ponto(evento.x, evento.z, 0.5);
        palco.estourar(p.x, p.y, 'brasa', { dura: 0.32, grande: true });
        palco.falar('esfera', p.x + 48, p.y - 56, 'brasa');
        for (let k = 0; k < 3; k++) palco.manchar(evento.x, evento.z, evento.raio * 0.6);
        palco.bater(evento.x, evento.z, evento.raio, { para: 0.05, treme: 5, sobe: 4, vulto: 'tinta', tempoDoVulto: 0.12, empurra: 1.4 });
        palco.tocar('taiko', 0.8);
      }
      palco.nosso = true;
    },
    atualizar({ jogador: eu, outros, inimigos: vivos, entes, gelos: presos }, fracao, segundos, marcas) {
      palco.comecar(segundos);
      const entre = (a: number, b: number) => a + (b - a) * fracao;
      const luas = new Set<number>();
      for (const e of entes) {
        palco.nosso = e.dono === eu.id;
        DESENHAR[e.tipo](e, entre(e.xAnterior, e.x), entre(e.zAnterior, e.z), segundos, marcas, vivos, luas);
      }
      for (const id of caminhos.keys()) if (!luas.has(id)) caminhos.delete(id);
      for (const { id, resta } of presos) {
        const preso = vivos.find((i) => i.id === id);
        if (!preso) continue;
        const p = palco.ponto(entre(preso.xAnterior, preso.x), entre(preso.zAnterior, preso.z));
        const treme = resta < 0.5 ? Math.round(Math.sin(palco.relogio * 60)) : 0;
        gelo(p.x + treme, p.y, quadroDe(arte.gelo, 'gelo', Math.min(4, (N.inverno.gelo - resta) / 0.05)), p.y + 2, presos.length < 12);
      }
      for (const quem of [eu, ...outros]) {
        if (quem.vida <= 0) continue;
        palco.nosso = quem === eu;
        const { inverno, segurando, sombra, lobo: resta } = quem.poderes;
        const dele = lembrar(quem.id);
        const [x, z] = [entre(quem.xAnterior, quem.x), entre(quem.zAnterior, quem.z)];
        if (inverno) frio(x, z, segundos, areaDoPoder(quem, 'inverno'));
        if (segurando?.poder === 'forno') {
          soprar(x, z, quem.olharX, quem.olharZ, segurando.tempo, segundos, areaDoPoder(quem, 'forno'));
          if (!dele.falouDoForno && segurando.tempo > 0.5) {
            dele.falouDoForno = true;
            const p = palco.ponto(x + quem.olharX * 2.4, z + quem.olharZ * 2.4, 2.4);
            palco.falar('forno', p.x, p.y, 'brasa', 0.8);
          }
        } else dele.falouDoForno = false;
        if (segurando?.poder === 'aurora') carregar(quem, dele, x, z);
        else dele.nivel = 0;
        if (sombra > 0) atrasada(quem, dele, segundos);
        if (resta > 0) correrDeLobo(quem, dele, x, z, segundos);
      }
      palco.nosso = true;

      for (const r of rolos) {
        r.tempo += segundos;
        const t = r.tempo / r.dura;
        if (t >= 1) continue;
        const p = palco.ponto(r.x + r.dirX * r.rapido * r.tempo, r.z + r.dirZ * r.rapido * r.tempo, 0.95 - t * 0.2);
        palco.sprite('rolo', quadroDe(tintas.rolo, r.jeito, t * 7), p.x, p.y, p.chao + 4, r.longe ? 'veu' : 'brasa');
      }
      rolos = rolos.filter((r) => r.tempo < r.dura);
      for (const g of pegadas) {
        g.tempo += segundos;
        if (g.tempo < 0.2) rastrosDoLobo.por(g.x, g.y, g.quadro, g.camada, 0.5 * (1 - g.tempo / 0.2));
      }
      pegadas = pegadas.filter((g) => g.tempo < 0.2);
      palco.acabar(segundos);
      marcas.avisosPorCima(palco.avisos);
    },
    revelar: (renderizador) => palco.revelar(renderizador),
    congelado(segundos) {
      if (palco.congela <= 0) return false;
      if (palco.atePular > 0) {
        palco.atePular -= segundos;
        return false;
      }
      palco.congela -= segundos;
      return palco.congela > 0;
    },
    get telaCheia() {
      return palco.telaCheia;
    },
    configurar({ tinta }) {
      palco.ritmo.intensidade = tinta;
    },
  };
}
