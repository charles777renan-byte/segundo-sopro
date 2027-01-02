import { CORES_DA_CORRENTE } from '@segundo-sopro/arte/correntes';
import { nivelDaAurora } from '@segundo-sopro/sim';
import { quadroDe } from '../arte/folha.ts';
import { desenharSombra } from '../arte/sombra.ts';
import { linhaDaDirecao } from '../direcao.ts';
import type { Tons } from '../poderes/pincel.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites } from '../sprites.ts';
import { METRO, separar, VOLTA, type Direcao, type DoPoder, type Ente, type Palco } from './palco.ts';

// Espírito: o poder não é um efeito, é alguém. Uma criatura enorme de Sopro aparece, faz o golpe com o corpo
// e deixa o chão quebrado. Tudo é pesado: as coisas sobem, demoram no ar e caem.

const tons = (nome: keyof typeof CORES_DA_CORRENTE): Tons => CORES_DA_CORRENTE[nome].map((c) => Number.parseInt(c.slice(1), 16)) as unknown as Tons;
const [RAIO, VEU, ALVOR] = [tons('vendaval'), tons('veu'), tons('alvor')];
const POEIRA = [0xf0dcb4, 0xd2b384, 0x9c7b52];
const claros = (t: Tons) => [...t].reverse().slice(0, 4);
const GOMOS = 15;
const ENTRE_GOMOS = 0.52;

interface Serpente {
  ente: number;
  /** Por onde a cabeça já passou, do mais novo ao mais velho. */
  trilha: { x: number; z: number; alto: number }[];
  alvos: { x: number; z: number; chegou: boolean }[];
  qual: number;
  tempo: number;
  indo: number;
  meio: { x: number; z: number };
  sobe: number;
  clarao: number;
}
interface Pedra { x: number; y: number; vx: number; vy: number; chao: number; jeito: string; gira: number; tempo: number }

