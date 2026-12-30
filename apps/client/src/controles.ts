import type { Comandos } from '@segundo-sopro/sim';
import { direcaoNoChao, paraChao, PIXELS_POR_METRO_DE_ALTURA } from './projecao.ts';
import type { Tela } from './tela.ts';

// Pela posição da tecla (code), não pela letra: funciona igual em qualquer layout de teclado.
// Ctrl nunca entra aqui, porque Ctrl+W fecha a aba.
const DIRECOES: Record<string, readonly [direita: number, baixo: number]> = {
  KeyW: [0, -1],
  KeyA: [-1, 0],
  KeyS: [0, 1],
  KeyD: [1, 0],
};

/** A mira passa na altura do peito. No chão, apontar para o lado faria o personagem olhar torto. */
const ALTURA_DA_MIRA = 0.8 * PIXELS_POR_METRO_DE_ALTURA;

export interface Controles {
  ler(): Comandos;
}

export function criarControles(tela: Tela): Controles {
  const apertadas = new Set<string>();
  const mouse = { x: innerWidth / 2, y: innerHeight };

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !(e.code in DIRECOES)) return;
    e.preventDefault();
    apertadas.add(e.code);
  });
  addEventListener('keyup', (e) => apertadas.delete(e.code));
  // Quem troca de janela segurando uma tecla não avisa que a soltou, e o personagem andaria sozinho.
  addEventListener('blur', () => apertadas.clear());
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  return {
    ler() {
      let direita = 0;
      let baixo = 0;
      for (const tecla of apertadas) {
        const [d, b] = DIRECOES[tecla]!;
        direita += d;
        baixo += b;
      }
      const mover = direcaoNoChao(direita, baixo);
      const alvo = tela.sobOMouse(mouse.x, mouse.y);
      const mira = paraChao(alvo.x, alvo.y + ALTURA_DA_MIRA);
      return { moverX: mover.x, moverZ: mover.z, miraX: mira.x, miraZ: mira.z };
    },
  };
}
