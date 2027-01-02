import {
  anguloDaFatia, armaDaRegiao, buscarNaTeia, caminhoNaTeia, COMECO_DA_TEIA, LIGACOES_DA_TEIA, NOMES_DOS_TIPOS, PONTO_DA_TEIA, PONTOS_DA_TEIA, REGIOES_DA_TEIA, resumoDaTeia, semOPonto,
  TEIA, textoDaTeia, type PontoDaTeia, type RegiaoDaTeia,
} from '@segundo-sopro/arvore';
import { linhaEntre, type PixelDaLinha } from '../arvore/comum.ts';
import { LADO_DO_SINAL, NOMES_DOS_SINAIS } from '../arvore/sinais.ts';
import { LADO, LADO_DA_PECA, LUGARES, MEIO, PASSO, quadroDa, RAIO, TEMAS, type Estado, type Tema, type XY } from './medidas.ts';
import { sinalDoPonto } from './sinais.ts';

// A amostra da teia inteira na Mesa de Pedra. Serve para ver e mexer; ainda não fala com o servidor.

declare const IMAGENS: Record<string, string>;
const PARA_GASTAR = 100;
const MAXIMO_DE_JURAMENTOS = 3;
const SOPROS = ['#0b4a59', '#157c88', '#2bbcb4', '#7ef0d6', '#e4fff6', '#ffffff'];
const FONTE = "'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif";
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
  const c = Object.assign(document.createElement('canvas'), { width: largura, height: altura });
  pintar(c.getContext('2d')!);
  return c;
}
/** Metades da mesa: de longe, encolher de uma vez só deixaria a pedra cheia de chuvisco. */
const metades = Object.fromEntries(TEMAS.map((t) => [t, folha(LADO / 2, LADO / 2, (c) => c.drawImage(figuras[`mesa-${t}`]!, 0, 0, LADO / 2, LADO / 2))])) as Record<Tema, HTMLCanvasElement>;
let tema: Tema = 'noite';
const CORES_DOS_NOMES: Record<RegiaoDaTeia, string> = {
  brasa: '#ffcf70', cajado: '#ffb4e0', mare: '#a8caff', alvor: '#fff0b8', veu: '#cdbcff', arco: '#c8f088', vendaval: '#e6edf8', raiz: '#9ce09c', espada: '#ffb0be',
};
const sinais = ['#f4ecd8', '#ffffff', '#06333c'].map((tinta) => folha(figuras['sinais']!.width, LADO_DO_SINAL, (c) => {
  c.drawImage(figuras['sinais']!, 0, 0);
  const dados = c.getImageData(0, 0, figuras['sinais']!.width, LADO_DO_SINAL);
  const cor = Number.parseInt(tinta.slice(1), 16);
  for (let i = 0; i < dados.data.length; i += 4) if (dados.data[i + 3]) dados.data.set([cor >> 16, (cor >> 8) & 255, cor & 255, dados.data[i]! < 200 ? 120 : 255], i);
  c.putImageData(dados, 0, 0);
}));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const clarao = (raio: number, cor: string) => folha(raio * 2, raio * 2, (c) => {
  c.fillStyle = cor;
  for (let y = 0; y < raio * 2; y++) for (let x = 0; x < raio * 2; x++) {
    const f = 1 - Math.hypot(x + 0.5 - raio, y + 0.5 - raio) / raio;
    if (f > 0 && f * f * 15 > BAYER[(y & 3) * 4 + (x & 3)]!) c.fillRect(x, y, 1, 1);
  }
});
const CLAROES = { broto: clarao(15, '#2bbcb4'), fruto: clarao(32, '#2bbcb4'), final: clarao(44, '#7ef0d6'), juramento: clarao(56, '#7ef0d6') };
/** O brilho de quem está embaixo do mouse, ainda apagado. */
const BRILHOS = { broto: clarao(20, '#fff2ab'), fruto: clarao(34, '#fff2ab'), final: clarao(44, '#fff2ab'), juramento: clarao(56, '#fff2ab') };
const TOQUE = { broto: 13, fruto: 19, final: 22, juramento: 25 };

// --- O que a pessoa escolheu ------------------------------------------------------------------------

