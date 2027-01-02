import { CORES_DA_CORRENTE } from '@segundo-sopro/arte/correntes';
import { nivelDaAurora } from '@segundo-sopro/sim';
import type { Evento, Jogador } from '@segundo-sopro/sim';
import { quadroDe } from '../arte/folha.ts';
import type { Tom } from '../poderes/pincel.ts';
import { separar, VOLTA, type Direcao, type DoPoder, type Palco } from './palco.ts';

// Um só corte: o golpe passa antes de alguém perceber. A luz apaga, uma linha fina atravessa, quem foi tocado
// para no lugar. Um instante de silêncio. Aí tudo se abre ao mesmo tempo.

const PAPEL: Tom = 0xfffaec;
const corDe = (nome: keyof typeof CORES_DA_CORRENTE, n: number): Tom => Number.parseInt(CORES_DA_CORRENTE[nome][n]!.slice(1), 16);
const CORES = { fio: [PAPEL, corDe('vendaval', 2)], lua: [PAPEL, corDe('veu', 3)], corvos: [PAPEL, corDe('veu', 3)], aurora: [0xffffff, corDe('alvor', 2)] } as const;
const PALETA = { fio: 0, lua: 1, corvos: 1, aurora: 2 } as const;
type Quem = keyof typeof CORES;
const PRESO = 99;

/** Um corte que já aconteceu e ainda não se abriu. */
interface Marca { x: number; y: number; id: number | undefined; rumo: number; quem: Quem }
interface Linha { x0: number; y0: number; x1: number; y1: number; quem: Quem; tempo: number }

