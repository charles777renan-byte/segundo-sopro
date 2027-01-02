import { ARENA_DE_HALMERE, avancar, cintosDaLuta, criarMundo, criarRelogio, entrar, surgir, vestir, vidaMaxima, type Comandos, type Evento, type Jogador } from '@segundo-sopro/sim';
import { conjuntosDaConta, type NumeroDoConjunto } from '@segundo-sopro/itens';
import { enderecar, fotografar, lerFoto } from '@segundo-sopro/rede';
import { carregarImagem, type Arte } from '../arte/carregar.ts';
import guia from '../arte/imagens/guia.json' with { type: 'json' };
import { desenharSombra } from '../arte/sombra.ts';
import { desenharAvisos } from '../avisos.ts';
import { criarContaRemota } from '../bolsa/conta.ts';
import { criarJanela, criarRecados } from '../bolsa/janela.ts';
import { no } from '../bolsa/pecas.ts';
import { nomeDaArma } from '../bolsa/textos.ts';
import { criarCenario } from '../cenario.ts';
import { criarControles } from '../controles.ts';
import { criarEfeitos } from '../efeitos.ts';
import { criarInimigos } from '../inimigos.ts';
import { criarInterfaceDeLuta } from '../interface/luta.ts';
import { pintarArena } from '../interface/mapa.ts';
import { recortar } from '../interface/pecas.ts';
import { escolherZoom } from '../interface/zoom.ts';
import { criarMarcas } from '../marcas.ts';
import { criarMira } from '../mira.ts';
import { criarDesenhoDosPoderes } from '../poderes/desenho.ts';
import { criarJanelaDosPoderes } from '../poderes/janela.ts';
import { paraTela } from '../projecao.ts';
import { criarProjeteis } from '../projeteis.ts';
import { animarHeroi, ROUPA_DA_ARMA } from '../quadros.ts';
import { criarVista, mostrar } from '../rede/vista.ts';
import { CAMADA_DAS_SOMBRAS, LoteDeSprites, uFuro } from '../sprites.ts';
import { criarTela } from '../tela.ts';
import { criarZonas } from '../zonas.ts';
import { bytesDe, carregarPecas, vestirPagina } from './arte.ts';
import { criarBolsa, type Desenhos } from './bolsa.ts';
import { esconderCartao, escolha } from './comum.ts';
import { criarExemplo } from './dados.ts';
import { criarHud, type Janela } from './hud.ts';
import { criarOpcoes, lerOpcoes } from './opcoes.ts';
import { criarPoderes } from './poderes.ts';

// A amostra da interface repaginada. A luta, as contas e a interface de hoje são as do jogo; a nova fica ao lado,
// e as duas olham para os mesmos dados.

const IMAGENS = import.meta.glob<string>(
  '../arte/imagens/{guardiao,cacador,arcanista,rato,espantalho,desertor,lobo,rezadeira,capitao,sussurro,choro,carrasco,labaredas,explosao,flechas,bolasDeFogo,lagrima,chuva,chao,muros,cercas,feno,trigo,enfeites,corvo,semente,espinhos,sino,gelo,lua,poco,jorro,bafo,clarao,iconesDePoderes,icones,placa,corujas,molduras,quadros,aro,retratos,algarismos,teclas}.png',
  { query: '?inline', import: 'default', eager: true },
);
async function carregar(): Promise<Arte> {
  const deDentro = async (endereco: string) => new Response(bytesDe(endereco));
  const nomes = (Object.keys(guia) as (keyof typeof guia)[]).filter((nome) => IMAGENS[`../arte/imagens/${nome}.png`]);
  return Object.fromEntries(await Promise.all(nomes.map(async (nome) => [nome, await carregarImagem(nome, IMAGENS[`../arte/imagens/${nome}.png`]!, deDentro)] as const))) as Arte;
}
const achar = (id: string) => document.querySelector<HTMLElement>(`#${id}`)!;
const QUANTOS = 16;
const SAQUES = ['presaPequena', 'palhaNegra', 'linho', 'peleCrua', 'cobre', 'ecoFraco'] as const;

