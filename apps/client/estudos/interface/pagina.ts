import {
  FICHAS, HABILIDADES, habilidadeDoBotao, SOPRO_MAXIMO, VIDA_DO_JOGADOR,
  type Botao, type Inimigo, type Jogador, type Mundo,
} from '@segundo-sopro/sim';
import { carregarImagem } from '../../src/arte/carregar.ts';
import { pixelsDoQuadro, quadroDe } from '../../src/arte/folha.ts';
import enderecoDoChao from '../../src/arte/imagens/chao.png?url';
import enderecoDosIcones from '../../src/arte/imagens/icones.png?url';
import { paraTela } from '../../src/projecao.ts';
import {
  apagada, aroDoMapa, casa, coruja, molduraDeBarras, mouseCom, placa, relogio, RETRATO, retrato, SOPRO, telaDe, texto,
  TINTA, VIDA, VIDA_BAIXA, type Tela,
} from './pecas.ts';

// Amostra para escolher a interface de luta, inspirada no WoW. O jogo roda por baixo, sem nenhuma mudança.

interface Jogo {
  mundo: Mundo;
  heroi: { lugar: { x: number; y: number } };
}
const achar = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const quadro = achar<HTMLIFrameElement>('jogo');
const hud = achar<HTMLCanvasElement>('hud');
const dica = achar('dica');
const ctx = hud.getContext('2d')!;

const SOBRE = [
  'Você e o alvo no alto à esquerda, mapa à direita e a barra de pedra com as corujas embaixo.',
  'Você e o alvo ficam embaixo, dos dois lados dos botões, mais perto da luta. Sem a pedra, sobra mais tela.',
  'Tudo em um bloco só: seu retrato e o do alvo tomam o lugar das corujas nas pontas da pedra.',
];
const NOMES = { espada: 'Guardião', arco: 'Caçador', cajado: 'Arcanista' };
const INIMIGOS = { rato: 'Rato de celeiro', espantalho: 'Espantalho', arqueiro: 'Desertor' };
const GOLPES = { espada: 'Espadada', arco: 'Flechada', cajado: 'Brasa' };
const CASAS: readonly [botao: Botao | 'basico' | 'pocao', tecla: string][] = [
  ['basico', '<'], ['principal', '>'], ['suprema', 'Q'], ['peito', 'E'], ['elmo', 'R'], ['botas', '_'], ['pocao', 'F'],
];
const OURO = '#ffd75e';
const CLARO = '#fff6df';
const PASSO = 37;
const FILA = PASSO * 7 - 1;
const BARRAS = 122;
const RAIO_DO_MAPA = 38;
const REDUCAO_DO_MAPA = 11;

let opcao = 0;
const botoes = [...document.querySelectorAll<HTMLButtonElement>('#escolha button')];
function escolher(qual: number): void {
  opcao = qual;
  botoes.forEach((b, i) => b.setAttribute('aria-pressed', String(i === qual)));
  achar('sobre').textContent = SOBRE[qual]!;
  history.replaceState(null, '', `#${qual + 1}`);
  quadro.contentWindow?.focus();
}
botoes.forEach((b, i) => b.addEventListener('click', () => escolher(i)));

async function esperarOJogo(): Promise<Jogo> {
  for (;;) {
    const janela = quadro.contentWindow as (Window & { segundoSopro?: Jogo }) | null;
    if (janela?.segundoSopro) return janela.segundoSopro;
    await new Promise((ok) => setTimeout(ok, 100));
  }
}
const [folha, chao, jogo] = await Promise.all([
  carregarImagem('icones', enderecoDosIcones),
  carregarImagem('chao', enderecoDoChao),
  esperarOJogo(),
]);
const janela = quadro.contentWindow!;
const estilo = janela.document.createElement('style');
estilo.textContent =
  '#mesa, #ajuda, #painel, #onda { display: none !important } #canto { top: auto !important; bottom: 12px } #modos { margin: 0; flex-direction: column } #modos button { border: 1px solid rgb(236 230 214 / 0.18) !important }';
janela.document.head.append(estilo);
escolher(Math.max(0, Math.min(2, Number(location.hash.slice(1)) - 1 || 0)));

