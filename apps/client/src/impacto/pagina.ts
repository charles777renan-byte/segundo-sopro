import {
  ARENA_DE_HALMERE, avancar, BOTOES_DE_PODER, criarMundo, criarRelogio, entrar, fichaDoPoder, PODERES, soproMaximo, surgir, vidaMaxima,
  type Cintos, type Comandos, type Evento, type IdDePoder, type Jogador,
} from '@segundo-sopro/sim';
import { CORES_DA_CORRENTE } from '@segundo-sopro/arte/correntes';
import { enderecar, fotografar, lerFoto } from '@segundo-sopro/rede';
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
import { criarDesenhoDosPoderes } from '../poderes/desenho.ts';
import { CENAS, criarPalco } from '../poderes/roteiro.ts';
import { paraTela } from '../projecao.ts';
import { criarProjeteis } from '../projeteis.ts';
import { animarHeroi, ROUPA_DA_ARMA } from '../quadros.ts';
import { criarVista, mostrar } from '../rede/vista.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites, uFuro } from '../sprites.ts';
import { criarTela } from '../tela.ts';
import { criarZonas } from '../zonas.ts';
import { criarCorte } from './corte.ts';
import { criarEspirito } from './espirito.ts';
import { bytesDe, carregarAmostra } from './imagens.ts';
import { criarNanquim } from './nanquim.ts';
import { Palco, type Direcao } from './palco.ts';
import { criarSom } from './som.ts';

// Três direções de visual e impacto para os mesmos quatro poderes, com a de hoje ao lado. A luta é a do jogo e
// é igual em todas: só muda o que se vê e se ouve.

const IMAGENS = import.meta.glob<string>(
  '../arte/imagens/{guardiao,cacador,arcanista,rato,espantalho,desertor,lobo,rezadeira,capitao,sussurro,choro,carrasco,labaredas,explosao,flechas,bolasDeFogo,lagrima,chuva,chao,muros,cercas,feno,trigo,enfeites,corvo,semente,espinhos,sino,gelo,lua,poco,jorro,bafo,clarao,iconesDePoderes}.png',
  { query: '?inline', import: 'default', eager: true },
);
async function carregar(): Promise<Arte> {
  const deDentro = async (endereco: string) => new Response(bytesDe(endereco));
  const nomes = (Object.keys(guia) as (keyof typeof guia)[]).filter((nome) => IMAGENS[`../arte/imagens/${nome}.png`]);
  return Object.fromEntries(await Promise.all(nomes.map(async (nome) => [nome, await carregarImagem(nome, IMAGENS[`../arte/imagens/${nome}.png`]!, deDentro)] as const))) as Arte;
}

const DIRECOES = {
  hoje: { nome: 'Hoje', tecla: 'Z', ideia: 'Como está no jogo agora.' },
  nanquim: { nome: 'Nanquim', tecla: 'X', ideia: 'A luta vira quadrinho: tinta grossa, branco de papel e uma cor só. O golpe forte carimba a tela inteira, e o chão fica manchado.' },
  espirito: { nome: 'Espírito', tecla: 'C', ideia: 'O poder é alguém: uma criatura enorme de Sopro aparece e bate com o corpo. Inimigo voa alto, pedra salta, o chão quebra.' },
  corte: { nome: 'Um só corte', tecla: 'V', ideia: 'A luz apaga e uma linha fina passa. Quem foi cortado para no lugar. Um instante de silêncio, e tudo se abre ao mesmo tempo.' },
} as const;
type NomeDaDirecao = keyof typeof DIRECOES;
const QUATRO = ['fio', 'lua', 'aurora', 'corvos'] as const satisfies readonly IdDePoder[];
type Poder = (typeof QUATRO)[number];
const TECLAS = ['Botão direito', 'Q', 'E', 'R'] as const;
const CODIGOS: Record<string, number> = { KeyQ: 1, KeyE: 2, KeyR: 3 };
const DAS_DIRECOES: Record<string, NomeDaDirecao> = { KeyZ: 'hoje', KeyX: 'nanquim', KeyC: 'espirito', KeyV: 'corte' };
const QUANTOS = 50;
/** Aqui a recarga é curta: é para experimentar, e não para vencer. */
const MAIOR_RECARGA = 1.6;
const PARADO: Comandos = { moverX: 0, moverZ: 0, miraX: 0, miraZ: 0, atacar: false, principal: false, suprema: false, peito: false, elmo: false, quarto: false, presos: 0, botas: false, beber: false, conjunto: 0 };
const achar = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const pedido = new URLSearchParams(location.search);

