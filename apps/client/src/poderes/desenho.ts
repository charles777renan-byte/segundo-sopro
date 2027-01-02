import { Group } from 'three';
import { CORES_DA_CORRENTE } from '@segundo-sopro/arte/correntes';
import { alcanceDoForno, areaDoPoder, DOS_PODERES as N, nivelDaAurora, PODERES, type EventoDePoder, type Jogador } from '@segundo-sopro/sim';
import type { EnteNaFoto as Ente } from '@segundo-sopro/rede';
import type { Arte, FolhaAnimada } from '../arte/carregar.ts';
import { acaso, cor } from '../arte/cores.ts';
import { quadroDe } from '../arte/folha.ts';
import { desenharSombra } from '../arte/sombra.ts';
import type { Marcas } from '../marcas.ts';
import { paraTela, PIXELS_POR_METRO_DE_ALTURA as ALTO } from '../projecao.ts';
import { animarHeroi, ROUPA_DA_ARMA } from '../quadros.ts';
import type { Vista } from '../rede/vista.ts';
import { CAMADA_DAS_MARCAS, CAMADA_DAS_SOMBRAS, LoteDeSprites } from '../sprites.ts';
import type { Tela } from '../tela.ts';
import { Graos, Pincel, type Tons } from './pincel.ts';

const TONS = Object.fromEntries(Object.entries(CORES_DA_CORRENTE).map(([nome, tons]) => [nome, tons.map((t) => Number.parseInt(t.slice(1), 16))])) as unknown as Record<keyof typeof CORES_DA_CORRENTE, Tons>;
const { brasa: BRASA, mare: MARE, vendaval: VENDAVAL, raiz: RAIZ, veu: VEU, alvor: ALVOR } = TONS;
const SOPRO: Tons = [0x0b4a59, 0x157c88, 0x2bbcb4, 0x7ef0d6, 0xe4fff6];
const TERRA = [0xd0a260, 0x9c6f38, 0x6b4824, 0x3d2916];
const FUMACA = [0xa79aa8, 0x836a68, 0x5c4650, 0x3a2a36];
const PENAS = [0xd17cf0, 0x5b3a8c, 0x37215c, 0x1f1236];
const daqui = (tons: Tons) => [...tons].reverse().slice(0, 4);
/** Quantos pixels tem um metro do chão no lado mais largo do losango. */
const METRO = 24 * Math.SQRT2;
const VOLTA = Math.PI * 2;

/** Alguma coisa que só existe na tela, por um instante. */
interface Instante {
  dura: number;
  tempo: number;
  desenhar(t: number, tempo: number): void;
}

export interface DesenhoDosPoderes {
  grupo: Group;
  limpar(): void;
  /** O dono pode já ter saído: o que ele deixou continua aparecendo. */
  ouvir(evento: EventoDePoder, dono?: Jogador): void;
  atualizar(vista: NoDesenho, fracao: number, segundos: number, marcas: Marcas): void;
}
export type NoDesenho = Pick<Vista, 'jogador' | 'outros' | 'inimigos' | 'entes' | 'gelos'>;
/** O que o desenho lembra de cada um, de um quadro para o outro. */
interface Lembrado {
  andou: number;
  nivel: number;
  animar: ReturnType<typeof animarHeroi>;
}