const icones = new Map(
  Object.keys(folha.animacoes).map((nome) => {
    const cheio = telaDe(30, 30);
    cheio.getContext('2d')!.putImageData(new ImageData(pixelsDoQuadro(folha, quadroDe(folha, nome)), 30, 30), 0, 0);
    return [nome, { cheio, apagado: apagada(cheio) }] as const;
  }),
);
const terreno = telaDe(Math.ceil(chao.larguraDoQuadro / REDUCAO_DO_MAPA), Math.ceil(chao.alturaDoQuadro / REDUCAO_DO_MAPA));
{
  const grande = telaDe(chao.larguraDoQuadro, chao.alturaDoQuadro);
  grande.getContext('2d')!.putImageData(new ImageData(pixelsDoQuadro(chao, 0), grande.width, grande.height), 0, 0);
  const pincel = terreno.getContext('2d')!;
  pincel.imageSmoothingQuality = 'high';
  pincel.drawImage(grande, 0, 0, terreno.width, terreno.height);
  // Muros, cercas e fardos, vistos de cima
  for (const { tipo, x, z, meiaLargura, meiaProfundidade } of jogo.mundo.arena.obstaculos) {
    pincel.fillStyle = tipo === 'parede' ? '#c4bfc4' : tipo === 'feno' ? '#e8c264' : '#6b4226';
    pincel.beginPath();
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      const p = paraTela(x + a * Math.max(0.6, meiaLargura), z + b * Math.max(0.6, meiaProfundidade));
      pincel.lineTo((p.x + chao.ancoraX) / REDUCAO_DO_MAPA, (p.y + chao.ancoraY) / REDUCAO_DO_MAPA);
    }
    pincel.fill();
  }
}
const VAOS = [{ y: 15, altura: 11 }, { y: 27, altura: 8 }];
const VAO_DO_INIMIGO = [{ y: 15, altura: 11 }];
const pecas = {
  placa: placa(FILA + 18, 48),
  placaAlta: placa(FILA + 18, 72),
  esquerda: coruja('direita'),
  direita: coruja('esquerda'),
  ferro: casa(36, 'ferro'),
  bronze: casa(36, 'bronze'),
  minhas: molduraDeBarras(BARRAS, VAOS, 38, 'bronze'),
  dele: molduraDeBarras(BARRAS, VAO_DO_INIMIGO, 29, 'ferro'),
  meia: molduraDeBarras(FILA / 2, [{ y: 3, altura: 12 }], 18, 'bronze'),
  aro: aroDoMapa(RAIO_DO_MAPA),
  mapa: telaDe(RAIO_DO_MAPA * 2, RAIO_DO_MAPA * 2),
  relogio: telaDe(30, 30),
  esquerdo: mouseCom('<'),
  direito: mouseCom('>'),
};
const retratos = Object.fromEntries([
  ...(['espada', 'arco', 'cajado'] as const).map((q) => [q, retrato(q, 'bronze')]),
  ...(['rato', 'espantalho', 'arqueiro'] as const).map((q) => [q, retrato(q, 'ferro')]),
]) as Record<string, Tela>;

const estado = { vida: 1, sopro: 1, rastroDaVida: 1, rastroDoSopro: 1 };
let alvo: { inimigo: Inimigo; semVer: number } | undefined;
let rastroDoAlvo = 1;
const eram = new Map<string, boolean>();
const brilhos = new Map<string, number>();
let vestido = '';
let lugares: { x: number; y: number; lado: number; nome: string; detalhe: string }[] = [];
const mouse = { x: -1, y: -1 };
janela.addEventListener('pointermove', (e) => Object.assign(mouse, { x: e.clientX, y: e.clientY }));

let S = 2;
const por = (imagem: Tela, x: number, y: number, vezes = S) =>
  ctx.drawImage(imagem, Math.round(x), Math.round(y), imagem.width * vezes, imagem.height * vezes);
const caixa = (cor: string, x: number, y: number, l: number, a: number) => {
  ctx.fillStyle = cor;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(l), Math.round(a));
};
function escrever(frase: string, x: number, y: number, tamanho: number, cor: string, onde: CanvasTextAlign): void {
  ctx.font = `600 ${tamanho * S}px 'Palatino Linotype', Palatino, Georgia, serif`;
  ctx.textAlign = onde;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.6 * S;
  ctx.strokeStyle = '#120e16';
  ctx.strokeText(frase, x, y);
  ctx.fillStyle = cor;
  ctx.fillText(frase, x, y);
}

