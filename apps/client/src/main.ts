import { ARENA_DE_HALMERE, criarRelogio, type Evento } from '@segundo-sopro/sim';
import { conjuntosDaConta } from '@segundo-sopro/itens';
import { CONTA_PRINCIPAL, ehModo, ehNomeDeConta, type Modo } from '@segundo-sopro/rede';
import { criarAchados } from './achados.ts';
import { carregarArte, ErroDeArte } from './arte/carregar.ts';
import { criarAuras } from './auras.ts';
import { desenharAvisos } from './avisos.ts';
import { criarContaRemota } from './bolsa/conta.ts';
import { criarJanela, criarRecados } from './bolsa/janela.ts';
import { novidades } from './bolsa/textos.ts';
import { criarCenario } from './cenario.ts';
import { criarConjuntos } from './conjuntos.ts';
import { criarControles } from './controles.ts';
import { criarEfeitos } from './efeitos.ts';
import { criarHeroi } from './heroi.ts';
import { criarInimigos } from './inimigos.ts';
import { criarInterfaceDeLuta } from './interface/luta.ts';
import { criarMarcas } from './marcas.ts';
import { criarModos } from './modos.ts';
import { criarMostrador } from './mostrador.ts';
import { criarOutros } from './outros.ts';
import { criarPainel } from './painel.ts';
import { criarProjeteis } from './projeteis.ts';
import { criarLigacao } from './rede/ligacao.ts';
import { criarPartidaRemota, type PartidaRemota } from './rede/partida.ts';
import type { Vista } from './rede/vista.ts';
import { criarTela } from './tela.ts';
import { criarZonas } from './zonas.ts';

/** O que dá para dizer a quem joga como está. */
class ErroNoEndereco extends Error {}

