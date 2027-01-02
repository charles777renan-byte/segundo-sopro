import {
  ABERTAS, ARMAS_COM_GALHO, caminhoAte, CAMINHOS, codigoDe, COMECOS, combina, devolver, LIGACOES, NOMES_DAS_REGIOES, NOMES_DOS_CAMINHOS,
  NOMES_DOS_TIPOS, pegar, PONTO, PONTOS, problemaDe, REGIOES, semEscolhas, textoDoPonto, type Escolhas, type Ponto, type Regiao, type Saldo,
} from '@segundo-sopro/arvore';
import type { TipoDeArma } from '@segundo-sopro/sim';
import { CENTROS, curvaDe, lugaresDe, lugarNoGalho, lugarNoTronco, linhaEntre, TAMANHOS, type Amostra, type PixelDaLinha, type XY } from './comum.ts';
import { LADO_DA_PECA, quadroDa, type Cor } from './quadros.ts';
import { LADO_DO_SINAL, NOMES_DOS_SINAIS, sinalDe } from './sinais.ts';

// A página das amostras: a mesma árvore, com as mesmas regras, em três visuais. Nada aqui é a tela final.

declare const IMAGENS: Record<string, string>;
const SALDO: Saldo = { tronco: 12, espada: 10, arco: 10, cajado: 10 };
const NOMES_DAS_ARMAS: Record<TipoDeArma, string> = { espada: 'Espada longa', arco: 'Arco', cajado: 'Cajado de Brasa' };
const AMOSTRAS: Record<Amostra, { nome: string; ideia: string }> = {
  grande: { nome: 'A Grande Árvore', ideia: 'Uma árvore do tamanho de uma montanha. A copa é o seu jeito de lutar; as raízes são a arma na mão.' },
  mesa: { nome: 'A Mesa de Pedra', ideia: 'A pedra e o bronze da barra de habilidades. O Sopro corre pelos sulcos e acende as joias.' },
  ilhas: { nome: 'As Ilhas do Sopro', ideia: 'O chão do próprio jogo, visto de cima. Cada lampião aceso abre o caminho até o próximo.' },
};
const SOPROS = ['#0b4a59', '#157c88', '#2bbcb4', '#7ef0d6', '#e4fff6', '#ffffff'];
const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
const um = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const tela = um<HTMLCanvasElement>('tela');
const ctx = tela.getContext('2d')!;

const figuras: Record<string, HTMLImageElement> = {};
await Promise.all(Object.entries(IMAGENS).map(async ([nome, url]) => {
  const img = new Image();
  img.src = url;
  await img.decode();
  figuras[nome] = img;
}));

function folha(largura: number, altura: number, pintar: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = largura;
  c.height = altura;
  pintar(c.getContext('2d')!);
  return c;
}
/** Os sinais em cada tinta: apagado, ao alcance e aceso. */
const sinais = ['#bdb3c8', '#fff8dc', '#06333c'].map((tinta) => folha(figuras['sinais']!.width, LADO_DO_SINAL, (c) => {
  c.drawImage(figuras['sinais']!, 0, 0);
  const dados = c.getImageData(0, 0, figuras['sinais']!.width, LADO_DO_SINAL);
  const cor = Number.parseInt(tinta.slice(1), 16);
  for (let i = 0; i < dados.data.length; i += 4) {
    if (!dados.data[i + 3]) continue;
    const meio = dados.data[i]! < 200;
    dados.data.set([cor >> 16, (cor >> 8) & 255, cor & 255, meio ? 130 : 255], i);
  }
  c.putImageData(dados, 0, 0);
}));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Clarões em pixels, com xadrez no lugar de transparência lisa. */
const clarao = (raio: number, cor: string) => folha(raio * 2, raio * 2, (c) => {
  c.fillStyle = cor;
  for (let y = 0; y < raio * 2; y++) for (let x = 0; x < raio * 2; x++) {
    const f = 1 - Math.hypot(x + 0.5 - raio, y + 0.5 - raio) / raio;
    if (f > 0 && f * f * 15 > BAYER[(y & 3) * 4 + (x & 3)]!) c.fillRect(x, y, 1, 1);
  }
});
const CLAROES = { broto: clarao(15, '#2bbcb4'), fruto: clarao(30, '#2bbcb4'), final: clarao(42, '#7ef0d6'), juramento: clarao(58, '#7ef0d6') };

