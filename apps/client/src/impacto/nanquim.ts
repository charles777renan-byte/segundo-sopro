import { CORES_DA_CORRENTE } from '@segundo-sopro/arte/correntes';
import { areaDoPoder, DOS_PODERES as N, nivelDaAurora } from '@segundo-sopro/sim';
import { quadroDe } from '../arte/folha.ts';
import type { Tom } from '../poderes/pincel.ts';
import { separar, VOLTA, type Direcao, type DoPoder, type Ente, type Fonte, type Palco } from './palco.ts';

// Nanquim: a luta é um quadrinho. Contorno grosso de tinta, miolo de papel e uma cor só. O golpe carimba a
// tela por um instante, com letra e tudo, e o chão fica manchado.

const TINTA: Tom = 0x140c1c;
const PAPEL: Tom = 0xfffaec;
const corDe = (nome: keyof typeof CORES_DA_CORRENTE, n: number): Tom => Number.parseInt(CORES_DA_CORRENTE[nome][n]!.slice(1), 16);
/** A cor de destaque e a paleta dela nas folhas. */
const COR = { fio: corDe('vendaval', 2), lua: corDe('veu', 3), corvos: corDe('veu', 3), aurora: corDe('alvor', 2) } as const;
const PALETA = { fio: 0, lua: 1, corvos: 1, aurora: 2 } as const;
type Quem = keyof typeof COR;
const MANCHAS = 46;
const SECA = 5;

