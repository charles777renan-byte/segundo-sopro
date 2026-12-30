import { avancar, criarMundo, criarRelogio } from '@segundo-sopro/sim';
import { criarCenario } from './cenario.ts';
import { criarControles } from './controles.ts';
import { criarHeroi } from './heroi.ts';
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

function iniciar(): void {
  const mundo = criarMundo();
  const relogio = criarRelogio();
  const tela = criarTela(document.querySelector<HTMLCanvasElement>('#jogo')!);
  const controles = criarControles(tela);
  const painel = criarPainel(document.querySelector<HTMLElement>('#painel')!);
  const heroi = criarHeroi();
  tela.cena.add(criarCenario(mundo.arena), heroi.grupo);

  let anterior = performance.now();

  function quadro(agora: number): void {
    requestAnimationFrame(quadro);
    const duracao = Math.max(0, agora - anterior);
    anterior = agora;
    const inicio = performance.now();

    const comandos = controles.ler();
    const passos = relogio.avancar(duracao / 1000);
    for (let i = 0; i < passos; i++) avancar(mundo, comandos);

    heroi.atualizar(mundo.jogador, relogio.fracao(), duracao / 1000);
    tela.seguir(heroi.lugar.x, heroi.lugar.y, duracao / 1000);
    tela.desenhar();

    painel.registrar(duracao, performance.now() - inicio);
  }
  requestAnimationFrame(quadro);

  // Só no modo de desenvolvimento: deixa os testes no navegador lerem o estado do jogo.
  if (import.meta.env.DEV) Object.assign(window, { segundoSopro: { mundo, heroi, tela } });
}