// --- O que a pessoa escolheu ------------------------------------------------------------------------

let amostra: Amostra = 'grande';
let arma: TipoDeArma = 'espada';
let escolhas: Escolhas = semEscolhas();
const historico: Escolhas[] = [];
let sobre: string | undefined;
let busca = '';
/** Quando cada ponto acendeu, para a animação. */
const acendeuEm = new Map<string, number>();
const faiscas: { x: number; y: number; vx: number; vy: number; fim: number; cor: string }[] = [];
const ondas: { x: number; y: number; comeco: number; grande: boolean }[] = [];

const inicial = () => ['tronco.brasa.j2', 'espada.principal.f2'].reduce((e, id) => pegar(e, caminhoAte(e, id)), semEscolhas());
escolhas = inicial();

const visivel = ({ parte }: Ponto) => parte === 'tronco' || parte === arma;
const tem = (id: string) => Object.values(COMECOS).includes(id) || escolhas[PONTO.get(id)!.parte].includes(id);
const restam = (parte: Ponto['parte']) => SALDO[parte] - escolhas[parte].length;

/** Cada visual, com os lugares e as linhas já calculados. */
interface Mapa { lugares: Map<string, XY>; linhas: Map<string, PixelDaLinha[]> }
const mapas = {} as Record<Amostra, Mapa>;
function mapaDe(qual: Amostra): Mapa {
  return (mapas[qual] ??= (() => {
    const lugares = lugaresDe(qual);
    const meia = qual === 'grande' ? 3.2 : qual === 'mesa' ? 3 : 2.2;
    const linhas = new Map(LIGACOES.map(([a, b]) => [`${a}>${b}`, linhaEntre(lugares.get(a)!, lugares.get(b)!, meia, curvaDe(qual, a, b))]));
    return { lugares, linhas };
  })());
}
/** Quanto o desenho do ponto sobe em relação ao pé dele: nas ilhas ele fica em pé no chão. */
const SOBE = { broto: 16, fruto: 31, final: 45, juramento: 26 } as const;
const alturaDo = (tipo: Ponto['tipo']) => (amostra === 'ilhas' ? SOBE[tipo] : 0);
const RAIO_DO_TOQUE = { broto: 15, fruto: 20, final: 23, juramento: 28 } as const;

function acender(id: string): void {
  const caminho = caminhoAte(escolhas, id);
  const novas = pegar(escolhas, caminho);
  const problema = problemaDe(novas, SALDO);
  if (problema) return avisar(problema);
  historico.push(escolhas);
  escolhas = novas;
  const agora = performance.now();
  caminho.forEach((c, i) => acendeuEm.set(c, agora + (parado ? 0 : (i + 1) * 170)));
  caminho.forEach((c, i) => setTimeout(() => brotar(c), parado ? 0 : (i + 1) * 170));
  mostrar();
}
function apagar(id: string): void {
  const novas = devolver(escolhas, id);
  if (!novas) return avisar('Outros pontos dependem deste. Devolva primeiro os da ponta.');
  historico.push(escolhas);
  escolhas = novas;
  mostrar();
}
function brotar(id: string): void {
  const ponto = PONTO.get(id)!;
  if (!visivel(ponto)) return;
  const [x, y] = mapaDe(amostra).lugares.get(id)!;
  const cy = y - alturaDo(ponto.tipo);
  ondas.push({ x, y: cy, comeco: performance.now(), grande: ponto.tipo === 'juramento' || ponto.tipo === 'final' });
  if (parado) return;
  const quantas = { broto: 7, fruto: 18, final: 34, juramento: 60 }[ponto.tipo];
  for (let i = 0; i < quantas; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 14 + Math.random() * (ponto.tipo === 'broto' ? 30 : 70);
    faiscas.push({ x, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 18, fim: performance.now() + 350 + Math.random() * 700, cor: SOPROS[2 + Math.floor(Math.random() * 4)]! });
  }
}