const DANO_QUE_SACODE = 10;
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
  const nome = new URLSearchParams(location.search).get('conta') ?? CONTA_PRINCIPAL;
  if (!ehNomeDeConta(nome)) {
    throw new ErroNoEndereco('O nome da conta no endereço só pode ter letras minúsculas sem acento, números e traço, até 20.');
  }
  const arte = await carregarArte();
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
  const luta = criarInterfaceDeLuta(arte, ARENA_DE_HALMERE);
  const conjuntos = criarConjuntos(achar('conjuntos'));
  const conta = criarContaRemota((chave, pedido) => ligacao.pedir(chave, pedido));
  const janela = criarJanela(achar('janela'), conta, arte);
  const avisar = criarRecados(achar('recados'));
  const achados = criarAchados(arte);
  const mostrador = criarMostrador(() => ligacao.recomecar(modo));
  const cenario = criarCenario(ARENA_DE_HALMERE, arte);
  tela.cena.add(cenario.grupo, marcas.grupo);
  tela.cena.add(...[heroi, outros, inimigos, projeteis, zonas, auras, efeitos, achados].map((parte) => parte.grupo));

  function limpar(): void {
    for (const parte of [inimigos, zonas, efeitos, luta, mostrador]) parte.limpar();
  }

  const novaPartida = () => criarPartidaRemota({ enviar: (comandos) => ligacao.enviar(comandos), aoTrocar: limpar });
  let partida: PartidaRemota = novaPartida();
  let ligado = false;
  const ligacao = criarLigacao(nome, {
    aoEntrar() {
      ligado = true;
      semServidor.hidden = true;
      partida = novaPartida();
      limpar();
      conta.receberAchados([]);
      conta.voltou();
    },
    aoReceber(foto) {
      // A sala nova começa nas ondas. Quem estava em um teste volta para ele
      if (!partida.vista && modo !== 0) ligacao.recomecar(modo);
      partida.receber(foto);
    },
    aoCair() {
      ligado = false;
      semServidor.hidden = false;
      carregando.remove();
    },
    aoPerderOLugar() {
      ligado = false;
      semServidor.textContent = 'O jogo foi aberto em outra aba com esta conta. Para voltar a jogar aqui, recarregue a página.';
      semServidor.hidden = false;
    },
    aoMudarConta: conta.receber,
    aoAchar: conta.receberAchados,
    aoResponder: conta.responder,
    aoAvisar: avisar,
  });
  conta.aoMudar((agora, antes) => {
    const novos = conjuntosDaConta(agora);
    partida.vestir(novos);
    conjuntos.nomear(novos);
    if (antes) for (const { texto, raridade } of novidades(antes, agora)) avisar(texto, raridade);
  });
  const marcarModo = criarModos(achar('modos'), (escolhido) => ligacao.recomecar(escolhido));

  function simular(passos: number): void {
    if (passos === 0) return;
    const comandos = controles.ler();
    for (let i = 0; i < passos; i++) {
      const eventos = partida.passar(comandos);
      if (partida.vista) for (const evento of eventos) contar(evento, partida.vista);
    }
  }

  /** Espalha um acontecimento por quem desenha. O que é de outro jogador não mexe na nossa interface. */
  function contar(evento: Evento, { jogador, outros: resto }: Vista): void {
    const id = 'jogador' in evento ? evento.jogador : 0;
    const nosso = id === 0 || id === jogador.id;
    const dono = nosso ? jogador : resto.find((outro) => outro.id === id);
    inimigos.ouvir(evento);
    // Quem já saiu não tem mais desenho
    if (!dono) return;
    efeitos.ouvir(evento, dono);
    if (!nosso) return outros.ouvir(evento, dono);
    heroi.ouvir(evento, dono);
    mostrador.ouvir(evento);
    luta.ouvir(evento);
    sacudir(evento);
  }

  function sacudir(evento: Evento): void {
    if (evento.tipo === 'ferido') tela.tremer(4);
    else if (evento.tipo === 'impacto' || evento.tipo === 'explosao') tela.tremer(3);
    // As áreas ferem várias vezes por segundo: se cada toque sacudisse, a tela não pararia
    else if (evento.tipo === 'acerto' && evento.dano >= DANO_QUE_SACODE) tela.tremer(1);
  }

  let anterior = performance.now();

  function quadro(agora: number): void {
    requestAnimationFrame(quadro);
    const duracao = Math.max(0, agora - anterior);
    // Sozinho, a bolsa aberta pausa: sem comandos, o mundo do servidor espera
    const pausado = janela.aberta && partida.sozinho;
    const segundos = pausado ? 0 : Math.min(duracao / 1000, 0.1);
    anterior = agora;
    const inicio = performance.now();

    const passos = relogio.avancar(duracao / 1000);
    // Sem servidor, o jogo fica parado onde estava, com o aviso por cima
    if (!ligado || !partida.vista) return;
    // O que foi apertado na bolsa não pode virar golpe quando ela fechar
    if (pausado) controles.ler();
    else simular(passos);
    const { vista } = partida;
    const fracao = pausado ? 1 : relogio.fracao();
    marcas.limpar();
    desenharAvisos(vista, marcas);
    heroi.atualizar(vista.jogador, fracao, segundos);
    outros.atualizar(vista.outros, fracao, segundos, marcas);
    inimigos.atualizar(vista, fracao, segundos, marcas);
    projeteis.atualizar(vista, fracao, segundos, efeitos);
    zonas.atualizar(vista, fracao, segundos, marcas, efeitos);
    auras.atualizar(vista.jogador, heroi.lugar, segundos, marcas);
    efeitos.atualizar(vista.jogador, segundos, marcas);
    achados.atualizar(conta.achados, segundos, marcas);
    cenario.atualizar(segundos);
    marcas.enviar();
    mostrador.atualizar(vista);
    luta.atualizar(vista, segundos);
    conjuntos.marcar(vista.jogador.conjunto);
    janela.usar(vista.jogador.conjunto);
    if (ehModo(vista.chegada.quantos)) modo = vista.chegada.quantos;
    marcarModo(modo);
    tela.seguir(heroi.lugar.x, heroi.lugar.y, segundos);
    tela.desenhar();
    carregando.remove();

    painel.registrar(duracao, performance.now() - inicio, vista.inimigos.length);
  }
  requestAnimationFrame(quadro);

  // Só no modo de desenvolvimento: deixa os testes no navegador lerem o estado do jogo.
  if (import.meta.env.DEV) {
    Object.assign(window, {
      segundoSopro: {
        heroi,
        tela,
        luta,
        ligacao,
        conta,
        get mundo() {
          return partida.vista;
        },
      },
    });
  }
}
