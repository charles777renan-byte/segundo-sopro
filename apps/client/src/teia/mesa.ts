import { LADO, LADO_DA_PECA, LADO_DO_SINAL, linhaEntre, LUGARES, MEIO, NOMES_DOS_SINAIS, PASSO, quadroDa, RAIO, sinalDoPonto, type Estado, type PixelDaLinha, type XY } from '@segundo-sopro/arte/teia';
import {
  anguloDaFatia, COMECO_DA_TEIA, LIGACOES_DA_TEIA, pontoAberto, PONTO_DA_TEIA, PONTOS_DA_TEIA, REGIOES_ABERTAS, REGIOES_DA_TEIA, TEIA, type PontoDaTeia, type RegiaoDaTeia, type TipoDePonto,
} from '@segundo-sopro/arvore';
import type { Camera } from './camera.ts';
import type { Rascunho } from './rascunho.ts';

// O desenho da Mesa de Pedra: a mesa pronta por baixo e, por cima, só o que muda. Lê o rascunho e não decide nada.

const SOPROS = ['#0b4a59', '#157c88', '#2bbcb4', '#7ef0d6', '#e4fff6', '#ffffff'];
const FONTE = "'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif";
const CORES_DOS_NOMES: Record<RegiaoDaTeia, string> = {
  brasa: '#ffcf70', cajado: '#ffb4e0', mare: '#a8caff', alvor: '#fff0b8', veu: '#cdbcff', arco: '#c8f088', vendaval: '#e6edf8', raiz: '#9ce09c', espada: '#ffb0be',
};
/** Até onde o mouse pega cada ponto. */
export const TOQUE: Readonly<Record<TipoDePonto, number>> = { broto: 13, fruto: 19, final: 22, juramento: 25 };
export const DESENHADOS = PONTOS_DA_TEIA.map((p) => ({ p, lugar: LUGARES.get(p.id)!, sinal: NOMES_DOS_SINAIS.indexOf(sinalDoPonto(p)!), aberto: pontoAberto(p.id) }))
  .sort((a, b) => TOQUE[a.p.tipo] - TOQUE[b.p.tipo]);

export type Figuras = Readonly<Record<'mesa' | 'pecas' | 'sinais', HTMLImageElement>>;
/** O que a janela diz ao desenho. */
export interface NaMesa {
  sobre: string | undefined;
  /** O caminho até o ponto do mouse. */
  previsto: ReadonlySet<string>;
  /** O que a busca achou. */
  achados: ReadonlySet<string>;
}