function correr(segundos: number, { jogador, inimigos }: Mundo): void {
  estado.vida = Math.max(0, jogador.vida / VIDA_DO_JOGADOR);
  estado.sopro = jogador.sopro / SOPRO_MAXIMO;
  const seguir = (rastro: number, quanto: number) => (quanto > rastro ? quanto : Math.max(quanto, rastro - segundos * 0.4));
  estado.rastroDaVida = seguir(estado.rastroDaVida, estado.vida);
  estado.rastroDoSopro = seguir(estado.rastroDoSopro, estado.sopro);
  // O alvo é quem está perto da mira. Sem ninguém, o último fica mais um pouco
  let perto: Inimigo | undefined;
  let menor = 1.6;
  for (const inimigo of inimigos) {
    const longe = Math.hypot(inimigo.x - jogador.miraX, inimigo.z - jogador.miraZ) - (inimigo === alvo?.inimigo ? 0.5 : 0);
    if (longe < menor) [menor, perto] = [longe, inimigo];
  }
  if (perto) {
    if (perto !== alvo?.inimigo) rastroDoAlvo = perto.vida / FICHAS[perto.tipo].vida;
    alvo = { inimigo: perto, semVer: 0 };
  } else if (alvo && (alvo.semVer += segundos) > 1.5) alvo = undefined;
  if (alvo) rastroDoAlvo = seguir(rastroDoAlvo, Math.max(0, alvo.inimigo.vida) / FICHAS[alvo.inimigo.tipo].vida);
}

/** Barra com volume: brilho em cima, sombra embaixo. */
function barra(x: number, y: number, l: number, a: number, quanto: number, rastro: number, tons: readonly string[], frase = ''): void {
  caixa('#17141f', x, y, l * S, a * S);
  const parte = (q: number) => Math.round(l * q) * S;
  caixa('#f6e2b8', x, y, parte(rastro), a * S);
  const cheio = parte(quanto);
  caixa(tons[2]!, x, y, cheio, a * S);
  caixa(tons[3]!, x, y + S, cheio, Math.round(a * 0.28) * S);
  caixa(tons[1]!, x, y + Math.round(a * 0.7) * S, cheio, a * S - Math.round(a * 0.7) * S);
  if (quanto > 0.01 && quanto < 0.995) caixa(tons[4]!, x + cheio - S, y, S, a * S);
  if (!frase) return;
  const numeros = texto(frase, CLARO, TINTA);
  por(numeros, x + (l * S - numeros.width * S) / 2, y + (a * S - 9 * S) / 2);
}
const daVida = () => (estado.vida < 0.35 ? VIDA_BAIXA : VIDA);
const fraseDaVida = (j: Jogador) => `${Math.ceil(j.vida)}/${VIDA_DO_JOGADOR}${j.barreira > 0 ? `+${Math.ceil(j.barreira)}` : ''}`;
const fraseDoSopro = (j: Jogador) => `${Math.floor(j.sopro)}/${SOPRO_MAXIMO}`;

function barreira(jogador: Jogador, x: number, y: number, l: number): void {
  if (jogador.barreira > 0) caixa(SOPRO[3]!, x, y, Math.round((l * Math.min(1, jogador.barreira / VIDA_DO_JOGADOR)) * S), 2 * S);
}

const QUADRO = { largura: RETRATO + BARRAS - 6, altura: RETRATO };
function meuQuadro(jogador: Jogador, x: number, y: number): void {
  const bx = x + (RETRATO - 6) * S;
  const by = y + 10 * S;
  barra(bx + 3 * S, by + 15 * S, BARRAS - 6, 11, estado.vida, estado.rastroDaVida, daVida(), fraseDaVida(jogador));
  barreira(jogador, bx + 3 * S, by + 15 * S, BARRAS - 6);
  barra(bx + 3 * S, by + 27 * S, BARRAS - 6, 8, estado.sopro, estado.rastroDoSopro, SOPRO, fraseDoSopro(jogador));
  por(pecas.minhas, bx, by);
  escrever(NOMES[jogador.equipamento.arma], bx + (BARRAS / 2) * S, by + 8.5 * S, 9, OURO, 'center');
  por(retratos[jogador.equipamento.arma]!, x, y);
}