let fimDoAviso = 0;
function avisar(texto: string): void {
  um('aviso').textContent = texto;
  um('aviso').hidden = false;
  clearTimeout(fimDoAviso);
  fimDoAviso = window.setTimeout(() => (um('aviso').hidden = true), 3200);
}

// --- A câmera ---------------------------------------------------------------------------------------

const camera = { x: 0, y: 0, zoom: 1 };
const alvo = { x: 0, y: 0, zoom: 1 };
const densidade = () => window.devicePixelRatio || 1;
function ajustar(): void {
  tela.width = Math.round(innerWidth * densidade());
  tela.height = Math.round(innerHeight * densidade());
  ctx.imageSmoothingEnabled = false;
}
/** Cheia na tela, sem sobrar borda. Em tela pequena, encolhe o bastante para mostrar tudo. */
const inteira = () => Math.min(tela.width / 1560, tela.height / TAMANHOS[amostra].altura);
const zoomMinimo = () => (inteira() < 0.97 ? inteira() : Math.max(1, Math.floor(inteira() + 0.03)));
const zoomMaximo = () => Math.floor(zoomMinimo()) + 3;
function enquadrar(onde: 'tudo' | 'tronco' | 'galho', pulo = false): void {
  const { tronco, galho } = CENTROS[amostra];
  const { largura, altura } = TAMANHOS[amostra];
  if (onde === 'tudo') Object.assign(alvo, { x: largura / 2, y: altura / 2, zoom: zoomMinimo() });
  else if (onde === 'tronco') Object.assign(alvo, { x: tronco[0], y: tronco[1] - (amostra === 'ilhas' ? 130 : 220), zoom: Math.max(zoomMinimo(), Math.min(2, zoomMaximo())) });
  else Object.assign(alvo, { x: galho[0] + (amostra === 'ilhas' ? 270 : 0), y: galho[1] + (amostra === 'grande' ? 110 : amostra === 'mesa' ? -330 : 0), zoom: Math.max(zoomMinimo(), Math.min(2, zoomMaximo())) });
  if (pulo) Object.assign(camera, alvo);
}
/** Em tela pequena abre perto do centro: com tudo à vista, não daria para tocar em nada. */
const comecar = () => enquadrar(innerWidth < 700 ? 'tronco' : 'tudo', true);
function aproximar(passo: number, px = tela.width / 2, py = tela.height / 2): void {
  const antes = alvo.zoom;
  alvo.zoom = Math.max(zoomMinimo(), Math.min(zoomMaximo(), passo > 0 ? Math.floor(alvo.zoom) + 1 : Math.ceil(alvo.zoom) - 1));
  // O que está debaixo do mouse continua lá
  alvo.x += (px - tela.width / 2) * (1 / antes - 1 / alvo.zoom);
  alvo.y += (py - tela.height / 2) * (1 / antes - 1 / alvo.zoom);
}
function prenderCamera(): void {
  const { largura, altura } = TAMANHOS[amostra];
  const [meiaL, meiaA] = [tela.width / 2 / alvo.zoom, tela.height / 2 / alvo.zoom];
  const barra = (90 * densidade()) / alvo.zoom;
  alvo.x = meiaL * 2 >= largura ? largura / 2 : Math.max(meiaL, Math.min(largura - meiaL, alvo.x));
  alvo.y = meiaA * 2 >= altura + barra ? altura / 2 : Math.max(meiaA, Math.min(altura + barra - meiaA, alvo.y));
}
const paraOMundo = (px: number, py: number): XY => [(px * densidade() - tela.width / 2) / camera.zoom + camera.x, (py * densidade() - tela.height / 2) / camera.zoom + camera.y];
const paraATela = (x: number, y: number): XY => [((x - camera.x) * camera.zoom + tela.width / 2) / densidade(), ((y - camera.y) * camera.zoom + tela.height / 2) / densidade()];

// --- O desenho --------------------------------------------------------------------------------------

let ultimo = performance.now();
const ambiente = Array.from({ length: 46 }, (_, i) => ({ x: Math.random(), y: Math.random(), v: 0.4 + Math.random(), i }));

