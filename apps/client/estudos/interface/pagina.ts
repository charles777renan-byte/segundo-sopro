import { HABILIDADES, habilidadeDoBotao, SOPRO_MAXIMO, VIDA_DO_JOGADOR, type Botao, type Jogador, type Mundo } from '@segundo-sopro/sim';
import { carregarImagem } from '../../src/arte/carregar.ts';
import { pixelsDoQuadro, quadroDe } from '../../src/arte/folha.ts';
import enderecoDosIcones from '../../src/arte/imagens/icones.png?url';
import { escolherEscala } from '../../src/escala.ts';
import {
  apagada, armacao, casa, encherVidro, etiqueta, LAMPIAO, SOPRO, tabua, telaDe, texto, TINTA, VIDA, type Tela,
} from './pecas.ts';

// Amostra para escolher a interface de luta. O jogo roda por baixo, sem nenhuma mudança.

interface Jogo {
  heroi: { lugar: { x: number; y: number } };
  tela: { sobOMouse(x: number, y: number): { x: number; y: number } };
  mundo: Mundo;
}
const achar = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const quadro = achar<HTMLIFrameElement>('jogo');
const hud = achar<HTMLCanvasElement>('hud');
const chefe = achar('chefe');
const dica = achar('dica');
const ctx = hud.getContext('2d')!;

const SOBRE = [
  'Vida e Sopro são a luz de dois lampiões. O vidro esvazia, balança e pisca quando a vida está baixa.',
  'Barras finas e ícones pela metade. Sobra tela para a horda, e a borda fica vermelha quando a vida está baixa.',
  'Vida à esquerda e Sopro à direita, em um arco em volta de você. Uma habilidade pronta aparece sobre a cabeça.',
];
const GOLPES = { espada: 'Espadada', arco: 'Flechada', cajado: 'Brasa' };
const CASAS: readonly [botao: Botao | 'basico' | 'pocao', tecla: string][] = [
  ['basico', '<'], ['principal', '>'], ['suprema', 'Q'], ['peito', 'E'], ['elmo', 'R'], ['botas', '_'], ['pocao', 'F'],
];