function quadroDoAlvo(x: number, y: number): void {
  if (!alvo) return;
  const { inimigo } = alvo;
  const { vida } = FICHAS[inimigo.tipo];
  const agora = Math.max(0, inimigo.vida);
  const by = y + 14 * S;
  barra(x + 3 * S, by + 15 * S, BARRAS - 6, 11, agora / vida, rastroDoAlvo, VIDA_BAIXA, `${Math.ceil(agora)}/${vida}`);
  por(pecas.dele, x, by);
  escrever(INIMIGOS[inimigo.tipo], x + (BARRAS / 2 - 1) * S, by + 8.5 * S, 9, CLARO, 'center');
  por(retratos[inimigo.tipo]!, x + (BARRAS - 6) * S, y);
}

function fila(jogador: Jogador, x0: number, y: number, segundos: number): void {
  const { equipamento, usos } = jogador;
  const roupa = JSON.stringify(equipamento);
  if (roupa !== vestido) eram.clear();
  vestido = roupa;
  CASAS.forEach(([botao, tecla], i) => {
    const x = x0 + i * PASSO * S;
    const id = botao === 'basico' ? equipamento.arma : botao === 'pocao' ? 'pocao' : habilidadeDoBotao(equipamento, botao);
    const ficha = botao === 'basico' || botao === 'pocao' ? undefined : HABILIDADES[id as keyof typeof HABILIDADES];
    const uso = ficha && usos[id as keyof typeof usos];
    const falta = uso && uso.cargas === 0 ? uso.recarga : 0;
    const semSopro = ficha ? jogador.sopro < ficha.custo : botao === 'pocao' && jogador.pocoes === 0;
    const { cheio, apagado } = icones.get(id)!;
    caixa('#0e0d14', x + 2 * S, y + 2 * S, 32 * S, 32 * S);
    por(semSopro ? apagado : cheio, x + 3 * S, y + 3 * S);
    if (ficha && falta > 0) {
      relogio(pecas.relogio, falta / ficha.recarga);
      por(pecas.relogio, x + 3 * S, y + 3 * S);
      const numero = texto(String(Math.ceil(falta)), OURO, TINTA);
      const maior = S + Math.max(1, Math.floor(S / 2));
      por(numero, x + 18 * S - (numero.width * maior) / 2, y + 18 * S - 4.5 * maior, maior);
    }
    por(botao === 'suprema' ? pecas.bronze : pecas.ferro, x, y);
    // Quando volta, o botão acende e apaga
    if (uso) {
      if (eram.get(id) === false && falta === 0) brilhos.set(id, 0.6);
      eram.set(id, falta === 0);
      const resta = (brilhos.get(id) ?? 0) - segundos;
      brilhos.set(id, resta);
      if (resta > 0) {
        ctx.globalCompositeOperation = 'lighter';
        caixa(`rgb(255 215 94 / ${resta})`, x + 3 * S, y + 3 * S, 30 * S, 30 * S);
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = `rgb(255 236 160 / ${Math.min(1, resta * 2)})`;
        ctx.lineWidth = 2 * S;
        ctx.strokeRect(x + S, y + S, 34 * S, 34 * S);
      }
    }
    const letra = tecla === '<' ? pecas.esquerdo : tecla === '>' ? pecas.direito : texto(tecla, CLARO, TINTA);
    por(letra, x + 34 * S - letra.width * S, y + 2 * S);
    const cargas = botao === 'pocao' ? jogador.pocoes : ficha && ficha.cargas > 1 ? uso!.cargas : undefined;
    if (cargas !== undefined) {
      const quantas = texto(String(cargas), CLARO, TINTA);
      por(quantas, x + 34 * S - quantas.width * S, y + 25 * S);
    }
    const nome = botao === 'basico' ? GOLPES[equipamento.arma] : ficha ? ficha.nome : 'Poção';
    const detalhe = !ficha ? '' : [ficha.custo ? `${ficha.custo} de Sopro` : 'Sem custo', `${String(ficha.recarga).replace('.', ',')} s de recarga`].join('\n');
    lugares.push({ x, y, lado: 36 * S, nome, detalhe });
  });
}