function pintar(agora: number): void {
  const dt = Math.min(0.05, (agora - ultimo) / 1000);
  ultimo = agora;
  prenderCamera();
  const k = parado ? 1 : 1 - Math.exp(-dt * 13);
  for (const campo of ['x', 'y', 'zoom'] as const) {
    camera[campo] += (alvo[campo] - camera[campo]) * k;
    if (Math.abs(alvo[campo] - camera[campo]) < (campo === 'zoom' ? 0.004 : 0.05)) camera[campo] = alvo[campo];
  }
  const z = camera.zoom;
  const [ox, oy] = [Math.round(tela.width / 2 - camera.x * z), Math.round(tela.height / 2 - camera.y * z)];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = { grande: '#150d19', mesa: '#0d0b14', ilhas: '#98b1e2' }[amostra];
  ctx.fillRect(0, 0, tela.width, tela.height);
  ctx.setTransform(z, 0, 0, z, ox, oy);
  ctx.imageSmoothingEnabled = z < 1;
  ctx.drawImage(figuras[amostra]!, 0, 0);
  const { lugares, linhas } = mapaDe(amostra);
  const previsto = new Set(sobre && !tem(sobre) ? caminhoAte(escolhas, sobre) : []);

  // As linhas: escuras no fundo; o caminho até o mouse pontilhado; as suas cheias de Sopro
  for (const [a, b] of LIGACOES) {
    const ponto = PONTO.get(b)!;
    if (!visivel(ponto)) continue;
    const pixels = linhas.get(`${a}>${b}`)!;
    if (tem(a) && tem(b)) {
      // Cresce do ponto que já era seu para o novo
      const [ta, tb] = [acendeuEm.get(a) ?? 0, acendeuEm.get(b) ?? 0];
      const cheio = Math.min(1, (agora - Math.max(ta, tb) + 170) / 170);
      const doFim = ta > tb;
      for (const { x, y, t, d } of pixels) {
        const u = doFim ? 1 - t : t;
        if (u > cheio) continue;
        const onda = parado ? 0 : Math.sin((u * 7 - agora / 420) + x * 0.02);
        const tom = 3 - Math.abs(d) * 0.95 + (onda > 0.72 ? 1.4 : 0) + (cheio < 1 && u > cheio - 0.25 ? 2 : 0);
        ctx.fillStyle = SOPROS[Math.max(0, Math.min(5, Math.round(tom)))]!;
        ctx.fillRect(x, y, 1, 1);
      }
    } else if ((previsto.has(a) || tem(a)) && (previsto.has(b) || tem(b)) && (previsto.has(a) || previsto.has(b))) {
      ctx.fillStyle = '#fff2ab';
      for (const { x, y, t, d } of pixels) if (Math.abs(d) < 1.3 && (t * 9 - (parado ? 0 : agora / 260)) % 1 > -0.55) ctx.fillRect(x, y, 1, 1);
    }
  }
  for (const [onde, parte] of [[CENTROS[amostra].tronco, 'tronco'], [CENTROS[amostra].galho, 'arma']] as const) comecoEm(onde, parte, agora);

  const ordem = PONTOS.filter(visivel).map((p) => ({ p, lugar: lugares.get(p.id)! })).sort((a, b) => a.lugar[1] - b.lugar[1]);
  for (const { p, lugar } of ordem) pontoEm(p, lugar, previsto.has(p.id), agora);

  for (let i = ondas.length - 1; i >= 0; i--) {
    const { x, y, comeco, grande } = ondas[i]!;
    const t = (agora - comeco) / (grande ? 900 : 420);
    if (t >= 1) {
      ondas.splice(i, 1);
      continue;
    }
    const r = (grande ? 130 : 30) * (1 - (1 - t) ** 3);
    ctx.fillStyle = SOPROS[t < 0.3 ? 4 : t < 0.6 ? 3 : 2]!;
    const quantos = Math.ceil(r * 5);
    for (let j = 0; j < quantos; j++) {
      if (t > 0.45 && j % Math.ceil(t * 5)) continue;
      const a = (j / quantos) * Math.PI * 2;
      ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * (amostra === 'ilhas' ? 0.5 : 1)), grande && t < 0.5 ? 2 : 1, grande && t < 0.5 ? 2 : 1);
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
  if (!parado) soprarAmbiente(agora);
  letreiros();
  mostrarDica();
  requestAnimationFrame(pintar);
}

