import { ARENA_DE_HALMERE, cintosDaLuta, criarRelogio, type Evento } from '@segundo-sopro/sim';
import type { PedidoDosPoderes, PoderesDaConta } from '@segundo-sopro/historia';
import { maosDaConta } from '@segundo-sopro/itens';
import { arenaDe, type MapaPronto } from '@segundo-sopro/mapas';
import { CONTA_PRINCIPAL, ehModo, ehNomeDeConta, type Modo, type Pessoa } from '@segundo-sopro/rede';
import { criarAchados } from './achados.ts';
import { carregarArte, ErroDeArte } from './arte/carregar.ts';
import { criarAuras } from './auras.ts';
import { desenharAvisos } from './avisos.ts';
import { buildDaConta, type PedidoDaArvore } from '@segundo-sopro/arvore';
import { criarContaRemota, criarEnvio } from './bolsa/conta.ts';
import { criarJanela, criarRecados } from './bolsa/janela.ts';
import { maestriasQueSubiram } from './bolsa/textos.ts';
import { APARENCIA_PADRAO, type PecasDoVisual, type Visual } from './boneco/index.ts';
import { carregarRetratos } from './boneco/retrato.ts';
import { criarCenario } from './cenario.ts';
import { criarControles, PARADO, soAndar } from './controles.ts';
import { criarEfeitos } from './efeitos.ts';
import { criarHeroi } from './heroi.ts';
import { criarInimigos } from './inimigos.ts';
import { criarInterfaceDeLuta } from './interface/luta.ts';
import { coresDosTerrenos, pintarArena, pintarMapa, REDUCAO } from './interface/mapa.ts';
import { recortar } from './interface/pecas.ts';
import { carregarPecas, vestirPagina } from './janelas/arte.ts';
import { criarBolsa } from './janelas/bolsa.ts';
import { ganhosEntre } from './janelas/contas.ts';
import { lerOpcoes } from './janelas/guardadas.ts';
import { criarHud, criarMenu } from './janelas/hud.ts';
import { criarOpcoes } from './janelas/opcoes.ts';
import { criarPoderes } from './janelas/poderes.ts';
import { escolherTamanhos } from './janelas/tamanhos.ts';
import { criarLugar } from './lugar/index.ts';
import { climaPedido, criarLuz } from './luz/index.ts';
import { MAPAS, ehMapa, mapaDe } from './mapas.ts';
import { criarMarcas } from './marcas.ts';
import { criarModos } from './modos.ts';
import { criarCriacao } from './mundo/criacao.ts';
import { criarMundo } from './mundo/index.ts';
import { criarPedidos } from './mundo/pedidos.ts';
import { criarMostrador } from './mostrador.ts';
import { criarOutros } from './outros.ts';
import { criarPainel } from './painel.ts';
import { criarDesenhoDosPoderes } from './poderes/desenho.ts';
import { carregarTintas } from './poderes/tintas.ts';
import { criarProjeteis } from './projeteis.ts';
import { criarLigacao } from './rede/ligacao.ts';
import { criarPartidaRemota, type PartidaRemota } from './rede/partida.ts';
import type { Vista } from './rede/vista.ts';
import { criarSom } from './som/index.ts';
import { uFuro } from './sprites.ts';
import { criarTela } from './tela.ts';
import { criarJanelaDaTeia } from './teia/janela.ts';
import { porQueNaoMexer } from './teia/lugar.ts';
import { criarZonas } from './zonas.ts';

/** O que dá para dizer a quem joga como está. */
class ErroNoEndereco extends Error {}

const DANO_QUE_SACODE = 10;
/** A parte do cenário que anda com o tempo, seja a arena ou um mapa. */
interface Cena {
  atualizar(segundos: number): void;
  descartar(): void;
}

const carregando = document.querySelector<HTMLElement>('#carregando')!;