function mapa({ jogador, inimigos }: Mundo, x: number, y: number): void {
  const pincel = pecas.mapa.getContext('2d')!;
  const [lado, r] = [RAIO_DO_MAPA * 2, RAIO_DO_MAPA];
  const heroi = paraTela(jogador.x, jogador.z);
  const [cx, cy] = [(heroi.x + chao.ancoraX) / REDUCAO_DO_MAPA, (heroi.y + chao.ancoraY) / REDUCAO_DO_MAPA];
  pincel.save();
  pincel.beginPath();
  pincel.arc(r, r, r, 0, Math.PI * 2);
  pincel.clip();
  pincel.fillStyle = '#7d5a32';
  pincel.fillRect(0, 0, lado, lado);
  pincel.drawImage(terreno, Math.round(r - cx), Math.round(r - cy));
  pincel.fillStyle = '#d81f3c';
  for (const inimigo of inimigos) {
    const p = paraTela(inimigo.x - jogador.x, inimigo.z - jogador.z);
    const tamanho = inimigo.tipo === 'rato' ? 1 : 2;
    pincel.fillRect(Math.round(r + p.x / REDUCAO_DO_MAPA), Math.round(r + p.y / REDUCAO_DO_MAPA), tamanho, tamanho);
  }
  pincel.restore();
  por(pecas.mapa, x + 7 * S, y + 7 * S);
  // Seta para onde você olha
  const olhar = paraTela(jogador.olharX, jogador.olharZ);
  ctx.save();
  ctx.translate(x + (7 + r) * S, y + (7 + r) * S);
  ctx.rotate(Math.atan2(olhar.y, olhar.x));
  ctx.beginPath();
  for (const [a, b] of [[5, 0], [-4, -4], [-2, 0], [-4, 4]] as const) ctx.lineTo(a * S, b * S);
  ctx.closePath();
  ctx.lineWidth = 1.5 * S;
  ctx.strokeStyle = '#120e16';
  ctx.stroke();
  ctx.fillStyle = OURO;
  ctx.fill();
  ctx.restore();
  por(pecas.aro, x, y);
  escrever('Campos de Halmere', x + (7 + r) * S, y + (lado + 20) * S, 8.5, OURO, 'center');
}

function classica(jogador: Jogador, segundos: number): void {
  const { width: L, height: A } = hud;
  meuQuadro(jogador, 8 * S, 8 * S);
  // Em janela estreita o alvo desce, para não ficar em cima do mapa
  const cabe = L >= (QUADRO.largura * 2 + RAIO_DO_MAPA * 2 + 50) * S;
  if (cabe) quadroDoAlvo((QUADRO.largura + 18) * S, 8 * S);
  else quadroDoAlvo(8 * S, (RETRATO + 10) * S);
  const largura = FILA + 18;
  const x = Math.round((L - largura * S) / 2);
  por(pecas.esquerda, x - 47 * S, A - 73 * S);
  por(pecas.direita, x + (largura - 17) * S, A - 73 * S);
  por(pecas.placa, x, A - 50 * S);
  fila(jogador, x + 9 * S, A - 44 * S, segundos);
}

function central(jogador: Jogador, segundos: number): void {
  const { width: L, height: A } = hud;
  const x = Math.round((L - FILA * S) / 2);
  fila(jogador, x, A - 44 * S, segundos);
  // Sem largura para ficar ao lado, os retratos sobem para cima dos botões
  const cabe = x >= (QUADRO.largura + 18) * S;
  const y = cabe ? A - (RETRATO + 8) * S : A - (RETRATO + 54) * S;
  meuQuadro(jogador, cabe ? x - (QUADRO.largura + 10) * S : L / 2 - (QUADRO.largura + 4) * S, y);
  quadroDoAlvo(cabe ? x + (FILA + 10) * S : L / 2 + 4 * S, y);
}

