import {
  ARENA_DE_HALMERE, avancar, BOTOES_DE_PODER, conjuntosIniciais, criarMundo, criarRelogio, entrar, fichaDoPoder, PODERES, PODERES_EM_ORDEM, soproMaximo, surgir, vestir,
  vidaMaxima, type Cintos, type Comandos, type Evento, type IdDePoder, type Jogador,
} from '@segundo-sopro/sim';
import { CORES_DA_CORRENTE } from '@segundo-sopro/arte/correntes';
import { DA_CORRENTE, DO_JEITO, TEXTOS_DOS_PODERES } from '@segundo-sopro/historia';
import { enderecar, fotografar, lerFoto } from '@segundo-sopro/rede';
import catalogo from '../../../../docs/conteudo/poderes.json' with { type: 'json' };
import { carregarImagem, type Arte } from '../arte/carregar.ts';
import { pixelsDoQuadro, quadroDe } from '../arte/folha.ts';
import guia from '../arte/imagens/guia.json' with { type: 'json' };
import { desenharSombra } from '../arte/sombra.ts';
import { desenharAvisos } from '../avisos.ts';
import { criarCenario } from '../cenario.ts';
import { criarControles } from '../controles.ts';
import { criarEfeitos } from '../efeitos.ts';
import { criarInimigos } from '../inimigos.ts';
import { criarMarcas } from '../marcas.ts';
import { criarMira } from '../mira.ts';
import { paraTela } from '../projecao.ts';
import { criarProjeteis } from '../projeteis.ts';
import { animarHeroi, ROUPA_DA_ARMA } from '../quadros.ts';
import { criarVista, mostrar } from '../rede/vista.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites, uFuro } from '../sprites.ts';
import { criarTela } from '../tela.ts';
import { criarZonas } from '../zonas.ts';
import { criarSom } from '../som/index.ts';
import { criarDesenhoDosPoderes } from './desenho.ts';
import { carregarTintas } from './tintas.ts';
import { CENAS, criarPalco } from './roteiro.ts';

// A arena dos poderes: a luta e o desenho do jogo, rodando sozinhos no navegador, sem servidor e sem conta.

const IMAGENS = import.meta.glob<string>(
  '../arte/imagens/{guardiao,cacador,arcanista,rato,espantalho,desertor,lobo,rezadeira,capitao,sussurro,choro,carrasco,labaredas,explosao,flechas,bolasDeFogo,lagrima,chuva,chao,muros,cercas,feno,trigo,enfeites,corvo,semente,espinhos,sino,gelo,lua,poco,jorro,bafo,clarao,iconesDePoderes}.png',
  { query: '?inline', import: 'default', eager: true },
);

/** As imagens vêm dentro da página: não há nada para buscar. */
async function carregar(): Promise<Arte> {
  const deDentro = async (endereco: string) => {
    if (!endereco.startsWith('data:')) return fetch(endereco);
    return new Response(Uint8Array.from(atob(endereco.slice(endereco.indexOf(',') + 1)), (c) => c.charCodeAt(0)));
  };
  const nomes = (Object.keys(guia) as (keyof typeof guia)[]).filter((nome) => IMAGENS[`../arte/imagens/${nome}.png`]);
  const folhas = await Promise.all(nomes.map(async (nome) => [nome, await carregarImagem(nome, IMAGENS[`../arte/imagens/${nome}.png`]!, deDentro)] as const));
  return Object.fromEntries(folhas) as Arte;
}

const TECLAS = ['Botão direito', 'Q', 'E', 'R'] as const;
const CODIGOS: Record<string, number> = { KeyQ: 1, KeyE: 2, KeyR: 3 };
const NO_COMECO: IdDePoder[] = ['poco', 'fio', 'aurora', 'sombra'];
/** Quantos inimigos ficam em volta de quem joga. */
const QUANTOS = 30;
const achar = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;

iniciar().catch((erro: unknown) => {
  console.error(erro);
  achar('carregando').textContent = 'A arena não conseguiu abrir. Ela precisa de WebGL 2: atualize o navegador e ligue a aceleração de vídeo.';
});

