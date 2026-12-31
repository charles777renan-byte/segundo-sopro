import {
  avancar,
  comecarOndas,
  criarMundo,
  criarRelogio,
  manterInimigos,
  type Equipamento,
  type Evento,
  type Mundo,
} from '@segundo-sopro/sim';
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
import { criarModos, type Modo } from './modos.ts';
import { criarMostrador } from './mostrador.ts';
import { criarPainel } from './painel.ts';
import { criarProjeteis } from './projeteis.ts';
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

/** A roupa passa de uma partida para a outra. */
function novaPartida(modo: Modo, equipamento?: Equipamento): Mundo {
  const mundo = criarMundo(undefined, Date.now() | 0);
  if (equipamento) mundo.jogador.equipamento = equipamento;
  if (modo === 0) {
    comecarOndas(mundo);
  } else {
    manterInimigos(mundo, modo);
    mundo.imortal = true;
  }
  return mundo;
}

async function iniciar(): Promise<void> {
  const arte = await carregarArte();
  let modo: Modo = 0;
  let mundo = novaPartida(modo);
  const relogio = criarRelogio();
  const tela = criarTela(document.querySelector<HTMLCanvasElement>('#jogo')!);
  const controles = criarControles(tela);
  const painel = criarPainel(document.querySelector<HTMLElement>('#painel')!);
  const heroi = criarHeroi(arte);
  const inimigos = criarInimigos(arte);
  const projeteis = criarProjeteis(arte);
  const zonas = criarZonas(arte);
  const auras = criarAuras(arte);
  const marcas = criarMarcas();
  const efeitos = criarEfeitos(arte);
  const recomecar = () => {
    mundo = novaPartida(modo, mundo.jogador.equipamento);
    inimigos.limpar();
    zonas.limpar();
    efeitos.limpar();
    luta.limpar();
    mostrador.limpar();
  };
  const mostrador = criarMostrador(recomecar);
  criarModos(document.querySelector<HTMLElement>('#modos')!, (escolhido) => {
    modo = escolhido;
    recomecar();
  });
  const luta = criarInterfaceDeLuta(arte, mundo.arena);
  const mostrarConjunto = criarConjuntos(document.querySelector<HTMLElement>('#conjuntos')!);
  const cenario = criarCenario(mundo.arena, arte);
  tela.cena.add(cenario.grupo, marcas.grupo);
  tela.cena.add(...[heroi, inimigos, projeteis, zonas, auras, efeitos].map((parte) => parte.grupo));

  function simular(passos: number): void {
    if (passos === 0) return;
    const comandos = controles.ler();
    for (let i = 0; i < passos; i++) {
      avancar(mundo, comandos);
      for (const evento of mundo.eventos) {
        heroi.ouvir(evento, mundo.jogador);
        inimigos.ouvir(evento);
        efeitos.ouvir(evento, mundo.jogador);
        mostrador.ouvir(evento);
        luta.ouvir(evento);
        sacudir(evento);
      }
    }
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

    simular(relogio.avancar(duracao / 1000));
    const fracao = relogio.fracao();
    marcas.limpar();
    desenharAvisos(mundo, marcas);
    heroi.atualizar(mundo.jogador, fracao, segundos);
    inimigos.atualizar(mundo, fracao, segundos, marcas);
    projeteis.atualizar(mundo, fracao, segundos, efeitos);
    zonas.atualizar(mundo, fracao, segundos, marcas, efeitos);
    auras.atualizar(mundo.jogador, heroi.lugar, segundos, marcas);
    efeitos.atualizar(mundo.jogador, segundos, marcas);
    cenario.atualizar(segundos);
    marcas.enviar();
    mostrador.atualizar(mundo);
    luta.atualizar(mundo, segundos);
    mostrarConjunto(mundo.jogador.equipamento);
    tela.seguir(heroi.lugar.x, heroi.lugar.y, segundos);
    tela.desenhar();

    painel.registrar(duracao, performance.now() - inicio, mundo.inimigos.length);
  }
  requestAnimationFrame(quadro);
  carregando.remove();

  // Só no modo de desenvolvimento: deixa os testes no navegador lerem o estado do jogo.
  if (import.meta.env.DEV) {
    Object.assign(window, {
      segundoSopro: {
        heroi,
        tela,
        luta,
        get mundo() {
          return mundo;
        },
      },
    });
  }
}