function bloco(jogador: Jogador, segundos: number): void {
  const { width: L, height: A } = hud;
  const largura = FILA + 18;
  const x = Math.round((L - largura * S) / 2);
  const y = A - 74 * S;
  por(pecas.placaAlta, x, y);
  const meia = FILA / 2;
  const direita = x + (9 + meia) * S;
  barra(x + 12 * S, y + 10 * S, meia - 6, 12, estado.vida, estado.rastroDaVida, daVida(), fraseDaVida(jogador));
  barreira(jogador, x + 12 * S, y + 10 * S, meia - 6);
  por(pecas.meia, x + 9 * S, y + 7 * S);
  barra(direita + 3 * S, y + 10 * S, meia - 6, 12, estado.sopro, estado.rastroDoSopro, SOPRO, fraseDoSopro(jogador));
  por(pecas.meia, direita, y + 7 * S);
  fila(jogador, x + 9 * S, y + 28 * S, segundos);
  const doLado = y + 7 * S;
  por(retratos[jogador.equipamento.arma]!, x - (RETRATO - 5) * S, doLado);
  if (!alvo) return;
  const { inimigo } = alvo;
  const tx = x + (largura - 5) * S;
  por(retratos[inimigo.tipo]!, tx, doLado);
  // A vida do alvo fica em cima do retrato dele
  const agora = Math.max(0, inimigo.vida);
  barra(tx + 2 * S, doLado - 9 * S, RETRATO - 4, 7, agora / FICHAS[inimigo.tipo].vida, rastroDoAlvo, VIDA_BAIXA);
  escrever(INIMIGOS[inimigo.tipo], tx + (RETRATO / 2) * S, doLado - 16 * S, 8.5, CLARO, 'center');
}

function bordaDaVidaBaixa(t: number): void {
  if (estado.vida >= 0.35) return;
  const { width: L, height: A } = hud;
  const forca = Math.min(0.7, (0.35 - estado.vida) * (2.4 + 0.7 * Math.sin(t * 5)));
  const borda = ctx.createRadialGradient(L / 2, A / 2, Math.min(L, A) * 0.42, L / 2, A / 2, Math.hypot(L, A) / 2);
  borda.addColorStop(0, 'rgb(143 28 68 / 0)');
  borda.addColorStop(1, `rgb(143 28 68 / ${forca})`);
  ctx.fillStyle = borda;
  ctx.fillRect(0, 0, L, A);
}

function explicar(): void {
  const [mx, my] = [mouse.x * devicePixelRatio, mouse.y * devicePixelRatio];
  const sob = lugares.find((l) => mx >= l.x && mx < l.x + l.lado && my >= l.y && my < l.y + l.lado);
  dica.hidden = !sob;
  if (!sob) return;
  const frase = `${sob.nome}${sob.detalhe}`;
  if (dica.dataset['de'] !== frase) {
    dica.dataset['de'] = frase;
    dica.replaceChildren(sob.nome);
    if (sob.detalhe) dica.append(Object.assign(document.createElement('small'), { textContent: sob.detalhe }));
  }
  dica.style.left = `${(sob.x + sob.lado / 2) / devicePixelRatio}px`;
  dica.style.top = `${sob.y / devicePixelRatio - 12}px`;
}

let antes = performance.now();
function desenhar(agora: number): void {
  requestAnimationFrame(desenhar);
  const segundos = Math.min(0.1, (agora - antes) / 1000);
  antes = agora;
  const [l, a] = [Math.round(innerWidth * devicePixelRatio), Math.round(innerHeight * devicePixelRatio)];
  if (hud.width !== l || hud.height !== a) [hud.width, hud.height] = [l, a];
  S = Math.max(1, Math.min(Math.max(2, Math.round(a / 540)), Math.floor(l / 400)));
  document.documentElement.style.setProperty('--mapa', `${((RAIO_DO_MAPA * 2 + 44) * S) / devicePixelRatio}px`);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, l, a);
  lugares = [];
  const { mundo } = jogo;
  correr(segundos, mundo);
  if (mundo.jogador.vida > 0) {
    bordaDaVidaBaixa(agora / 1000);
    mapa(mundo, l - (RAIO_DO_MAPA * 2 + 22) * S, 6 * S);
    [classica, central, bloco][opcao]!(mundo.jogador, segundos);
  }
  explicar();
}
requestAnimationFrame(desenhar);