iniciar().catch((erro: unknown) => {
  console.error(erro);
  achar('carregando').textContent = 'A amostra não conseguiu abrir. Ela precisa de WebGL 2: atualize o navegador e ligue a aceleração de vídeo.';
});

async function iniciar(): Promise<void> {
  const [arte, pecas] = await Promise.all([carregar(), carregarPecas()]);
  vestirPagina(pecas);
  const exemplo = criarExemplo();
  const opcoes = lerOpcoes();
  const raiz = document.documentElement;
  let nova = new URLSearchParams(location.search).get('versao') !== 'antes';

  // --- A luta ----------------------------------------------------------------------------------------

  const tela = criarTela(document.querySelector<HTMLCanvasElement>('#jogo')!);
  const tremer = tela.tremer;
  tela.tremer = (forca) => void (opcoes.tremor && tremer(forca));
  const controles = criarControles(tela);
  const marcas = criarMarcas();
  const inimigos = criarInimigos(arte);
  const projeteis = criarProjeteis(arte);
  const zonas = criarZonas(arte);
  const efeitos = criarEfeitos(arte);
  const dosPoderes = criarDesenhoDosPoderes(arte, tela);
  const cenario = criarCenario(ARENA_DE_HALMERE, arte);
  const mira = criarMira();
  const corpos = Object.values(ROUPA_DA_ARMA).map((linha) => ({ linha, corpo: new LoteDeSprites(arte[linha], 1) }));
  const silhuetas = corpos.map(({ corpo }) => corpo.criarSilhueta('#2bbcb4'));
  const sombra = new LoteDeSprites(desenharSombra(16), 1, { transparente: true });
  const animar = animarHeroi(arte);
  tela.cena.add(marcas.grupo, cenario.grupo, inimigos.grupo, projeteis.grupo, zonas.grupo, efeitos.grupo, dosPoderes.grupo, mira.malha, sombra.malha, ...corpos.map((c) => c.corpo.malha), ...silhuetas);
  const mundo = criarMundo(ARENA_DE_HALMERE, 77);
  const cintos = () => cintosDaLuta(exemplo.poderes.cintos);
  const jogador: Jogador = entrar(mundo, { conjunto: 1, x: 0, z: 1, conjuntos: conjuntosDaConta(exemplo.conta), cintos: cintos() });
  jogador.ensopado = 1260;
  jogador.oleo = 74;
  const chegar = (longe: number): void => {
    const a = Math.random() * Math.PI * 2;
    const sorte = Math.random();
    const limite = ARENA_DE_HALMERE.meiaLargura - 1;
    const prender = (v: number) => Math.max(-limite, Math.min(limite, v));
    surgir(mundo, sorte < 0.72 ? 'rato' : sorte < 0.84 ? 'lobo' : sorte < 0.94 ? 'espantalho' : 'arqueiro', prender(jogador.x + Math.sin(a) * longe), prender(jogador.z + Math.cos(a) * longe));
  };
  for (let i = 0; i < 10; i++) chegar(8 + (i % 3) * 2);
  const vista = criarVista(mundo.arena, lerFoto(enderecar(fotografar(mundo, 1, []), jogador, 0)));
  const emUso = (): NumeroDoConjunto => jogador.conjunto;
  let pedida: NumeroDoConjunto | 0 = 0;

  // --- A interface de hoje ---------------------------------------------------------------------------

  const luta = criarInterfaceDeLuta(arte);
  luta.usarMapa(pintarArena(arte.chao, mundo.arena));
  const icones = { ...recortar(arte.icones), ...recortar(arte.iconesDePoderes) };
  const retratos = recortar(arte.retratos);
  luta.identificar('Iara', undefined);
  const contarVelha = (): void => velha.receber({ ...exemplo.conta, itens: [...exemplo.conta.itens] });
  const velha = criarContaRemota((chave, pedido) => queueMicrotask(() => {
    velha.responder(chave, exemplo.pedir(pedido));
  }));
  const janelaVelha = criarJanela(achar('janela'), velha, arte, () => ({ oficina: true, loja: true }), () => nova, (n) => retratos[conjuntosDaConta(exemplo.conta)[n - 1]!.equipamento.arma]);
  const poderesVelhos = criarJanelaDosPoderes(achar('dos-poderes'), document.querySelector<HTMLElement>('[data-poderes]')!, achar('achou'), arte, {
    pedir: async (pedido) => exemplo.escolherPoderes(pedido), porQueNao: () => undefined, bloqueada: () => nova, jogador: () => jogador, conjuntos: () => conjuntosDaConta(exemplo.conta), aoAbrir: () => janelaVelha.fechar(),
  });
  const recadoVelho = criarRecados(achar('recados'));
  const nomesDosConjuntos = [...document.querySelectorAll<HTMLElement>('#conjuntos li')];
  achar('missoes').append(
    no('li', { dados: { tipo: 'ato1' } }, no('strong', {}, 'Os ratos do celeiro'), no('span', {}, 'Derrube ratos de celeiro', no('small', {}, ' 7 de 20'))),
    no('li', { dados: { tipo: 'contrato' } }, no('strong', {}, 'Contrato: palha demais'), no('span', {}, 'Leve 20 de Palha negra para Corva', no('small', {}, ' 17 de 20'))),
  );

  // --- A interface nova ------------------------------------------------------------------------------

  const onde = achar('nova');
  const desenhos: Desenhos = {
    icones, materiais: recortar(pecas.materiais), sinais: recortar(pecas.sinais), silhuetas: recortar(pecas.silhuetas),
    corpo: (n) => arte[ROUPA_DA_ARMA[conjuntosDaConta(exemplo.conta)[n - 1]!.equipamento.arma]],
  };
  const aoFechar = (): void => void (document.activeElement instanceof HTMLElement && document.activeElement.blur());
  const aviso = (texto: string): void => hud.aviso(texto);
  const bolsa = criarBolsa(onde, exemplo, desenhos, { emUso, aviso, aoFechar });
  const poderes = criarPoderes(onde, exemplo, icones, { emUso, jogador: () => jogador, aviso, aoFechar });
  const asOpcoes = criarOpcoes(onde, opcoes, { aoMudar: aplicar, aoFechar });
  const janelas = { bolsa, poderes, opcoes: asOpcoes };
  const hud = criarHud(onde, exemplo, desenhos, recortar(pecas.menu), {
    abrir, trocar: (n) => void (pedida = n), escolherPoder: (botao) => (fecharTudo(), poderes.abrirEm(botao)),
  });
  function fecharTudo(): void {
    for (const j of Object.values(janelas)) j.fechar();
  }
  function abrir(qual: Janela): void {
    if (!(qual in janelas)) return hud.aviso('Esta janela ainda não está na amostra. Ela ganha a mesma cara na etapa seguinte.');
    const dela = janelas[qual as keyof typeof janelas];
    const estava = dela.aberta;
    fecharTudo();
    if (!estava) dela.abrir();
  }
  const abertas = (): boolean => (nova ? Object.values(janelas).some((j) => j.aberta) : janelaVelha.aberta || poderesVelhos.aberta);

  const DAS_TECLAS: Readonly<Record<string, Janela>> = { KeyB: 'bolsa', KeyP: 'poderes', KeyT: 'teia', KeyJ: 'diario', KeyM: 'mapa' };
  addEventListener('keydown', (e) => {
    if (!nova || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target instanceof HTMLInputElement) {
      if (nova && e.code === 'Escape' && e.target instanceof HTMLInputElement) e.target.blur();
      return;
    }
    if (e.code === 'Escape') return abertas() ? fecharTudo() : asOpcoes.abrir();
    const qual = DAS_TECLAS[e.code];
    if (qual) abrir(qual);
  });

  // --- Tamanhos e caminhos ---------------------------------------------------------------------------

  const amostra = achar('amostra');
  const quadros = no('p', { classe: 'quadros-novos' });
  onde.append(quadros);
  function aplicar(): void {
    raiz.toggleAttribute('data-nova', nova);
    raiz.dataset['vida'] = opcoes.vida;
    raiz.dataset['bolsa'] = opcoes.bolsa;
    raiz.toggleAttribute('data-sem-missoes', !opcoes.missoes);
    quadros.hidden = !opcoes.quadros;
    hud.porVida(nova ? opcoes.vida : 'canto');
    const [l, a] = [Math.round(innerWidth * devicePixelRatio), Math.round(innerHeight * devicePixelRatio)];
    const normal = escolherZoom(l, a);
    const zoom = nova ? Math.max(1, Math.min(normal + opcoes.interface, Math.floor(l / 400))) : normal;
    const naPagina = (p: number) => `${p / devicePixelRatio}px`;
    raiz.style.setProperty('--p', naPagina(zoom));
    raiz.style.setProperty('--p-grande', naPagina(zoom + Math.max(1, Math.floor(zoom / 2))));
    raiz.style.setProperty('--x-da-barra', naPagina(Math.round((l - 313 * zoom) / 2)));
    // 17 pontos em 1080, 23 em 1440: a letra acompanha a tela, e nunca fica menor que 15
    raiz.style.setProperty('--t', `${Math.max(15, innerHeight / 63.5) * opcoes.letra}px`);
    desenharEscolhas();
    // Em tela estreita o menu faz duas filas: o saque sobe com ele. As janelas começam abaixo da tarja.
    raiz.style.setProperty('--alto-do-menu', `${onde.querySelector<HTMLElement>('.menu-novo')!.offsetHeight}px`);
    raiz.style.setProperty('--tarja', `${amostra.offsetHeight}px`);
  }
  addEventListener('resize', aplicar);

  function desenharEscolhas(): void {
    amostra.replaceChildren(
      escolha('Versão', [['antes', 'Antes'], ['depois', 'Depois']], nova ? 'depois' : 'antes', (v) => mudarVersao(v === 'depois')),
      ...(nova ? [
        escolha('Vida e Sopro', [['canto', 'Vida no canto'], ['barra', 'Vida na barra']], opcoes.vida, (v) => asOpcoes.mudar({ vida: v })),
        escolha('Bolsa', [['centro', 'Bolsa no centro'], ['lados', 'Bolsa dos lados']], opcoes.bolsa, (v) => asOpcoes.mudar({ bolsa: v })),
      ] : []),
    );
  }
  /** A janela que estava aberta continua aberta na outra versão. */
  function mudarVersao(qual: boolean): void {
    if (qual === nova) return;
    const aberta = nova ? (bolsa.aberta ? 'bolsa' : poderes.aberta ? 'poderes' : undefined) : janelaVelha.aberta ? 'bolsa' : poderesVelhos.aberta ? 'poderes' : undefined;
    fecharTudo();
    janelaVelha.fechar();
    poderesVelhos.fechar();
    esconderCartao();
    nova = qual;
    aplicar();
    // As duas medem a barra de novo no tamanho certo
    dispatchEvent(new Event('resize'));
    if (!aberta) return;
    if (nova) janelas[aberta].abrir();
    else if (aberta === 'bolsa') janelaVelha.abrir('personagem');
    else poderesVelhos.abrir();
  }

  function contar(): void {
    contarVelha();
    poderesVelhos.receber({ achados: [...exemplo.poderes.achados], cintos: exemplo.poderes.cintos });
    vestir(mundo, jogador.id, conjuntosDaConta(exemplo.conta), undefined, cintos());
  }
  exemplo.aoMudar(contar);
  contar();
  aplicar();

  // --- Quadro ----------------------------------------------------------------------------------------

  function ouvir(e: Evento): void {
    inimigos.ouvir(e);
    efeitos.ouvir(e, jogador);
    luta.ouvir(e);
    hud.ouvir(e);
    if (e.tipo === 'poder') dosPoderes.ouvir(e.que, jogador);
    if (e.tipo === 'impacto' || e.tipo === 'explosao') tela.tremer(3);
    if (e.tipo !== 'abate' || Math.random() > 0.5) return;
    const qual = SAQUES[Math.floor(Math.random() * SAQUES.length)]!;
    const [pilhas, prata] = [{ [qual]: 1 + Math.floor(Math.random() * 3) }, 2 + Math.floor(Math.random() * 6)];
    const item = exemplo.ganhar(pilhas, prata, Math.random() < 0.14);
    hud.saque(pilhas, prata, item);
    if (item && !nova) recadoVelho(`Relíquia: ${item.famosa ?? item.base}`, item.raridade);
  }
  function passar(comandos: Comandos): void {
    // Ninguém cai na amostra, mas a vida desce e sobe para as barras se mexerem
    jogador.vida = Math.min(vidaMaxima(jogador), Math.max(vidaMaxima(jogador) * 0.22, jogador.vida) + 0.06);
    avancar(mundo, { [jogador.id]: comandos });
    if (mundo.inimigos.length < QUANTOS && mundo.passo % 40 === 0) chegar(11);
    mostrar(vista, lerFoto(enderecar(fotografar(mundo, 1, []), jogador, 0)));
    vista.jogador = jogador;
    for (const e of mundo.eventos) ouvir(e);
  }

  const relogio = criarRelogio();
  let anterior = performance.now();
  const medida = { quadros: 0, tempo: 0 };
  function desenhar(duracao: number): void {
    const segundos = Math.min(duracao, 0.1);
    const passos = relogio.avancar(duracao);
    const parado = abertas() && (!nova || opcoes.pausar);
    const lidos = passos > 0 ? controles.ler() : undefined;
    if (lidos && !parado) {
      const comandos = abertas() ? { ...lidos, atacar: false, principal: false, suprema: false, peito: false, elmo: false, quarto: false, presos: 0, conjunto: 0 as const } : lidos;
      if (pedida) comandos.conjunto = pedida;
      pedida = 0;
      for (let i = 0; i < passos; i++) passar(i === 0 ? comandos : { ...comandos, conjunto: 0 });
    }
    const [anda, fracao] = [parado ? 0 : segundos, parado ? 1 : relogio.fracao()];
    marcas.limpar();
    desenharAvisos(vista, marcas);
    inimigos.atualizar(vista, fracao, anda, marcas);
    projeteis.atualizar(vista, fracao, anda, efeitos);
    zonas.atualizar(vista, fracao, anda, marcas, efeitos);
    efeitos.atualizar(jogador, anda, marcas);
    const [x, z] = [jogador.xAnterior + (jogador.x - jogador.xAnterior) * fracao, jogador.zAnterior + (jogador.z - jogador.zAnterior) * fracao];
    const p = paraTela(x, z);
    tela.seguir(p.x, p.y - 12, segundos);
    dosPoderes.atualizar(vista, fracao, anda, marcas);
    marcas.enviar();
    const numero = animar(jogador, anda);
    for (const { linha, corpo } of corpos) {
      corpo.limpar();
      if (jogador.poderes.lobo <= 0 && linha === ROUPA_DA_ARMA[jogador.equipamento.arma]) corpo.por(p.x, p.y, numero, p.y);
      corpo.enviar();
    }
    sombra.limpar();
    sombra.por(p.x, p.y, 0, CAMADA_DAS_SOMBRAS);
    sombra.enviar();
    mira.atualizar(p.x, p.y, jogador.olharX, jogador.olharZ);
    uFuro.value.set(p.x, p.y - 34, p.y);
    cenario.atualizar(segundos);
    tela.desenhar();
    luta.atualizar(vista, segundos);
    hud.atualizar(vista, segundos);
    bolsa.atualizar(segundos);
    nomesDosConjuntos.forEach((li, i) => {
      li.querySelector('span')!.textContent = nomeDaArma(conjuntosDaConta(exemplo.conta)[i]!.equipamento);
      li.toggleAttribute('data-vestido', i === jogador.conjunto - 1);
    });
  }
  function quadro(agora: number): void {
    requestAnimationFrame(quadro);
    const duracao = Math.max(0, agora - anterior) / 1000;
    anterior = agora;
    desenhar(duracao);
    medida.quadros++;
    medida.tempo += duracao;
    if (medida.tempo < 0.5) return;
    quadros.textContent = `${Math.round(medida.quadros / medida.tempo)} quadros por segundo`;
    Object.assign(medida, { quadros: 0, tempo: 0 });
  }
  tela.irPara(0, 0);
  desenhar(1 / 60);
  achar('carregando').remove();
  requestAnimationFrame(quadro);
  Object.assign(window, { amostra: { exemplo, jogador, mudarVersao, abrir, opcoes: asOpcoes, hud, medida } });
}