iniciar().catch((erro: unknown) => {
  console.error(erro);
  achar('carregando').textContent = 'A arena não conseguiu abrir. Ela precisa de WebGL 2: atualize o navegador e ligue a aceleração de vídeo.';
});

async function iniciar(): Promise<void> {
  const [arte, novas] = await Promise.all([carregar(), carregarAmostra()]);
  const tela = criarTela(achar<HTMLCanvasElement>('jogo'), 400);
  const controles = criarControles(tela);
  const marcas = criarMarcas();
  // Os avisos dos inimigos ficam por cima de todo efeito: o perigo nunca se perde
  const avisos = criarMarcas();
  avisos.grupo.children.forEach((malha) => (malha.renderOrder = 20));
  const inimigos = criarInimigos(arte);
  const projeteis = criarProjeteis(arte);
  const zonas = criarZonas(arte);
  const efeitos = criarEfeitos(arte);
  const deHoje = criarDesenhoDosPoderes(arte, tela);
  const som = criarSom();
  const palco = new Palco(arte, novas, tela, som, efeitos);
  const novasDirecoes: Record<Exclude<NomeDaDirecao, 'hoje'>, Direcao> = { nanquim: criarNanquim(palco), espirito: criarEspirito(palco), corte: criarCorte(palco) };
  const cenario = criarCenario(ARENA_DE_HALMERE, arte);
  const mira = criarMira();
  const corpos = Object.values(ROUPA_DA_ARMA).map((linha) => ({ linha, corpo: new LoteDeSprites(arte[linha], 1), claro: new LoteDeSprites(arte[linha], 1, { porCima: 0 }) }));
  // Nenhum efeito cobre quem joga
  for (const { claro } of corpos) claro.malha.renderOrder = 15;
  const silhuetas = corpos.map(({ corpo }) => corpo.criarSilhueta('#2bbcb4'));
  const sombra = new LoteDeSprites(desenharSombra(16), 1, { transparente: true });
  let animar = animarHeroi(arte);
  tela.cena.add(
    marcas.grupo, avisos.grupo, cenario.grupo, inimigos.grupo, projeteis.grupo, zonas.grupo, efeitos.grupo, deHoje.grupo, palco.grupo, mira.malha, sombra.malha,
    ...corpos.flatMap((c) => [c.corpo.malha, c.claro.malha]), ...silhuetas,
  );
  let placa: Parameters<Palco['revelar']>[0] | undefined;
  tela.antesDeDesenhar((renderizador) => (placa = renderizador));

  let sorteio = 1;
  let semente = 1;
  /** Um sorteio que se repete: a mesma cena começa igual nas quatro direções. */
  const sortear = (): number => {
    semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
    return semente / 4294967296;
  };
  let mundo = criarMundo();
  let jogador: Jogador = entrar(mundo);
  let vista = criarVista(mundo.arena, lerFoto(enderecar(fotografar(mundo, 1, []), jogador, 0)));
  let direcao: NomeDaDirecao = lerDirecao(pedido.get('so') ?? pedido.get('direcao')) ?? 'nanquim';
  let qual: Poder = QUATRO.find((p) => p === pedido.get('poder')) ?? 'fio';
  let assistindo = true;
  let tempo = 0;
  let parada = false;
  const presos = [false, false, false, false];
  const atual = (): Direcao | undefined => (direcao === 'hoje' ? undefined : novasDirecoes[direcao]);

  function lerDirecao(nome: string | null): NomeDaDirecao | undefined {
    return nome && nome in DIRECOES ? (nome as NomeDaDirecao) : undefined;
  }

  // --- Palco ---------------------------------------------------------------------------------------

  function montar(conjunto: 1 | 2 | 3, quais: readonly IdDePoder[], longe: number): void {
    semente = 7 + QUATRO.indexOf(qual) * 1000;
    const cinto = Object.fromEntries(quais.map((id, i) => [BOTOES_DE_PODER[i]!, id]));
    mundo = criarMundo(ARENA_DE_HALMERE, semente);
    jogador = entrar(mundo, { conjunto, x: 0, z: 1, cintos: [cinto, cinto, cinto] satisfies Cintos });
    for (let i = 0; i < 40; i++) chegar(longe + (i % 4) * 1.4, i / 40);
    limpar();
    vista = criarVista(mundo.arena, lerFoto(enderecar(fotografar(mundo, ++sorteio % 200, []), jogador, 0)));
    animar = animarHeroi(arte);
  }
  function limpar(): void {
    const { x, y } = paraTela(jogador.x, jogador.z);
    for (const parte of [inimigos, zonas, efeitos, deHoje, ...Object.values(novasDirecoes)]) parte.limpar();
    palco.limpar(x, y + 4);
    tela.irPara(x, y + 4);
  }

  function chegar(longe: number, volta = sortear()): void {
    const a = volta * Math.PI * 2;
    const limite = ARENA_DE_HALMERE.meiaLargura - 1;
    const prender = (v: number) => Math.max(-limite, Math.min(limite, v));
    const sorte = sortear();
    const tipo = sorte < 0.78 ? 'rato' : sorte < 0.86 ? 'lobo' : sorte < 0.94 ? 'espantalho' : 'arqueiro';
    surgir(mundo, tipo, prender(jogador.x + Math.sin(a) * longe), prender(jogador.z + Math.cos(a) * longe));
  }

  function passar(comandos: Comandos, botoes: readonly boolean[]): void {
    jogador.vida = vidaMaxima(jogador);
    jogador.sopro = Math.min(soproMaximo(jogador), jogador.sopro + (assistindo ? 5 : 0.6));
    for (const uso of Object.values(jogador.poderes.usos)) uso.recarga = Math.min(uso.recarga, MAIOR_RECARGA);
    if (assistindo) jogador.invulneravel = 0.1;
    avancar(mundo, { [jogador.id]: { ...comandos, presos: botoes.reduce((bits, preso, i) => bits | (preso ? 1 << i : 0), 0) } });
    if (mundo.inimigos.length < (assistindo ? 40 : QUANTOS) && mundo.passo % 5 === 0) chegar(assistindo ? 10.5 : 12);
    mostrar(vista, lerFoto(enderecar(fotografar(mundo, sorteio % 200, []), jogador, 0)));
    vista.jogador = jogador;
    for (const e of mundo.eventos) {
      if (e.tipo === 'semSopro' && !assistindo) avisar('Falta Sopro');
      if (e.tipo === 'poder' && e.que.tipo === 'naoDeu' && !assistindo) avisar('Aponte para um inimigo mais perto');
    }
    const nova = atual();
    if (nova) nova.ouvir(mundo.eventos, jogador);
    else mundo.eventos.forEach(contarHoje);
  }
  function contarHoje(e: Evento): void {
    inimigos.ouvir(e);
    efeitos.ouvir(e, jogador);
    if (e.tipo === 'poder') deHoje.ouvir(e.que, jogador);
    if (e.tipo === 'impacto' || e.tipo === 'explosao') tela.tremer(3);
  }

  // --- Página --------------------------------------------------------------------------------------

  const daDirecao = new Map<NomeDaDirecao, HTMLButtonElement>();
  for (const [id, { nome, tecla }] of Object.entries(DIRECOES) as [NomeDaDirecao, (typeof DIRECOES)[NomeDaDirecao]][]) {
    const botao = criarBotao(() => escolher(id), nome, tecla);
    daDirecao.set(id, botao);
    achar('direcoes').append(botao);
  }
  const doPoder = QUATRO.map((id, i) => {
    const botao = criarBotao(() => {
      if (!assistindo) return;
      cena(id);
    });
    const folha = arte.iconesDePoderes;
    const desenho = document.createElement('canvas');
    [desenho.width, desenho.height] = [folha.larguraDoQuadro, folha.alturaDoQuadro];
    desenho.getContext('2d')!.putImageData(new ImageData(pixelsDoQuadro(folha, quadroDe(folha, id)), folha.larguraDoQuadro), 0, 0);
    const nome = document.createElement('strong');
    nome.textContent = PODERES[id].nome;
    const tecla = document.createElement('kbd');
    tecla.textContent = TECLAS[i]!;
    const cobre = document.createElement('i');
    botao.append(desenho, nome, tecla, cobre);
    botao.style.setProperty('--cor', CORES_DA_CORRENTE[PODERES[id].corrente][3]);
    achar('poderes').append(botao);
    return { id, botao, cobre };
  });

  function criarBotao(clicar: () => void, texto = '', tecla?: string): HTMLButtonElement {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = texto;
    if (tecla) {
      const k = document.createElement('kbd');
      k.textContent = tecla;
      botao.append(k);
    }
    botao.addEventListener('click', () => {
      botao.blur();
      clicar();
    });
    return botao;
  }

  function escolher(nome: NomeDaDirecao): void {
    direcao = nome;
    // Assistindo, a cena recomeça: dá para ver o mesmo golpe de outro jeito
    if (assistindo) cena(qual);
    else limpar();
    atualizarPagina();
  }
  function cena(id: Poder): void {
    qual = id;
    tempo = 0;
    const { conjunto, longe = 6 } = CENAS[id];
    montar(conjunto, [id], Math.min(longe, 6));
    atualizarPagina();
  }
  function jogar(): void {
    if (!assistindo) return;
    assistindo = false;
    montar(3, QUATRO, 7);
    atualizarPagina();
  }

  function atualizarPagina(): void {
    for (const [id, botao] of daDirecao) botao.setAttribute('aria-pressed', String(id === direcao));
    achar('ideia').textContent = DIRECOES[direcao].ideia;
    for (const { id, botao } of doPoder) botao.setAttribute('aria-pressed', String(assistindo && id === qual));
    achar('modo').textContent = assistindo ? 'Jogar agora' : 'Ver sozinho';
    achar('ajuda').textContent = assistindo ? 'As cenas tocam sozinhas. Clique em um poder para rever o golpe.' : 'WASD anda, botão esquerdo ataca, Espaço esquiva. Segure o E para carregar a Lança. Z, X, C e V trocam o visual no meio da luta.';
    achar('ideia').hidden = !assistindo;
    achar('comparar').hidden = direcao === 'hoje';
  }

  let sumir = 0;
  function avisar(texto: string): void {
    achar('aviso').textContent = texto;
    achar('aviso').hidden = false;
    clearTimeout(sumir);
    sumir = window.setTimeout(() => (achar('aviso').hidden = true), 1100);
  }

  /** A mesma cena duas vezes, uma com o visual de hoje. Cada metade é esta página, aberta só para isso. */
  function comparar(): void {
    parada = true;
    som.ligar(false);
    mostrarSom();
    const lado = achar('lado');
    lado.hidden = false;
    const metades = (['hoje', direcao] as const).map((nome) => {
      const metade = document.createElement('iframe');
      metade.title = DIRECOES[nome].nome;
      metade.src = `${location.pathname}?so=${nome}&poder=${qual}`;
      return metade;
    });
    const voltar = () => {
      clearTimeout(desiste);
      lado.replaceChildren();
      lado.hidden = true;
      parada = false;
      removeEventListener('message', pronta);
    };
    const fechar = criarBotao(voltar, 'Fechar a comparação');
    // Há lugares que não deixam uma página abrir outra dentro dela
    const desiste = window.setTimeout(() => {
      voltar();
      avisar('Aqui o lado a lado não abre. Use Z para ver como é hoje.');
    }, 15000);
    // As duas esperam uma pela outra, para o golpe sair junto
    let prontas = 0;
    const pronta = (e: MessageEvent) => {
      if (e.data !== 'pronta' || !metades.some((m) => m.contentWindow === e.source)) return;
      if (++prontas < 2) return;
      clearTimeout(desiste);
      for (const m of metades) m.contentWindow!.postMessage('comecar', '*');
    };
    addEventListener('message', pronta);
    lado.replaceChildren(...metades, fechar);
  }
  const mostrarSom = () => {
    achar('som').textContent = som.ligado ? 'Desligar o som' : 'Ligar o som';
    achar('som').setAttribute('aria-pressed', String(som.ligado));
  };

  achar('som').addEventListener('click', (e) => {
    (e.currentTarget as HTMLElement).blur();
    som.ligar(!som.ligado);
    mostrarSom();
  });
  achar('comparar').addEventListener('click', comparar);
  achar('modo').addEventListener('click', (e) => {
    (e.currentTarget as HTMLElement).blur();
    if (assistindo) {
      som.ligar(true);
      mostrarSom();
      return jogar();
    }
    assistindo = true;
    cena(qual);
  });
  const so = lerDirecao(pedido.get('so'));
  if (so) {
    document.body.toggleAttribute('data-so', true);
    parada = true;
    addEventListener('message', (e) => {
      if (e.data !== 'comecar' || e.source !== parent) return;
      parada = false;
      cena(qual);
    });
  }

  addEventListener('keydown', (e) => {
    if (so || parada || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const outra = DAS_DIRECOES[e.code];
    if (outra) return escolher(outra);
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) jogar();
    const botao = CODIGOS[e.code];
    if (botao !== undefined) presos[botao] = true;
  });
  addEventListener('keyup', (e) => {
    const botao = CODIGOS[e.code];
    if (botao !== undefined) presos[botao] = false;
  });
  addEventListener('mousedown', (e) => void (e.button === 2 && e.target instanceof HTMLCanvasElement && (presos[0] = true)));
  addEventListener('mouseup', (e) => void (e.button === 2 && (presos[0] = false)));
  addEventListener('blur', () => presos.fill(false));

  // --- Quadro --------------------------------------------------------------------------------------

  const relogio = criarRelogio();
  let anterior = performance.now();
  const medida = { quadros: 0, tempo: 0, fps: 0, pior: 0 };
  /** Onde o corpo apareceu por último, para ele não pular quando a pausa do acerto acaba. */
  const fora = { x: 0, z: 0 };
  const visto = { x: 0, z: 0 };

  function simular(passos: number): void {
    for (let i = 0; i < passos; i++) {
      if (!assistindo) {
        passar({ ...controles.ler(), principal: false, suprema: false, peito: false, elmo: false, quarto: false, conjunto: 0 }, presos);
        continue;
      }
      tempo += 1 / 60;
      if (tempo > CENAS[qual].dura) cena(so || manual ? qual : QUATRO[(QUATRO.indexOf(qual) + 1) % QUATRO.length]!);
      const { botoes = [], ...feito } = CENAS[qual].atuar(tempo, criarPalco(mundo, jogador));
      passar({ ...PARADO, miraX: jogador.miraX, miraZ: jogador.miraZ, ...feito }, botoes);
    }
  }

  function desenhar(duracao: number): void {
    const inteiros = Math.min(duracao, 0.1);
    simular(relogio.avancar(duracao));
    const fracao = relogio.fracao();
    const nova = atual();
    const segundos = nova ? palco.andar(inteiros) : inteiros;
    const naNova = nova !== undefined;
    inimigos.grupo.visible = deHoje.grupo.visible = !naNova;
    palco.grupo.visible = avisos.grupo.visible = naNova;
    const [x, z] = [jogador.xAnterior + (jogador.x - jogador.xAnterior) * fracao, jogador.zAnterior + (jogador.z - jogador.zAnterior) * fracao];
    if (naNova && segundos === 0) {
      // A tela para no acerto, e a luta segue por baixo
      Object.assign(fora, { x: visto.x - x, z: visto.z - z });
      tela.desenhar();
      if (placa) palco.revelar(placa);
      return;
    }
    const volta = Math.exp(-18 * segundos);
    Object.assign(fora, { x: naNova ? fora.x * volta : 0, z: naNova ? fora.z * volta : 0 });
    Object.assign(visto, { x: x + fora.x, z: z + fora.z });
    const p = paraTela(visto.x, visto.z);

    marcas.limpar();
    avisos.limpar();
    desenharAvisos(vista, naNova ? avisos : marcas);
    projeteis.atualizar(vista, fracao, segundos, efeitos);
    zonas.atualizar(vista, fracao, segundos, marcas, efeitos);
    efeitos.atualizar(jogador, segundos, marcas);
    if (nova) {
      palco.mover(p.x, p.y + 4, segundos);
      palco.comecar(segundos);
      palco.bando.atualizar(vista.inimigos, fracao, segundos, () => {});
      nova.atualizar(vista, fracao, segundos);
      palco.instantesDeAgora(segundos);
      palco.acabar();
    } else {
      tela.seguir(p.x, p.y + 4, segundos);
      inimigos.atualizar(vista, fracao, segundos, marcas);
      deHoje.atualizar(vista, fracao, segundos, marcas);
    }
    marcas.enviar();
    avisos.enviar();

    const numero = animar(jogador, segundos);
    for (const { linha, corpo, claro } of corpos) {
      corpo.limpar();
      claro.limpar();
      if (linha === ROUPA_DA_ARMA[jogador.equipamento.arma]) {
        corpo.por(p.x, p.y, numero, p.y);
        if (naNova) claro.por(p.x, p.y, numero, p.y + 0.5);
      }
      corpo.enviar();
      claro.enviar();
    }
    sombra.limpar();
    sombra.por(p.x, p.y, 0, CAMADA_DAS_SOMBRAS);
    sombra.enviar();
    mira.malha.visible = !assistindo;
    mira.atualizar(p.x, p.y, jogador.olharX, jogador.olharZ);
    uFuro.value.set(p.x, p.y - 34, p.y);
    cenario.atualizar(segundos);
    tela.desenhar();
    if (nova && placa) palco.revelar(placa);
    mostrarUsos();
  }

  function mostrarUsos(): void {
    achar('sopro').style.transform = `scaleX(${jogador.sopro / soproMaximo(jogador)})`;
    for (const { id, cobre } of doPoder) {
      const uso = jogador.poderes.usos[id];
      const falta = !assistindo && uso && uso.cargas <= 0 ? uso.recarga / Math.min(MAIOR_RECARGA, fichaDoPoder(id).recarga) : 0;
      cobre.style.transform = `scaleY(${Math.max(0, Math.min(1, falta))})`;
    }
  }

  const manual = pedido.has('manual');
  function quadro(agora: number): void {
    requestAnimationFrame(quadro);
    const duracao = Math.max(0, agora - anterior) / 1000;
    anterior = agora;
    if (parada || manual) return;
    const antes = performance.now();
    desenhar(duracao);
    medida.pior = Math.max(medida.pior, performance.now() - antes);
    medida.quadros++;
    medida.tempo += duracao;
    if (medida.tempo > 1) Object.assign(medida, { fps: Math.round(medida.quadros / medida.tempo), quadros: 0, tempo: 0 });
  }

  cena(qual);
  atualizarPagina();
  desenhar(1 / 60);
  achar('carregando').hidden = true;
  if (so) parent.postMessage('pronta', '*');
  requestAnimationFrame(quadro);
  Object.assign(window, {
    impacto: {
      medida, cena, escolher, jogar, palco,
      get mundo() { return mundo; },
      get tempo() { return tempo; },
      /** Anda a cena quadro por quadro até um instante: serve para tirar prints iguais. */
      ate(segundos: number) { while (tempo < segundos) desenhar(1 / 60); },
      passo: () => desenhar(1 / 60),
    },
  });
}
