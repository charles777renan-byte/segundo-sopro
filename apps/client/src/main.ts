import { avancar, criarMundo, criarRelogio, type Mundo } from '@segundo-sopro/sim';
import { criarCenario } from './cenario.ts';
import { criarControles } from './controles.ts';
import { criarEfeitos } from './efeitos.ts';
import { criarHeroi } from './heroi.ts';
import { criarInimigos } from './inimigos.ts';
import { criarMostrador } from './mostrador.ts';
import { criarPainel } from './painel.ts';
import { criarTela } from './tela.ts';

try {
  iniciar();
} catch (erro) {
  console.error(erro);
  const aviso = document.createElement('p');
  aviso.id = 'erro';
  aviso.textContent =
    'O jogo não conseguiu abrir. Ele precisa de WebGL 2: atualize o navegador e ligue a aceleração de vídeo nas configurações.';
  document.body.append(aviso);
}

function novaPartida(): Mundo {
  const mundo = criarMundo(undefined, Date.now() | 0);
  mundo.inimigosDesejados = 1;
  return mundo;
}

function iniciar(): void {
  let mundo = novaPartida();
  const relogio = criarRelogio();
  const tela = criarTela(document.querySelector<HTMLCanvasElement>('#jogo')!);
  const controles = criarControles(tela);
  const painel = criarPainel(document.querySelector<HTMLElement>('#painel')!);
  const heroi = criarHeroi();
  const inimigos = criarInimigos();
  const efeitos = criarEfeitos();
  const mostrador = criarMostrador(() => {
    mundo = novaPartida();
    inimigos.limpar();
    efeitos.limpar();
  });
  tela.cena.add(criarCenario(mundo.arena), heroi.grupo, inimigos.grupo, efeitos.grupo);

  function simular(passos: number): void {
    if (passos === 0) return;
    const comandos = controles.ler();
    for (let i = 0; i < passos; i++) {
      avancar(mundo, comandos);
      for (const evento of mundo.eventos) {
        inimigos.ouvir(evento);
        efeitos.ouvir(evento);
        if (evento.tipo === 'acerto') tela.tremer(1);
        if (evento.tipo === 'ferido') {
          heroi.piscar();
          tela.tremer(4);
        }
      }
    }
  }

  let anterior = performance.now();

  function quadro(agora: number): void {
    requestAnimationFrame(quadro);
    const duracao = Math.max(0, agora - anterior);
    const segundos = Math.min(duracao / 1000, 0.1);
    anterior = agora;
    const inicio = performance.now();

    simular(relogio.avancar(duracao / 1000));
    heroi.atualizar(mundo.jogador, relogio.fracao(), segundos);
    inimigos.atualizar(mundo, relogio.fracao(), segundos);
    efeitos.atualizar(segundos);
    mostrador.atualizar(mundo);
    tela.seguir(heroi.lugar.x, heroi.lugar.y, segundos);
    tela.desenhar();

    painel.registrar(duracao, performance.now() - inicio, mundo.inimigos.length);
  }
  requestAnimationFrame(quadro);

  // Só no modo de desenvolvimento: deixa os testes no navegador lerem o estado do jogo.
  if (import.meta.env.DEV) {
    Object.assign(window, {
      segundoSopro: {
        heroi,
        tela,
        get mundo() {
          return mundo;
        },
      },
    });
  }
}
