import { ARENA_DE_HALMERE, criarRelogio, type Evento } from '@segundo-sopro/sim';
import { ehModo, type Modo } from '@segundo-sopro/rede';
import { carregarArte, ErroDeArte } from './arte/carregar.ts';
import { criarAuras } from './auras.ts';
import { desenharAvisos } from './avisos.ts';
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

const DANO_QUE_SACODE = 10;
const carregando = document.querySelector<HTMLElement>('#carregando')!;

iniciar().catch((erro: unknown) => {
  carregando.remove();
  console.error(erro);
  const aviso = document.createElement('p');
  aviso.id = 'erro';
  aviso.textContent =
    erro instanceof ErroDeArte
      ? erro.message
      : 'O jogo não conseguiu abrir. Ele precisa de WebGL 2: atualize o navegador e ligue a aceleração de vídeo nas configurações.';
  document.body.append(aviso);
});

async function iniciar(): Promise<void> {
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
  const mostrarConjunto = criarConjuntos(achar('conjuntos'));
  const mostrador = criarMostrador(() => ligacao.recomecar(modo));
  const cenario = criarCenario(ARENA_DE_HALMERE, arte);
  tela.cena.add(cenario.grupo, marcas.grupo);
  tela.cena.add(...[heroi, outros, inimigos, projeteis, zonas, auras, efeitos].map((parte) => parte.grupo));

  function limpar(): void {
    for (const parte of [inimigos, zonas, efeitos, luta, mostrador]) parte.limpar();
  }

  const novaPartida = () => criarPartidaRemota({ enviar: (comandos) => ligacao.enviar(comandos), aoTrocar: limpar });
  let partida: PartidaRemota = novaPartida();
  let ligado = false;
  const ligacao = criarLigacao({
    aoEntrar() {
      ligado = true;
      semServidor.hidden = true;
      partida = novaPartida();
      limpar();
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
    const segundos = Math.min(duracao / 1000, 0.1);
    anterior = agora;
    const inicio = performance.now();

    const passos = relogio.avancar(duracao / 1000);
    // Sem servidor, o jogo fica parado onde estava, com o aviso por cima
    if (!ligado || !partida.vista) return;
    simular(passos);
    const { vista } = partida;
    const fracao = relogio.fracao();
    marcas.limpar();
    desenharAvisos(vista, marcas);
    heroi.atualizar(vista.jogador, fracao, segundos);
    outros.atualizar(vista.outros, fracao, segundos, marcas);
    inimigos.atualizar(vista, fracao, segundos, marcas);
    projeteis.atualizar(vista, fracao, segundos, efeitos);
    zonas.atualizar(vista, fracao, segundos, marcas, efeitos);
    auras.atualizar(vista.jogador, heroi.lugar, segundos, marcas);
    efeitos.atualizar(vista.jogador, segundos, marcas);
    cenario.atualizar(segundos);
    marcas.enviar();
    mostrador.atualizar(vista);
    luta.atualizar(vista, segundos);
    mostrarConjunto(vista.jogador.equipamento);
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
        get mundo() {
          return partida.vista;
        },
      },
    });
  }
}