/** Folhas caindo na árvore, poeira na sala de pedra, fagulhas nas ilhas. */
function soprarAmbiente(agora: number): void {
  const { largura, altura } = TAMANHOS[amostra];
  const cores = { grande: ['#f3a944', '#f4e58a', '#85b452', '#d67a35'], mesa: ['#6a5a48', '#8a7454', '#4e4656'], ilhas: ['#ffffff', '#ffe39a', '#e9eefa'] }[amostra];
  for (const { x, y, v, i } of ambiente) {
    const s = (agora / 1000) * v;
    const [px, py] = amostra === 'grande'
      ? [(x * largura + s * 14 + Math.sin(s * 1.6 + i) * 12) % largura, 120 + ((y * 620 + s * 17) % 620)]
      : [(x * largura + s * 9) % largura, (y * altura - s * 5 + altura * 999) % altura];
    ctx.fillStyle = cores[i % cores.length]!;
    ctx.fillRect(Math.round(px), Math.round(py), amostra === 'grande' ? 2 : 1, amostra === 'grande' && Math.sin(s * 3 + i) > 0 ? 2 : 1);
  }
}

function comecoEm([x, y]: XY, parte: 'tronco' | 'arma', agora: number): void {
  const pulsa = parado ? 0 : Math.sin(agora / 700) * 1.5;
  ctx.drawImage(CLAROES.final, x - 42, y - 42);
  const r = 17;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
    const d = Math.hypot(a, b);
    if (d > r) continue;
    ctx.fillStyle = d > r - 1.4 ? '#24120c' : d > r - 4 ? (a + b < 0 ? '#f6d88a' : '#96602a') : d > r - 5.2 ? '#24120c' : d > r - 8 + pulsa * 0.6 ? '#0b4a59' : '#157c88';
    ctx.fillRect(x + a, y + b, 1, 1);
  }
  if (parte === 'arma') ctx.drawImage(figuras['armas']!, ARMAS_COM_GALHO.indexOf(arma) * 30 + 3, 3, 24, 24, x - 12, y - 12, 24, 24);
  else {
    // A chama do Sopro
    ctx.fillStyle = '#7ef0d6';
    for (const [a, b, l, h] of [[-4, 0, 8, 6], [-3, -4, 6, 5], [-1, -8, 3, 5], [-3, 5, 6, 2]] as const) ctx.fillRect(x + a, y + b, l, h);
    ctx.fillStyle = '#ffffff';
    for (const [a, b, l, h] of [[-2, 1, 4, 4], [-1, -3, 2, 4]] as const) ctx.fillRect(x + a, y + b, l, h);
  }
}

function pontoEm(p: Ponto, [x, y]: XY, previsto: boolean, agora: number): void {
  const meu = tem(p.id) && agora >= (acendeuEm.get(p.id) ?? 0);
  const perto = !meu && (previsto || (restam(p.parte) > 0 && caminhoAte(escolhas, p.id).length === 1));
  const estado = meu ? 'aceso' : perto ? 'perto' : 'apagado';
  const cor: Cor = p.parte === 'tronco' ? (p.ramo as Cor) : 'arma';
  const cy = y - alturaDo(p.tipo);
  if (meu) {
    const c = CLAROES[p.tipo];
    ctx.globalAlpha = parado ? 0.8 : 0.72 + Math.sin(agora / 600 + x) * 0.2;
    ctx.drawImage(c, x - c.width / 2, cy - c.height / 2);
    ctx.globalAlpha = 1;
    // Um Juramento aceso se vê de longe: raios que giram
    if (p.tipo === 'juramento') {
      ctx.fillStyle = '#7ef0d6';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + (parado ? 0 : agora / 4200);
        for (let r = 29; r < (i % 2 ? 40 : 54); r += 2) ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 2, 2);
      }
    }
  }
  const q = quadroDa(p.tipo, cor, estado);
  const novo = (agora - (acendeuEm.get(p.id) ?? -9999)) / 260;
  const pulo = meu && novo < 1 && !parado ? Math.round(Math.sin(novo * Math.PI) * -6) : 0;
  const meia = LADO_DA_PECA / 2;
  const dy = amostra === 'ilhas' ? LADO_DA_PECA - 14 : meia;
  ctx.drawImage(figuras[`pecas-${amostra}`]!, (q % 12) * LADO_DA_PECA, Math.floor(q / 12) * LADO_DA_PECA, LADO_DA_PECA, LADO_DA_PECA, x - meia, y - dy + pulo, LADO_DA_PECA, LADO_DA_PECA);
  const nome = sinalDe(p);
  if (nome) ctx.drawImage(sinais[meu ? 2 : perto ? 1 : 0]!, NOMES_DOS_SINAIS.indexOf(nome) * LADO_DO_SINAL, 0, LADO_DO_SINAL, LADO_DO_SINAL, x - 6, cy - 6 + pulo, LADO_DO_SINAL, LADO_DO_SINAL);
  const achado = busca && combina(p, busca);
  if (sobre === p.id || achado) {
    const r = RAIO_DO_TOQUE[p.tipo] + 4 + (achado && !parado ? Math.round(Math.sin(agora / 180) * 2) : 0);
    ctx.fillStyle = achado ? '#ffffff' : '#fff2ab';
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      ctx.fillRect(x + sx * r - (sx > 0 ? 5 : 0), cy + sy * r, 6, 2);
      ctx.fillRect(x + sx * r, cy + sy * r - (sy > 0 ? 4 : 0), 2, 6);
    }
  }
}