let opcao = 0;
const botoes = [...document.querySelectorAll<HTMLButtonElement>('#escolha button')];
function escolher(qual: number): void {
  opcao = qual;
  botoes.forEach((b, i) => b.setAttribute('aria-pressed', String(i === qual)));
  achar('sobre').textContent = SOBRE[qual]!;
  history.replaceState(null, '', `#${qual + 1}`);
  // Devolve o teclado ao jogo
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

const [folha, jogo] = await Promise.all([carregarImagem('icones', enderecoDosIcones), esperarOJogo()]);
const janela = quadro.contentWindow!;
const estilo = janela.document.createElement('style');
estilo.textContent = '#mesa, #ajuda, #painel, #onda { display: none !important } #modos { margin: 0 }';
janela.document.head.append(estilo);
escolher(Math.max(0, Math.min(2, Number(location.hash.slice(1)) - 1 || 0)));

const icones = new Map(
  Object.keys(folha.animacoes).map((nome) => {
    const cheio = telaDe(30, 30);
    cheio.getContext('2d')!.putImageData(new ImageData(pixelsDoQuadro(folha, quadroDe(folha, nome)), 30, 30), 0, 0);
    return [nome, { cheio, apagado: apagada(cheio) }] as const;
  }),
);
const pecas = {
  armacao: armacao(),
  tabua: tabua(292, 50),
  aco: casa(36, 'aco'),
  latao: casa(36, 'latao'),
  etiquetas: new Map(CASAS.map(([, tecla]) => [tecla, etiqueta(tecla)])),
  vidroDaVida: telaDe(LAMPIAO.vidroL, LAMPIAO.vidroA),
  vidroDoSopro: telaDe(LAMPIAO.vidroL, LAMPIAO.vidroA),
};

/** Valores que correm atrás dos de verdade, para o olho ver o que se perdeu. */
const estado = { vida: 1, sopro: 1, rastroDaVida: 1, rastroDoSopro: 1, balanco: 0, doChefe: 1, rastroDoChefe: 1 };
const eram = new Map<string, boolean>();
let prontas: { nome: string; tempo: number }[] = [];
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

function correr(segundos: number, jogador: Jogador, abatidos: number): void {
  const vida = Math.max(0, jogador.vida / VIDA_DO_JOGADOR);
  const sopro = jogador.sopro / SOPRO_MAXIMO;
  if (vida < estado.vida) estado.balanco = Math.min(4, estado.balanco + (estado.vida - vida) * 30);
  estado.balanco *= Math.exp(-3 * segundos);
  Object.assign(estado, { vida, sopro, doChefe: 1 - (abatidos % 60) / 60 });
  for (const [rastro, alvo] of [['rastroDaVida', vida], ['rastroDoSopro', sopro], ['rastroDoChefe', estado.doChefe]] as const) {
    estado[rastro] = alvo > estado[rastro] ? alvo : Math.max(alvo, estado[rastro] - segundos * 0.35);
  }
}

/** Uma fila de sete casas. A da poção fica um pouco separada, porque não é habilidade. */
function fila(jogador: Jogador, x0: number, y: number, vezes: number, passo: number, folga: number): void {
  const { equipamento, usos } = jogador;
  CASAS.forEach(([botao, tecla], i) => {
    const x = x0 + (i * passo + (botao === 'pocao' ? folga : 0)) * vezes;
    const id = botao === 'basico' ? equipamento.arma : botao === 'pocao' ? 'pocao' : habilidadeDoBotao(equipamento, botao);
    const ficha = botao === 'basico' || botao === 'pocao' ? undefined : HABILIDADES[id as keyof typeof HABILIDADES];
    const uso = ficha && usos[id as keyof typeof usos];
    const falta = uso && uso.cargas === 0 ? uso.recarga : 0;
    const semSopro = ficha ? jogador.sopro < ficha.custo : botao === 'pocao' && jogador.pocoes === 0;
    const { cheio, apagado } = icones.get(id)!;
    por(semSopro || falta > 0 ? apagado : cheio, x + 3 * vezes, y + 3 * vezes, vezes);
    if (ficha && falta > 0) {
      // A cor volta de baixo para cima
      const pronto = Math.floor(30 * (1 - falta / ficha.recarga));
      if (!semSopro) ctx.drawImage(cheio, 0, 30 - pronto, 30, pronto, x + 3 * vezes, y + (33 - pronto) * vezes, 30 * vezes, pronto * vezes);
      caixa('rgb(28 16 24 / 0.45)', x + 3 * vezes, y + 3 * vezes, 30 * vezes, (30 - pronto) * vezes);
      const numero = texto(String(Math.ceil(falta)), '#fff6df', TINTA);
      por(numero, x + 18 * vezes - (numero.width * S) / 2, y + 18 * vezes - 4.5 * S);
    }
    por(botao === 'suprema' ? pecas.latao : pecas.aco, x, y, vezes);
    const cargas = botao === 'pocao' ? jogador.pocoes : ficha && ficha.cargas > 1 ? uso!.cargas : undefined;
    if (cargas !== undefined) por(texto(String(cargas), '#fff6df', TINTA), x + 34 * vezes - 6 * S, y - 2 * S);
    const papel = pecas.etiquetas.get(tecla)!;
    por(papel, x + 18 * vezes - (papel.width * S) / 2, y + 32 * vezes);
    const nome = botao === 'basico' ? GOLPES[equipamento.arma] : ficha ? ficha.nome : 'Poção';
    const detalhe = !ficha ? '' : [ficha.custo ? `${ficha.custo} de Sopro` : 'Sem custo', `${String(ficha.recarga).replace('.', ',')} s de recarga`].join(', ');
    lugares.push({ x, y, lado: 36 * vezes, nome, detalhe });
    // Avisa quando uma habilidade volta
    if (!uso) return;
    if (eram.get(id) === false && falta === 0) prontas.push({ nome: id, tempo: 0 });
    eram.set(id, falta === 0);
  });
}

function numero(valor: number, x: number, y: number, extra = 0): void {
  const imagem = texto(`${Math.ceil(valor)}${extra > 0 ? `+${Math.ceil(extra)}` : ''}`, '#fff6df', TINTA);
  por(imagem, x - (imagem.width * S) / 2, y);
}

function lampioes(jogador: Jogador, t: number): void {
  const { width: L, height: A } = hud;
  const { largura, altura, vidroX, vidroY, vidroL, vidroA } = LAMPIAO;
  const total = 292;
  const [x, y] = [Math.round((L - total * S) / 2), A - 56 * S];
  por(pecas.tabua, x, y);
  fila(jogador, x + 16 * S, y + 5 * S, S, 37, 2);
  // Com pouca vida, a luz falha
  const falha = estado.vida < 0.3 && Math.sin(t * 9) + Math.sin(t * 23) > 0.7 ? -0.03 : 0;
  encherVidro(pecas.vidroDaVida, VIDA, Math.max(0, estado.vida + falha), estado.rastroDaVida, t, estado.balanco);
  encherVidro(pecas.vidroDoSopro, SOPRO, estado.sopro, estado.rastroDoSopro, t + 7, 0);
  const topo = A - (altura + 2) * S;
  for (const [vidro, onde, cor, forca] of [
    [pecas.vidroDaVida, x - (largura - 8) * S, '255 90 120', estado.vida],
    [pecas.vidroDoSopro, x + (total - 8) * S, '90 240 220', estado.sopro],
  ] as const) {
    const [cx, cy] = [onde + (largura / 2) * S, topo + (vidroY + vidroA / 2) * S];
    const brilho = ctx.createRadialGradient(cx, cy, 10 * S, cx, cy, 62 * S);
    brilho.addColorStop(0, `rgb(${cor} / ${0.34 * forca})`);
    brilho.addColorStop(1, `rgb(${cor} / 0)`);
    ctx.fillStyle = brilho;
    ctx.fillRect(cx - 62 * S, cy - 62 * S, 124 * S, 124 * S);
    por(vidro, onde + vidroX * S, topo + vidroY * S);
    if (vidro === pecas.vidroDaVida && jogador.barreira > 0) {
      ctx.strokeStyle = SOPRO[3]!;
      ctx.lineWidth = 2 * S;
      ctx.beginPath();
      ctx.ellipse(cx, cy, (vidroL / 2 + 3) * S, (vidroA / 2 + 4) * S, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    por(pecas.armacao, onde, topo);
  }
  numero(jogador.vida, x - (largura / 2 - 8) * S, topo + (vidroY + 24) * S, jogador.barreira);
  numero(jogador.sopro, x + (total - 8 + largura / 2) * S, topo + (vidroY + 24) * S);
}

function barraFina(x: number, y: number, largura: number, altura: number, quanto: number, rastro: number, tons: readonly string[], daDireita = false): void {
  caixa(TINTA, x - S, y - S, largura + 2 * S, altura + 2 * S);
  caixa('#3a2832', x, y, largura, altura);
  const parte = (q: number) => Math.round((largura * q) / S) * S;
  const de = (q: number) => (daDireita ? x + largura - parte(q) : x);
  caixa('#f6e2b8', de(rastro), y, parte(rastro), altura);
  caixa(tons[2]!, de(quanto), y, parte(quanto), altura);
  caixa(tons[3]!, de(quanto), y, parte(quanto), S);
  caixa(tons[1]!, de(quanto), y + altura - S, parte(quanto), S);
}

function discreta(jogador: Jogador, t: number): void {
  const { width: L, height: A } = hud;
  const vezes = Math.max(1, S - 1);
  const largura = (6 * 40 + 36 + 6) * vezes;
  const x = Math.round((L - largura) / 2);
  const y = A - 36 * vezes - 12 * S;
  fila(jogador, x, y, vezes, 40, 6);
  const meia = Math.round((largura / 2 - 3 * S) / S) * S;
  const alto = y - 10 * S;
  // As duas encolhem para o meio, onde o herói está
  barraFina(x, alto, meia, 5 * S, estado.vida, estado.rastroDaVida, VIDA, true);
  barraFina(x + largura - meia, alto, meia, 5 * S, estado.sopro, estado.rastroDoSopro, SOPRO);
  if (jogador.barreira > 0) caixa(SOPRO[3]!, x + meia - (meia * jogador.barreira) / VIDA_DO_JOGADOR, alto - 3 * S, (meia * jogador.barreira) / VIDA_DO_JOGADOR, S);
  if (estado.vida >= 0.35) return;
  const forca = (0.35 - estado.vida) * (1.3 + 0.35 * Math.sin(t * 5));
  const borda = ctx.createRadialGradient(L / 2, A / 2, Math.min(L, A) * 0.42, L / 2, A / 2, Math.hypot(L, A) / 2);
  borda.addColorStop(0, 'rgb(143 28 68 / 0)');
  borda.addColorStop(1, `rgb(143 28 68 / ${Math.min(0.75, forca * 2)})`);
  ctx.fillStyle = borda;
  ctx.fillRect(0, 0, L, A);
}

/** Pixels do arco, do pé para a cabeça. O sinal diz o lado: -1 é a esquerda. */
const arco = (() => {
  const lista: { x: number; y: number; onde: number; fundo: number }[] = [];
  for (let y = -50; y < 50; y++) {
    for (let x = 1; x < 50; x++) {
      const longe = Math.hypot(x + 0.5, y + 0.5);
      if (longe < 39 || longe > 45) continue;
      const onde = 0.5 - Math.atan2(y + 0.5, x + 0.5) / 1.9;
      if (onde < -0.02 || onde > 1.02) continue;
      lista.push({ x, y, onde, fundo: longe - 39 });
    }
  }
  return lista;
})();

function pertoDoHeroi(jogador: Jogador, segundos: number, t: number): void {
  const { width: L, height: A } = hud;
  const vezes = S;
  fila(jogador, Math.round((L - (6 * 39 + 42) * vezes) / 2), A - 46 * S, vezes, 39, 6);
  const origem = jogo.tela.sobOMouse(0, 0);
  const x = Math.round((jogo.heroi.lugar.x - origem.x) * S);
  const y = Math.round((jogo.heroi.lugar.y - origem.y - 29) * S);
  const pulsa = estado.vida < 0.3 && Math.sin(t * 10) > 0;
  for (const [lado, quanto, rastro, tons] of [[-1, estado.vida, estado.rastroDaVida, VIDA], [1, estado.sopro, estado.rastroDoSopro, SOPRO]] as const) {
    for (const p of arco) {
      const borda = p.fundo < 1 || p.fundo > 5 || p.onde < 0 || p.onde > 1;
      const cor = borda ? TINTA : p.onde <= quanto ? tons[p.fundo > 3.6 ? 3 : pulsa && lado < 0 ? 4 : 2]! : p.onde <= rastro ? '#f6e2b8' : 'rgb(28 16 24 / 0.55)';
      ctx.fillStyle = cor;
      ctx.fillRect(x + (lado < 0 ? -p.x - 1 : p.x) * S, y + p.y * S, S, S);
      if (lado < 0 && jogador.barreira > 0 && p.fundo > 5 && p.onde <= jogador.barreira / VIDA_DO_JOGADOR) {
        ctx.fillStyle = SOPRO[3]!;
        ctx.fillRect(x + (-p.x - 2) * S, y + p.y * S, S, S);
      }
    }
  }
  prontas.forEach((pronta, i) => {
    pronta.tempo += segundos;
    const sobe = Math.min(1, pronta.tempo / 0.15) * 6 * S;
    por(icones.get(pronta.nome)!.cheio, x + (i - prontas.length / 2) * 34 * Math.max(1, S - 1), y - 62 * S - sobe, Math.max(1, S - 1));
  });
}

function barraDoChefe(): void {
  const largura = Math.min(300 * S, Math.round(hud.width * 0.36));
  const x = Math.round((hud.width - largura) / 2);
  const y = Math.round(38 * devicePixelRatio);
  barraFina(x, y, largura, 6 * S, estado.doChefe, estado.rastroDoChefe, ['', '#5d2a6e', '#9a4fb0', '#d79be8']);
  // Marcas de onde a luta muda de fase
  for (const fase of [1 / 3, 2 / 3]) caixa('#fff2d8', x + largura * fase - S / 2, y - 2 * S, S, 10 * S);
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
  dica.style.top = `${sob.y / devicePixelRatio - 8}px`;
}

let antes = performance.now();
function desenhar(agora: number): void {
  requestAnimationFrame(desenhar);
  const segundos = Math.min(0.1, (agora - antes) / 1000);
  antes = agora;
  const [l, a] = [Math.round(innerWidth * devicePixelRatio), Math.round(innerHeight * devicePixelRatio)];
  if (hud.width !== l || hud.height !== a) [hud.width, hud.height] = [l, a];
  S = escolherEscala(a);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, l, a);
  lugares = [];
  const { jogador, abatidos } = jogo.mundo;
  correr(segundos, jogador, abatidos);
  const t = agora / 1000;
  chefe.hidden = jogador.vida <= 0;
  if (jogador.vida > 0) {
    barraDoChefe();
    if (opcao === 0) lampioes(jogador, t);
    else if (opcao === 1) discreta(jogador, t);
    else pertoDoHeroi(jogador, segundos, t);
  }
  prontas = prontas.filter((p) => p.tempo < 0.9 && opcao === 2);
  explicar();
}
requestAnimationFrame(desenhar);