let meus = new Set<string>();
const historico: Set<string>[] = [];
let sobre: string | undefined;
let previsto = new Set<string>();
let achados = new Set<string>();
const acendeuEm = new Map<string, number>();
const faiscas: { x: number; y: number; vx: number; vy: number; fim: number; cor: string }[] = [];
const ondas: { x: number; y: number; comeco: number; grande: boolean }[] = [];
const tem = (id: string) => id === COMECO_DA_TEIA || meus.has(id);
/** Com "marcar e confirmar", o que já foi clicado e ainda não foi pago. */
let marcando = false;
let marcados = new Set<string>();
const comMarcados = () => new Set([...meus, ...marcados]);
const restam = () => PARA_GASTAR - meus.size - marcados.size;
const juramentosEm = (ids: Iterable<string>) => [...ids].filter((id) => PONTO_DA_TEIA.get(id)!.tipo === 'juramento').length;
for (const id of ['brasa.r7.f', 'espada.r9.f', 'espada.j0.j']) for (const p of caminhoNaTeia(meus, id)) meus.add(p);

function problemaDe(caminho: readonly string[]): string | undefined {
  if (caminho.length > restam()) return `Este caminho pede ${caminho.length} pontos, e você tem ${restam()}.`;
  if (juramentosEm(caminho) + juramentosEm(comMarcados()) > MAXIMO_DE_JURAMENTOS) return `Dá para ter até ${MAXIMO_DE_JURAMENTOS} Juramentos.`;
  return undefined;
}
function mudar(novos: Set<string>): void {
  historico.push(meus);
  meus = novos;
  mostrar();
}
function acender(id: string): void {
  const caminho = caminhoNaTeia(comMarcados(), id);
  const problema = problemaDe(caminho);
  if (problema) return avisar(problema);
  if (!marcando) return pagar(caminho);
  marcados = new Set([...marcados, ...caminho]);
  mostrar();
}
function desmarcar(id: string): void {
  const ficam = semOPonto(comMarcados(), id);
  marcados = new Set([...marcados].filter((m) => ficam.has(m)));
  mostrar();
}
function pagar(caminho: readonly string[]): void {
  const agora = performance.now();
  // Um caminho comprido não demora mais do que um curto
  const passo = parado ? 0 : Math.min(150, 1400 / caminho.length);
  caminho.forEach((c, i) => {
    acendeuEm.set(c, agora + (i + 1) * passo);
    setTimeout(() => brotar(c), (i + 1) * passo);
  });
  mudar(new Set([...meus, ...caminho]));
}
function apagar(id: string): void {
  const ficam = semOPonto(meus, id);
  const levou = meus.size - ficam.size;
  marcados = new Set();
  mudar(ficam);
  if (levou > 1) avisar(`${levou} pontos voltaram: os que só se ligavam por este foram juntos.`);
}
function brotar(id: string): void {
  if (!meus.has(id)) return;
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
let fimDoAviso = 0;
function avisar(texto: string): void {
  um('aviso').textContent = texto;
  um('aviso').hidden = false;
  clearTimeout(fimDoAviso);
  fimDoAviso = window.setTimeout(() => (um('aviso').hidden = true), 3600);
}

// --- A câmera ---------------------------------------------------------------------------------------

const camera = { x: MEIO, y: MEIO, zoom: 1 };
const alvo = { ...camera };
const densidade = () => window.devicePixelRatio || 1;
function ajustar(): void {
  tela.width = Math.round(innerWidth * densidade());
  tela.height = Math.round(innerHeight * densidade());
}
/** A barra de baixo cobre um pedaço da tela: a mesa inteira cabe acima dela. */
const BARRA = 84;
const inteira = () => Math.min(tela.width, tela.height - BARRA * densidade()) / ((RAIO + 46) * 2);
const meioDaMesa = (): XY => [MEIO, MEIO + (BARRA * densidade()) / 2 / inteira()];
/** Os tamanhos em que se para: de tudo à vista até os pixels bem grandes. */
const paradas = (): number[] => [inteira(), ...[0.5, 0.75, 1, 1.5, 2, 3, 4, 6].map((n) => n * Math.max(1, Math.round(densidade()))).filter((z) => z > inteira() * 1.2 && z <= 3 * densidade() + 0.01)];
function irA([x, y]: XY, zoom: number, pulo = false): void {
  Object.assign(alvo, { x, y, zoom });
  ancora = undefined;
  embalo.x = embalo.y = 0;
  if (pulo) Object.assign(camera, alvo);
}
const dePerto = () => paradas().find((z) => z >= densidade() * 0.99) ?? paradas().at(-1)!;
function irARegiao(regiao: RegiaoDaTeia): void {
  const a = anguloDaFatia(regiao);
  const r = 25 * PASSO;
  irA([MEIO + Math.cos(a) * r, MEIO + Math.sin(a) * r], paradas().find((z) => z >= densidade() * 0.7) ?? dePerto());
}
/** O ponto da mesa que fica preso embaixo do mouse enquanto o zoom anda. */
let ancora: { px: number; py: number; x: number; y: number } | undefined;
/** O embalo do arrasto, em pixels de tela por segundo. */
const embalo = { x: 0, y: 0 };
function zoomPara(zoom: number, px: number, py: number): void {
  alvo.zoom = Math.max(inteira(), Math.min(paradas().at(-1)!, zoom));
  ancora = alvo.zoom <= inteira() * 1.001 ? undefined : { px, py, x: (px - tela.width / 2) / camera.zoom + camera.x, y: (py - tela.height / 2) / camera.zoom + camera.y };
  if (!ancora) [alvo.x, alvo.y] = meioDaMesa();
}
const aproximar = (rumo: number, px = tela.width / 2, py = tela.height / 2) => zoomPara(alvo.zoom * 1.3 ** rumo, px, py);
/** Um passo da câmera: o embalo perde força, e o zoom gruda no mouse. */
function andarCamera(dt: number): void {
  const k = parado ? 1 : 1 - Math.exp(-dt * 11);
  const rumo = [Number(teclas.has('d')) - Number(teclas.has('a')), Number(teclas.has('s')) - Number(teclas.has('w'))] as const;
  const forte = 1 - Math.exp(-dt * 9);
  if (rumo[0] || rumo[1]) {
    embalo.x += (-rumo[0] * 1100 * densidade() - embalo.x) * forte;
    embalo.y += (-rumo[1] * 1100 * densidade() - embalo.y) * forte;
  }
  if (!dedos.size && Math.hypot(embalo.x, embalo.y) > 4) {
    for (const onde of [camera, alvo, ...(ancora ? [ancora] : [])]) {
      onde.x -= (embalo.x * dt) / camera.zoom;
      onde.y -= (embalo.y * dt) / camera.zoom;
    }
    const resta = Math.exp(-dt * 4.2);
    embalo.x *= resta;
    embalo.y *= resta;
  }
  camera.zoom *= (alvo.zoom / camera.zoom) ** k;
  if (Math.abs(alvo.zoom / camera.zoom - 1) < 0.002) camera.zoom = alvo.zoom;
  if (ancora) {
    alvo.x = camera.x = ancora.x - (ancora.px - tela.width / 2) / camera.zoom;
    alvo.y = camera.y = ancora.y - (ancora.py - tela.height / 2) / camera.zoom;
    if (camera.zoom === alvo.zoom) ancora = undefined;
  }
  for (const eixo of ['x', 'y'] as const) {
    alvo[eixo] = Math.max(MEIO - RAIO, Math.min(MEIO + RAIO, alvo[eixo]));
    camera[eixo] += (alvo[eixo] - camera[eixo]) * k;
    if (Math.abs(alvo[eixo] - camera[eixo]) < 0.05) camera[eixo] = alvo[eixo];
  }
}
const doMundo = (px: number, py: number): XY => [(px * densidade() - tela.width / 2) / camera.zoom + camera.x, (py * densidade() - tela.height / 2) / camera.zoom + camera.y];
const naTela = (x: number, y: number): XY => [((x - camera.x) * camera.zoom + tela.width / 2) / densidade(), ((y - camera.y) * camera.zoom + tela.height / 2) / densidade()];

// --- O desenho --------------------------------------------------------------------------------------

const linhas = new Map<string, PixelDaLinha[]>();
const pixelsDe = (a: string, b: string) => {
  const chave = `${a}>${b}`;
  if (!linhas.has(chave)) linhas.set(chave, linhaEntre(LUGARES.get(a)!, LUGARES.get(b)!, 2.2));
  return linhas.get(chave)!;
};
const desenhados = PONTOS_DA_TEIA.map((p) => ({ p, lugar: LUGARES.get(p.id)!, sinal: NOMES_DOS_SINAIS.indexOf(sinalDoPonto(p)!) })).sort((a, b) => TOQUE[a.p.tipo] - TOQUE[b.p.tipo]);
let ultimo = performance.now();

function pintar(agora: number): void {
  const dt = Math.min(0.05, (agora - ultimo) / 1000);
  ultimo = agora;
  andarCamera(dt);
  aquecer(dt);
  const z = camera.zoom;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(0, 0, tela.width, tela.height);
  ctx.setTransform(z, 0, 0, z, Math.round(tela.width / 2 - camera.x * z), Math.round(tela.height / 2 - camera.y * z));
  ctx.imageSmoothingEnabled = z % 1 !== 0;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(z < 0.6 ? metades[tema] : figuras[`mesa-${tema}`]!, 0, 0, LADO, LADO);
  const [meiaL, meiaA] = [tela.width / 2 / z + 60, tela.height / 2 / z + 60];
  const vejo = ([x, y]: XY) => Math.abs(x - camera.x) < meiaL && Math.abs(y - camera.y) < meiaA;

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
  if (restam() > 0) for (const [a, b] of LIGACOES_DA_TEIA) {
    const [da, db] = [tem(a) || marcados.has(a), tem(b) || marcados.has(b)];
    if (da !== db) alcance.add(da ? b : a);
  }
  for (const { p, lugar, sinal } of desenhados) if (vejo(lugar)) pontoEm(p, lugar, sinal, alcance.has(p.id) || previsto.has(p.id), agora);
  correr(cabecas);
  enfeitar(agora, dt);
  letreiros();
  mostrarDica();
  requestAnimationFrame(pintar);
}

/** Quanto cada ponto está levantado: o do mouse sobe inteiro, e os do caminho até ele, um pouco. */
const calor = new Map<string, number>();
function aquecer(dt: number): void {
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
  const raio = Math.max(1, 0.55 / camera.zoom);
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

function pontoEm(p: PontoDaTeia, [x, y]: XY, sinal: number, alcanca: boolean, agora: number): void {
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
  if (achados.size && !achado) ctx.globalAlpha = 0.35;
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
  ctx.drawImage(figuras[`pecas-${tema}`]!, c * LADO_DA_PECA, l * LADO_DA_PECA, LADO_DA_PECA, LADO_DA_PECA, x - lado / 2, y - lado / 2 + sobe, lado, lado);
  const s = LADO_DO_SINAL * escala;
  if (sinal >= 0) ctx.drawImage(sinais[meu ? 2 : alcanca ? 1 : 0]!, sinal * LADO_DO_SINAL, 0, LADO_DO_SINAL, LADO_DO_SINAL, x - s / 2, y - s / 2 + sobe, s, s);
  ctx.globalAlpha = 1;
  const marca = marcados.has(p.id);
  if (sobre !== p.id && !achado && !marca) return;
  const r = TOQUE[p.tipo] * (marca && sobre !== p.id ? 1 : escala) + (marca && sobre !== p.id ? 0 : 3) + (achado && !parado ? Math.round(Math.sin(agora / 180) * 2) : 0);
  ctx.strokeStyle = achado ? '#ffffff' : marca ? '#ffd75e' : '#fff2ab';
  ctx.lineWidth = Math.max(2, 2 / camera.zoom);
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
  ctx.setTransform(densidade(), 0, 0, densidade(), 0, 0);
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
  const z = camera.zoom / densidade();
  if (z < 0.85) {
    // De longe, o nome da região; de perto, o nome de cada Fruto
    for (const regiao of REGIOES_DA_TEIA) {
      const a = anguloDaFatia(regiao);
      const [x, y] = naTela(MEIO + Math.cos(a) * 20 * PASSO, MEIO + Math.sin(a) * 20 * PASSO);
      escrever(TEIA[regiao].nome, x, y + 6, innerWidth < 700 ? 13 : 21, CORES_DOS_NOMES[regiao]);
    }
    return;
  }
  for (const { p, lugar } of desenhados) {
    if (p.tipo === 'broto') continue;
    const [x, y] = naTela(...lugar);
    if (x < -80 || y < -20 || x > innerWidth + 80 || y > innerHeight + 30) continue;
    escrever(p.nome, x, y + (TOQUE[p.tipo] + 2) * z + 13, 13 + Math.min(4, z * 1.5), p.tipo === 'juramento' ? '#ffd75e' : tem(p.id) ? '#a8f8e6' : '#f6efdf');
  }
}

// --- A dica e os painéis ----------------------------------------------------------------------------

const itens = (textos: readonly string[]) => textos.map((texto) => Object.assign(document.createElement('li'), { textContent: texto }));
let dicaDe = '';
function mostrarDica(): void {
  const dica = um('dica');
  const p = sobre ? PONTO_DA_TEIA.get(sobre) : undefined;
  dica.hidden = !p;
  if (!p) return void (dicaDe = '');
  const chave = `${p.id}|${historico.length}|${meus.size}|${marcados.size}|${marcando}`;
  if (chave !== dicaDe) {
    dicaDe = chave;
    const caminho = [...previsto];
    const problema = problemaDe(caminho);
    um('dica-nome').textContent = p.nome;
    um('dica-tipo').textContent = `${NOMES_DOS_TIPOS[p.tipo]} · ${TEIA[p.regiao].nome}${armaDaRegiao(p.regiao) ? ', só com ela na mão' : ''}`.replace('Arco, só com ela', 'Arco, só com ele').replace('Brasa, só com ela', 'Brasa, só com ele');
    um('dica-texto').replaceChildren(...itens(p.efeitos.map((e) => `${textoDaTeia(e)}.`)));
    const custo = um('dica-custo');
    const verbo = marcando ? 'marcar' : 'acender';
    custo.textContent = tem(p.id) ? 'É seu. O botão direito devolve.' : marcados.has(p.id) ? 'Marcado. Clique de novo para tirar.'
      : (problema ?? (caminho.length === 1 ? `Clique para ${verbo}: 1 ponto.` : `Clique para ${verbo} o caminho: ${caminho.length} pontos.`));
    custo.className = tem(p.id) ? 'seu' : problema ? 'nao' : '';
  }
  const [px, py] = naTela(...LUGARES.get(p.id)!);
  const afasta = ((TOQUE[p.tipo] + 10) * camera.zoom) / densidade();
  const { offsetWidth: l, offsetHeight: h } = dica;
  const x = px + afasta + l > innerWidth - 8 ? px - afasta - l : px + afasta;
  dica.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - l - 8, x)))}px, ${Math.round(Math.max(8, Math.min(innerHeight - h - 84, py - h / 2)))}px)`;
}
function apontar(id: string | undefined): void {
  if (id === sobre) return;
  sobre = id;
  previsto = new Set(id && !marcados.has(id) ? caminhoNaTeia(comMarcados(), id) : []);
}
function mostrar(): void {
  previsto = new Set(sobre && !marcados.has(sobre) ? caminhoNaTeia(comMarcados(), sobre) : []);
  um('resta').textContent = String(restam());
  um<HTMLButtonElement>('desfazer').disabled = historico.length === 0 && !marcados.size;
  um('confirmar').hidden = um('cancelar').hidden = !marcados.size;
  um('confirmar').textContent = `Confirmar ${marcados.size} ${marcados.size === 1 ? 'ponto' : 'pontos'}`;
  um<HTMLButtonElement>('limpar').disabled = meus.size === 0 && !marcados.size;
  const { numeros, especiais } = resumoDaTeia(meus);
  const titulo = (texto: string) => Object.assign(document.createElement('h3'), { textContent: texto });
  const lista = (li: HTMLElement[]) => {
    const ul = document.createElement('ul');
    ul.append(...li);
    return ul;
  };
  um('build').replaceChildren(...(meus.size ? [
    titulo('O que muda o seu jeito de lutar'),
    lista(especiais.map((p) => {
      const li = Object.assign(document.createElement('li'), { className: p.tipo });
      li.append(Object.assign(document.createElement('b'), { textContent: p.nome }), ` ${p.efeitos.map(textoDaTeia).join('. ')}.`);
      return li;
    })),
    titulo('Os números, somados'),
    lista(itens(numeros)),
  ] : [Object.assign(document.createElement('p'), { textContent: 'Nada ainda. Clique em um ponto da mesa.' })]));
  for (const b of document.querySelectorAll<HTMLButtonElement>('#regioes button')) {
    const quantos = [...meus].filter((id) => PONTO_DA_TEIA.get(id)!.regiao === b.dataset['regiao']).length;
    b.querySelector('span')!.textContent = quantos ? String(quantos) : '';
  }
}
um('regioes').append(...REGIOES_DA_TEIA.map((regiao) => {
  const b = Object.assign(document.createElement('button'), { title: TEIA[regiao].jeito, onclick: () => irARegiao(regiao) });
  b.dataset['regiao'] = regiao;
  b.append(TEIA[regiao].nome, document.createElement('span'));
  return b;
}));

// --- Mouse, toque e teclado -------------------------------------------------------------------------

function pontoPerto(px: number, py: number): string | undefined {
  const [x, y] = doMundo(px, py);
  let [melhor, menor] = [undefined as string | undefined, 1];
  for (const { p, lugar: [a, b] } of desenhados) {
    const d = Math.hypot(a - x, b - y) / Math.max(TOQUE[p.tipo], (9 * densidade()) / camera.zoom);
    if (d < menor) [melhor, menor] = [p.id, d];
  }
  return melhor;
}
const dedos = new Map<number, XY>();
let arrastou = 0;
let pinca = 0;
let moveuEm = 0;
const teclas = new Set<string>();
tela.addEventListener('pointerdown', (e) => {
  tela.setPointerCapture(e.pointerId);
  dedos.set(e.pointerId, [e.clientX, e.clientY]);
  arrastou = pinca = embalo.x = embalo.y = 0;
  moveuEm = e.timeStamp;
});
tela.addEventListener('pointermove', (e) => {
  const antes = dedos.get(e.pointerId);
  if (!antes) {
    apontar(pontoPerto(e.clientX, e.clientY));
    tela.style.cursor = sobre ? 'pointer' : 'grab';
    return;
  }
  const [dx, dy] = [e.clientX - antes[0], e.clientY - antes[1]];
  arrastou += Math.hypot(dx, dy);
  dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 2) {
    const [[ax, ay], [bx, by]] = [...dedos.values()] as [XY, XY];
    const abertos = Math.hypot(ax - bx, ay - by);
    if (pinca) zoomPara((alvo.zoom * abertos) / pinca, ((ax + bx) / 2) * densidade(), ((ay + by) / 2) * densidade());
    pinca = abertos;
  } else if (arrastou >= 5) {
    tela.style.cursor = 'grabbing';
    ancora = undefined;
    alvo.x = camera.x -= (dx * densidade()) / camera.zoom;
    alvo.y = camera.y -= (dy * densidade()) / camera.zoom;
    // A velocidade da mão, alisada: é com ela que a mesa sai deslizando
    const passou = Math.max(1, e.timeStamp - moveuEm) / 1000;
    const peso = Math.min(1, passou * 22);
    embalo.x += ((dx * densidade()) / passou - embalo.x) * peso;
    embalo.y += ((dy * densidade()) / passou - embalo.y) * peso;
    moveuEm = e.timeStamp;
  }
});
tela.addEventListener('pointerup', (e) => {
  dedos.delete(e.pointerId);
  // Parou a mão antes de soltar: fica onde está
  if (parado || e.timeStamp - moveuEm > 70) embalo.x = embalo.y = 0;
  if (arrastou >= 5) return;
  embalo.x = embalo.y = 0;
  const id = pontoPerto(e.clientX, e.clientY);
  const jaEra = sobre === id;
  apontar(id);
  if (!id || (e.pointerType === 'touch' && !jaEra)) return;
  if (e.button === 2) marcados.has(id) ? desmarcar(id) : meus.has(id) && apagar(id);
  else if (marcados.has(id)) desmarcar(id);
  else if (!tem(id)) acender(id);
  else if (e.pointerType === 'touch') apagar(id);
});
tela.addEventListener('pointercancel', (e) => dedos.delete(e.pointerId));
tela.addEventListener('contextmenu', (e) => e.preventDefault());
tela.addEventListener('pointerleave', () => apontar(undefined));
tela.addEventListener('wheel', (e) => {
  e.preventDefault();
  // Um clique de roda vale 100; um touchpad manda muitos passos pequenos, e cada um conta pelo tamanho
  const quanto = Math.max(-150, Math.min(150, e.deltaY * (e.deltaMode === 1 ? 33 : 1)));
  zoomPara(alvo.zoom * Math.exp(-quanto * 0.0026), e.clientX * densidade(), e.clientY * densidade());
}, { passive: false });
addEventListener('blur', () => teclas.clear());
addEventListener('keyup', (e) => teclas.delete(e.key.toLowerCase()));
addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
  if ('wasd'.includes(e.key.toLowerCase())) return void teclas.add(e.key.toLowerCase());
  const rumo = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<string, XY>)[e.key];
  if (rumo) {
    e.preventDefault();
    const [x, y] = LUGARES.get(sobre ?? COMECO_DA_TEIA)!;
    let [melhor, menor] = [sobre, Infinity];
    for (const { p, lugar: [a, b] } of desenhados) {
      const frente = (a - x) * rumo[0] + (b - y) * rumo[1];
      const lado = Math.abs((a - x) * rumo[1]) + Math.abs((b - y) * rumo[0]);
      if (p.id === sobre || frente <= 2 || frente < lado * 0.5 || frente + lado * 1.8 >= menor) continue;
      [melhor, menor] = [p.id, frente + lado * 1.8];
    }
    apontar(melhor);
    if (sobre) irA(LUGARES.get(sobre)!, Math.max(alvo.zoom, dePerto()));
  } else if (e.key === 'Enter' && sobre && !(e.target instanceof HTMLButtonElement)) {
    if (marcados.has(sobre)) desmarcar(sobre);
    else if (!tem(sobre)) acender(sobre);
  } else if ((e.key === 'Backspace' || e.key === 'Delete') && sobre) marcados.has(sobre) ? desmarcar(sobre) : meus.has(sobre) && apagar(sobre);
  else if (e.key === '+' || e.key === '=') aproximar(1);
  else if (e.key === '-') aproximar(-1);
});
const escolher = (grupo: string, ao: (valor: string) => void) => {
  const botoes = [...document.querySelectorAll<HTMLButtonElement>(`#${grupo} button`)];
  for (const b of botoes) b.onclick = () => {
    for (const outro of botoes) outro.setAttribute('aria-pressed', String(outro === b));
    ao(b.value);
  };
};
escolher('cores', (valor) => (tema = valor as Tema));
escolher('clique', (valor) => {
  marcando = valor === 'marcar';
  marcados = new Set();
  mostrar();
});
um('confirmar').onclick = () => {
  const caminho = [...marcados];
  marcados = new Set();
  pagar(caminho);
};
um('cancelar').onclick = () => {
  marcados = new Set();
  mostrar();
};
um('desfazer').onclick = () => {
  if (marcados.size) return um('cancelar').click();
  meus = historico.pop() ?? meus;
  mostrar();
};
um('limpar').onclick = () => {
  marcados = new Set();
  mudar(new Set());
};
um('tudo').onclick = () => irA(meioDaMesa(), inteira());
um('centro').onclick = () => irA([MEIO, MEIO], dePerto());
um<HTMLInputElement>('busca').oninput = (e) => {
  const texto = (e.target as HTMLInputElement).value;
  achados = buscarNaTeia(texto);
  um('achados').textContent = !texto.trim() ? '' : achados.size ? `${achados.size} ${achados.size === 1 ? 'ponto' : 'pontos'}` : 'Nada com isso';
};
um('abrir').onclick = () => {
  const build = um('build');
  build.hidden = !build.hidden;
  um('abrir').setAttribute('aria-expanded', String(!build.hidden));
};
addEventListener('resize', () => {
  ajustar();
  alvo.zoom = Math.max(inteira(), alvo.zoom);
});
ajustar();
if (innerWidth < 700) irA([MEIO, MEIO], dePerto(), true);
else irA(meioDaMesa(), inteira(), true);
mostrar();
um('carregando').remove();
requestAnimationFrame(pintar);