function letreiros(): void {
  ctx.setTransform(densidade(), 0, 0, densidade(), 0, 0);
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  // De longe, em tela pequena, as letras se atropelariam
  if (camera.zoom / densidade() < 0.4) return;
  const escrever = (texto: string, x: number, y: number, tamanho: number, cor: string) => {
    const [px, py] = paraATela(x, y);
    ctx.font = `bold ${tamanho}px 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#120e16';
    ctx.strokeText(texto, px, py);
    ctx.fillStyle = cor;
    ctx.fillText(texto, px, py);
  };
  for (const regiao of REGIOES) {
    const aberta = (ABERTAS as readonly Regiao[]).includes(regiao);
    const [x, y] = lugarNoTronco(amostra, regiao, amostra === 'mesa' ? 4.1 : aberta ? (amostra === 'ilhas' ? 5.3 : 4.25) : 6, 0);
    escrever(NOMES_DAS_REGIOES[regiao], x, y, aberta ? 21 : 17, aberta ? '#ffd75e' : '#c9c1d4');
    if (!aberta) escrever('Ainda fechada', x, y + 17 / camera.zoom * densidade(), 13, '#a79fb3');
  }
  CAMINHOS.forEach((caminho, i) => {
    const [x, y] = lugarNoGalho(amostra, i, 7, 0);
    escrever(NOMES_DOS_CAMINHOS[caminho], x + (amostra === 'ilhas' ? 34 : 0), y + (amostra === 'mesa' ? -30 : amostra === 'grande' ? 36 : 16), 15, '#dce8ff');
  });
}

// --- A dica e os painéis ----------------------------------------------------------------------------

let dicaDe: string | undefined;
function mostrarDica(): void {
  const dica = um('dica');
  const ponto = sobre ? PONTO.get(sobre) : undefined;
  dica.hidden = !ponto;
  if (!ponto) {
    dicaDe = undefined;
    return;
  }
  const chave = `${ponto.id}|${codigoDe(escolhas)}`;
  if (chave !== dicaDe) {
    dicaDe = chave;
    const caminho = caminhoAte(escolhas, ponto.id);
    const problema = caminho.length ? problemaDe(pegar(escolhas, caminho), SALDO) : undefined;
    um('dica-nome').textContent = ponto.nome;
    um('dica-tipo').textContent = `${NOMES_DOS_TIPOS[ponto.tipo]} · ${ponto.parte === 'tronco' ? NOMES_DAS_REGIOES[ponto.ramo as Regiao] : `${NOMES_DAS_ARMAS[ponto.parte]}, ${NOMES_DOS_CAMINHOS[ponto.ramo as 'basico'].toLowerCase()}`}`;
    um('dica-texto').textContent = textoDoPonto(ponto);
    const custo = um('dica-custo');
    custo.textContent = tem(ponto.id) ? 'É seu. Botão direito devolve.' : problema ?? (caminho.length === 1 ? 'Clique para acender. Custa 1 ponto.' : `Clique para acender o caminho. Custa ${caminho.length} pontos.`);
    custo.className = tem(ponto.id) ? 'seu' : problema ? 'nao' : '';
  }
  const [lx, ly] = mapaDe(amostra).lugares.get(ponto.id)!;
  const [px, py] = paraATela(lx, ly - alturaDo(ponto.tipo));
  const afasta = ((RAIO_DO_TOQUE[ponto.tipo] + 10) * camera.zoom) / densidade();
  const { offsetWidth: l, offsetHeight: h } = dica;
  const x = px + afasta + l > innerWidth - 8 ? px - afasta - l : px + afasta;
  dica.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - l - 8, x)))}px, ${Math.round(Math.max(70, Math.min(innerHeight - h - 90, py - h / 2)))}px)`;
}

function mostrar(): void {
  document.body.dataset['amostra'] = amostra;
  um('ideia').textContent = AMOSTRAS[amostra].ideia;
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-amostra-de]')) b.setAttribute('aria-pressed', String(b.dataset['amostraDe'] === amostra));
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-arma]')) b.setAttribute('aria-pressed', String(b.dataset['arma'] === arma));
  um('resta-tronco').textContent = String(restam('tronco'));
  um('resta-galho').textContent = String(restam(arma));
  um('nome-da-arma').textContent = NOMES_DAS_ARMAS[arma];
  um<HTMLButtonElement>('desfazer').disabled = historico.length === 0;
  const meus = [...escolhas.tronco, ...escolhas[arma]].map((id) => PONTO.get(id)!).filter(({ tipo }) => tipo !== 'broto');
  const peso = { juramento: 0, final: 1, fruto: 2, broto: 3 };
  meus.sort((a, b) => peso[a.tipo] - peso[b.tipo]);
  um('lista').replaceChildren(...meus.map((p) => {
    const li = document.createElement('li');
    li.className = p.tipo;
    const nome = document.createElement('b');
    nome.textContent = p.nome;
    li.append(nome, ` ${textoDoPonto(p)}`);
    return li;
  }));
  if (!meus.length) um('lista').innerHTML = '<li>Nada ainda. Clique em um ponto da árvore.</li>';
}