async function iniciar(): Promise<void> {
  const arte = await carregar();
  const som = criarSom();
  som.volume(0.6);
  const tela = criarTela(achar<HTMLCanvasElement>('jogo'), 400);
  const controles = criarControles(tela);
  const marcas = criarMarcas();
  const inimigos = criarInimigos(arte);
  const projeteis = criarProjeteis(arte);
  const zonas = criarZonas(arte);
  const efeitos = criarEfeitos(arte);
  const dosPoderes = criarDesenhoDosPoderes(arte, tela, await carregarTintas(), { inimigos, som });
  tela.depoisDeDesenhar(dosPoderes.revelar);
  const cenario = criarCenario(ARENA_DE_HALMERE, arte);
  const mira = criarMira();
  const corpos = Object.values(ROUPA_DA_ARMA).map((linha) => ({ linha, corpo: new LoteDeSprites(arte[linha], 1) }));
  const silhuetas = corpos.map(({ corpo }) => corpo.criarSilhueta('#2bbcb4'));
  const sombra = new LoteDeSprites(desenharSombra(16), 1, { transparente: true });
  const animar = animarHeroi(arte);
  tela.cena.add(marcas.grupo, cenario.grupo, inimigos.grupo, projeteis.grupo, zonas.grupo, efeitos.grupo, dosPoderes.grupo, mira.malha, sombra.malha, ...corpos.map((c) => c.corpo.malha), ...silhuetas);

  let mundo = criarMundo();
  let jogador: Jogador = entrar(mundo);
  let vista = criarVista(mundo.arena, lerFoto(enderecar(fotografar(mundo, 1, []), jogador, 0)));
  let assistindo = true;
  let qual: IdDePoder = 'corvos';
  let tempo = 0;
  let passaSozinho = true;
  let sorteio = 1;
  const escolhidos = [...NO_COMECO];
  let espaco = 0;
  const presos = [false, false, false, false];

  /** Aqui qualquer poder entra em qualquer botão: é para experimentar. */
  function cintosDe(quais: readonly (IdDePoder | undefined)[]): Cintos {
    const cinto = Object.fromEntries(quais.flatMap((id, i) => (id ? [[BOTOES_DE_PODER[i]!, id]] : [])));
    return [cinto, cinto, cinto];
  }

  // --- Palco ---------------------------------------------------------------------------------------

  function montarPalco(conjunto: 1 | 2 | 3, quais: readonly (IdDePoder | undefined)[], longe = 7): void {
    mundo = criarMundo(ARENA_DE_HALMERE, ++sorteio);
    jogador = entrar(mundo, { conjunto, x: 0, z: 1, cintos: cintosDe(quais) });
    for (let i = 0; i < 24; i++) chegar(longe + (i % 3) * 1.7, i / 24);
    for (const parte of [inimigos, zonas, efeitos, dosPoderes]) parte.limpar();
    vista = criarVista(mundo.arena, lerFoto(enderecar(fotografar(mundo, sorteio % 200, []), jogador, 0)));
    const { x, y } = paraTela(jogador.x, jogador.z);
    tela.irPara(x, y + 4);
  }

  function chegar(longe: number, volta = Math.random()): void {
    const a = volta * Math.PI * 2;
    const limite = ARENA_DE_HALMERE.meiaLargura - 1;
    const prender = (v: number) => Math.max(-limite, Math.min(limite, v));
    const sorte = Math.random();
    const tipo = sorte < 0.82 ? 'rato' : sorte < 0.92 || assistindo ? 'lobo' : sorte < 0.97 ? 'espantalho' : 'arqueiro';
    const inimigo = surgir(mundo, tipo, prender(jogador.x + Math.sin(a) * longe), prender(jogador.z + Math.cos(a) * longe));
    // Um pouco mais duros do que no jogo, para dar tempo de ver o poder agir
    inimigo.vida = inimigo.vidaMaxima = inimigo.vida * 1.9;
  }

  function passar(comandos: Comandos, botoes: boolean[]): void {
    jogador.vida = vidaMaxima(jogador);
    jogador.sopro = Math.min(soproMaximo(jogador), jogador.sopro + (assistindo ? 5 : 0.45));
    if (assistindo) jogador.invulneravel = 0.1;
    avancar(mundo, { [jogador.id]: { ...comandos, presos: botoes.reduce((bits, preso, i) => bits | (preso ? 1 << i : 0), 0) } });
    if (mundo.inimigos.length < (assistindo ? 22 : QUANTOS) && mundo.passo % 9 === 0) chegar(assistindo ? 10.5 : 13);
    mostrar(vista, lerFoto(enderecar(fotografar(mundo, sorteio % 200, []), jogador, 0)));
    vista.jogador = jogador;
    for (const evento of mundo.eventos) contar(evento);
  }

  function contar(evento: Evento): void {
    inimigos.ouvir(evento);
    efeitos.ouvir(evento, jogador);
    if (evento.tipo === 'semSopro' && !assistindo) avisar('Falta Sopro');
    if (evento.tipo === 'poder') {
      dosPoderes.ouvir(evento.que, jogador);
      if (evento.que.tipo === 'naoDeu' && !assistindo) avisar('Aponte para um inimigo mais perto');
    }
    if (evento.tipo === 'impacto' || evento.tipo === 'explosao') tela.tremer(3);
  }

  // --- Página --------------------------------------------------------------------------------------

  const barra = achar('poderes');
  const quadrinhos = new Map<IdDePoder, HTMLButtonElement>();
  for (const id of PODERES_EM_ORDEM) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.append(icone(id));
    const nome = document.createElement('span');
    nome.textContent = PODERES[id].nome;
    botao.append(nome);
    botao.style.setProperty('--cor', CORES_DA_CORRENTE[PODERES[id].corrente][3]);
    botao.addEventListener('click', () => {
      botao.blur();
      if (assistindo) {
        passaSozinho = false;
        return comecarCena(id);
      }
      por(id);
    });
    quadrinhos.set(id, botao);
    barra.append(botao);
  }

  function icone(id: IdDePoder): HTMLCanvasElement {
    const folha = arte.iconesDePoderes;
    const desenho = document.createElement('canvas');
    [desenho.width, desenho.height] = [folha.larguraDoQuadro, folha.alturaDoQuadro];
    desenho.getContext('2d')!.putImageData(new ImageData(pixelsDoQuadro(folha, quadroDe(folha, id)), folha.larguraDoQuadro), 0, 0);
    desenho.setAttribute('aria-hidden', 'true');
    return desenho;
  }

  const espacos = TECLAS.map((tecla, i) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.addEventListener('click', () => {
      botao.blur();
      espaco = i;
      atualizarPagina();
    });
    botao.dataset['tecla'] = tecla;
    achar('espacos').append(botao);
    const cobre = document.createElement('i');
    return { botao, cobre };
  });

  function por(id: IdDePoder): void {
    const antes = escolhidos.indexOf(id);
    if (antes >= 0) escolhidos[antes] = escolhidos[espaco]!;
    escolhidos[espaco] = id;
    vestir(mundo, jogador.id, conjuntosIniciais(), undefined, cintosDe(escolhidos));
    qual = id;
    atualizarPagina();
  }

  function atualizarPagina(): void {
    const ficha = fichaDoPoder(qual);
    const { tipo, faz, truque } = TEXTOS_DOS_PODERES[qual]!;
    achar('nome').textContent = ficha.nome;
    achar('sobre').textContent = `${tipo} · ${DA_CORRENTE[ficha.corrente]} · ${DO_JEITO[ficha.jeito]}`;
    achar('faz').textContent = faz;
    achar('truque').textContent = truque;
    achar('cartao').style.setProperty('--cor', CORES_DA_CORRENTE[ficha.corrente][3]);
    for (const [id, botao] of quadrinhos) {
      botao.setAttribute('aria-pressed', String(id === qual));
      botao.toggleAttribute('data-posto', !assistindo && escolhidos.includes(id));
    }
    document.body.toggleAttribute('data-jogando', !assistindo);
    achar('modo').textContent = assistindo ? 'Jogar agora' : 'Ver sozinho';
    espacos.forEach(({ botao, cobre }, i) => {
      const id = escolhidos[i]!;
      botao.setAttribute('aria-pressed', String(i === espaco));
      botao.setAttribute('aria-label', `${TECLAS[i]}: ${PODERES[id].nome}. Clique para trocar.`);
      const tecla = document.createElement('kbd');
      tecla.textContent = TECLAS[i]!;
      botao.replaceChildren(icone(id), cobre, tecla);
    });
  }

  let sumir = 0;
  function avisar(texto: string): void {
    const aviso = achar('aviso');
    aviso.textContent = texto;
    aviso.hidden = false;
    clearTimeout(sumir);
    sumir = window.setTimeout(() => (aviso.hidden = true), 1100);
  }

  function comecarCena(id: IdDePoder): void {
    qual = id;
    tempo = 0;
    const { conjunto, junto = [], longe } = CENAS[id];
    montarPalco(conjunto, [id, ...junto], longe);
    atualizarPagina();
  }

  function jogar(): void {
    if (!assistindo) return;
    assistindo = false;
    escolhidos[0] = qual;
    for (let i = 1; i < 4; i++) if (escolhidos[i] === qual) escolhidos[i] = NO_COMECO.find((id) => !escolhidos.includes(id)) ?? 'lua';
    // Todos combinam com o cajado
    montarPalco(3, escolhidos);
    espaco = 0;
    atualizarPagina();
  }
  function assistir(): void {
    assistindo = true;
    passaSozinho = true;
    comecarCena(qual);
  }

  achar('modo').addEventListener('click', (e) => {
    (e.currentTarget as HTMLElement).blur();
    if (assistindo) jogar();
    else assistir();
  });
  const lista = achar<HTMLDialogElement>('catalogo');
  achar('abrirCatalogo').addEventListener('click', () => lista.showModal());
  achar('fecharCatalogo').addEventListener('click', () => lista.close());
  encherCatalogo();

  addEventListener('keydown', (e) => {
    if (lista.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) jogar();
    const botao = CODIGOS[e.code];
    if (botao !== undefined) presos[botao] = true;
  });
  addEventListener('keyup', (e) => {
    const botao = CODIGOS[e.code];
    if (botao !== undefined) presos[botao] = false;
  });
  addEventListener('mousedown', (e) => {
    if (e.button === 2 && e.target instanceof HTMLCanvasElement) presos[0] = true;
  });
  addEventListener('mouseup', (e) => {
    if (e.button === 2) presos[0] = false;
  });
  addEventListener('blur', () => presos.fill(false));

  /** Todos os poderes pensados, separados por corrente. */
  function encherCatalogo(): void {
    const quantos = catalogo.poderes.length;
    achar('abrirCatalogo').textContent = `Os ${quantos} poderes`;
    achar('tituloDoCatalogo').textContent = `Os ${quantos} poderes pensados até agora`;
    const prontos = new Set(Object.values(PODERES).map((p) => p.nome as string));
    const onde = achar('listaDoCatalogo');
    for (const corrente of Object.keys(DA_CORRENTE) as (keyof typeof DA_CORRENTE)[]) {
      const parte = document.createElement('section');
      const titulo = document.createElement('h3');
      titulo.textContent = DA_CORRENTE[corrente];
      parte.style.setProperty('--cor', CORES_DA_CORRENTE[corrente][3]);
      const itens = document.createElement('ul');
      for (const poder of catalogo.poderes.filter((p) => p.corrente === corrente)) {
        const item = document.createElement('li');
        const nome = document.createElement('strong');
        nome.textContent = poder.nome;
        const tipo = document.createElement('small');
        tipo.textContent = `${poder.tipo} · ${poder.usa}` + (prontos.has(poder.nome) ? ' · já dá para usar aqui' : '');
        item.toggleAttribute('data-pronto', prontos.has(poder.nome));
        const faz = document.createElement('p');
        faz.textContent = poder.faz;
        const tela = document.createElement('p');
        tela.className = 'tela';
        tela.textContent = `Na tela: ${poder.tela}`;
        const onde = document.createElement('small');
        onde.textContent = `${poder.armas}. Onde se acha: ${poder.onde}.`;
        item.append(nome, tipo, faz, tela, onde);
        itens.append(item);
      }
      parte.append(titulo, itens);
      onde.append(parte);
    }
  }

  // --- Quadro --------------------------------------------------------------------------------------

  const relogio = criarRelogio();
  let anterior = performance.now();
  const medida = { quadros: 0, tempo: 0, fps: 0 };

  function simular(passos: number): void {
    for (let i = 0; i < passos; i++) {
      if (!assistindo) {
        // O mouse e as teclas contam por aqui, e não pelos botões do jogo
        passar({ ...controles.ler(), principal: false, suprema: false, peito: false, elmo: false, quarto: false }, [...presos]);
        continue;
      }
      tempo += 1 / 60;
      const cena = CENAS[qual];
      if (tempo > cena.dura) {
        const proximo = PODERES_EM_ORDEM[(PODERES_EM_ORDEM.indexOf(qual) + 1) % PODERES_EM_ORDEM.length]!;
        comecarCena(passaSozinho ? proximo : qual);
      }
      const { botoes = [], ...feito } = CENAS[qual].atuar(tempo, criarPalco(mundo, jogador));
      const comandos = { ...PARADO, miraX: jogador.miraX, miraZ: jogador.miraZ, ...feito };
      passar(comandos, botoes);
    }
  }

  function quadro(agora: number): void {
    requestAnimationFrame(quadro);
    const duracao = Math.max(0, agora - anterior);
    anterior = agora;
    if (lista.open) return;
    const segundos = Math.min(duracao / 1000, 0.1);
    const passos = relogio.avancar(duracao / 1000);
    if (assistindo) controles.ler();
    simular(passos);
    const fracao = relogio.fracao();
    const meu = jogador.poderes;
    marcas.limpar();
    desenharAvisos(vista, marcas);
    inimigos.atualizar(vista, fracao, segundos, marcas);
    projeteis.atualizar(vista, fracao, segundos, efeitos);
    zonas.atualizar(vista, fracao, segundos, marcas, efeitos);
    efeitos.atualizar(jogador, segundos, marcas);
    const x = jogador.xAnterior + (jogador.x - jogador.xAnterior) * fracao;
    const z = jogador.zAnterior + (jogador.z - jogador.zAnterior) * fracao;
    const p = paraTela(x, z);
    tela.seguir(p.x, p.y + 4, segundos);
    dosPoderes.atualizar(vista, fracao, segundos, marcas);
    marcas.enviar();

    const numero = animar(jogador, segundos);
    for (const { linha, corpo } of corpos) {
      corpo.limpar();
      if (meu.lobo <= 0 && linha === ROUPA_DA_ARMA[jogador.equipamento.arma]) corpo.por(p.x, p.y, numero, p.y);
      corpo.enviar();
    }
    sombra.limpar();
    if (meu.lobo <= 0) sombra.por(p.x, p.y, 0, CAMADA_DAS_SOMBRAS);
    sombra.enviar();
    mira.malha.visible = !assistindo;
    mira.atualizar(p.x, p.y, jogador.olharX, jogador.olharZ);
    uFuro.value.set(p.x, p.y - 34, p.y);
    cenario.atualizar(segundos);
    tela.desenhar();
    mostrarUsos();
    achar('carregando').hidden = true;

    medida.quadros++;
    medida.tempo += duracao;
    if (medida.tempo > 1000) Object.assign(medida, { fps: Math.round((medida.quadros * 1000) / medida.tempo), quadros: 0, tempo: 0 });
  }

  function mostrarUsos(): void {
    achar('andou').style.transform = `scaleX(${assistindo ? Math.min(1, tempo / CENAS[qual].dura) : 0})`;
    if (assistindo) return;
    const meu = jogador.poderes;
    espacos.forEach(({ cobre }, i) => {
      const id = escolhidos[i]!;
      const uso = meu.usos[id];
      const { recarga } = fichaDoPoder(id);
      const falta = uso && uso.cargas <= 0 ? Math.max(0, uso.recarga / recarga) : 0;
      cobre.style.transform = `scaleY(${falta})`;
      const ligado = (id === 'inverno' && meu.inverno) || (id === 'pele' && meu.lobo > 0) || (id === 'sombra' && meu.sombra > 0);
      cobre.parentElement?.toggleAttribute('data-ligado', ligado);
    });
    achar('sopro').style.transform = `scaleX(${jogador.sopro / soproMaximo(jogador)})`;
  }

  const pedida = new URLSearchParams(location.search).get('poder') as IdDePoder | null;
  if (pedida && pedida in PODERES) passaSozinho = false;
  comecarCena(pedida && pedida in PODERES ? pedida : 'corvos');
  requestAnimationFrame(quadro);
  Object.assign(window, { arena: { medida, comecarCena, jogar, get mundo() { return mundo; }, get poderes() { return mundo.poderes; }, get tempo() { return tempo; } } });
}

const PARADO: Comandos = { moverX: 0, moverZ: 0, miraX: 0, miraZ: 0, atacar: false, principal: false, suprema: false, peito: false, elmo: false, quarto: false, presos: 0, botas: false, beber: false, conjunto: 0 };