export function criarCorte(palco: Palco): Direcao {
  const { bando, novas, noAr, noChao, som, efeitos, graos } = palco;
  let marcas: Marca[] = [];
  let linhas: Linha[] = [];
  let guardados: Evento[] = [];
  /** Segundos até tudo se abrir. */
  let falta: number | undefined;
  let desde = 0;
  let sulcos: { x0: number; y0: number; x1: number; y1: number; meia: number; cor: Tom; tempo: number; dura: number }[] = [];
  let voando = new Map<number, { x: number; y: number }[]>();
  let nivelDeAntes = 0;
  let quemJoga: Jogador | undefined;

  const marcar = (x: number, z: number, rumo: number, quem: Quem) => {
    const c = bando.pertoDe(x, z);
    bando.bater(c, { para: PRESO, vulto: 'frio', tempoDoVulto: PRESO });
    const p = palco.ponto(c?.x ?? x, c?.z ?? z, 0.7);
    marcas.push({ x: p.x, y: p.y, id: c?.id, rumo, quem });
  };
  const esperar = (segundos: number) => {
    falta = falta === undefined ? segundos : Math.max(falta, segundos);
  };

  function abrir(): void {
    falta = undefined;
    const quem = marcas.at(-1)?.quem ?? 'fio';
    const forte = quem === 'aurora' || marcas.length > 3;
    const angulo = (x: number, y: number) => marcas.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a), marcas[0] ?? { x, y, rumo: 0.5, quem, id: undefined }).rumo;
    bando.soltar(
      (c) => {
        const p = palco.ponto(c.x, c.z, 0.7);
        return { corte: angulo(p.x, p.y), dura: 0.62 };
      },
      { sobe: 5, treme: 7, vulto: 'papel', tempoDoVulto: 0.1 },
    );
    for (const [k, m] of marcas.entries()) {
      const longe = (m.quem === 'aurora' ? 52 : 70) + Math.random() * 26;
      const [c, s] = [Math.cos(m.rumo), Math.sin(m.rumo)];
      const tons = CORES[m.quem];
      // O olho do corte se abre de uma vez e fecha devagar
      palco.por(0.3, (t) => palco.olho(m.x - c * longe, m.y - s * longe, m.x + c * longe, m.y + s * longe, 8 * (1 - t) ** 1.7, tons));
      if (k % 2 === 0 && k < 14) palco.animar(novas.flor, ['um', 'dois', 'tres'][k % 3]!, m.x, m.y, 0.34, { paleta: PALETA[m.quem] });
      graos.soltar(7, m.x, m.y, { tons: [PAPEL, tons[1], tons[1]], forca: 200, rumo: m.rumo, abre: 0.9, cai: 70, dura: 0.7, lado: 2 });
      graos.soltar(4, m.x, m.y, { tons: [PAPEL, tons[1]], forca: 26, sobe: 26, cai: 16, freio: 1, dura: 1.5, lado: 2, espalha: 16 });
    }
    for (const l of linhas) palco.por(0.26, (t) => palco.olho(l.x0, l.y0, l.x1, l.y1, 5 * (1 - t) ** 2, CORES[l.quem]));
    for (const e of guardados) if (quemJoga) efeitos.ouvir(e, quemJoga);
    marcas = [];
    linhas = [];
    guardados = [];
    palco.escurecer(0);
    palco.parar(forte ? 0.09 : 0.045);
    palco.chutar(-Math.PI / 2, forte ? 13 : 6);
    if (forte) palco.tremer(5);
    som.tocar(forte ? 'abrir' : 'aco');
  }

  function feixe(e: DoPoder<'feixe'>): void {
    const de = palco.ponto(e.x + e.dirX * 0.7, e.z + e.dirZ * 0.7, 0.8);
    const ate = palco.ponto(e.x + e.dirX * e.comprimento, e.z + e.dirZ * e.comprimento, 0.8);
    const meia = e.largura * 25;
    const silencio = 0.16 + e.nivel * 0.07;
    // Primeiro, só um fio, da largura de um pixel
    palco.por(silencio, (t) => {
      const u = Math.min(1, t * 9);
      noAr.linha(de.x, de.y, de.x + (ate.x - de.x) * u, de.y + (ate.y - de.y) * u, 0xffffff, 1);
    });
    esperar(silencio);
    palco.escurecer(0.55 + e.nivel * 0.12);
    som.tocar('silencio');
    som.tocar('fio');
    // Depois ele se abre, do meio para os lados, e a luz volta
    palco.por(0.34 + e.nivel * 0.1, (t) => palco.olho(de.x - (ate.x - de.x) * 0.03, de.y - (ate.y - de.y) * 0.03, ate.x, ate.y, meia * 1.25 * (t < 0.12 ? t / 0.12 : 1 - ((t - 0.12) / 0.88) ** 2), CORES.aurora), silencio);
    const [a, b] = [palco.ponto(e.x + e.dirX, e.z + e.dirZ), palco.ponto(e.x + e.dirX * e.comprimento, e.z + e.dirZ * e.comprimento)];
    palco.depois(silencio, () => sulcos.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, meia: 2 + e.nivel * 2.4, cor: CORES.aurora[1], tempo: 0, dura: 3 }));
  }

  return {
    limpar() {
      marcas = [];
      linhas = [];
      guardados = [];
      sulcos = [];
      falta = undefined;
      voando = new Map();
    },
    ouvir(eventos, jogador) {
      quemJoga = jogador;
      const { dos, fonteDe } = separar(eventos);
      bando.aoCair = (e) => (fonteDe(e.x, e.z) ? { empurra: 2, sobe: 0, espera: PRESO, vulto: 'frio' } : {});
      const feixes = dos.find((e) => e.tipo === 'feixe');
      if (falta === undefined && marcas.length === 0) desde = 0;
      for (const e of eventos) {
        const fonte = 'x' in e && 'z' in e ? fonteDe(e.x, e.z) : undefined;
        if (e.tipo === 'acerto' && fonte) {
          const naTela = palco.rumo(e.dirX, e.dirZ);
          if (fonte === 'aurora') marcar(e.x, e.z, feixes ? palco.rumo(feixes.dirX, feixes.dirZ) : Math.PI / 2 - 0.2, 'aurora');
          else marcar(e.x, e.z, naTela + (marcas.length % 2 ? 0.55 : -0.55), fonte);
          guardados.push(e);
          continue;
        }
        bando.ouvir(e);
        if (e.tipo === 'abate' && fonte) guardados.push(e);
        else efeitos.ouvir(e, jogador);
        if (e.tipo === 'acerto' && !e.queimadura) bando.bater(bando.pertoDe(e.x, e.z), { treme: 2 });
      }
      for (const e of dos) {
        const p = palco.ponto(e.x, e.z, 0.75);
        switch (e.tipo) {
          case 'usou':
            if (e.poder === 'fio' || e.poder === 'lua') som.tocar('fio');
            if (e.poder === 'corvos') {
              // Ninguém vê os corvos chegarem: a luz some, e eles já estão lá
              palco.escurecer(0.7);
              som.tocar('silencio');
              palco.depois(0.26, () => {
                if (falta === undefined) palco.escurecer(0);
                som.tocar('aco', 0.7);
                graos.soltar(60, p.x, p.y - 20, { tons: [PAPEL, CORES.corvos[1], corDe('veu', 1)], forca: 260, dura: 0.7, lado: 2 });
                for (let k = 0; k < 6; k++) {
                  const a = (k / 6) * VOLTA + 0.3;
                  palco.por(0.22, (t) => palco.olho(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 12, p.x + Math.cos(a) * 130, p.y + Math.sin(a) * 78, 5 * (1 - t), CORES.corvos));
                }
              });
            }
            break;
          case 'salto': {
            const q = palco.ponto(e.paraX, e.paraZ, 0.7);
            linhas.push({ x0: p.x, y0: p.y, x1: q.x, y1: q.y, quem: 'fio', tempo: 0 });
            esperar(0.26);
            palco.escurecer(0.62);
            som.tocar('fio', 0.8);
            break;
          }
          case 'batida':
            desde += 1;
            som.tocar('fio', 0.9);
            // De quatro em quatro: um, dois, três, e no quarto todos se abrem
            if (desde >= 4) esperar(0.14);
            else esperar(0.5);
            palco.escurecer(0.28 + Math.min(0.34, desde * 0.1));
            break;
          case 'pegou':
            som.tocar('aco', 0.5);
            if (marcas.length > 0) falta = Math.min(falta ?? 0.1, 0.1);
            break;
          case 'feixe':
            feixe(e);
            break;
          case 'rachou': {
            esperar(0.1);
            const [a, b] = [palco.ponto(e.x + e.dirX, e.z + e.dirZ), palco.ponto(e.x + e.dirX * e.raio, e.z + e.dirZ * e.raio)];
            for (let k = 0; k < 11; k++) {
              const u = (k + 0.5) / 11;
              const [x, y] = [a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u];
              const alto = 74 + 44 * Math.sin(k * 2.4);
              palco.por(0.34, (t) => palco.olho(x + 7, y + 12, x - 9, y - alto, 7 * (1 - t) ** 1.5, CORES.aurora), 0.1 + k * 0.012);
            }
            palco.chutar(-Math.PI / 2, 8);
            break;
          }
          case 'bicada': {
            const a = palco.rumo(e.dirX, e.dirZ);
            const de = { x: p.x - Math.cos(a) * 92, y: p.y - Math.sin(a) * 92 - 34 };
            linhas.push({ x0: de.x, y0: de.y, x1: p.x + Math.cos(a) * 46, y1: p.y + Math.sin(a) * 46 + 12, quem: 'corvos', tempo: 0 });
            som.tocar('fio', 0.7);
            esperar(marcas.length >= 4 ? 0.08 : 0.3);
          }
        }
      }
      // Ninguém espera demais pelo golpe que já levou
      if (falta !== undefined && palco.relogio - primeira() > 0.95) falta = Math.min(falta, 0.02);
    },
    atualizar(vista, fracao, segundos) {
      const entre = (a: number, b: number) => a + (b - a) * fracao;
      if (marcas.length === 0) comecou = palco.relogio;
      for (const s of sulcos) {
        s.tempo += segundos;
        const resta = 1 - s.tempo / s.dura;
        // O chão fica cortado: uma fresta acesa que vai fechando
        for (const [grosso, tom] of [[s.meia * 2 + 3, 0x1c130c], [s.meia * 2 * resta, s.cor], [s.meia * resta ** 2, 0xffffff]] as const) if (grosso >= 1) noChao.linha(s.x0, s.y0, s.x1, s.y1, tom, grosso, Math.min(1, resta * 2));
      }
      sulcos = sulcos.filter((s) => s.tempo < s.dura);
      for (const l of linhas) {
        l.tempo += segundos;
        const u = Math.min(1, l.tempo / 0.035);
        noAr.linha(l.x0, l.y0, l.x0 + (l.x1 - l.x0) * u, l.y0 + (l.y1 - l.y0) * u, CORES[l.quem][0], 1);
      }
      for (const m of marcas) {
        palco.carimbo(novas.selo, quadroDe(novas.selo, 'selo', 1 + (Math.floor(palco.relogio * 10) % 3)), m.x, m.y - 4, { paleta: PALETA[m.quem] });
        const [c, s] = [Math.cos(m.rumo), Math.sin(m.rumo)];
        noAr.linha(m.x - c * 26, m.y - s * 26, m.x + c * 26, m.y + s * 26, PAPEL, 1);
      }
      const vivos = new Set<number>();
      for (const e of vista.entes) {
        const [x, z] = [entre(e.xAnterior, e.x), entre(e.zAnterior, e.z)];
        if (e.tipo === 'lua' || e.tipo === 'corvo') {
          vivos.add(e.id);
          const desce = e.tipo === 'lua' || e.fase === 1;
          const p = palco.ponto(x, z, e.tipo === 'lua' ? 0.8 : desce ? 0.95 : 2 + Math.sin(palco.relogio * 2.4 + e.id) * 0.2);
          const caminho = voando.get(e.id) ?? [];
          voando.set(e.id, caminho);
          caminho.unshift({ x: p.x, y: p.y });
          if (caminho.length > 16) caminho.pop();
          const tons = CORES[e.tipo === 'lua' ? 'lua' : 'corvos'];
          // Um fio de seda atrás de cada um
          if (desce) for (let k = 1; k < caminho.length; k++) noAr.linha(caminho[k - 1]!.x, caminho[k - 1]!.y, caminho[k]!.x, caminho[k]!.y, k < 5 ? tons[0] : tons[1], k < 3 ? 2 : 1, 1 - (k / caminho.length) * 0.6);
          if (e.tipo === 'lua') {
            const a = palco.relogio * 19;
            crescente(p.x, p.y, 24, a, tons);
          } else palco.carimbo(novas.corvoDeTinta, quadroDe(novas.corvoDeTinta, desce ? 'descer' : 'voar', Math.floor(palco.relogio * 12) + e.id * 2, { x: e.velX, z: e.velZ }), p.x, p.y, { paleta: 1 });
        } else if (e.tipo === 'fio' && e.fase && falta === undefined) {
          const presos = e.amarrados.flatMap((id) => bando.corpos.get(id) ?? []);
          presos.forEach((c, k) => {
            const p = palco.ponto(c.x, c.z, 0.65 + c.alto);
            noAr.anel(p.x, p.y + 4, 12, 1, CORES.fio[1]);
            const outro = presos[k + 1];
            if (!outro) return;
            const q = palco.ponto(outro.x, outro.z, 0.65 + outro.alto);
            // Esticado como corda de instrumento: quando um leva, todos vibram
            const vibra = e.espera > 0 ? 7 : 0;
            const passos = 14;
            for (let n = 0; n < passos; n++) {
              const em = (u: number) => ({ x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u + Math.sin(u * Math.PI) * Math.sin(palco.relogio * 70 + k) * vibra });
              const [a, b] = [em(n / passos), em((n + 1) / passos)];
              noAr.linha(a.x, a.y, b.x, b.y, vibra ? PAPEL : CORES.fio[1], 1);
            }
            if (vibra && Math.random() < 0.3) bando.bater(c, { treme: 3, vulto: 'papel', tempoDoVulto: 0.04 });
          });
        } else if (e.tipo === 'racha') {
          const [a, b] = [palco.ponto(e.x + e.velX, e.z + e.velZ), palco.ponto(e.x + e.velX * e.deX, e.z + e.velZ * e.deX)];
          noChao.linha(a.x, a.y, b.x, b.y, 0xffffff, 1 + Math.floor(e.tempo * 12) % 2);
        }
      }
      for (const id of voando.keys()) if (!vivos.has(id)) voando.delete(id);
      const { jogador } = vista;
      const carrega = jogador.poderes.segurando;
      if (carrega?.poder === 'aurora') {
        // Quanto mais carga, mais quieto fica o mundo
        const nivel = nivelDaAurora(carrega.tempo);
        palco.escurecer(Math.min(0.66, 0.15 + carrega.tempo * 0.42));
        const [x, z] = [entre(jogador.xAnterior, jogador.x), entre(jogador.zAnterior, jogador.z)];
        const p = palco.ponto(x + jogador.olharX * 0.6, z + jogador.olharZ * 0.6, 1);
        const longe = 16 + nivel * 15;
        const a = palco.rumo(jogador.olharX, jogador.olharZ);
        palco.olho(p.x - Math.cos(a) * longe * 0.5, p.y - Math.sin(a) * longe * 0.5, p.x + Math.cos(a) * longe * 1.6, p.y + Math.sin(a) * longe * 1.6, 2 + nivel * 1.6, CORES.aurora);
        if (nivel > nivelDeAntes) {
          som.tocar('aco', 0.5 + nivel * 0.2);
          palco.por(0.2, (t) => noAr.anel(p.x, p.y, 70 * (1 - t) + 6, 1, 0xffffff));
        }
        nivelDeAntes = nivel;
      } else {
        if (nivelDeAntes > 0 && falta === undefined) palco.escurecer(0);
        nivelDeAntes = 0;
      }
      if (falta === undefined) return;
      falta -= segundos;
      if (falta <= 0) abrir();
    },
  };

  function primeira(): number {
    return marcas.length > 0 ? comecou : palco.relogio;
  }
  function crescente(x: number, y: number, raio: number, a: number, tons: readonly [Tom, Tom]): void {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    noAr.pintar(x - raio - 2, y - raio * 0.75 - 2, raio * 2 + 4, raio * 1.5 + 4, (px, py) => {
      const [dx, dy] = [px - x, (py - y) * 1.4];
      const [u, v] = [dx * c + dy * s, dy * c - dx * s];
      const fundo = Math.min(raio - Math.hypot(u, v), Math.hypot(u - raio * 0.3, v) - raio * 0.88);
      return fundo < 0 ? undefined : fundo < 1.6 ? tons[1] : tons[0];
    });
  }
}
let comecou = 0;