function trocarAmostra(nova: Amostra): void {
  amostra = nova;
  sobre = undefined;
  faiscas.length = ondas.length = 0;
  comecar();
  mostrar();
}
function trocarArma(nova: TipoDeArma): void {
  arma = nova;
  sobre = undefined;
  const agora = performance.now();
  // O galho da arma nova acende do começo para as pontas
  escolhas[nova].forEach((id, i) => acendeuEm.set(id, agora + (parado ? 0 : (i + 1) * 70)));
  mostrar();
}

// --- Mouse, toque e teclado -------------------------------------------------------------------------

function pontoPerto(px: number, py: number): string | undefined {
  const [x, y] = paraOMundo(px, py);
  let [melhor, menor] = [undefined as string | undefined, Infinity];
  for (const p of PONTOS) {
    if (!visivel(p)) continue;
    const [a, b] = mapaDe(amostra).lugares.get(p.id)!;
    const d = Math.hypot(a - x, b - alturaDo(p.tipo) * 0.7 - y) / Math.max(RAIO_DO_TOQUE[p.tipo], (14 * densidade()) / camera.zoom);
    if (d < 1 && d < menor) [melhor, menor] = [p.id, d];
  }
  return melhor;
}
const dedos = new Map<number, { x: number; y: number }>();
let arrastou = 0;
tela.addEventListener('pointerdown', (e) => {
  tela.setPointerCapture(e.pointerId);
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  arrastou = 0;
});
tela.addEventListener('pointermove', (e) => {
  const antes = dedos.get(e.pointerId);
  if (!antes) {
    sobre = pontoPerto(e.clientX, e.clientY);
    tela.style.cursor = sobre ? 'pointer' : 'grab';
    return;
  }
  const [dx, dy] = [e.clientX - antes.x, e.clientY - antes.y];
  arrastou += Math.hypot(dx, dy);
  if (arrastou < 5) return;
  if (dedos.size === 1) {
    tela.style.cursor = 'grabbing';
    alvo.x = camera.x -= (dx * densidade()) / camera.zoom;
    alvo.y = camera.y -= (dy * densidade()) / camera.zoom;
  }
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
tela.addEventListener('pointerup', (e) => {
  dedos.delete(e.pointerId);
  if (arrastou >= 5) return;
  const id = pontoPerto(e.clientX, e.clientY);
  const jaEra = sobre === id;
  sobre = id;
  // No toque, o primeiro dedo só mostra o que o ponto faz
  if (!id || (e.pointerType === 'touch' && !jaEra)) return;
  if (e.button === 2) {
    if (tem(id)) apagar(id);
  } else if (!tem(id)) acender(id);
  else if (e.pointerType === 'touch') apagar(id);
});
tela.addEventListener('contextmenu', (e) => e.preventDefault());
tela.addEventListener('pointerleave', () => (sobre = undefined));
tela.addEventListener('wheel', (e) => {
  e.preventDefault();
  aproximar(e.deltaY < 0 ? 1 : -1, e.clientX * densidade(), e.clientY * densidade());
}, { passive: false });

addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
  const rumos: Record<string, XY> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  const rumo = rumos[e.key];
  if (rumo) {
    e.preventDefault();
    const { lugares } = mapaDe(amostra);
    const [x, y] = lugares.get(sobre ?? COMECOS.tronco)!;
    let [melhor, menor] = [sobre, Infinity];
    for (const p of PONTOS) {
      if (!visivel(p) || p.id === sobre) continue;
      const [a, b] = lugares.get(p.id)!;
      const [dx, dy] = [a - x, b - y];
      const frente = dx * rumo[0] + dy * rumo[1];
      const lado = Math.abs(dx * rumo[1]) + Math.abs(dy * rumo[0]);
      if (frente <= 2 || frente < lado * 0.5) continue;
      if (frente + lado * 1.8 < menor) [melhor, menor] = [p.id, frente + lado * 1.8];
    }
    sobre = melhor;
    if (sobre) [alvo.x, alvo.y] = lugares.get(sobre)!;
  } else if ((e.key === 'Enter' || e.key === ' ') && sobre && e.target === document.body) {
    e.preventDefault();
    if (!tem(sobre)) acender(sobre);
  } else if ((e.key === 'Backspace' || e.key === 'Delete') && sobre && tem(sobre)) apagar(sobre);
  else if (e.key === '+' || e.key === '=') aproximar(1);
  else if (e.key === '-') aproximar(-1);
  else if (['1', '2', '3'].includes(e.key)) trocarArma(ARMAS_COM_GALHO[Number(e.key) - 1]!);
});