iniciar().catch((erro: unknown) => {
  carregando.remove();
  console.error(erro);
  const aviso = document.createElement('p');
  aviso.id = 'erro';
  aviso.textContent =
    erro instanceof ErroDeArte || erro instanceof ErroNoEndereco
      ? erro.message
      : 'O jogo não conseguiu abrir. Ele precisa de WebGL 2: atualize o navegador e ligue a aceleração de vídeo nas configurações.';
  document.body.append(aviso);
});

async function iniciar(): Promise<void> {
  const endereco = new URLSearchParams(location.search);
  const nome = endereco.get('conta') ?? CONTA_PRINCIPAL;
  if (!ehNomeDeConta(nome)) {
    throw new ErroNoEndereco('O nome da conta no endereço só pode ter letras minúsculas sem acento, números e traço, até 20.');
  }
  /** A arena das ondas continua aqui, para testar a luta e o desempenho. */
  const naArena = endereco.get('mapa') === 'arena';
  document.documentElement.toggleAttribute('data-arena', naArena);
  /** O medidor e os botões de ondas são para quem testa: sem `?teste` no endereço, não aparecem em lugar nenhum. */
  const emTeste = endereco.has('teste');
  document.documentElement.toggleAttribute('data-teste', emTeste);
  const [arte, retratista, pecas, tintas] = await Promise.all([carregarArte(), carregarRetratos(), carregarPecas(), carregarTintas()]);
  vestirPagina(pecas);
  const achar = (id: string) => document.querySelector<HTMLElement>(`#${id}`)!;
  const semServidor = achar('ligacao');
  /** O modo da partida que está na tela. */
  let modo: Modo = 0;
  const relogio = criarRelogio();
  const tela = criarTela(document.querySelector<HTMLCanvasElement>('#jogo')!);
  const controles = criarControles(tela);
  const painel = criarPainel(achar('painel'));
  const heroi = criarHeroi(arte);
  const outros = criarOutros(arte);
  const inimigos = criarInimigos(arte);
  const projeteis = criarProjeteis(arte);
  const zonas = criarZonas(arte);
  const auras = criarAuras(arte);
  const marcas = criarMarcas();
  const efeitos = criarEfeitos(arte);
  const som = criarSom();
  const dosPoderes = criarDesenhoDosPoderes(arte, tela, tintas, { inimigos, som });
  tela.depoisDeDesenhar(dosPoderes.revelar);
  const opcoes = lerOpcoes();
  const tremer = tela.tremer;
  tela.tremer = (forca) => void (opcoes.tremor && tremer(forca));
  const chutar = tela.chutar;
  tela.chutar = (x, y) => void (opcoes.tremor && chutar(x, y));
  const luta = criarInterfaceDeLuta(arte, (largura, altura) => escolherTamanhos(largura, altura, devicePixelRatio, opcoes));
  const desenhos = {
    icones: { ...recortar(arte.icones), ...recortar(arte.iconesDePoderes) },
    materiais: recortar(pecas.materiais), sinais: recortar(pecas.sinais), silhuetas: recortar(pecas.silhuetas), menu: recortar(pecas.menu),
  };
  // O menu vem antes das janelas: cada uma procura o botão dela
  const menu = criarMenu(achar('telas'), desenhos);
  const hud = criarHud(achar('telas'), desenhos, { trocar: controles.trocar, escolherPoder: (botao) => poderes.abrir(botao) });
  const conta = criarContaRemota((chave, pedido) => ligacao.pedir(chave, pedido));
  const pedidos = criarPedidos((chave, interacao) => ligacao.interagir(chave, interacao));
  const avisar = criarRecados(achar('recados'));
  const janela = criarJanela(
    achar('janela'), conta, arte,
    () => (naArena ? { oficina: true, loja: true } : mundo.atendimento()),
    () => criacao.aberta || mundo.conversando,
    fecharJanelas,
  );
  const ocupada = () => criacao.aberta || mundo.conversando;
  const bolsa = criarBolsa(achar('telas'), conta, desenhos, {
    visual: (mao) => visuais.get(partida.vista?.jogador.id ?? 0)?.maos[mao - 1],
    trocar: controles.trocar,
    aviso: hud.aviso,
    aoAbrir: fecharJanelas,
    bloqueada: ocupada,
    naOficina: () => naArena || mundo.atendimento().oficina,
  });
  const configurar = criarOpcoes(achar('telas'), opcoes, { aoMudar: obedecer, aoAbrir: fecharJanelas });
  const naArvore = criarEnvio<PedidoDaArvore>((chave, pedido) => ligacao.pedirNaArvore(chave, pedido));
  const teia = criarJanelaDaTeia(achar('teia'), menu.botao('teia'), {
    pedir: naArvore.pedir,
    porQueNao: () => porQueNaoMexer(lugarAtual, partida.vista?.jogador),
    bloqueada: () => ocupada() || !partida.vista,
    aoAbrir: fecharJanelas,
  });
  const nosPoderes = criarEnvio<PedidoDosPoderes>((chave, pedido) => ligacao.pedirNosPoderes(chave, pedido));
  const poderes = criarPoderes(achar('telas'), achar('achou'), desenhos.icones, {
    pedir: nosPoderes.pedir,
    porQueNao() {
      const eu = partida.vista?.jogador;
      if (!eu || eu.vida <= 0) return 'Você caiu. Levante antes de trocar de poder.';
      // Com a janela aberta o jogo para, e a luta não acaba sozinha
      return eu.emCombate > 0 ? 'Você ainda está em luta. Feche, afaste-se e abra de novo para trocar.' : undefined;
    },
    bloqueada: () => ocupada() || teia.aberta || !partida.vista,
    jogador: () => partida.vista?.jogador,
    maos: () => conta.conta && maosDaConta(conta.conta),
    aoAbrir: fecharJanelas,
  });
  const mundo = criarMundo(arte, tela, {
    interagir: pedidos.pedir,
    avisar,
    rosto: meuRosto,
    abrirServico: (servico) => janela.abrir(servico === 'loja' ? 'loja' : 'restaurar'),
    outraJanela: () => criacao.aberta || janelaAberta(),
    fecharOutraJanela: fecharAsDaPessoa,
    luzes: () => poderes.luzes(),
  });

  const asDaPessoa = [janela, bolsa, poderes, teia, configurar];
  function janelaAberta(): boolean {
    return asDaPessoa.some(({ aberta }) => aberta);
  }
  function fecharAsDaPessoa(): void {
    for (const uma of asDaPessoa) uma.fechar();
  }
  /** Só uma janela por vez. */
  function fecharJanelas(): void {
    fecharAsDaPessoa();
    mundo.fecharTudo();
  }
  for (const [id, uma] of [['bolsa', bolsa], ['poderes', poderes], ['opcoes', configurar]] as const) {
    menu.botao(id).addEventListener('click', () => (uma.aberta ? uma.fechar() : ocupada() || uma.abrir()));
  }
  // Esc fecha o que estiver aberto. Sem nada aberto, abre as opções
  let haviaJanela = false;
  addEventListener('keydown', () => void (haviaJanela = janelaAberta() || mundo.ocupado || criacao.aberta), true);
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || e.repeat || document.querySelector('dialog[open]')) return;
    if (configurar.aberta) configurar.fechar();
    else if (!haviaJanela && ligado) configurar.abrir();
  });
  /** As opções mudaram, ou o jogo abriu agora. */
  function obedecer(): void {
    const raiz = document.documentElement;
    raiz.dataset['vida'] = opcoes.vida;
    raiz.dataset['bolsa'] = opcoes.bolsa;
    raiz.toggleAttribute('data-sem-missoes', !opcoes.missoes);
    dosPoderes.configurar(opcoes);
    som.volume(opcoes.som);
    hud.porVida(opcoes.vida);
    luta.ajustar();
  }
  const criacao = criarCriacao(achar('criacao'), (personagem) => pedidos.pedir({ tipo: 'criar', personagem }), (aparencia, pecas) =>
    // Na criação o rosto fica à mostra, seja qual for a roupa
    retratista.desenhar(aparencia as Visual['aparencia'], { ...pecas, elmo: '' }));
  const achados = criarAchados(arte);
  const mostrador = criarMostrador(() => (naArena ? ligacao.recomecar(modo) : void pedidos.pedir({ tipo: 'levantar' })));
  const terrenos = coresDosTerrenos(arte.terrenos);
  const luz = criarLuz(tela, arte, climaPedido(endereco));
  tela.cena.add(marcas.grupo, luz.grupo);
  tela.cena.add(...[heroi, outros, inimigos, projeteis, zonas, auras, efeitos, dosPoderes, achados, mundo].map((parte) => parte.grupo));

  let cintos: PoderesDaConta | undefined;
  let cena: Cena | undefined;
  let lugarAtual: MapaPronto | undefined;
  /** Para onde se vai: vale a partir da primeira foto de lá. */
  let chegando: { partida: number; mapa: MapaPronto | undefined } | undefined;

  function limpar(): void {
    for (const parte of [inimigos, zonas, efeitos, dosPoderes, luz, luta, mostrador]) parte.limpar();
  }

  /** Troca o cenário inteiro, e leva a câmera junto, sem deslizar pelo mapa. */
  function entrarEm(mapa: MapaPronto | undefined): void {
    cena?.descartar();
    lugarAtual = mapa;
    cena = mapa ? montarMapa(mapa) : montarArena();
    luta.usarMapa(mapa ? pintarMapa(mapa, terrenos, REDUCAO) : pintarArena(arte.chao, ARENA_DE_HALMERE));
    mundo.entrarEm(mapa);
    luz.entrarEm(mapa);
    fecharAsDaPessoa();
    const { vista } = partida;
    if (!vista) return;
    heroi.atualizar(vista.jogador, 1, 0);
    tela.irPara(heroi.lugar.x, heroi.lugar.y);
    achar('passagem').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' });
  }

  function montarArena(): Cena {
    const { grupo, atualizar } = criarCenario(ARENA_DE_HALMERE, arte);
    tela.cena.add(grupo);
    return { atualizar, descartar: () => tela.cena.remove(grupo) };
  }

  function montarMapa(mapa: MapaPronto): Cena {
    const lugar = criarLugar(mapa, arte);
    tela.cena.add(lugar.grupo);
    return {
      atualizar(segundos) {
        const { vista } = partida;
        lugar.atualizar(segundos, tela.quadro(), { abertos: vista?.arena.abertos ?? [], salas: vista?.salas ?? [], coletasVazias: mundo.coletasVazias });
      },
      descartar() {
        tela.cena.remove(lugar.grupo);
        lugar.descartar();
      },
    };
  }

  const novaPartida = () => criarPartidaRemota({ enviar: (comandos) => ligacao.enviar(comandos), aoTrocar: limpar });
  let partida: PartidaRemota = novaPartida();
  let ligado = false;
  const ligacao = criarLigacao({ conta: nome, arena: naArena }, {
    aoEntrar() {
      ligado = true;
      semServidor.hidden = true;
      // O que a sala antiga ia responder não chega mais
      pedidos.desistir();
      partida = novaPartida();
      limpar();
      conta.receberAchados([]);
      conta.voltou();
      naArvore.voltou();
      nosPoderes.voltou();
    },
    aoReceber(foto) {
      // A sala nova começa nas ondas. Quem estava em um teste volta para ele
      if (!partida.vista && modo !== 0) ligacao.recomecar(modo);
      partida.receber(foto);
      if (chegando?.partida !== foto.partida) return;
      const { mapa } = chegando;
      chegando = undefined;
      entrarEm(mapa);
    },
    aoCair() {
      ligado = false;
      semServidor.hidden = false;
      pedidos.desistir();
      carregando.remove();
    },
    aoPerderOLugar() {
      ligado = false;
      semServidor.textContent = 'O jogo foi aberto em outra aba com esta conta. Para voltar a jogar aqui, recarregue a página.';
      semServidor.hidden = false;
    },
    aoMudarConta: conta.receber,
    aoMudarArvore(arvore) {
      partida.crescer(buildDaConta(arvore));
      teia.receber(arvore);
    },
    aoMudarPoderes(novos) {
      partida.escolher(cintosDaLuta(novos.cintos));
      poderes.receber(novos);
      cintos = novos;
      hud.receber(conta.conta, cintos);
    },
    aoAchar: conta.receberAchados,
    aoResponder(chave, resposta) {
      conta.responder(chave, resposta);
      naArvore.responder(chave, resposta);
      nosPoderes.responder(chave, resposta);
    },
    aoAvisar: avisar,
    aoMudarDeMapa(novo) {
      const mapa = mapaDe(novo);
      partida.mudarDeMapa(novo.partida, mapa ? arenaDe(mapa) : ARENA_DE_HALMERE);
      chegando = { partida: novo.partida, mapa };
    },
    aoFazer: pedidos.responder,
    aoMudarSituacao(situacao) {
      mundo.receberSituacao(situacao);
      identificar();
      if (situacao.personagem) return criacao.fechar();
      if (naArena) return;
      carregando.remove();
      criacao.abrir();
    },
    aoSaber: mundo.saber,
    aoMudarColetas: mundo.receberColetas,
    aoMudarGente(gente) {
      mundo.receberGente(gente);
      vestirTodos(gente);
    },
  });

  function pecasDe({ arma = '', peito = '', elmo = '', botas = '', capa }: Readonly<Record<string, string>>): PecasDoVisual {
    return { arma, peito, elmo, botas, ...(capa !== undefined && { capa }) };
  }

  const rostoDe = (visual: Visual | undefined): string | undefined =>
    visual && `url(${retratista.desenhar(visual.aparencia, visual.pecas).toDataURL()})`;

  function meuRosto(): string | undefined {
    const meu = visuais.get(partida.vista?.jogador.id ?? 0);
    return rostoDe(meu?.maos[meu.mao - 1]);
  }

  /** O nome e o rosto no quadro de cima, com o que se veste agora. */
  function identificar(): void {
    luta.identificar(mundo.situacao?.personagem?.nome, meuRosto());
  }

  /** Cada pessoa com a arma da mão e com a reserva. Os mesmos objetos enquanto nada mudar: o desenho compara por eles. */
  const visuais = new Map<number, { dito: string; maos: Visual[]; mao: number }>();
  function vestirTodos(gente: readonly Pessoa[]): void {
    for (const id of visuais.keys()) {
      if (gente.some((pessoa) => pessoa.id === id)) continue;
      visuais.delete(id);
      outros.usarVisual(id, undefined);
    }
    for (const { id, aparencia = APARENCIA_PADRAO, roupas } of gente) {
      const dito = JSON.stringify([aparencia, roupas]);
      if (visuais.get(id)?.dito === dito) continue;
      const daqui = aparencia as Visual['aparencia'];
      visuais.set(id, { dito, maos: roupas.map((roupa) => ({ aparencia: daqui, pecas: pecasDe(roupa), mostrarElmo: true })), mao: 0 });
    }
  }

  /** Só quando alguém troca de arma ou de peça. */
  function trocarVisuais({ jogador, outros: resto }: Vista): void {
    for (const quem of [jogador, ...resto]) {
      const dele = visuais.get(quem.id);
      const visual = dele?.maos[quem.mao - 1];
      // A reserva acabou de entrar ou de sair, e a outra metade da notícia ainda não chegou
      if (!dele || !visual || dele.mao === quem.mao) continue;
      dele.mao = quem.mao;
      if (quem === jogador) {
        heroi.usarVisual(visual, dele.maos);
        identificar();
      }
      else outros.usarVisual(quem.id, visual);
    }
  }

  conta.aoMudar((agora, antes) => {
    partida.vestir(maosDaConta(agora));
    hud.receber(agora, cintos);
    if (!naArena && mundo.situacao && !mundo.situacao.personagem) criacao.abrir();
    const novas = agora.itens.filter(({ nova }) => nova).length;
    menu.dizer('bolsa', novas === 0 ? 'O que você veste e carrega' : novas === 1 ? '1 peça nova' : `${novas} peças novas`, novas > 0);
    if (!antes) return;
    for (const texto of maestriasQueSubiram(antes, agora)) avisar(texto);
    // Na bolsa e na oficina, a própria janela já diz o que entrou
    const ganho = janelaAberta() ? undefined : ganhosEntre(antes, agora);
    if (ganho) hud.saque(ganho);
  });
  const marcarModo = criarModos(achar('modos'), (escolhido) => ligacao.recomecar(escolhido));

  function simular(passos: number): void {
    if (passos === 0) return;
    const lidos = controles.ler();
    const comandos = emJanela() ? soAndar(lidos) : lidos;
    for (let i = 0; i < passos; i++) {
      const eventos = partida.passar(comandos);
      if (partida.vista) for (const evento of eventos) contar(evento, partida.vista);
    }
  }

  /** Com o jogo parado ainda dá para trocar de arma: o mundo anda só os passos que isso leva. */
  function trocarParado(passos: number): void {
    // Sem passo para simular, o aperto espera o próximo quadro
    if (passos === 0) return;
    let { trocar } = controles.ler();
    for (let i = 0; i < passos && partida.vista; i++) {
      const { jogador } = partida.vista;
      if (!trocar && !jogador.vaiTrocar) return;
      for (const evento of partida.passar({ ...PARADO, miraX: jogador.miraX, miraZ: jogador.miraZ, trocar })) contar(evento, partida.vista);
      trocar = false;
    }
  }

  /** Espalha um acontecimento por quem desenha. O que é de outro jogador não mexe na nossa interface. */
  function contar(evento: Evento, { jogador, outros: resto }: Vista): void {
    const id = 'jogador' in evento ? evento.jogador : 0;
    const nosso = id === 0 || id === jogador.id;
    const dono = nosso ? jogador : resto.find((outro) => outro.id === id);
    inimigos.ouvir(evento);
    if (evento.tipo === 'poder') {
      dosPoderes.ouvir(evento.que, dono, nosso);
      if (evento.que.tipo === 'naoDeu' && nosso) avisarSemAlvo();
    }
    else dosPoderes.ouvirLuta(evento, nosso);
    // Quem já saiu não tem mais desenho
    if (!dono) return;
    efeitos.ouvir(evento, dono);
    luz.ouvir(evento, dono);
    if (!nosso) return outros.ouvir(evento, dono);
    heroi.ouvir(evento, dono);
    mostrador.ouvir(evento);
    luta.ouvir(evento);
    mundo.ouvir(evento);
    sacudir(evento);
  }

  const emJanela = (): boolean => janelaAberta() || mundo.ocupado;

  let ultimoAviso = 0;
  function avisarSemAlvo(): void {
    const agora = performance.now();
    if (agora - ultimoAviso < 2500) return;
    ultimoAviso = agora;
    avisar('Aponte para um inimigo mais perto.');
  }

  function sacudir(evento: Evento): void {
    if (evento.tipo === 'ferido') tela.tremer(4);
    else if (evento.tipo === 'impacto' || evento.tipo === 'explosao') tela.tremer(3);
    // As áreas ferem várias vezes por segundo: se cada toque sacudisse, a tela não pararia
    else if (evento.tipo === 'acerto' && evento.dano >= DANO_QUE_SACODE) tela.tremer(1);
  }

  /** O nome do Farol para onde se volta. Vazio na arena. */
  function farolDaVolta(): string | undefined {
    if (naArena) return undefined;
    const farol = mundo.situacao?.farol ?? 'halmere';
    return ehMapa(farol) ? MAPAS[farol].pontos.find(({ tipo }) => tipo === 'farol')?.nome : undefined;
  }

  let anterior = performance.now();

  function quadro(agora: number): void {
    requestAnimationFrame(quadro);
    const duracao = Math.max(0, agora - anterior);
    // Sozinho, uma janela aberta pausa: sem comandos, o mundo do servidor espera
    const pausado = (opcoes.pausar ? emJanela() : mundo.conversando || teia.aberta) && partida.sozinho;
    const segundos = pausado ? 0 : Math.min(duracao / 1000, 0.1);
    anterior = agora;
    const inicio = performance.now();
    bolsa.atualizar(Math.min(duracao / 1000, 0.1));

    const passos = relogio.avancar(duracao / 1000);
    // Sem servidor, o jogo fica parado onde estava, com o aviso por cima
    if (!ligado || !partida.vista || !cena) return;
    // O que foi apertado na janela não pode virar golpe quando ela fechar
    if (pausado) trocarParado(passos);
    else simular(passos);
    // A teia cobre a tela toda: desenhar o jogo por baixo dela só gastaria
    if (teia.aberta && pausado) return;
    // O golpe forte segura a imagem por um instante. A luta continua por baixo
    if (!pausado && dosPoderes.congelado(segundos)) return;
    const { vista } = partida;
    const fracao = pausado ? 1 : relogio.fracao();
    trocarVisuais(vista);
    marcas.limpar();
    desenharAvisos(vista, marcas);
    heroi.destacar(dosPoderes.telaCheia);
    heroi.atualizar(vista.jogador, fracao, segundos);
    outros.atualizar(vista.outros, fracao, segundos, marcas);
    inimigos.atualizar(vista, fracao, segundos, marcas);
    projeteis.atualizar(vista, fracao, segundos, efeitos);
    zonas.atualizar(vista, fracao, segundos, marcas, efeitos);
    auras.atualizar(vista.jogador, heroi.lugar, segundos, marcas);
    efeitos.atualizar(vista.jogador, segundos, marcas);
    dosPoderes.atualizar(vista, fracao, segundos, marcas);
    achados.atualizar(conta.achados, poderes.luzes().filter((l) => l.mapa === lugarAtual?.id), segundos, marcas);
    marcas.enviar();
    tela.seguir(heroi.lugar.x, heroi.lugar.y, segundos);
    // Depois da câmera: só aparece o que está perto dela
    uFuro.value.set(heroi.lugar.x, heroi.lugar.y - 34, heroi.lugar.y);
    cena.atualizar(segundos);
    luz.atualizar(vista, segundos);
    if (!naArena) mundo.atualizar(vista, segundos);
    mostrador.atualizar(vista, farolDaVolta());
    hud.atualizar(vista, luta.atualizar(vista, segundos, mundo.marcos(vista)));
    bolsa.usar(vista.jogador.mao);
    menu.dizer('poderes', poderes.temLugar ? 'Há uma tecla livre e um poder que serve nela' : 'O que está em cada tecla', poderes.temLugar);
    if (naArena) {
      if (ehModo(vista.chegada.quantos)) modo = vista.chegada.quantos;
      marcarModo(modo);
    }
    tela.desenhar();
    carregando.remove();

    if (emTeste) painel.registrar(duracao, performance.now() - inicio, vista.inimigos.length);
  }
  obedecer();
  requestAnimationFrame(quadro);

  // Só no modo de desenvolvimento: deixa os testes no navegador lerem o estado do jogo.
  if (import.meta.env.DEV) {
    Object.assign(window, {
      segundoSopro: {
        heroi,
        tela,
        luz,
        luta,
        ligacao,
        conta,
        teia,
        poderes,
        bolsa,
        configurar,
        hud,
        dosPoderes,
        pedidos,
        get lugar() {
          return lugarAtual;
        },
        get situacao() {
          return mundo.situacao;
        },
        get mundo() {
          return partida.vista;
        },
      },
    });
  }
}
