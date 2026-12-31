import { avancar, comecarOndas, criarMundo, criarRelogio, manterInimigos, type Mundo } from '@segundo-sopro/sim';
import { criarAvisos } from './avisos.ts';
import { criarCenario } from './cenario.ts';
import { criarControles } from './controles.ts';
import { criarEfeitos } from './efeitos.ts';
import { criarHeroi } from './heroi.ts';
import { criarInimigos } from './inimigos.ts';
import { criarModos, type Modo } from './modos.ts';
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

function novaPartida(modo: Modo): Mundo {
  const mundo = criarMundo(undefined, Date.now() | 0);
  if (modo === 0) {
    comecarOndas(mundo);
  } else {
    manterInimigos(mundo, modo);
    mundo.imortal = true;
  }
  return mundo;
}

function iniciar(): void {
  let modo: Modo = 0;
  let mundo = novaPartida(modo);
  const relogio = criarRelogio();
  const tela = criarTela(document.querySelector<HTMLCanvasElement>('#jogo')!);
  const controles = criarControles(tela);
  const painel = criarPainel(document.querySelector<HTMLElement>('#painel')!);
  const heroi = criarHeroi();
  const inimigos = criarInimigos();
  const avisos = criarAvisos();
  const efeitos = criarEfeitos();
  const recomecar = () => {
    mundo = novaPartida(modo);
    inimigos.limpar();
    efeitos.limpar();
  };
  const mostrador = criarMostrador(recomecar);
  criarModos(document.querySelector<HTMLElement>('#modos')!, (escolhido) => {
    modo = escolhido;
    recomecar();
  });
  tela.cena.add(criarCenario(mundo.arena), heroi.grupo, inimigos.grupo, avisos.grupo, efeitos.grupo);

  function simular(passos: number): void {
    if (passos === 0) return;
    const comandos = controles.ler();
    for (let i = 0; i < passos; i++) {
      avancar(mundo, comandos);
      for (const evento of mundo.eventos) {
        inimigos.ouvir(evento);
        efeitos.ouvir(evento);
        mostrador.ouvir(evento);
        if (evento.tipo === 'acerto') tela.tremer(1);
        if (evento.tipo === 'ferido') {
          heroi.piscar();
          tela.tremer(4);
        }
        if (evento.tipo === 'impacto') tela.tremer(3);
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
    avisos.atualizar(mundo);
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