for (const b of document.querySelectorAll<HTMLButtonElement>('[data-amostra-de]')) b.onclick = () => trocarAmostra(b.dataset['amostraDe'] as Amostra);
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-arma]')) b.onclick = () => trocarArma(b.dataset['arma'] as TipoDeArma);
um('desfazer').onclick = () => {
  const antes = historico.pop();
  if (antes) escolhas = antes;
  mostrar();
};
um('limpar').onclick = () => {
  historico.push(escolhas);
  escolhas = semEscolhas();
  mostrar();
};
um('tudo').onclick = () => enquadrar('tudo');
um('ver-tronco').onclick = () => enquadrar('tronco');
um('ver-galho').onclick = () => enquadrar('galho');
um<HTMLInputElement>('busca').oninput = (e) => (busca = (e.target as HTMLInputElement).value);
um('comparar').onclick = () => {
  const jogo = um('jogo');
  jogo.hidden = !jogo.hidden;
  um('comparar').setAttribute('aria-pressed', String(!jogo.hidden));
};
um<HTMLImageElement>('foto').src = figuras['jogo']!.src;
um('jogo').onclick = () => um('comparar').click();
um('abrir-build').onclick = () => {
  const aberta = document.body.classList.toggle('com-build');
  um('abrir-build').setAttribute('aria-expanded', String(aberta));
};

addEventListener('resize', () => {
  ajustar();
  comecar();
});
ajustar();
const pedida = location.hash.slice(1);
trocarAmostra(pedida in AMOSTRAS ? (pedida as Amostra) : 'grande');
um('carregando').remove();
requestAnimationFrame(pintar);