export function criarNanquim(palco: Palco): Direcao {
  const { bando, novas, noAr, noChao, som, efeitos } = palco;
  let manchas: { x: number; y: number; quadro: number; tempo: number }[] = [];
  let rastros = new Map<number, { x: number; y: number }[]>();
  let quente = { quem: 'fio' as Quem, nivel: 0 };

  const manchar = (x: number, z: number) => {
    const p = palco.ponto(x, z);
    manchas.push({ x: p.x + (Math.random() - 0.5) * 20, y: p.y + (Math.random() - 0.5) * 10, quadro: Math.floor(Math.random() * 6), tempo: 0 });
    if (manchas.length > MANCHAS) manchas.shift();
  };
  const estourar = (x: number, y: number, quem: Quem, dura = 0.26, grande = false) =>
    palco.animar(grande ? novas.estouro : novas.estouroMenor, ['um', 'dois', 'tres'][Math.floor(Math.random() * 3)]!, x, y, dura, { paleta: PALETA[quem] });
  const riscar = (x: number, y: number, rumo: number, quem: Quem, dura = 0.22) => {
    const direcao = ((Math.round((rumo / VOLTA) * 16) % 16) + 16) % 16;
    palco.por(dura, (t) => palco.carimbo(novas.risco, direcao * novas.risco.porDirecao + Math.min(4, Math.floor(t * 5)), x, y, { paleta: PALETA[quem] }));
  };
  /** A onomatopeia bate grande, encolhe e treme. */
  const falar = (qual: string, x: number, y: number, quem: Quem, dura = 0.55) => palco.por(dura, (t, tempo) => {
    const i = tempo < 0.05 ? 0 : tempo < 0.1 ? 1 : 2 + (Math.floor(tempo * 12) % 2);
    palco.carimbo(novas.palavras, quadroDe(novas.palavras, qual, i), x, y - t * 6, { paleta: PALETA[quem], quanto: t > 0.8 ? (1 - t) * 5 : 1 });
  });

  /** Cunhas de tinta que vêm da beirada da tela e apontam para o golpe. */
  function cunhas(x: number, y: number, dura: number, oco: number, tom: Tom, quantas = 34): void {
    const semente = Math.random() * 99;
    palco.por(dura, (t, tempo) => {
      const passo = Math.floor(tempo * 20);
      for (let k = 0; k < quantas; k++) {
        const r = (n: number) => { const v = Math.sin(k * 127.1 + n * 311.7 + passo * 74.7 + semente) * 43758.5; return v - Math.floor(v); };
        const a = ((k + r(1)) / quantas) * VOLTA;
        const [de, ate] = [oco * (0.9 + r(2) * 0.7) * (1 + t * 0.4), 520];
        const [c, s] = [Math.cos(a), Math.sin(a) * 0.8];
        const meia = 1 + r(3) * 3.4;
        // Em ponta perto do golpe, larga na beirada
        for (let d = de; d < ate; d += 2) noAr.disco(x + c * d, y + s * d, Math.min(meia * ((d - de) / 120), 9), tom);
      }
    });
  }

  /** Um raio desenhado a pincel: poucos ângulos, todos duros. */
  function relampago(x0: number, y0: number, x1: number, y1: number, quem: Quem, grosso: number, semente: number, quebra = 1): void {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const longe = Math.hypot(dx, dy) || 1;
    const quantos = Math.max(2, Math.round(longe / 26));
    const pontos: [number, number, number][] = [[x0, y0, grosso * 0.7]];
    for (let k = 1; k < quantos; k++) {
      const r = (n: number) => { const v = Math.sin(k * 91.7 + n * 47.3 + semente * 13.1) * 9431.7; return v - Math.floor(v); };
      const u = (k + (r(1) - 0.5) * 0.5) / quantos;
      const d = (k % 2 ? 1 : -1) * (6 + 9 * r(2)) * quebra;
      pontos.push([x0 + dx * u - (dy / longe) * d, y0 + dy * u + (dx / longe) * d, grosso * (0.75 + 0.5 * r(3))]);
    }
    pontos.push([x1, y1, grosso * 0.6]);
    for (const [folga, tom] of [[3, TINTA], [0, COR[quem]], [-2.6, PAPEL]] as const) {
      for (let k = 1; k < pontos.length; k++) {
        const [a, b] = [pontos[k - 1]!, pontos[k]!];
        const passos = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / 1.5) || 1;
        for (let i = 0; i <= passos; i++) {
          const u = i / passos;
          const r = (a[2] + (b[2] - a[2]) * u) / 2 + folga;
          if (r > 0.3) noAr.disco(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, r, tom);
        }
      }
    }
  }

  function salto(e: DoPoder<'salto'>, qual: number): void {
    const [p, q] = [palco.ponto(e.x, e.z, 0.8), palco.ponto(e.paraX, e.paraZ, 0.7)];
    const semente = Math.random() * 99;
    palco.por(0.3, (t, tempo) => relampago(p.x, p.y, q.x, q.y, 'fio', 11 * (1 - t) ** 0.6 + 2, semente + Math.floor(tempo * 16)));
    estourar(q.x, q.y, 'fio', 0.3, qual === 3);
    manchar(e.paraX, e.paraZ);
    bando.bater(bando.pertoDe(e.paraX, e.paraZ), { para: 0.16, treme: 5, sobe: 4.5, vulto: qual % 2 ? 'papel' : 'tinta', tempoDoVulto: 0.14 });
    palco.chutar(palco.rumo(e.paraX - e.x, e.paraZ - e.z), 4);
    som.tocar('carimbo', 0.8);
    if (qual !== 3) return;
    palco.quadrinho(0.1, COR.fio, true);
    palco.parar(0.1);
    cunhas(q.x, q.y, 0.16, 70, PAPEL);
    som.tocar('taiko');
    falar('zrak', q.x + 46, q.y - 58, 'fio', 0.6);
  }

  function feixe(e: DoPoder<'feixe'>): void {
    const de = palco.ponto(e.x + e.dirX * 0.8, e.z + e.dirZ * 0.8, 0.9);
    const ate = palco.ponto(e.x + e.dirX * e.comprimento, e.z + e.dirZ * e.comprimento, 0.9);
    const rumo = Math.atan2(ate.y - de.y, ate.x - de.x);
    const [c, s, longe] = [Math.cos(rumo), Math.sin(rumo), Math.hypot(ate.x - de.x, ate.y - de.y)];
    const cheia = e.largura * 30 * (1 + e.nivel * 0.12);
    const dura = 0.34 + e.nivel * 0.14;
    palco.por(dura, (t) => {
      // Uma pincelada só: entra de uma vez e seca do começo para o fim
      const meia = cheia * (t < 0.1 ? 0.6 + t * 4 : 1 - ((t - 0.1) / 0.9) ** 3 * 0.75);
      const seco = Math.max(0, (t - 0.3) / 0.7);
      const folga = meia + 12;
      noAr.pintar(Math.min(de.x, ate.x) - folga, Math.min(de.y, ate.y) - folga, Math.abs(ate.x - de.x) + folga * 2, Math.abs(ate.y - de.y) + folga * 2, (x, y) => {
        const ao = (x - de.x) * c + (y - de.y) * s;
        const lado = (y - de.y) * c - (x - de.x) * s;
        const fio = Math.sin(lado * 1.9) * 0.5 + Math.sin(lado * 0.73 + 2) * 0.5;
        const fim = longe * (0.9 + fio * 0.1);
        if (ao < -meia * 0.5 || ao > fim) return undefined;
        const u = Math.max(0, ao / longe);
        if (u < seco * (1.15 + fio * 0.5) - 0.12) return undefined;
        const boca = ao < meia ? Math.sqrt(Math.max(0, 1 - ((meia - ao) / (meia * 1.5)) ** 2)) : 1;
        const largo = meia * boca * (1 - u ** 4 * 0.55) + Math.sin(ao * 0.09) * 1.6;
        const fundo = largo - Math.abs(lado);
        if (fundo < 0) return undefined;
        if (u > 0.55 && fio > 1.6 - u) return undefined;
        return fundo < 4 ? TINTA : fundo < 7.5 ? COR.aurora : PAPEL;
      });
    });
    estourar(de.x, de.y, 'aurora', 0.3, e.nivel > 0);
    palco.chutar(rumo, 7 + e.nivel * 8);
    palco.parar(0.05 + e.nivel * 0.03);
    som.tocar('rasgo');
    if (e.nivel > 0) {
      palco.quadrinho(0.07 + e.nivel * 0.025, COR.aurora, true);
      som.tocar('taiko');
      cunhas(de.x, de.y, 0.2, 90, PAPEL, 40);
      falar('zum', de.x + c * longe * 0.3, de.y + s * longe * 0.3 - 62, 'aurora', 0.65);
    }
    for (let k = 1.5; k < e.comprimento; k += 1.3) manchar(e.x + e.dirX * k + (Math.random() - 0.5) * e.largura * 2, e.z + e.dirZ * k + (Math.random() - 0.5) * e.largura * 2);
  }

  return {
    limpar() {
      manchas = [];
      rastros = new Map();
      quente = { quem: 'fio', nivel: 0 };
    },
    ouvir(eventos, jogador) {
      const { dos, fonteDe } = separar(eventos);
      bando.aoCair = (e) => {
        const fonte = fonteDe(e.x, e.z);
        return fonte ? { empurra: fonte === 'aurora' ? 15 : 9, sobe: fonte === 'aurora' ? 9 : 6.5, vulto: 'tinta', dura: 0.9 } : {};
      };
      for (const e of eventos) {
        bando.ouvir(e);
        efeitos.ouvir(e, jogador);
        if (e.tipo !== 'acerto') continue;
        const fonte: Fonte = fonteDe(e.x, e.z);
        if (fonte === 'aurora') bando.bater(bando.pertoDe(e.x, e.z), { para: 0.14, treme: 7, sobe: 6, vulto: 'tinta', tempoDoVulto: 0.18 });
        else if (!fonte && !e.queimadura) bando.bater(bando.pertoDe(e.x, e.z), { treme: 2 });
      }
      let saltos = 0;
      for (const e of dos) {
        const p = palco.ponto(e.x, e.z, 0.8);
        switch (e.tipo) {
          case 'usou':
            if (e.poder === 'corvos') {
              estourar(p.x, p.y, 'corvos', 0.34, true);
              palco.quadrinho(0.07, COR.corvos, false);
              cunhas(p.x, p.y, 0.2, 60, TINTA, 26);
              falar('cra', p.x + 44, p.y - 74, 'corvos', 0.7);
              palco.graos.soltar(40, p.x, p.y - 10, { tons: [TINTA, TINTA, COR.corvos], forca: 190, sobe: 90, cai: 130, dura: 0.9, lado: 4 });
              for (let k = 0; k < 5; k++) manchar(e.x + Math.random() * 2 - 1, e.z + Math.random() * 2 - 1);
              som.tocar('taiko');
            } else if (e.poder === 'lua') {
              riscar(p.x, p.y, palco.rumo(e.dirX, e.dirZ), 'lua', 0.2);
              som.tocar('rasgo', 0.7);
            } else if (e.poder === 'fio') estourar(p.x + (e.dirX - e.dirZ) * 14, p.y + (e.dirX + e.dirZ) * 7, 'fio', 0.18);
            break;
          case 'salto':
            quente = { quem: 'fio', nivel: 0 };
            salto(e, contarSalto(saltos++));
            break;
          case 'batida': {
            const c = bando.pertoDe(e.x, e.z);
            estourar(p.x, p.y, 'lua', 0.24, e.raio % 7 === 0);
            riscar(p.x, p.y, palco.rumo(e.dirX, e.dirZ) + (e.raio % 2 ? 0.7 : -0.7), 'lua', 0.2);
            manchar(e.x, e.z);
            bando.bater(c, { para: 0.1, treme: 5, sobe: 3.5, vulto: 'tinta', tempoDoVulto: 0.12 });
            palco.chutar(palco.rumo(e.dirX, e.dirZ), 3 + Math.min(5, e.raio * 0.5));
            palco.parar(0.035);
            som.tocar('carimbo', 0.7 + Math.min(0.5, e.raio * 0.05));
            if (e.raio % 7 === 0) {
              palco.quadrinho(0.07, COR.lua, false);
              som.tocar('taiko', 0.8);
              falar('vum', p.x + 40, p.y - 56, 'lua');
            }
            break;
          }
          case 'pegou':
            estourar(p.x, p.y, 'lua', 0.22);
            som.tocar('traco');
            break;
          case 'feixe':
            feixe(e);
            break;
          case 'rachou':
            for (let k = 0; k * 1.5 + 1.4 < e.raio; k++) {
              const q = palco.ponto(e.x + e.dirX * (1.4 + k * 1.5), e.z + e.dirZ * (1.4 + k * 1.5), 0.5);
              palco.depois(k * 0.022, () => {
                estourar(q.x, q.y, 'aurora', 0.3, k % 3 === 1);
                som.tocar('carimbo');
              });
            }
            palco.chutar(-Math.PI / 2, 9);
            palco.parar(0.05);
            som.tocar('taiko');
            break;
          case 'bicada': {
            riscar(p.x, p.y, palco.rumo(e.dirX, e.dirZ), 'corvos', 0.18);
            estourar(p.x, p.y, 'corvos', 0.2);
            manchar(e.x, e.z);
            bando.bater(bando.pertoDe(e.x, e.z), { para: 0.08, treme: 4, sobe: 2.5, vulto: 'papel', tempoDoVulto: 0.07 });
            palco.chutar(palco.rumo(e.dirX, e.dirZ), 2);
            palco.graos.soltar(5, p.x, p.y, { tons: [TINTA], forca: 110, sobe: 30, cai: 120, dura: 0.5, lado: 3 });
            som.tocar('carimbo', 0.6);
          }
        }
      }
    },
    atualizar(vista, fracao, segundos) {
      const entre = (a: number, b: number) => a + (b - a) * fracao;
      for (const m of manchas) {
        m.tempo += segundos;
        palco.carimbo(novas.respingo, m.quadro, m.x, m.y, { chao: true, quanto: 0.85 * Math.min(1, (SECA - m.tempo) / 1.5) });
      }
      manchas = manchas.filter((m) => m.tempo < SECA);
      const vivas = new Set<number>();
      for (const e of vista.entes) {
        const [x, z] = [entre(e.xAnterior, e.x), entre(e.zAnterior, e.z)];
        if (e.tipo === 'lua') luar(e, x, z, vivas);
        else if (e.tipo === 'corvo') voar(e, x, z, vivas);
        else if (e.tipo === 'fio' && e.fase) amarrar(e, vista.inimigos);
        else if (e.tipo === 'racha') {
          const [a, b] = [palco.ponto(e.x + e.velX, e.z + e.velZ), palco.ponto(e.x + e.velX * e.deX, e.z + e.velZ * e.deX)];
          for (const [grosso, tom] of [[11, TINTA], [5, e.tempo * 20 % 2 < 1 ? PAPEL : COR.aurora]] as const) noChao.linha(a.x, a.y, b.x, b.y, tom, grosso);
        }
      }
      for (const id of rastros.keys()) if (!vivas.has(id)) rastros.delete(id);
      const { jogador } = vista;
      if (jogador.poderes.segurando?.poder === 'aurora') carregar(entre(jogador.xAnterior, jogador.x), entre(jogador.zAnterior, jogador.z));
      else quente.nivel = 0;

      function carregar(x: number, z: number): void {
        const { tempo } = jogador.poderes.segurando!;
        const nivel = nivelDaAurora(tempo);
        const p = palco.ponto(x + jogador.olharX * 0.7, z + jogador.olharZ * 0.7, 1);
        if (nivel > quente.nivel) {
          estourar(p.x, p.y, 'aurora', 0.2);
          som.tocar('carimbo');
          palco.chutar(-Math.PI / 2, 3);
        }
        quente.nivel = nivel;
        // Riscos que correm para a mão: quanto mais carga, mais grossos
        const passo = Math.floor(palco.relogio * 18);
        for (let k = 0; k < 9 + nivel * 6; k++) {
          const r = (n: number) => { const v = Math.sin(k * 57.1 + n * 91.7 + passo * 33.3) * 7531.3; return v - Math.floor(v); };
          const a = r(1) * VOLTA;
          const d = 24 + r(2) * (40 + nivel * 26);
          const [cx, cy] = [Math.cos(a), Math.sin(a)];
          noAr.linha(p.x + cx * d, p.y + cy * d, p.x + cx * (d + 14 + nivel * 9), p.y + cy * (d + 14 + nivel * 9), TINTA, 1 + nivel);
        }
        const raio = 7 + nivel * 6 + (passo % 2) * 1.5;
        noAr.disco(p.x, p.y, raio + 3, TINTA);
        noAr.disco(p.x, p.y, raio, COR.aurora);
        noAr.disco(p.x, p.y, raio - 3, PAPEL);
        const [longe, largo] = [N.aurora.alcance[nivel]!, N.aurora.largura[nivel]! * areaDoPoder(jogador, 'aurora')];
        for (const s of [-1, 1]) {
const beirada = (u: number) => palco.ponto(x + jogador.olharX * (0.6 + longe * u) - jogador.olharZ * largo * s, z + jogador.olharZ * (0.6 + longe * u) + jogador.olharX * largo * s);
          const [a, b] = [beirada(0), beirada(1)];
          noChao.linha(a.x, a.y, b.x, b.y, TINTA, 1 + nivel, 0.8);
        }
      }
    },
  };

  /** Os saltos chegam um por passo: a conta atravessa os passos e recomeça quando o raio descansa. */
  function contarSalto(nesteNivel: number): number {
    const agora = palco.relogio;
    if (agora - ultimoSalto > 0.25) quantosSaltos = 0;
    ultimoSalto = agora;
    return quantosSaltos++ + nesteNivel;
  }
  function luar(e: Ente, x: number, z: number, vivas: Set<number>): void {
    vivas.add(e.id);
    const p = palco.ponto(x, z, 0.8);
    const caminho = rastros.get(e.id) ?? [];
    rastros.set(e.id, caminho);
    caminho.unshift({ x: p.x, y: p.y });
    if (caminho.length > 11) caminho.pop();
    // O rastro é uma pincelada que afina, não uma nuvem de pontos
    for (const [folga, tom] of [[3, TINTA], [0, COR.lua]] as const) {
      for (let k = caminho.length - 1; k > 0; k--) {
        const [a, b] = [caminho[k]!, caminho[k - 1]!];
        const grosso = 15 * (1 - k / caminho.length) ** 1.3;
        const passos = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4) || 1;
        for (let i = 0; i < passos; i++) noAr.disco(a.x + ((b.x - a.x) * i) / passos, a.y + ((b.y - a.y) * i) / passos, grosso + (k > 1 ? folga : 0), tom);
      }
    }
    palco.carimbo(novas.luaDeTinta, Math.floor(palco.relogio * 26) % 12, p.x, p.y, { paleta: 1 });
  }
  function voar(e: Ente, x: number, z: number, vivas: Set<number>): void {
    vivas.add(e.id);
    const desce = e.fase === 1;
    const p = palco.ponto(x, z, desce ? 0.95 : 2 + Math.sin(palco.relogio * 2.4 + e.id) * 0.2);
    if (desce) {
      // Mergulhando ele é quase só um traço
      const a = palco.rumo(e.velX, e.velZ);
      for (let k = 0; k < 42; k += 2) noAr.disco(p.x - Math.cos(a) * k, p.y - Math.sin(a) * k - k * 0.25, 7 * (1 - k / 42), TINTA);
    }
    palco.carimbo(novas.corvoDeTinta, quadroDe(novas.corvoDeTinta, desce ? 'descer' : 'voar', Math.floor(palco.relogio * 12) + e.id * 2, { x: e.velX, z: e.velZ }), p.x, p.y, { paleta: 1 });
  }
  function amarrar(e: Ente, inimigos: readonly { id: number; x: number; z: number }[]): void {
    const presos = e.amarrados.flatMap((id) => { const c = bando.corpos.get(id); return c && inimigos.some((i) => i.id === id) ? [c] : []; });
    const passo = Math.floor(palco.relogio * 10);
    const forte = e.espera > 0;
    presos.forEach((c, k) => {
      const outro = presos[k + 1];
      const p = palco.ponto(c.x, c.z, 0.6 + c.alto);
      noChao.anel(p.x, p.chao, 15, 3, TINTA);
      if (!outro) return;
      const q = palco.ponto(outro.x, outro.z, 0.6 + outro.alto);
      if (e.duracao - e.tempo < 0.4 && passo % 2) return;
      relampago(p.x, p.y, q.x, q.y, 'fio', forte ? 7 : 2.5, c.id + passo, forte ? 0.9 : 0.5);
    });
  }
}
let [ultimoSalto, quantosSaltos] = [-9, 0];