function folha(largura: number, altura: number, pintar: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = Object.assign(document.createElement('canvas'), { width: largura, height: altura });
  pintar(c.getContext('2d')!);
  return c;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const clarao = (raio: number, cor: string) => folha(raio * 2, raio * 2, (c) => {
  c.fillStyle = cor;
  for (let y = 0; y < raio * 2; y++) for (let x = 0; x < raio * 2; x++) {
    const f = 1 - Math.hypot(x + 0.5 - raio, y + 0.5 - raio) / raio;
    if (f > 0 && f * f * 15 > BAYER[(y & 3) * 4 + (x & 3)]!) c.fillRect(x, y, 1, 1);
  }
});

export type Mesa = ReturnType<typeof criarMesa>;

export function criarMesa(tela: HTMLCanvasElement, figuras: Figuras, camera: Camera, rascunho: Rascunho, naMesa: NaMesa, parado: boolean) {
  const ctx = tela.getContext('2d')!;
  /** Metade da mesa: de longe, encolher de uma vez só deixaria a pedra cheia de chuvisco. */
  const metade = folha(LADO / 2, LADO / 2, (c) => c.drawImage(figuras.mesa, 0, 0, LADO / 2, LADO / 2));
  const sinais = ['#f4ecd8', '#ffffff', '#06333c'].map((tinta) => folha(figuras['sinais']!.width, LADO_DO_SINAL, (c) => {
    c.drawImage(figuras['sinais']!, 0, 0);
    const dados = c.getImageData(0, 0, figuras['sinais']!.width, LADO_DO_SINAL);
    const cor = Number.parseInt(tinta.slice(1), 16);
    for (let i = 0; i < dados.data.length; i += 4) if (dados.data[i + 3]) dados.data.set([cor >> 16, (cor >> 8) & 255, cor & 255, dados.data[i]! < 200 ? 120 : 255], i);
    c.putImageData(dados, 0, 0);
  }));
  const CLAROES = { broto: clarao(15, '#2bbcb4'), fruto: clarao(32, '#2bbcb4'), final: clarao(44, '#7ef0d6'), juramento: clarao(56, '#7ef0d6') };
  /** O brilho de quem está embaixo do mouse, ainda apagado. */
  const BRILHOS = { broto: clarao(20, '#fff2ab'), fruto: clarao(34, '#fff2ab'), final: clarao(44, '#fff2ab'), juramento: clarao(56, '#fff2ab') };
  const acendeuEm = new Map<string, number>();
  const faiscas: { x: number; y: number; vx: number; vy: number; fim: number; cor: string }[] = [];
  const ondas: { x: number; y: number; comeco: number; grande: boolean }[] = [];
  const tem = (id: string) => id === COMECO_DA_TEIA || rascunho.meus.has(id);

  /** Acende um caminho, um ponto de cada vez. Um comprido não demora mais do que um curto. */
  function acender(caminho: readonly string[]): void {
    const agora = performance.now();
    const passo = parado ? 0 : Math.min(150, 1400 / caminho.length);
    caminho.forEach((c, i) => {
      acendeuEm.set(c, agora + (i + 1) * passo);
      setTimeout(() => brotar(c), (i + 1) * passo);
    });
  }
  function brotar(id: string): void {
    if (!rascunho.meus.has(id)) return;
    const { tipo } = PONTO_DA_TEIA.get(id)!;
    const [x, y] = LUGARES.get(id)!;
    ondas.push({ x, y, comeco: performance.now(), grande: tipo === 'juramento' || tipo === 'final' });
    if (parado) return;
    for (let i = 0; i < { broto: 6, fruto: 20, final: 36, juramento: 60 }[tipo]; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 14 + Math.random() * (tipo === 'broto' ? 30 : 75);
      faiscas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, fim: performance.now() + 350 + Math.random() * 700, cor: SOPROS[2 + Math.floor(Math.random() * 4)]! });
    }
  }
  const linhas = new Map<string, PixelDaLinha[]>();
  const pixelsDe = (a: string, b: string) => {
    const chave = `${a}>${b}`;
    if (!linhas.has(chave)) linhas.set(chave, linhaEntre(LUGARES.get(a)!, LUGARES.get(b)!, 2.2));
    return linhas.get(chave)!;
  };
  let ultimo = 0;

  /** As fatias que ainda não abriram ficam na sombra. */
  function fecharRegioes(): void {
    ctx.fillStyle = 'rgb(13 11 20 / 0.6)';
    for (const regiao of REGIOES_DA_TEIA) {
      if (REGIOES_ABERTAS.has(regiao)) continue;
      const [a, meia] = [anguloDaFatia(regiao), Math.PI / REGIOES_DA_TEIA.length];
      ctx.beginPath();
      ctx.moveTo(MEIO + Math.cos(a) * 60, MEIO + Math.sin(a) * 60);
      ctx.arc(MEIO, MEIO, RAIO - 28, a - meia, a + meia);
      ctx.fill();
    }
  }

  function pintar(agora: number): void {
    const { previsto } = naMesa;
    const { marcados } = rascunho;
    const aqui = camera.agora;
    const dt = Math.min(0.05, Math.max(0, agora - ultimo) / 1000);
    ultimo = agora;
    aquecer(dt);
    const z = aqui.zoom;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0d0b14';
    ctx.fillRect(0, 0, tela.width, tela.height);
    ctx.setTransform(z, 0, 0, z, Math.round(tela.width / 2 - aqui.x * z), Math.round(tela.height / 2 - aqui.y * z));
    ctx.imageSmoothingEnabled = z % 1 !== 0;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(z < 0.6 ? metade : figuras.mesa, 0, 0, LADO, LADO);
    fecharRegioes();
    const [meiaL, meiaA] = [tela.width / 2 / z + 60, tela.height / 2 / z + 60];
    const vejo = ([x, y]: XY) => Math.abs(x - aqui.x) < meiaL && Math.abs(y - aqui.y) < meiaA;

    const cabecas: XY[] = [];
    for (const [a, b] of LIGACOES_DA_TEIA) {
      const [ta, tb] = [tem(a), tem(b)];
      const marcado = (id: string) => marcados.has(id);
      const [ma, mb] = [ta || marcado(a), tb || marcado(b)];
      const naMarca = ma && mb && !(ta && tb);
      const noCaminho = !naMarca && (ma || previsto.has(a)) && (mb || previsto.has(b)) && (previsto.has(a) || previsto.has(b));
      if (!(ta && tb) && !noCaminho && !naMarca) continue;
      const [pa, pb] = [LUGARES.get(a)!, LUGARES.get(b)!];
      if (!vejo(pa) && !vejo(pb)) continue;
      const [da, db] = [acendeuEm.get(a) ?? 0, acendeuEm.get(b) ?? 0];
      const cheio = noCaminho || naMarca ? 1 : Math.min(1, (agora - Math.max(da, db) + 150) / 150);
      if (cheio <= 0) continue;
      const [de, ate] = da > db ? [pb, pa] : [pa, pb];
      const ponta: XY = [de[0] + (ate[0] - de[0]) * cheio, de[1] + (ate[1] - de[1]) * cheio];
      if (cheio < 1) cabecas.push(ponta);
      if (z < 0.9) {
        // De longe, uma linha cheia lê melhor do que os pixels dela. Por baixo, um traço escuro a separa da pedra clara
        for (const [cor, largura] of [['#0b0d13', 10], [noCaminho ? '#fff2ab' : naMarca ? '#ffd75e' : '#5fe0cc', noCaminho ? 4 : 5.5]] as const) {
          ctx.strokeStyle = cor;
          ctx.lineWidth = largura;
          ctx.beginPath();
          ctx.moveTo(...de);
          ctx.lineTo(...ponta);
          ctx.stroke();
        }
        continue;
      }
      if (noCaminho || naMarca) {
        ctx.fillStyle = naMarca ? '#ffd75e' : '#fff2ab';
        for (const { x, y, t, d } of pixelsDe(a, b)) if (Math.abs(d) < 1.6 && (naMarca || (t * 4 - (parado ? 0 : agora / 300) + 9e5) % 1 > 0.35)) ctx.fillRect(x, y, 1, 1);
        continue;
      }
      for (const { x, y, t, d } of pixelsDe(a, b)) {
        const u = da > db ? 1 - t : t;
        if (u > cheio) continue;
        const onda = parado ? 0 : Math.sin(u * 5 - agora / 420 + x * 0.02);
        ctx.fillStyle = SOPROS[Math.max(0, Math.min(5, Math.round(3 - Math.abs(d) * 0.7 + (onda > 0.72 ? 1.4 : 0))))]!;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    comecoEm(agora);
    const alcance = new Set<string>();
    if (rascunho.restam > 0) for (const [a, b] of LIGACOES_DA_TEIA) {
      const [da, db] = [tem(a) || marcados.has(a), tem(b) || marcados.has(b)];
      if (da !== db) alcance.add(da ? b : a);
    }
    for (const { p, lugar, sinal, aberto } of DESENHADOS) if (vejo(lugar)) pontoEm(p, lugar, sinal, aberto && (alcance.has(p.id) || previsto.has(p.id)), aberto, agora);
    correr(cabecas);
    enfeitar(agora, dt);
    letreiros();
  }

  /** Quanto cada ponto está levantado: o do mouse sobe inteiro, e os do caminho até ele, um pouco. */
  const calor = new Map<string, number>();
  function aquecer(dt: number): void {
    const { previsto, sobre } = naMesa;
    for (const id of [...previsto, ...(sobre ? [sobre] : [])]) if (!calor.has(id)) calor.set(id, 0);
    const k = parado ? 1 : 1 - Math.exp(-dt * 16);
    for (const [id, antes] of calor) {
      const agora = antes + ((id === sobre ? 1 : previsto.has(id) ? 0.4 : 0) - antes) * k;
      if (agora < 0.01) calor.delete(id);
      else calor.set(id, agora);
    }
  }
  /** A luz que corre pelo caminho enquanto ele acende. */
  function correr(cabecas: readonly XY[]): void {
    const raio = Math.max(1, 0.55 / camera.agora.zoom);
    for (const [x, y] of cabecas) {
      const c = CLAROES.fruto;
      ctx.drawImage(c, x - c.width * raio / 2, y - c.height * raio / 2, c.width * raio, c.height * raio);
      for (const [cor, r] of [['#7ef0d6', 5], ['#ffffff', 3]] as const) {
        ctx.fillStyle = cor;
        ctx.fillRect(Math.round(x - r * raio), Math.round(y - r * raio), r * 2 * raio, r * 2 * raio);
      }
      if (Math.random() < 0.6) faiscas.push({ x, y, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 50 - 10, fim: performance.now() + 250 + Math.random() * 400, cor: SOPROS[3 + Math.floor(Math.random() * 3)]! });
    }
  }

  function comecoEm(agora: number): void {
    const pulsa = parado ? 0 : Math.sin(agora / 700) * 1.5;
    ctx.drawImage(CLAROES.juramento, MEIO - 56, MEIO - 56);
    const r = 24;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      const d = Math.hypot(a, b);
      if (d > r) continue;
      ctx.fillStyle = d > r - 1.4 ? '#24120c' : d > r - 5 ? (a + b < 0 ? '#f6d88a' : '#96602a') : d > r - 6.2 ? '#24120c' : d > r - 11 + pulsa * 0.6 ? '#0b4a59' : '#157c88';
      ctx.fillRect(MEIO + a, MEIO + b, 1, 1);
    }
    ctx.fillStyle = '#7ef0d6';
    for (const [a, b, l, h] of [[-6, 0, 12, 8], [-4, -6, 8, 7], [-2, -12, 4, 7], [-4, 8, 8, 2]] as const) ctx.fillRect(MEIO + a, MEIO + b, l, h);
    ctx.fillStyle = '#ffffff';
    for (const [a, b, l, h] of [[-3, 1, 6, 6], [-1, -4, 3, 5]] as const) ctx.fillRect(MEIO + a, MEIO + b, l, h);
  }

  function pontoEm(p: PontoDaTeia, [x, y]: XY, sinal: number, alcanca: boolean, aberto: boolean, agora: number): void {
    const { achados, sobre } = naMesa;
    const quando = acendeuEm.get(p.id) ?? 0;
    const meu = tem(p.id) && agora >= quando;
    const estado: Estado = meu ? 'aceso' : alcanca ? 'perto' : 'apagado';
    if (meu) {
      const c = CLAROES[p.tipo];
      ctx.globalAlpha = parado ? 0.8 : 0.72 + Math.sin(agora / 600 + x) * 0.2;
      ctx.drawImage(c, x - c.width / 2, y - c.height / 2);
      ctx.globalAlpha = 1;
      if (p.tipo === 'juramento') {
        ctx.fillStyle = '#7ef0d6';
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 + (parado ? 0 : agora / 4200);
          for (let r = 28; r < (i % 2 ? 36 : 46); r += 2) ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 2);
        }
      }
    }
    const [c, l] = quadroDa(p.tipo, p.regiao, estado);
    const novo = (agora - quando) / 260;
    const pulo = meu && quando && novo < 1 && !parado ? Math.round(Math.sin(novo * Math.PI) * -5) : 0;
    const achado = achados.has(p.id);
    // A busca apaga o resto: o que foi achado salta aos olhos mesmo de longe
    if (!aberto) ctx.globalAlpha = achado ? 0.7 : 0.3;
    else if (achados.size && !achado) ctx.globalAlpha = 0.35;
    const quente = calor.get(p.id) ?? 0;
    const escala = 1 + quente * 0.34;
    const sobe = pulo - quente * 3;
    if (quente > 0.05 && !meu) {
      ctx.globalAlpha = quente * 0.8;
      const o = BRILHOS[p.tipo];
      ctx.drawImage(o, x - o.width / 2, y - o.height / 2);
      ctx.globalAlpha = 1;
    }
    const lado = LADO_DA_PECA * escala;
    ctx.drawImage(figuras.pecas, c * LADO_DA_PECA, l * LADO_DA_PECA, LADO_DA_PECA, LADO_DA_PECA, x - lado / 2, y - lado / 2 + sobe, lado, lado);
    const s = LADO_DO_SINAL * escala;
    if (sinal >= 0) ctx.drawImage(sinais[meu ? 2 : alcanca ? 1 : 0]!, sinal * LADO_DO_SINAL, 0, LADO_DO_SINAL, LADO_DO_SINAL, x - s / 2, y - s / 2 + sobe, s, s);
    ctx.globalAlpha = 1;
    const marca = rascunho.marcados.has(p.id);
    if (sobre !== p.id && !achado && !marca) return;
    const r = TOQUE[p.tipo] * (marca && sobre !== p.id ? 1 : escala) + (marca && sobre !== p.id ? 0 : 3) + (achado && !parado ? Math.round(Math.sin(agora / 180) * 2) : 0);
    ctx.strokeStyle = achado ? '#ffffff' : marca ? '#ffd75e' : '#fff2ab';
    ctx.lineWidth = Math.max(2, 2 / camera.agora.zoom);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  function enfeitar(agora: number, dt: number): void {
    for (let i = ondas.length - 1; i >= 0; i--) {
      const { x, y, comeco, grande } = ondas[i]!;
      const t = (agora - comeco) / (grande ? 900 : 420);
      if (t >= 1) {
        ondas.splice(i, 1);
        continue;
      }
      const r = (grande ? 120 : 28) * (1 - (1 - t) ** 3);
      ctx.fillStyle = SOPROS[t < 0.3 ? 4 : t < 0.6 ? 3 : 2]!;
      for (let j = 0, n = Math.ceil(r * 5); j < n; j++) {
        if (t > 0.45 && j % Math.ceil(t * 5)) continue;
        const a = (j / n) * Math.PI * 2;
        ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), grande ? 2 : 1, grande ? 2 : 1);
      }
    }
    for (let i = faiscas.length - 1; i >= 0; i--) {
      const f = faiscas[i]!;
      if (agora > f.fim) {
        faiscas.splice(i, 1);
        continue;
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= 1 - dt * 2.2;
      f.vy = f.vy * (1 - dt * 2.2) + 22 * dt;
      ctx.fillStyle = f.cor;
      ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
    }
  }

  function letreiros(): void {
    ctx.setTransform(camera.densidade(), 0, 0, camera.densidade(), 0, 0);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    const escrever = (texto: string, px: number, py: number, tamanho: number, cor: string) => {
      ctx.font = `bold ${tamanho}px ${FONTE}`;
      ctx.lineWidth = tamanho / 3.4;
      ctx.strokeStyle = '#0d0b14';
      ctx.strokeText(texto, px, py);
      ctx.fillStyle = cor;
      ctx.fillText(texto, px, py);
    };
    const z = camera.agora.zoom / camera.densidade();
    if (z < 0.85) {
      // De longe, o nome da região; de perto, o nome de cada Fruto
      for (const regiao of REGIOES_DA_TEIA) {
        const a = anguloDaFatia(regiao);
        const [x, y] = camera.naTela(MEIO + Math.cos(a) * 20 * PASSO, MEIO + Math.sin(a) * 20 * PASSO);
        const aberta = REGIOES_ABERTAS.has(regiao);
        escrever(TEIA[regiao].nome, x, y + 6, innerWidth < 700 ? 13 : 21, aberta ? CORES_DOS_NOMES[regiao] : '#a79fb3');
        if (!aberta) escrever('fechada por enquanto', x, y + 24, 13, '#a79fb3');
      }
      return;
    }
    for (const { p, lugar, aberto } of DESENHADOS) {
      if (p.tipo === 'broto') continue;
      const [x, y] = camera.naTela(...lugar);
      if (x < -80 || y < -20 || x > innerWidth + 80 || y > innerHeight + 30) continue;
      escrever(p.nome, x, y + (TOQUE[p.tipo] + 2) * z + 13, 13 + Math.min(4, z * 1.5), !aberto ? '#8d8698' : p.tipo === 'juramento' ? '#ffd75e' : tem(p.id) ? '#a8f8e6' : '#f6efdf');
    }
  }

  return { pintar, acender };
}