/** Tudo o que os poderes mostram. Só lê as regras: nada daqui muda a luta. */
export function criarDesenhoDosPoderes(arte: Arte, tela: Tela): DesenhoDosPoderes {
  const noChao = new Pincel(CAMADA_DAS_MARCAS + 5);
  const noAr = new Pincel(0, 14);
  const graos = new Graos();
  const grupo = new Group();
  const criar = (folha: FolhaAnimada, quantos: number, opcoes: ConstructorParameters<typeof LoteDeSprites>[2] = { luz: 'propria' }) => {
    const lote = new LoteDeSprites(folha, quantos, opcoes);
    grupo.add(lote.malha);
    return lote;
  };
  const corvos = criar(arte.corvo, 40);
  const sementes = criar(arte.semente, 40);
  const espinhos = criar(arte.espinhos, 30);
  const sinos = criar(arte.sino, 12);
  const gelos = criar(arte.gelo, 200);
  const luas = criar(arte.lua, 20);
  const rastros = luas.criarVultos('#d17cf0', 120);
  const jorros = criar(arte.jorro, 8);
  const bafos = criar(arte.bafo, 260);
  const claroes = criar(arte.clarao, 20, { luz: 'propria', porCima: 6 });
  // O lobo é de Sopro: o mesmo desenho do bicho, com as cores de quem joga
  const lobos = criar({ ...arte.lobo, paletas: [paletaDeSopro(arte.lobo.paletas[0]!)] }, 4, { luz: 'personagem' });
  const rastrosDoLobo = lobos.criarVultos('#7ef0d6', 30);
  const sombras = new LoteDeSprites(desenharSombra(7), 90, { transparente: true });
  const sombraGrande = new LoteDeSprites(desenharSombra(20), 24, { transparente: true });
  const atrasadas = Object.values(ROUPA_DA_ARMA).map((linha) => {
    const corpo = new LoteDeSprites(arte[linha], 4, { luz: 'propria' });
    return { linha, contorno: corpo.criarVultos('#d17cf0', 16), corpo: corpo.criarVultos('#2a124a', 4) };
  });
  const lotes = [corvos, sementes, espinhos, sinos, gelos, luas, rastros, jorros, bafos, claroes, lobos, rastrosDoLobo, sombras, sombraGrande, ...atrasadas.flatMap((a) => [a.contorno, a.corpo])];
  grupo.add(rastros.malha, rastrosDoLobo.malha, sombras.malha, sombraGrande.malha, noChao.malha, noAr.malha, ...atrasadas.flatMap((a) => [a.contorno.malha, a.corpo.malha]));

  let instantes: Instante[] = [];
  let relogio = 0;
  let alturas = new Map<number, number>();
  let trilhas: { lote: LoteDeSprites; x: number; y: number; quadro: number; camada: number; tempo: number; dura: number; forca: number }[] = [];
  let tocando = new Map<string, number>();
  let rolos: { x: number; z: number; dirX: number; dirZ: number; rapido: number; tempo: number; dura: number; jeito: string }[] = [];
  const lembrados = new Map<number, Lembrado>();
  const lembrar = (id: number): Lembrado => {
    let dele = lembrados.get(id);
    if (!dele) lembrados.set(id, (dele = { andou: 0, nivel: 0, animar: animarHeroi(arte) }));
    return dele;
  };

  const naTela = (x: number, z: number, altura = 0) => {
    const p = paraTela(x, z);
    return { x: p.x, y: p.y - altura * ALTO, chao: p.y };
  };
  const rumoNaTela = (dirX: number, dirZ: number) => {
    const p = paraTela(dirX, dirZ);
    return Math.atan2(p.y, p.x);
  };
  const por = (dura: number, desenhar: Instante['desenhar']) => void instantes.push({ dura, tempo: 0, desenhar });
  const facil = (t: number) => 1 - (1 - t) ** 3;
  const onda = (x: number, z: number, raio: number, tons: Tons, dura = 0.35, grosso = 5) => {
    const p = naTela(x, z);
    por(dura, (t) => {
      const r = raio * METRO * facil(t);
      noChao.anel(p.x, p.y, r, grosso * (1 - t) + 1, tons[t < 0.5 ? 4 : 3], 1 - t * 0.5);
      noChao.anel(p.x, p.y, r - 5, 2, tons[2], 1 - t);
    });
  };
  const estrela = (x: number, y: number, dura = 0.16) => por(dura, (t) => claroes.por(x, y, quadroDe(arte.clarao, 'clarao', Math.min(5, t * 6)), 7000));

  /** Um brilho de quatro pontas, na cor da corrente. */
  const cruz = (x: number, y: number, tons: Tons) => por(0.16, (t) => {
    const r = 20 * (t < 0.3 ? 0.5 + t * 1.7 : 1 - (t - 0.3));
    for (const [grosso, tom, quanto] of [[3, tons[2], 0.6], [1, tons[4], 1]] as const) {
      noAr.linha(x - r * quanto, y, x + r * quanto, y, tom, grosso);
      noAr.linha(x, y - r * quanto, x, y + r * quanto, tom, grosso);
    }
    noAr.disco(x, y, 5 * (1 - t), tons[4]);
  });

  function ouvir(evento: EventoDePoder, dono?: Jogador): void {
    const { x, z } = evento;
    const p = naTela(x, z);
    switch (evento.tipo) {
      case 'usou':
        return comecou(evento, dono);
      case 'bicada':
        graos.soltar(9, p.x, p.y - 22, { tons: PENAS, forca: 95, sobe: 20, dura: 0.5, cai: 90 });
        return por(0.14, (t) => {
          const a = Math.atan2(evento.dirX + evento.dirZ, evento.dirX - evento.dirZ);
          for (const s of [-4, 0, 4]) {
            const [cx, cy] = [p.x + s * Math.sin(a), p.y - 22 - s * Math.cos(a)];
            noAr.linha(cx - Math.cos(a) * 11 * (1 - t), cy - Math.sin(a) * 11 * (1 - t), cx + Math.cos(a) * 11, cy + Math.sin(a) * 11, VEU[s ? 3 : 4], s ? 1 : 2);
          }
        });
      case 'sumiu':
        return graos.soltar(10, p.x, p.y - 52, { tons: PENAS, forca: 50, sobe: 25, cai: 70, dura: 0.8 });
      case 'plantou':
        graos.soltar(9, p.x, p.y, { tons: TERRA, forca: 45, sobe: 60, cai: 260, chao: p.y, dura: 0.5 });
        return onda(x, z, 0.9, RAIZ, 0.25, 2);
      case 'brotou': {
        tela.tremer(4);
        graos.soltar(70, p.x, p.y - 2, { tons: TERRA, forca: 170, sobe: 130, cai: 420, chao: p.y + 10, dura: 0.9, lado: 3, espalha: 26 });
        graos.soltar(24, p.x, p.y - 8, { tons: daqui(RAIZ), forca: 90, sobe: 90, cai: 60, dura: 0.9, espalha: 30 });
        onda(x, z, evento.raio * 1.15, RAIZ, 0.32, 6);
        rachar(x, z, evento.raio, 2.1, 0x1c130c);
        return por(2.1, (_, tempo) => {
          const i = tempo < 0.16 ? tempo / 0.04 : tempo < 1.75 ? 4 + Math.min(1, tempo - 0.16) : 6 + (tempo - 1.75) / 0.09;
          espinhos.por(p.x, p.y, quadroDe(arte.espinhos, 'brotar', Math.min(9, i)), p.y + 3);
        });
      }
      case 'tocou': {
        tocando.set(chave(x, z), 0.9);
        tela.tremer(3);
        const alto = p.y - 1.15 * ALTO;
        graos.soltar(18, p.x, alto, { tons: daqui(ALVOR), forca: 110, dura: 0.5 });
        // O som também sobe: meias-luas de ar que saem do sino para os lados
        return por(0.34, (t) => {
          for (const s of [-1, 1]) {
            for (const k of [0, 1, 2]) {
              const r = 20 + (t * 60 + k * 11);
              for (let a = -0.55; a <= 0.55; a += 0.02) noAr.ponto(p.x + s * Math.cos(a) * r, alto + Math.sin(a) * r, ALVOR[k ? 3 : 4], 1 - t);
            }
          }
        });
      }
      case 'jorro': {
        tela.tremer(7);
        graos.soltar(80, p.x, p.y - 10, { tons: daqui(MARE), forca: 190, sobe: 190, cai: 420, chao: p.y + 16, dura: 1, lado: 3, espalha: 20 });
        onda(x, z, evento.raio * 1.5, MARE, 0.4, 7);
        return por(0.72, (t) => jorros.por(p.x, p.y, quadroDe(arte.jorro, 'subir', Math.min(9, t * 10)), p.y + 4));
      }
      case 'batida':
        graos.soltar(12, p.x, p.y - 24, { tons: daqui(VEU), forca: 120, dura: 0.35 });
        return por(0.15, (t) => {
          const r = 6 + t * 16;
          for (const a of [0.4, 1.97, 3.54, 5.11]) noAr.linha(p.x + Math.cos(a) * r * 0.4, p.y - 24 + Math.sin(a) * r * 0.4, p.x + Math.cos(a) * r, p.y - 24 + Math.sin(a) * r, VEU[4], t < 0.5 ? 2 : 1);
        });
      case 'pegou':
        graos.soltar(16, p.x, p.y - 30, { tons: daqui(VEU), forca: 60, sobe: 40, dura: 0.5 });
        return onda(x, z, 1.1, VEU, 0.25, 3);
      case 'vacuo': {
        tela.tremer(6);
        onda(x, z, evento.raio * 1.1, VENDAVAL, 0.35, 8);
        graos.soltar(46, p.x, p.y - 20, { tons: daqui(VENDAVAL), forca: 230, dura: 0.5, lado: 3 });
        rachar(x, z, evento.raio * 0.9, 0.7, VENDAVAL[0]);
        return por(0.2, (t) => {
          noAr.disco(p.x, p.y - 20, 30 * (1 - t), VENDAVAL[4], 1);
          noAr.disco(p.x, p.y - 20, 24 * (1 - t * 1.3), 0x0c0a24, 1);
        });
      }
      case 'congelou':
        graos.soltar(10, p.x, p.y - 20, { tons: daqui(MARE), forca: 40, sobe: 15, dura: 0.5, lado: 2 });
        return cruz(p.x, p.y - 30, MARE);
      case 'quebrou': {
        const forte = evento.raio > 1;
        if (forte) tela.tremer(3);
        graos.soltar(forte ? 46 : 16, p.x, p.y - 18, { tons: [0xffffff, 0xc2e6ff, 0x7fbdf2, 0x3f86d6], forca: forte ? 210 : 70, sobe: 90, cai: 380, chao: p.y + 8, dura: 0.8, lado: 4, espalha: 9 });
        return forte ? onda(x, z, evento.raio, MARE, 0.28, 5) : undefined;
      }
      case 'rachou':
        return estourarORasgo(evento);
      case 'virouLobo':
      case 'virouGente': {
        graos.soltar(46, p.x, p.y - 22, { tons: daqui(SOPRO), forca: 90, sobe: 70, dura: 0.7, lado: 3, espalha: 10 });
        graos.soltar(24, p.x, p.y - 8, { tons: FUMACA, forca: 75, sobe: 14, dura: 0.6, lado: 5 });
        if (evento.tipo === 'virouLobo') return onda(x, z, 1.8, SOPRO, 0.35, 5);
        tela.tremer(5);
        for (const k of [0, 1, 2]) por(0.45 + k * 0.1, (_, t) => t > k * 0.1 && noChao.anel(p.x, p.y, evento.raio * METRO * facil((t - k * 0.1) / 0.45), 4, SOPRO[4 - k]!, 1 - (t - k * 0.1)));
        return;
      }
      case 'bote':
        return graos.soltar(8, p.x, p.y, { tons: FUMACA, forca: 40, sobe: 15, dura: 0.35, lado: 4 });
      case 'mordida': {
        tela.tremer(3);
        graos.soltar(14, p.x, p.y - 18, { tons: daqui(SOPRO), forca: 130, dura: 0.35 });
        // Duas fileiras de dentes que se fecham
        return por(0.24, (t) => {
          const fecha = 24 * (1 - Math.min(1, t * 2.6));
          for (const s of [-1, 1]) {
            for (let k = -3; k <= 3; k++) {
              const [cx, cy] = [p.x + k * 7, p.y - 20 + s * (fecha + 3 + (9 - k * k) * 0.9)];
              const dente = (k % 2 ? 7 : 11) * (1 - Math.max(0, t - 0.6) * 2);
              for (let d = 0; d < dente; d++) noAr.linha(cx - (dente - d) * 0.3, cy - s * d, cx + (dente - d) * 0.3, cy - s * d, d < 2 ? SOPRO[2] : SOPRO[4]);
            }
          }
        });
      }
      case 'salto': {
        const q = naTela(evento.paraX, evento.paraZ);
        const semente = Math.random() * 999;
        graos.soltar(8, q.x, q.y - 22, { tons: daqui(VENDAVAL), forca: 130, dura: 0.25 });
        cruz(q.x, q.y - 22, VENDAVAL);
        return por(0.22, (t, tempo) => {
          let n = 0;
          const s = Math.floor(tempo * 24);
          noAr.raio(p.x, p.y - 24, q.x, q.y - 22, VENDAVAL, { grosso: t < 0.5 ? 4 : 2, galhos: t < 0.5 ? 2 : 0, sorteio: () => acaso(n++, s, semente) });
        });
      }
      case 'feixe':
        return lancar(evento);
      case 'naoDeu':
    }
  }

  const chave = (x: number, z: number) => `${x.toFixed(1)},${z.toFixed(1)}`;

  function comecou({ poder, x, z, dirX, dirZ, daSombra }: Extract<EventoDePoder, { tipo: 'usou' }>, quem: Jogador | undefined): void {
    const p = naTela(x, z);
    const tons = daSombra ? VEU : TONS[PODERES[poder].corrente];
    if (poder !== 'pele' && poder !== 'troca') {
      graos.soltar(12, p.x + (dirX - dirZ) * 10, p.y - 28 + (dirX + dirZ) * 5, { tons: daqui(tons), forca: 70, dura: 0.35 });
    }
    if (poder === 'corvos') {
      graos.soltar(40, p.x, p.y - 40, { tons: PENAS, forca: 130, sobe: 45, cai: 60, dura: 1, lado: 3 });
      onda(x, z, 2, VEU, 0.4, 4);
    } else if (poder === 'sombra') {
      onda(x, z, 1.6, VEU, 0.4, 5);
      graos.soltar(30, p.x, p.y - 20, { tons: [...VEU].reverse().slice(1), forca: 50, sobe: 50, dura: 0.8, lado: 3 });
    } else if (poder === 'inverno') {
      onda(x, z, N.inverno.raio * (quem ? areaDoPoder(quem, 'inverno') : 1), MARE, 0.5, 7);
      graos.soltar(40, p.x, p.y - 12, { tons: daqui(MARE), forca: 190, dura: 0.6 });
    } else if (poder === 'sino') graos.soltar(1, p.x, p.y, { tons: TERRA });
    else if (poder === 'troca') {
      // Ele já está do outro lado: um fio de luz liga os dois pontos, e os vultos correm por ele
      if (!quem) return;
      const q = naTela(quem.x, quem.z);
      tela.tremer(2);
      onda(quem.x, quem.z, 1.4, VENDAVAL, 0.3, 4);
      por(0.28, (t) => {
        for (const [a, b] of [[p, q], [q, p]] as const) {
          const [de, ate] = [Math.max(0, t * 1.5 - 0.5), Math.min(1, t * 1.8)];
          const curva = (u: number) => ({ x: a.x + (b.x - a.x) * u, y: a.y - 24 + (b.y - a.y) * u + (a === p ? -1 : 1) * Math.sin(u * Math.PI) * 20 });
          for (let u = de; u < ate; u += 0.03) {
            const [c, d] = [curva(u), curva(Math.min(ate, u + 0.03))];
            noAr.linha(c.x, c.y, d.x, d.y, VENDAVAL[2], 5);
            noAr.linha(c.x, c.y, d.x, d.y, VENDAVAL[4], 2);
          }
        }
      });
      for (const r of [p, q]) graos.soltar(22, r.x, r.y - 22, { tons: daqui(VENDAVAL), forca: 110, sobe: 20, dura: 0.45 });
    }
  }

  /** Riscos no chão que se abrem do meio para fora e ficam um tempo. */
  function rachar(x: number, z: number, raio: number, dura: number, tom: number): void {
    const p = naTela(x, z);
    const semente = Math.floor(Math.random() * 999);
    por(dura, (t, tempo) => {
      const abre = Math.min(1, tempo * 9);
      for (let k = 0; k < 9; k++) {
        let a = ((k + acaso(k, 1, semente) * 0.7) / 9) * VOLTA;
        let [cx, cy] = [p.x, p.y];
        for (let j = 0; j < 5 * abre; j++) {
          const passo = (raio * METRO) / 5 * (0.6 + 0.5 * acaso(k, j + 9, semente));
          const [nx, ny] = [cx + Math.cos(a) * passo, cy + (Math.sin(a) * passo) / 2];
          noChao.linha(cx, cy, nx, ny, tom, j < 2 ? 2 : 1, t > 0.75 ? (1 - t) * 4 : 1);
          [cx, cy] = [nx, ny];
          a += (acaso(k, j, semente) - 0.5) * 1.3;
        }
      }
    });
  }

  function lancar({ x, z, dirX, dirZ, comprimento, largura, nivel }: Extract<EventoDePoder, { tipo: 'feixe' }>): void {
    const de = naTela(x + dirX * 0.9, z + dirZ * 0.9, 0.95);
    const ate = naTela(x + dirX * comprimento, z + dirZ * comprimento, 0.95);
    const dura = 0.22 + nivel * 0.12;
    tela.tremer(2 + nivel * 4);
    estrela(de.x, de.y, 0.24);
    for (let u = 0; u < 1; u += 0.04) {
      graos.soltar(1 + nivel, de.x + (ate.x - de.x) * u, de.y + (ate.y - de.y) * u, { tons: daqui(ALVOR), forca: 35, sobe: 25, dura: 0.8, espalha: largura * 14, lado: 2 });
    }
    por(dura, (t) => {
      const meia = largura * 25 * (t < 0.15 ? 0.5 + t * 3.4 : 1 - ((t - 0.15) / 0.85) ** 2);
      // A luz também bate no chão
      for (const s of [-1, 1]) noChao.linha(de.x, de.chao + s * meia * 0.4, ate.x, ate.chao + s * meia * 0.2, ALVOR[2], 2, (1 - t) * 0.7);
      if (meia > 0.6) noAr.feixe(de.x, de.y, ate.x, ate.y, meia, ALVOR, t * dura);
    });
  }

  /** Do rasgo sobem colunas de luz, uma depois da outra, do pé de quem lançou até a ponta. */
  function estourarORasgo({ x, z, dirX, dirZ, raio }: Extract<EventoDePoder, { raio: number }>): void {
    tela.tremer(6);
    const quantas = Math.floor(raio / 1.1);
    for (let k = 0; k < quantas; k++) {
      const p = naTela(x + dirX * (1.2 + k * 1.1), z + dirZ * (1.2 + k * 1.1));
      const espera = k * 0.018;
      por(0.4 + espera, (_, tempo) => {
        const t = (tempo - espera) / 0.4;
        if (t < 0) return;
        const [alto, meia] = [86 * Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5) * (0.75 + 0.4 * acaso(k, 3)), 11 * (1 - t) ** 0.8];
        noAr.pintar(p.x - meia, p.y - alto, meia * 2, alto + 5, (a, b) => {
          const sobe = (p.y - b) / alto;
          const lado = Math.abs(a - p.x) / (meia * (1 - Math.max(0, sobe) ** 2 * 0.8));
          return lado > 1 ? undefined : ALVOR[lado < 0.35 ? 4 : lado < 0.7 ? 3 : 2];
        }, sobeEm(t));
      });
      graos.soltar(5, p.x, p.y - 4, { tons: daqui(ALVOR), forca: 60, sobe: 120, cai: 120, dura: 0.7 });
    }
  }
  const sobeEm = (t: number) => (t > 0.6 ? (1 - t) / 0.4 : 1);

  const DESENHAR: Record<Ente['tipo'], (e: Ente, x: number, z: number, segundos: number, marcas: Marcas, inimigos: NoDesenho['inimigos']) => void> = {
    corvo(e, x, z, segundos) {
      const querida = e.fase === 1 ? 0.95 : 1.95 + Math.sin(relogio * 2.4 + e.id) * 0.18;
      const altura = (alturas.get(e.id) ?? 1.2) + (querida - (alturas.get(e.id) ?? 1.2)) * Math.min(1, segundos * (e.fase === 1 ? 7 : 4));
      alturas.set(e.id, altura);
      const p = naTela(x, z, altura);
      const quadro = quadroDe(arte.corvo, e.fase === 1 ? 'descer' : 'voar', relogio * (e.fase === 1 ? 10 : 13) + e.id * 2.3, { x: e.velX, z: e.velZ });
      corvos.por(p.x, p.y, quadro, p.chao + 6);
      sombras.por(p.x, p.chao, 0, CAMADA_DAS_SOMBRAS);
      if (e.fase === 1) graos.soltar(segundos * 70, p.x, p.y, { tons: [VEU[3], VEU[2], VEU[1]], forca: 8, dura: 0.28, lado: 3 });
      else if (e.fator < 1) graos.soltar(segundos * 12, p.x, p.y, { tons: [VEU[3], VEU[1]], forca: 10, dura: 0.5 });
      // No fim ele se desfaz em penas
      if (e.duracao - e.tempo < 0.05) graos.soltar(6, p.x, p.y, { tons: PENAS, forca: 45, cai: 60, dura: 0.9 });
    },
    semente(e, x, z, segundos, marcas) {
      const voo = e.tempo / N.semente.voo;
      if (voo < 1) {
        const p = naTela(e.deX + (x - e.deX) * voo, e.deZ + (z - e.deZ) * voo, 1 * (1 - voo) + Math.sin(voo * Math.PI) * 1.9);
        sementes.por(p.x, p.y + 6, quadroDe(arte.semente, 'semente', relogio * 24), p.chao + 2);
        sombras.por(p.x, p.chao, 0, CAMADA_DAS_SOMBRAS);
        graos.soltar(segundos * 50, p.x, p.y, { tons: [RAIZ[4], RAIZ[3], RAIZ[2]], forca: 10, dura: 0.3 });
        return;
      }
      const p = naTela(x, z);
      const treme = e.fase === 2 ? (Math.random() - 0.5) * 4 : 0;
      sementes.por(p.x + treme, p.y, quadroDe(arte.semente, 'semente', relogio * (e.fase === 2 ? 24 : 6) + e.id), p.y);
      marcas.cerco(x, z, N.semente.gatilho, relogio * 0.5 + e.id, cor('#b9dc62'), 0);
      graos.soltar(segundos * 2.5, p.x, p.y - 8, { tons: [RAIZ[4], RAIZ[3], RAIZ[2]], forca: 5, sobe: 22, dura: 0.9, lado: 2 });
    },
    sino(e, x, z, segundos, marcas) {
      const p = naTela(x, z);
      const resta = tocando.get(chave(x, z)) ?? 0;
      tocando.set(chave(x, z), Math.max(0, resta - segundos));
      const quadro = e.tempo < 0.3 ? quadroDe(arte.sino, 'chegar', e.tempo / 0.06) : resta > 0 ? quadroDe(arte.sino, 'tocar', Math.min(7, (0.9 - resta) / 0.1)) : quadroDe(arte.sino, 'parado');
      sinos.por(p.x, p.y, quadro, p.y);
      sombraGrande.por(p.x, p.y, 0, CAMADA_DAS_SOMBRAS);
      if (e.tempo < 0.3) graos.soltar(segundos * 160, p.x, p.y, { tons: TERRA, forca: 80, sobe: 70, cai: 300, chao: p.y + 4, dura: 0.5, lado: 3, espalha: 20 });
      // No fim ele afunda em luz
      if (e.duracao - e.tempo < 0.25) graos.soltar(segundos * 220, p.x, p.y - 30, { tons: daqui(ALVOR), forca: 40, sobe: 40, dura: 0.5, espalha: 24 });
      marcas.cerco(x, z, N.sino.raio * e.area, relogio * 0.6, cor('#f4d06a'), 0);
    },
    onda(e, x, z) {
      const p = naTela(x, z);
      const r = e.raio * METRO;
      const t = e.tempo / e.duracao;
      noChao.anel(p.x, p.y, r, 7, ALVOR[2], 1 - t * 0.6);
      noChao.anel(p.x, p.y, r, 3, ALVOR[4], 1 - t * 0.4);
      noChao.anel(p.x, p.y, r - 14, 2, ALVOR[3], 0.8 - t * 0.5, (v) => (v * 24 + t) % 1 < 0.45);
      // A mesma onda, mais alta e mais fraca, para o som ter corpo
      noAr.anel(p.x, p.y - 20, r * 0.98, 1, ALVOR[4], 0.5 * (1 - t));
    },
    racha(e) {
      const passos = Math.floor(e.deX / 0.55);
      const some = Math.floor(e.tempo * 22) % 2;
      let antes = naTela(e.x + e.velX * 1, e.z + e.velZ * 1);
      for (let k = 1; k <= passos; k++) {
        const torto = (acaso(k, e.id) - 0.5) * 0.5;
        const p = naTela(e.x + e.velX * (1 + k * 0.52) - e.velZ * torto, e.z + e.velZ * (1 + k * 0.52) + e.velX * torto);
        noChao.linha(antes.x, antes.y, p.x, p.y, ALVOR[1], 5, 0.7);
        noChao.linha(antes.x, antes.y, p.x, p.y, ALVOR[some ? 4 : 3], 2);
        antes = p;
      }
    },
    poco(e, x, z, segundos) {
      const p = naTela(x, z);
      const abre = Math.min(1, e.tempo / 0.22);
      const fecha = Math.min(1, Math.max(0, (e.duracao - e.tempo) / 0.28));
      const raio = e.raio * METRO * (0.15 + 0.85 * facil(abre)) * (0.35 + 0.65 * fecha);
      noChao.carimbar(arte.poco, quadroDe(arte.poco, 'girar', relogio * 17), p.x, p.y, (a, b) => Math.hypot(a, b * 2) < raio);
      // Espuma e gotas correm em volta
      for (let k = 0; k < segundos * 90; k++) {
        const a = Math.random() * VOLTA;
        const r = raio * (0.6 + Math.random() * 0.45);
        const [cx, cy] = [p.x + Math.cos(a) * r, p.y + (Math.sin(a) * r) / 2];
        graos.soltar(1, cx, cy, { tons: [MARE[4], MARE[3], MARE[2]], forca: 60, rumo: a + 1.9, abre: 0.4, sobe: 12, dura: 0.5, freio: 0, puxa: { x: p.x, y: p.y, forca: 260 }, lado: 2 });
      }
    },
    lua(e, x, z, segundos) {
      const p = naTela(x, z, 0.8);
      const quadro = quadroDe(arte.lua, 'girar', relogio * 34);
      luas.por(p.x, p.y, quadro, p.chao + 8);
      sombras.por(p.x, p.chao, 0, CAMADA_DAS_SOMBRAS);
      trilhas.push({ lote: rastros, x: p.x, y: p.y, quadro, camada: p.chao + 7, tempo: 0, dura: 0.16, forca: 0.5 });
      graos.soltar(segundos * (30 + e.vezes * 8), p.x, p.y, { tons: daqui(VEU), forca: 22, dura: 0.35 });
    },
    fio(e, _x, _z, segundos, marcas, inimigos) {
      if (!e.fase) return;
      const vivos = e.amarrados.flatMap((id) => inimigos.find((i) => i.id === id) ?? []);
      const forte = e.espera > 0;
      const passo = Math.floor(relogio * 14);
      const some = e.duracao - e.tempo < 0.5 && Math.floor(relogio * 16) % 2 === 1;
      vivos.forEach((inimigo, k) => {
        const p = naTela(inimigo.x, inimigo.z, 0.65);
        marcas.anel(inimigo.x, inimigo.z, inimigo.raio + 0.25, 0.06, 0.9, cor('#8290ff'));
        if (Math.random() < segundos * 5) graos.soltar(2, p.x, p.y, { tons: daqui(VENDAVAL), forca: 60, dura: 0.2 });
        const outro = vivos[k + 1];
        if (!outro || some) return;
        const q = naTela(outro.x, outro.z, 0.65);
        let n = 0;
        if (forte) noAr.raio(p.x, p.y, q.x, q.y, VENDAVAL, { grosso: 4, desvio: 0.14, sorteio: () => acaso(n++, passo * 3, inimigo.id) });
        else noAr.raio(p.x, p.y, q.x, q.y, VENDAVAL, { grosso: 1, desvio: 0.07, sorteio: () => acaso(n++, passo, inimigo.id) });
      });
    },
    vacuo(e, x, z, segundos) {
      const p = naTela(x, z);
      const t = e.tempo / e.duracao;
      const r = e.raio * METRO;
      noChao.disco(p.x, p.y, r * (1 - t * 0.55), 0x14123c, 0.75, 0.5);
      noChao.anel(p.x, p.y, r * (1 - t * 0.55), 3, VENDAVAL[3], 1, (v) => (v * 10 - relogio * 1.6) % 1 > 0.1 || (v * 10 - relogio * 1.6) % 1 < -0.9);
      noAr.disco(p.x, p.y - 20, 5 + t * 16, VENDAVAL[3], 1);
      noAr.disco(p.x, p.y - 20, 3 + t * 16, 0x0c0a24, 1);
      for (let k = 0; k < segundos * 130; k++) {
        const a = Math.random() * VOLTA;
        graos.soltar(1, p.x + Math.cos(a) * r, p.y - 14 + (Math.sin(a) * r) / 2, { tons: [VENDAVAL[2], VENDAVAL[3], VENDAVAL[4]], forca: 0, freio: 0, dura: 0.5, puxa: { x: p.x, y: p.y - 20, forca: 900 } });
      }
    },
  };

  function soprar(x: number, z: number, dirX: number, dirZ: number, tempo: number, segundos: number, area: number): void {
    const alcance = alcanceDoForno(tempo) * area;
    for (let k = 0; k < Math.round(segundos * 110 + Math.random()); k++) {
      const a = Math.atan2(dirX, dirZ) + (Math.random() - 0.5) * N.forno.abertura * 0.9;
      const dura = 0.3 + Math.random() * 0.16;
      rolos.push({ x: x + dirX * 0.75, z: z + dirZ * 0.75, dirX: Math.sin(a), dirZ: Math.cos(a), rapido: (alcance - 1) / dura, tempo: 0, dura, jeito: ['um', 'dois', 'tres'][Math.floor(Math.random() * 3)]! });
    }
    const p = naTela(x + dirX * 1.2, z + dirZ * 1.2, 0.9);
    graos.soltar(segundos * 90, p.x, p.y, { tons: daqui(BRASA), forca: 260, rumo: rumoNaTela(dirX, dirZ), abre: 0.8, sobe: 14, freio: 2.4, dura: 0.7 });
    // O chão esquenta debaixo do bafo
    const q = naTela(x + dirX * alcance * 0.55, z + dirZ * alcance * 0.55);
    noChao.disco(q.x, q.y, alcance * 0.42 * METRO, BRASA[2], 0.3 + 0.08 * Math.sin(relogio * 30), 0.5);
  }

  function frio(x: number, z: number, segundos: number, area: number): void {
    const p = naTela(x, z);
    const r = N.inverno.raio * area * METRO;
    noChao.pintar(p.x - r, p.y - r / 2, r * 2, r, (a, b) => {
      const [dx, dy] = [a - p.x, (b - p.y) * 2];
      const longe = Math.hypot(dx, dy) / r;
      if (longe > 1) return undefined;
      // Geada em losangos: some perto dos pés, fecha perto da beirada
      const n = acaso(Math.floor((dx + dy) / 9), Math.floor((dx - dy) / 9), 7);
      return n < longe * 0.55 ? MARE[n < longe * 0.16 ? 4 : 3] : undefined;
    }, 0.6);
    noChao.anel(p.x, p.y, r, 2, MARE[4], 1, (v) => (((v * 18 + relogio * 0.25) % 1) + 1) % 1 > 0.7);
    // Seis braços de floco giram devagar
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * VOLTA + relogio * 0.35;
      const em = (d: number, lado: number): [number, number] => [p.x + Math.cos(a) * d - Math.sin(a) * lado, p.y + (Math.sin(a) * d + Math.cos(a) * lado) / 2];
      noChao.linha(...em(r * 0.2, 0), ...em(r * 0.86, 0), MARE[4], 2);
      for (const onde of [0.42, 0.64]) for (const s of [-1, 1]) noChao.linha(...em(r * onde, 0), ...em(r * (onde + 0.13), s * r * 0.13), MARE[3], 2);
    }
    for (let k = 0; k < segundos * 60; k++) {
      const a = Math.random() * VOLTA;
      const d = r * Math.sqrt(Math.random());
      graos.soltar(1, p.x + Math.cos(a) * d, p.y + (Math.sin(a) * d) / 2 - 10 - Math.random() * 40, { tons: [0xffffff, 0xeffaff, 0x9dd3fb], forca: 55, rumo: a + 1.6, abre: 0.5, sobe: -6, freio: 0.4, dura: 1, lado: 2 });
    }
  }

  function carregar(jogador: Jogador, dele: Lembrado, x: number, z: number, segundos: number): void {
    const { tempo } = jogador.poderes.segurando!;
    const area = areaDoPoder(jogador, 'aurora');
    const nivel = nivelDaAurora(tempo);
    const { olharX, olharZ } = jogador;
    const p = naTela(x + olharX * 0.7, z + olharZ * 0.7, 1);
    if (nivel > dele.nivel) {
      onda(x, z, 1 + nivel * 0.6, ALVOR, 0.3, 4);
      graos.soltar(20 * nivel, p.x, p.y, { tons: daqui(ALVOR), forca: 130, dura: 0.4 });
    }
    dele.nivel = nivel;
    const pulsa = Math.floor(relogio * 18) % 2;
    claroes.por(p.x, p.y, quadroDe(arte.clarao, 'clarao', nivel + (nivel === 2 ? 0 : pulsa * 0.99)), 7000);
    noAr.disco(p.x, p.y, 3 + nivel * 3 + pulsa, ALVOR[3]);
    noAr.disco(p.x, p.y, 2 + nivel * 2.4, ALVOR[4]);
    for (let k = 0; k < segundos * (30 + nivel * 50); k++) {
      const a = Math.random() * VOLTA;
      graos.soltar(1, p.x + Math.cos(a) * 42, p.y + Math.sin(a) * 30, { tons: [ALVOR[2], ALVOR[3], ALVOR[4]], forca: 30, rumo: a + 1.9, abre: 0.2, freio: 0, dura: 0.5, puxa: { x: p.x, y: p.y, forca: 700 } });
    }
    // A mira da lança: duas linhas finas que se abrem com a carga
    const [longe, largo] = [N.aurora.alcance[nivel]!, N.aurora.largura[nivel]! * area];
    for (const s of [-1, 1]) {
      const de = naTela(x + olharX - olharZ * largo * s, z + olharZ + olharX * largo * s);
      const ate = naTela(x + olharX * longe - olharZ * largo * s, z + olharZ * longe + olharX * largo * s);
      noChao.linha(de.x, de.y, ate.x, ate.y, ALVOR[3], 1, 0.35 + nivel * 0.2);
    }
  }

  function lobo(jogador: Jogador, dele: Lembrado, x: number, z: number, segundos: number): void {
    const meu = jogador.poderes;
    const p = naTela(x, z);
    const { bote } = meu;
    const rapido = Math.hypot(jogador.velX, jogador.velZ) * (1 + N.pele.velocidade);
    dele.andou += rapido * segundos;
    const olhar = bote ? { x: bote.dirX, z: bote.dirZ } : rapido > 0.5 ? { x: jogador.velX, z: jogador.velZ } : { x: jogador.olharX, z: jogador.olharZ };
    const quantos = arte.lobo.animacoes.correr![1]!;
    const pulo = bote && bote.tempo < N.pele.bote ? Math.sin((bote.tempo / N.pele.bote) * Math.PI) * 14 : 0;
    const quadro = bote
      ? quadroDe(arte.lobo, 'bote', Math.min(arte.lobo.animacoes.bote![1]! - 1, bote.tempo / 0.14), olhar)
      : quadroDe(arte.lobo, rapido > 0.5 ? 'correr' : 'parado', rapido > 0.5 ? (dele.andou / 3.1) * quantos : relogio * 4, olhar);
    lobos.por(p.x, p.y - pulo, quadro, p.y);
    sombraGrande.por(p.x, p.y, 0, CAMADA_DAS_SOMBRAS);
    if (rapido > 4 || bote) trilhas.push({ lote: rastrosDoLobo, x: p.x, y: p.y - pulo, quadro, camada: p.y - 2, tempo: 0, dura: 0.2, forca: bote ? 0.34 : 0.13 });
    const acaba = meu.lobo < 2 ? 3 : 1;
    graos.soltar(segundos * 26 * acaba, p.x, p.y - 20 - pulo, { tons: daqui(SOPRO), forca: 14, sobe: 18, dura: 0.6, espalha: 14 });
  }

  function atrasada(jogador: Jogador, dele: Lembrado, segundos: number): void {
    const meu = jogador.poderes;
    if (!meu.atrasada) return;
    const { x, z, dirX, dirZ, velX, velZ, acao, forno } = meu.atrasada;
    const p = naTela(x, z);
    const quem = atrasadas.find(({ linha }) => linha === ROUPA_DA_ARMA[jogador.equipamento.arma])!;
    Object.assign(fantasma, jogador, { olharX: dirX, olharZ: dirZ, velX, velZ, acao: acao?.arma === jogador.equipamento.arma ? acao : undefined, impulso: undefined, vida: 1 });
    const quadro = dele.animar(fantasma as Jogador, segundos);
    const some = Math.min(1, meu.sombra / 0.5);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) quem.contorno.por(p.x + a, p.y + b, quadro, p.y - 1, 0.95 * some);
    quem.corpo.por(p.x, p.y, quadro, p.y, 0.92 * some);
    sombras.por(p.x, p.y, 0, CAMADA_DAS_SOMBRAS);
    graos.soltar(segundos * 22, p.x, p.y - 6, { tons: [VEU[3], VEU[2], VEU[1]], forca: 16, sobe: 22, dura: 0.6, espalha: 11, lado: 2 });
    if (forno >= 0) soprar(x, z, dirX, dirZ, forno, 0.12, areaDoPoder(jogador, 'forno'));
  }
  const fantasma: Partial<Jogador> = {};

  return {
    grupo,
    limpar() {
      instantes = [];
      trilhas = [];
      rolos = [];
      graos.limpar();
      alturas = new Map();
      tocando = new Map();
      lembrados.clear();
    },
    ouvir,
    atualizar({ jogador: eu, outros, inimigos, entes, gelos: presos }, fracao, segundos, marcas) {
      relogio += segundos;
      for (const lote of lotes) lote.limpar();
      noChao.comecar(tela.quadro());
      noAr.comecar(tela.quadro());
      const entre = (a: number, b: number) => a + (b - a) * fracao;

      for (const e of entes) DESENHAR[e.tipo](e, entre(e.xAnterior, e.x), entre(e.zAnterior, e.z), segundos, marcas, inimigos);
      for (const { id, resta } of presos) {
        const preso = inimigos.find((i) => i.id === id);
        if (!preso) continue;
        const p = naTela(entre(preso.xAnterior, preso.x), entre(preso.zAnterior, preso.z));
        const treme = resta < 0.5 ? Math.round(Math.sin(relogio * 60)) : 0;
        gelos.por(p.x + treme, p.y, quadroDe(arte.gelo, 'gelo', Math.min(4, (N.inverno.gelo - resta) / 0.05)), p.y + 2);
      }
      for (const quem of [eu, ...outros]) {
        if (quem.vida <= 0) continue;
        const { inverno, segurando, sombra, lobo: resta } = quem.poderes;
        const dele = lembrar(quem.id);
        const [x, z] = [entre(quem.xAnterior, quem.x), entre(quem.zAnterior, quem.z)];
        if (inverno) frio(x, z, segundos, areaDoPoder(quem, 'inverno'));
        if (segurando?.poder === 'forno') soprar(x, z, quem.olharX, quem.olharZ, segurando.tempo, segundos, areaDoPoder(quem, 'forno'));
        if (segurando?.poder === 'aurora') carregar(quem, dele, x, z, segundos);
        else dele.nivel = 0;
        if (sombra > 0) atrasada(quem, dele, segundos);
        if (resta > 0) lobo(quem, dele, x, z, segundos);
      }

      for (const r of rolos) {
        r.tempo += segundos;
        const t = r.tempo / r.dura;
        if (t >= 1) continue;
        const p = naTela(r.x + r.dirX * r.rapido * r.tempo, r.z + r.dirZ * r.rapido * r.tempo, 0.95 - t * 0.25);
        bafos.por(p.x, p.y, quadroDe(arte.bafo, r.jeito, t * 9), p.chao + 4);
      }
      rolos = rolos.filter((r) => r.tempo < r.dura);
      for (const i of instantes) {
        i.tempo += segundos;
        if (i.tempo < i.dura) i.desenhar(i.tempo / i.dura, i.tempo);
      }
      instantes = instantes.filter((i) => i.tempo < i.dura);
      for (const t of trilhas) {
        t.tempo += segundos;
        const forca = t.forca * (1 - t.tempo / t.dura);
        if (forca > 0) t.lote.por(t.x, t.y, t.quadro, t.camada, forca);
      }
      trilhas = trilhas.filter((t) => t.tempo < t.dura);
      graos.desenhar(noAr, segundos);
      noChao.enviar();
      noAr.enviar();
      for (const lote of lotes) lote.enviar();
    },
  };
}

/** Cada cor do pelo vira o tom de Sopro com a mesma claridade, misturado com ela. */
function paletaDeSopro(paleta: readonly number[]): number[] {
  return paleta.map((c, i) => {
    if (i === 0) return c;
    const [r, g, b] = [c >> 16, (c >> 8) & 255, c & 255];
    const claro = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    const s = SOPRO[Math.min(4, Math.floor(claro * 4.6))]!;
    const junta = (a: number, d: number) => Math.round(a * 0.3 + d * 0.7);
    return (junta(r, s >> 16) << 16) | (junta(g, (s >> 8) & 255) << 8) | junta(b, s & 255);
  });
}