export function criarEspirito(palco: Palco): Direcao {
  const { bando, novas, noAr, noChao, som, efeitos, graos } = palco;
  const sombra = new LoteDeSprites(desenharSombra(20), 40, { transparente: true });
  palco.grupo.add(sombra.malha);
  let serpente: Serpente | undefined;
  let pedras: Pedra[] = [];
  let rolos: { x: number; y: number; vx: number; vy: number; r: number; tempo: number; dura: number }[] = [];
  let cicatrizes: { x: number; y: number; raio: number; semente: number; tempo: number; dura: number; tom: number }[] = [];
  let guarda = { surge: 0, lanca: -1, dirX: 0, dirZ: 1, x: 0, z: 0, nivel: 0 };
  let ultimaCabeca = -9;
  let jeitoDaLua = new Map<number, { bate: number; gira: { x: number; z: number } }>();

  const sortear = (k: number, n: number, semente: number) => { const v = Math.sin(k * 127.1 + n * 311.7 + semente * 74.7) * 43758.5; return v - Math.floor(v); };
  const atirarPedras = (x: number, y: number, quantas: number, forca: number) => {
    for (let k = 0; k < quantas && pedras.length < 130; k++) {
      const a = Math.random() * VOLTA;
      const f = forca * (0.4 + Math.random() * 0.8);
      pedras.push({ x, y, vx: Math.cos(a) * f * 0.7, vy: Math.sin(a) * f * 0.3 - f * (1 + Math.random()), chao: y + Math.sin(a) * f * 0.22, jeito: ['um', 'dois', 'tres'][Math.floor(Math.random() * 3)]!, gira: Math.random() * 4, tempo: 0 });
    }
  };
  /** O chão afunda e racha onde caiu o peso. */
  const quebrar = (x: number, z: number, raio: number, tom: number, dura = 2.6) => {
    const p = palco.ponto(x, z);
    cicatrizes.push({ x: p.x, y: p.y, raio: raio * METRO, semente: Math.random() * 99, tempo: 0, dura, tom });
    if (cicatrizes.length > 26) cicatrizes.shift();
  };
  /** Rolos redondos que correm rente ao chão, crescem e somem em pontos. */
  const poeira = (x: number, y: number, raio: number, quantos: number) => {
    for (let k = 0; k < quantos && rolos.length < 160; k++) {
      const a = (k / quantos) * VOLTA + Math.random();
      const f = raio * (1.1 + Math.random());
      rolos.push({ x: x + Math.cos(a) * raio * 0.35, y: y + Math.sin(a) * raio * 0.18, vx: Math.cos(a) * f, vy: Math.sin(a) * f * 0.5 - 7, r: 2.5 + Math.random() * 3.5, tempo: 0, dura: 0.4 + Math.random() * 0.35 });
    }
  };
  /** Ar empurrado: um anel grosso que corre no chão e leva poeira junto. */
  const pancada = (x: number, z: number, raio: number, cores: Tons, dura = 0.4) => {
    const p = palco.ponto(x, z);
    palco.por(dura, (t) => {
      const r = raio * METRO * (1 - (1 - t) ** 3);
      noChao.anel(p.x, p.y, r, 9 * (1 - t) + 1, cores[4], 1 - t * 0.7);
      noChao.anel(p.x, p.y, r - 9 * (1 - t), 7 * (1 - t) + 1, cores[3], 0.9 - t * 0.8);
      noChao.anel(p.x, p.y, r - 20, 2, cores[2], 0.7 - t * 0.7);
    });
    poeira(p.x, p.y, raio * METRO * 0.75, Math.round(raio * 5));
  };
  const faiscar = (x: number, y: number, cores: Tons, quantos = 16) => graos.soltar(quantos, x, y, { tons: claros(cores), forca: 190, sobe: 60, cai: 260, dura: 0.55, lado: 3 });
  bando.aoPousar = (c) => {
    const p = palco.ponto(c.x, c.z);
    poeira(p.x, p.y, 15, 5);
  };

  function nascerSerpente(e: Ente, x: number, z: number): void {
    serpente = { ente: e.id, trilha: [{ x, z, alto: 0.9 }], alvos: [], qual: 0, tempo: 0, indo: 0, meio: { x, z }, sobe: 0, clarao: 0 };
    som.tocar('rugido');
    palco.tremer(3);
  }

  function andarSerpente(s: Serpente, entes: readonly Ente[], segundos: number): void {
    s.tempo += segundos;
    s.clarao = Math.max(0, s.clarao - segundos * 5);
    const vivo = entes.find((e) => e.id === s.ente);
    const alvo = s.alvos[s.qual];
    let cabeca = s.trilha[0]!;
    const passos = Math.max(1, Math.ceil(segundos / 0.008));
    for (let n = 0; n < passos && segundos > 0; n++) {
      const dt = segundos / passos;
      let [para, rapido]: [{ x: number; z: number; alto: number }, number] = [cabeca, 0];
      if (alvo && !alvo.chegou) {
        s.indo += dt;
        const ondula = Math.sin(s.tempo * 21) * 0.35;
        [para, rapido] = [{ x: alvo.x + ondula, z: alvo.z - ondula, alto: 0.75 + Math.abs(Math.sin(s.tempo * 8)) * 0.25 }, 30];
      } else if (!alvo) {
        // Todos mordidos: ela aperta o cerco em volta deles até os fios acabarem, e então sobe
        const acaba = !vivo || vivo.duracao - vivo.tempo < 0.35;
        if (acaba) s.sobe += dt;
        const a = s.tempo * 5.4;
        const raio = 1.7 + Math.sin(s.tempo * 2) * 0.35;
        [para, rapido] = [{ x: s.meio.x + Math.cos(a) * raio, z: s.meio.z + Math.sin(a) * raio, alto: 0.8 + Math.sin(a * 2) * 0.3 + s.sobe * 14 }, 11 + s.sobe * 14];
      }
      const [dx, dz, dy] = [para.x - cabeca.x, para.z - cabeca.z, para.alto - cabeca.alto];
      const longe = Math.hypot(dx, dz, dy);
      if (alvo && !alvo.chegou && (longe < 0.45 || s.indo > 0.22)) {
        alvo.chegou = true;
        s.qual++;
        s.indo = 0;
        morder(s, alvo);
        break;
      }
      if (longe < 0.02) continue;
      const passo = Math.min(longe, rapido * dt);
      cabeca = { x: cabeca.x + (dx / longe) * passo, z: cabeca.z + (dz / longe) * passo, alto: cabeca.alto + (dy / longe) * passo };
      s.trilha.unshift(cabeca);
    }
    while (s.trilha.length > 900) s.trilha.pop();
    if (s.sobe > 0.75) serpente = undefined;
  }

  function morder(s: Serpente, { x, z }: { x: number; z: number }): void {
    const p = palco.ponto(x, z, 0.7);
    bando.bater(bando.pertoDe(x, z, 1.6), { sobe: 8.5, treme: 5, vulto: 'luz', tempoDoVulto: 0.1 });
    for (const c of bando.caidos) if (c.espera > 50 && Math.hypot(c.x - x, c.z - z) < 1.5) Object.assign(c, { espera: 0, velAlto: 10 });
    faiscar(p.x, p.y, RAIO, 18);
    atirarPedras(p.x, p.chao, 4, 75);
    quebrar(x, z, 0.9, RAIO[1], 1.8);
    pancada(x, z, 1.5, RAIO, 0.26);
    const semente = Math.random() * 99;
    palco.por(0.2, (t, tempo) => {
      let n = 0;
      const passo = Math.floor(tempo * 26);
      noAr.raio(p.x + (sortear(passo, 1, semente) - 0.5) * 30, p.y - 130, p.x, p.y + 12, RAIO, { grosso: t < 0.5 ? 7 : 3, galhos: 2, desvio: 0.2, sorteio: () => sortear(n++, passo, semente) });
    });
    s.clarao = 1;
    palco.chutar(Math.PI / 2, 5);
    palco.parar(s.qual === s.alvos.length ? 0.07 : 0.02);
    som.tocar(s.qual % 3 === 0 ? 'terremoto' : 'baque');
  }

  function desenharSerpente(s: Serpente): void {
    // Os gomos ficam a uma distância certa uns dos outros, ao longo do caminho
    const pontos: { x: number; z: number; alto: number; dirX: number; dirZ: number }[] = [];
    let [falta, k] = [0, 0];
    for (let n = 0; n < GOMOS && k < s.trilha.length - 1; n++) {
      while (k < s.trilha.length - 1 && falta > 0) {
        const [a, b] = [s.trilha[k]!, s.trilha[k + 1]!];
        falta -= Math.hypot(a.x - b.x, a.z - b.z, a.alto - b.alto);
        k++;
      }
      const [a, b] = [s.trilha[Math.max(0, k - 6)]!, s.trilha[Math.min(s.trilha.length - 1, k + 6)]!];
      pontos.push({ ...s.trilha[k]!, dirX: a.x - b.x, dirZ: a.z - b.z });
      falta += n ? ENTRE_GOMOS : ENTRE_GOMOS * 1.5;
    }
    const some = Math.max(0, 1 - s.sobe / 0.7);
    for (let n = pontos.length - 1; n > 0; n--) {
      const g = pontos[n]!;
      const p = palco.ponto(g.x, g.z, g.alto);
      sombra.por(p.x, p.chao, 0, CAMADA_DAS_SOMBRAS);
      // A cauda é só um fio aceso
      if (n > GOMOS - 5) noAr.disco(p.x, p.y, (GOMOS - n) * 2, RAIO[3], some);
      else palco.carimbo(novas.gomo, quadroDe(novas.gomo, 'gomo', 0, { x: g.dirX || 0.01, z: g.dirZ }), p.x, p.y, { quanto: some });
    }
    const c = pontos[0];
    if (!c) return;
    const p = palco.ponto(c.x, c.z, c.alto);
    sombra.por(p.x, p.chao, 0, CAMADA_DAS_SOMBRAS);
    const boca = s.qual < s.alvos.length ? 2 : s.clarao > 0.3 ? 0 : 1;
    palco.carimbo(novas.serpente, quadroDe(novas.serpente, 'boca', boca, { x: c.dirX || 0.01, z: c.dirZ }), p.x, p.y, { quanto: some });
    graos.soltar(1.4, p.x, p.y, { tons: claros(RAIO), forca: 60, sobe: 30, dura: 0.5, lado: 2, espalha: 12 });
  }

  function feixe(e: DoPoder<'feixe'>): void {
    Object.assign(guarda, { lanca: 0, dirX: e.dirX, dirZ: e.dirZ, x: e.x, z: e.z, nivel: e.nivel, surge: Math.max(guarda.surge, 0.9) });
    const de = palco.ponto(e.x + e.dirX * 0.4, e.z + e.dirZ * 0.4, 1.6);
    const ate = palco.ponto(e.x + e.dirX * e.comprimento, e.z + e.dirZ * e.comprimento, 0.6);
    const rumo = Math.atan2(ate.y - de.y, ate.x - de.x);
    const meia = 11 + e.nivel * 11;
    const dura = 0.38 + e.nivel * 0.1;
    // A lança é uma coisa que voa, e não um risco: dá para ver a ponta passar
    palco.por(0.13, (t) => {
      const u = Math.min(1, t * 1.05);
      const [x, y] = [de.x + (ate.x - de.x) * u, de.y + (ate.y - de.y) * u];
      const [c, s] = [Math.cos(rumo), Math.sin(rumo)];
      const ponta = 46 + e.nivel * 26;
      noAr.pintar(x - ponta * 1.4, y - ponta * 1.4, ponta * 2.8, ponta * 2.8, (a, b) => {
        const [ao, lado] = [(a - x) * c + (b - y) * s, Math.abs((b - y) * c - (a - x) * s)];
        const largo = ao > 0 ? meia * 1.25 * (1 - ao / ponta) : meia * 0.55 * (1 + ao / (ponta * 1.4));
        return ao > ponta || lado > largo ? undefined : lado < largo * 0.55 ? ALVOR[4] : ALVOR[3];
      });
    });
    palco.por(dura, (t) => {
      const u = Math.min(1, t * 3.2);
      const fim = { x: de.x + (ate.x - de.x) * u, y: de.y + (ate.y - de.y) * u };
      const largo = meia * (t < 0.25 ? 1 : 1 - ((t - 0.25) / 0.75) ** 1.5);
      if (largo > 1) noAr.feixe(de.x, de.y, fim.x, fim.y, largo, ALVOR, t * dura);
    });
    const passos = Math.floor(e.comprimento / 1.5);
    for (let k = 1; k <= passos; k++) {
      const [x, z] = [e.x + e.dirX * k * 1.5, e.z + e.dirZ * k * 1.5];
      palco.depois(0.02 + (k / passos) * 0.1, () => {
        const p = palco.ponto(x, z);
        atirarPedras(p.x, p.y, 2 + e.nivel * 2, 80 + e.nivel * 35);
        if (k % 2 || e.nivel === 2) quebrar(x, z, 0.8 + e.nivel * 0.45, ALVOR[1], 2.8);
        poeira(p.x, p.y, 22 + e.nivel * 10, 6);
      });
    }
    pancada(e.x, e.z, 2 + e.nivel, ALVOR, 0.45);
    palco.chutar(rumo, 9 + e.nivel * 9);
    palco.tremer(3 + e.nivel * 4);
    palco.parar(0.04 + e.nivel * 0.03);
    som.tocar('terremoto', 0.6 + e.nivel * 0.3);
    if (e.nivel > 0) som.tocar('coro');
  }

  return {
    limpar() {
      serpente = undefined;
      pedras = [];
      rolos = [];
      cicatrizes = [];
      guarda = { surge: 0, lanca: -1, dirX: 0, dirZ: 1, x: 0, z: 0, nivel: 0 };
      jeitoDaLua = new Map();
    },
    ouvir(eventos, jogador) {
      const { dos, fonteDe } = separar(eventos);
      bando.aoCair = (e) => {
        const fonte = fonteDe(e.x, e.z);
        if (fonte === 'fio') return { empurra: 3, sobe: 10, espera: 99, dura: 0.9 };
        if (fonte === 'aurora') return { empurra: 11, sobe: 12, vulto: 'luz', dura: 1 };
        return fonte ? { empurra: 9, sobe: 8.5, vulto: 'luz', dura: 0.9 } : {};
      };
      for (const e of eventos) {
        bando.ouvir(e);
        efeitos.ouvir(e, jogador);
        if (e.tipo !== 'acerto') continue;
        const fonte = fonteDe(e.x, e.z);
        if (fonte === 'aurora') bando.bater(bando.pertoDe(e.x, e.z), { sobe: 11, treme: 6, vulto: 'luz', tempoDoVulto: 0.12 });
        else if (!fonte && !e.queimadura) bando.bater(bando.pertoDe(e.x, e.z), { treme: 2 });
      }
      for (const e of dos) {
        const p = palco.ponto(e.x, e.z, 0.8);
        switch (e.tipo) {
          case 'usou':
            if (e.poder === 'corvos') {
              // O corvo-rei se levanta atrás de quem o chamou, abre as asas e se desfaz em seis
              palco.por(1.15, (t, tempo) => {
                const q = palco.ponto(jogador.x, jogador.z);
                const i = tempo < 0.5 ? quadroDe(novas.corvoRei, 'abrir', Math.min(4, tempo / 0.085)) : quadroDe(novas.corvoRei, 'pairar', tempo * 8);
                palco.carimbo(novas.corvoRei, i, q.x, q.y + 4, { quanto: t > 0.72 ? (1 - t) / 0.28 : 1, aparece: (_x, y) => y < -4 || t < 0.72 });
                if (tempo > 0.8) graos.soltar(3, q.x + (Math.random() - 0.5) * 240, q.y - 60 - Math.random() * 70, { tons: [VEU[3], VEU[2], VEU[1]], forca: 50, sobe: -14, cai: 60, dura: 0.9, lado: 4 });
              });
              palco.depois(0.19, () => {
                pancada(e.x, e.z, 5.5, VEU, 0.5);
                palco.tremer(7);
                palco.parar(0.05);
                som.tocar('asa');
              });
              palco.depois(0.5, () => som.tocar('asa'));
              som.tocar('rugido');
            } else if (e.poder === 'lua') {
              pancada(e.x, e.z, 1.6, VEU, 0.3);
              som.tocar('asa');
            } else if (e.poder === 'fio') pancada(e.x, e.z, 1.8, RAIO, 0.3);
            break;
          case 'salto':
            if (!serpente || serpente.sobe > 0) serpente = undefined;
            fila.push({ x: e.paraX, z: e.paraZ, deX: e.x, deZ: e.z });
            bando.bater(bando.pertoDe(e.paraX, e.paraZ), { para: 0.1 });
            break;
          case 'batida': {
            const dele = jeitoDaLua.get(0);
            if (dele) dele.bate = 1;
            bando.bater(bando.pertoDe(e.x, e.z), { sobe: 7, treme: 4, vulto: 'luz', tempoDoVulto: 0.09 });
            pancada(e.x, e.z, 1.7 + Math.min(1.2, e.raio * 0.08), VEU, 0.3);
            faiscar(p.x, p.y, VEU, 14);
            atirarPedras(p.x, p.chao, 2, 60);
            if (e.raio % 2 === 0) quebrar(e.x, e.z, 0.8, VEU[1], 1.6);
            palco.chutar(palco.rumo(e.dirX, e.dirZ), 4);
            palco.parar(0.03);
            som.tocar('baque', 0.9);
            break;
          }
          case 'pegou':
            graos.soltar(34, p.x, p.y - 8, { tons: claros(VEU), forca: 90, sobe: 60, cai: 30, dura: 1, lado: 3, espalha: 22 });
            som.tocar('asa', 0.7);
            break;
          case 'feixe':
            feixe(e);
            break;
          case 'rachou':
            for (let k = 0; k * 1.7 + 1.5 < e.raio; k++) {
              const [x, z] = [e.x + e.dirX * (1.5 + k * 1.7), e.z + e.dirZ * (1.5 + k * 1.7)];
              palco.depois(k * 0.03, () => {
                const q = palco.ponto(x, z);
                atirarPedras(q.x, q.y, 6, 120);
                graos.soltar(12, q.x, q.y - 6, { tons: claros(ALVOR), forca: 60, sobe: 240, cai: 260, dura: 0.8, lado: 3, espalha: 9 });
                poeira(q.x, q.y, 34, 8);
              });
            }
            palco.chutar(-Math.PI / 2, 12);
            palco.tremer(9);
            palco.parar(0.05);
            som.tocar('terremoto');
            break;
          case 'bicada': {
            bando.bater(bando.pertoDe(e.x, e.z), { sobe: 4, treme: 4, vulto: 'luz', tempoDoVulto: 0.08 });
            faiscar(p.x, p.y, VEU, 9);
            if (palco.relogio - ultimaCabeca < 0.3) break;
            ultimaCabeca = palco.relogio;
            // A cabeça do rei desce do alto, no lugar do corvo pequeno
            const dir = linhaDaDirecao(e.dirX, e.dirZ, 8) * novas.cabecaDoCorvo.porDirecao;
            const q = palco.ponto(e.x, e.z, 0.25);
            palco.por(0.34, (_, tempo) => {
              const i = tempo < 0.03 ? 1 : tempo < 0.2 ? 2 + (tempo > 0.1 ? 1 : 0) : tempo < 0.27 ? 4 : 5;
              palco.carimbo(novas.cabecaDoCorvo, dir + i, q.x, q.y, { quanto: tempo > 0.2 ? (0.34 - tempo) / 0.14 : 1 });
            });
            pancada(e.x, e.z, 1.9, VEU, 0.3);
            atirarPedras(q.x, q.chao, 5, 75);
            quebrar(e.x, e.z, 0.9, VEU[1], 1.8);
            palco.chutar(Math.PI / 2, 5);
            palco.parar(0.035);
            som.tocar('baque');
          }
        }
      }
    },
    atualizar(vista, fracao, segundos) {
      const entre = (a: number, b: number) => a + (b - a) * fracao;
      sombra.limpar();
      for (const c of cicatrizes) {
        c.tempo += segundos;
        cratera(c);
      }
      cicatrizes = cicatrizes.filter((c) => c.tempo < c.dura);
      const fio = vista.entes.filter((e) => e.tipo === 'fio').at(-1);
      for (const { x, z, deX, deZ } of fila) {
        if (!fio) continue;
        if (!serpente || serpente.ente !== fio.id) nascerSerpente(fio, deX, deZ);
        serpente!.alvos.push({ x, z, chegou: false });
      }
      if (fio || fila.length > 9) fila.length = 0;
      if (serpente) {
        const presos = fio?.amarrados.flatMap((id) => bando.corpos.get(id) ?? []) ?? [];
        if (presos.length > 0) Object.assign(serpente.meio, { x: presos.reduce((s, c) => s + c.x, 0) / presos.length, z: presos.reduce((s, c) => s + c.z, 0) / presos.length });
        else if (serpente.alvos.length > 0 && serpente.tempo < 0.1) serpente.meio = { ...serpente.alvos[0]! };
        if (fio && fio.espera > 0.1 && serpente.qual >= serpente.alvos.length) serpente.clarao = 1;
        andarSerpente(serpente, vista.entes, segundos);
      }
      // Quem está amarrado treme com ela em volta
      if (fio?.fase) for (const id of fio.amarrados) {
        const c = bando.corpos.get(id);
        if (!c) continue;
        const p = palco.ponto(c.x, c.z, 0.6 + c.alto);
        if (Math.random() < segundos * 9) graos.soltar(3, p.x, p.y, { tons: claros(RAIO), forca: 90, dura: 0.25, lado: 2 });
        if (fio.espera > 0) bando.bater(c, { treme: 3, vulto: 'luz', tempoDoVulto: 0.05 });
      }
      const luas = new Set<number>();
      for (const e of vista.entes) {
        const [x, z] = [entre(e.xAnterior, e.x), entre(e.zAnterior, e.z)];
        if (e.tipo === 'lua') {
          luas.add(e.id);
          const dele = jeitoDaLua.get(0) ?? { bate: 0, gira: { x: e.velX, z: e.velZ } };
          jeitoDaLua.set(0, dele);
          dele.bate = Math.max(0, dele.bate - segundos * 4);
          const quanto = Math.min(1, segundos * 14);
          dele.gira = { x: dele.gira.x + (e.velX - dele.gira.x) * quanto, z: dele.gira.z + (e.velZ - dele.gira.z) * quanto };
          const p = palco.ponto(x, z, 1.15 + Math.sin(palco.relogio * 9) * 0.12);
          sombra.por(p.x, p.chao, 0, CAMADA_DAS_SOMBRAS);
          // O pó das asas fica no ar e cai devagar
          graos.soltar(segundos * 90, p.x, p.y, { tons: [VEU[4], VEU[3], VEU[2], VEU[1]], forca: 26, sobe: -4, cai: 26, dura: 0.9, lado: 2, espalha: 34 });
          const quadro = dele.bate > 0.35 ? (dele.bate > 0.7 ? 5 : 4) : Math.floor(palco.relogio * 15) % 6;
          palco.carimbo(novas.mariposa, quadroDe(novas.mariposa, 'bater', quadro, dele.gira), p.x, p.y);
        } else if (e.tipo === 'corvo') {
          const p = palco.ponto(x, z, e.fase === 1 ? 1 : 1.9 + Math.sin(palco.relogio * 2.4 + e.id) * 0.2);
          sombra.por(p.x, p.chao, 0, CAMADA_DAS_SOMBRAS);
          if (e.tempo > 0.75) palco.carimbo(palco.arte.corvo, quadroDe(palco.arte.corvo, e.fase === 1 ? 'descer' : 'voar', palco.relogio * 13 + e.id * 2.3, { x: e.velX, z: e.velZ }), p.x, p.y);
          if (e.fase === 1) graos.soltar(segundos * 80, p.x, p.y, { tons: [VEU[3], VEU[2], VEU[1]], forca: 10, dura: 0.35, lado: 4 });
        } else if (e.tipo === 'racha') {
          const passos = Math.floor(e.deX / 0.6);
          let antes = palco.ponto(e.x + e.velX, e.z + e.velZ);
          for (let k = 1; k <= passos; k++) {
            const torto = (sortear(k, 1, e.id) - 0.5) * 0.7;
            const q = palco.ponto(e.x + e.velX * (1 + k * 0.57) - e.velZ * torto, e.z + e.velZ * (1 + k * 0.57) + e.velX * torto);
            noChao.linha(antes.x, antes.y, q.x, q.y, 0x2a1c14, 9);
            noChao.linha(antes.x, antes.y, q.x, q.y, ALVOR[2], 4);
            noChao.linha(antes.x, antes.y, q.x, q.y, ALVOR[4], 1);
            antes = q;
          }
        }
      }
      if (luas.size === 0) jeitoDaLua.clear();
      vigiar(vista.jogador, entre(vista.jogador.xAnterior, vista.jogador.x), entre(vista.jogador.zAnterior, vista.jogador.z), segundos);
      if (serpente) desenharSerpente(serpente);
      for (const r of rolos) {
        r.tempo += segundos;
        const t = r.tempo / r.dura;
        const freia = Math.exp(-3.2 * segundos);
        r.vx *= freia;
        r.vy *= freia;
        r.x += r.vx * segundos;
        r.y += r.vy * segundos;
        const raio = r.r * (1 + t * 1.3);
        const quanto = 1 - t ** 2;
        noAr.disco(r.x, r.y, raio, POEIRA[2]!, quanto, 0.8);
        noAr.disco(r.x - raio * 0.2, r.y - raio * 0.25, raio * 0.66, POEIRA[t < 0.35 ? 0 : 1]!, quanto, 0.8);
      }
      rolos = rolos.filter((r) => r.tempo < r.dura);
      for (const r of pedras) {
        r.tempo += segundos;
        r.vy += 620 * segundos;
        r.x += r.vx * segundos;
        r.y += r.vy * segundos;
        if (r.y > r.chao && r.vy > 0) Object.assign(r, { y: r.chao, vy: r.vy > 70 ? -r.vy * 0.35 : 0, vx: r.vx * 0.4 });
        if (r.tempo > 1.3 && Math.floor(r.tempo * 20) % 2) continue;
        palco.carimbo(novas.pedra, quadroDe(novas.pedra, r.jeito, r.gira + (r.y < r.chao - 1 ? r.tempo * 14 : 0)), r.x, r.y);
      }
      pedras = pedras.filter((r) => r.tempo < 1.7);
      sombra.enviar();
    },
  };

  function cratera({ x, y, raio, semente, tempo, dura, tom }: (typeof cicatrizes)[number]): void {
    const abre = Math.min(1, tempo * 14);
    const resta = Math.min(1, (dura - tempo) / 0.8);
    const r = raio * abre;
    noChao.pintar(x - r, y - r / 2, r * 2, r, (a, b) => {
      const [dx, dy] = [a - x, (b - y) * 2];
      const beirada = r * (0.62 + 0.22 * Math.sin(Math.atan2(dy, dx) * 5 + semente));
      const longe = Math.hypot(dx, dy);
      if (longe > beirada) return undefined;
      return longe > beirada - 3 && dy < 0 ? 0x2a1c14 : longe > beirada - 3 ? 0xcfae7c : 0x4c3624;
    }, resta);
    for (let k = 0; k < 7; k++) {
      let a = ((k + sortear(k, 1, semente) * 0.7) / 7) * VOLTA;
      let [cx, cy] = [x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.25];
      for (let j = 0; j < 4 * abre; j++) {
        const passo = raio * 0.28 * (0.6 + 0.6 * sortear(k, j + 9, semente));
        const [nx, ny] = [cx + Math.cos(a) * passo, cy + (Math.sin(a) * passo) / 2];
        noChao.linha(cx, cy, nx, ny, 0x2a1c14, j < 2 ? 3 : 2, resta);
        if (tempo < 0.5 && j < 3) noChao.linha(cx, cy, nx, ny, tom, 1, 1 - tempo * 2);
        [cx, cy] = [nx, ny];
        a += (sortear(k, j, semente) - 0.5) * 1.3;
      }
    }
  }

  function vigiar(jogador: Parameters<Direcao['ouvir']>[1], x: number, z: number, segundos: number): void {
    const carrega = jogador.poderes.segurando?.poder === 'aurora';
    if (carrega) {
      const nivel = nivelDaAurora(jogador.poderes.segurando!.tempo);
      if (guarda.surge === 0) som.tocar('coro', 0.7);
      guarda.surge = Math.min(1, guarda.surge + segundos * 3.6);
      if (nivel > guarda.nivel) {
        pancada(x, z, 1.4 + nivel, ALVOR, 0.35);
        som.tocar('baque');
        palco.tremer(3);
      }
      Object.assign(guarda, { lanca: -1, dirX: jogador.olharX, dirZ: jogador.olharZ, x, z, nivel });
      const p = palco.ponto(x, z);
      for (let k = 0; k < segundos * (40 + nivel * 60); k++) {
        const a = Math.random() * VOLTA;
        graos.soltar(1, p.x + Math.cos(a) * 62, p.y + Math.sin(a) * 30, { tons: [ALVOR[2], ALVOR[3], ALVOR[4]], forca: 10, sobe: 130, freio: 0.6, dura: 0.9, lado: 2 });
      }
    } else if (guarda.lanca >= 0) {
      guarda.lanca += segundos;
      if (guarda.lanca > 0.42) guarda.surge = Math.max(0, guarda.surge - segundos * 3);
      if (guarda.surge === 0) Object.assign(guarda, { lanca: -1, nivel: 0 });
    } else Object.assign(guarda, { surge: Math.max(0, guarda.surge - segundos * 4), nivel: 0 });
    if (guarda.surge <= 0) return;
    const p = palco.ponto(guarda.x, guarda.z);
    const olhar = { x: guarda.dirX, z: guarda.dirZ };
    const quadro = guarda.lanca >= 0
      ? quadroDe(novas.vigia, 'lancar', guarda.lanca < 0.035 ? 0 : guarda.lanca < 0.2 ? 1 : 2, olhar)
      : quadroDe(novas.vigia, 'mirar', Math.floor(palco.relogio * (3 + guarda.nivel * 5)) % 2, olhar);
    const sobe = (1 - guarda.surge) * 40;
    palco.carimbo(novas.vigia, quadro, p.x, p.y + sobe, { quanto: guarda.surge });
  }
}
/** Os saltos chegam antes de a serpente existir: o desenho os recolhe no quadro seguinte. */
const fila: { x: number; z: number; deX: number; deZ: number }[] = [];
