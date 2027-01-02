import { BOTOES_DE_PODER, type BotaoDePoder, type Comandos } from '@segundo-sopro/sim';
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

/** Valem no aperto, não enquanto a tecla fica presa: uma tecla segurada não gasta duas cargas. */
const TECLAS: Record<string, Partial<Comandos>> = {
  KeyQ: { suprema: true },
  KeyE: { peito: true },
  KeyR: { elmo: true },
  KeyC: { quarto: true },
  Space: { botas: true },
  KeyF: { beber: true },
  Digit1: { trocar: true },
};
/** Estas também contam enquanto ficam presas: há poderes de segurar. */
const DE_SEGURAR: Record<string, BotaoDePoder> = { KeyQ: 'suprema', KeyE: 'peito', KeyR: 'elmo', KeyC: 'quarto' };
const ACAO_DO_MOUSE: Record<number, 'atacar' | 'principal'> = { 0: 'atacar', 2: 'principal' };
const SOLTOS = {
  atacar: false,
  principal: false,
  suprema: false,
  peito: false,
  elmo: false,
  quarto: false,
  presos: 0,
  botas: false,
  beber: false,
  trocar: false,
} as const;

/** A mira passa na altura do peito. No chão, apontar para o lado faria o personagem olhar torto. */
const ALTURA_DA_MIRA = 0.8 * PIXELS_POR_METRO_DE_ALTURA;

export interface Controles {
  /** Chamar só quando houver passo para simular: um clique rápido vale até ser lido uma vez. */
  ler(): Comandos;
  /** O clique na arma vale como a tecla de trocar. */
  trocar(): void;
}
/** Com uma janela aberta e o jogo andando, dá para andar e trocar de arma, e mais nada. */
export const soAndar = (comandos: Comandos): Comandos => ({ ...comandos, ...SOLTOS, trocar: comandos.trocar });
export const PARADO = { moverX: 0, moverZ: 0, ...SOLTOS } as const;

export function criarControles(tela: Tela): Controles {
  const apertadas = new Set<string>();
  const presas = new Set<BotaoDePoder>();
  /** Botões do mouse segurados. Eles repetem o ataque ou a habilidade principal. */
  const segurados = { atacar: false, principal: false };
  /** O que foi apertado desde a última leitura. */
  let pedidos: Partial<Comandos> = {};
  const mouse = { x: innerWidth / 2, y: innerHeight };

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
    // Em um botão da página, Espaço continua sendo o clique do teclado
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
    const pedido = TECLAS[e.code];
    if (pedido) {
      e.preventDefault();
      if (e.repeat) return;
      Object.assign(pedidos, pedido);
      const deSegurar = DE_SEGURAR[e.code];
      if (deSegurar) presas.add(deSegurar);
      return;
    }
    if (!(e.code in DIRECOES)) return;
    e.preventDefault();
    apertadas.add(e.code);
  });
  addEventListener('keyup', (e) => {
    apertadas.delete(e.code);
    const deSegurar = DE_SEGURAR[e.code];
    if (deSegurar) presas.delete(deSegurar);
  });
  // Quem troca de janela segurando uma tecla não avisa que a soltou, e o personagem andaria sozinho.
  addEventListener('blur', () => {
    apertadas.clear();
    presas.clear();
    segurados.atacar = segurados.principal = false;
  });
  // mousedown, e não pointerdown: este último não avisa do segundo botão com o primeiro apertado
  addEventListener('mousedown', (e) => {
    const acao = ACAO_DO_MOUSE[e.button];
    // Clique em botão da página não é golpe
    if (!acao || !(e.target instanceof HTMLCanvasElement) || e.target.id !== 'jogo') return;
    segurados[acao] = pedidos[acao] = true;
  });
  addEventListener('mouseup', (e) => {
    const acao = ACAO_DO_MOUSE[e.button];
    if (acao) segurados[acao] = false;
  });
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
      const presos = BOTOES_DE_PODER.reduce((bits, botao, i) => bits | (presas.has(botao) || (botao === 'principal' && segurados.principal) ? 1 << i : 0), 0);
      const comandos = { moverX: mover.x, moverZ: mover.z, miraX: mira.x, miraZ: mira.z, ...SOLTOS, ...segurados, ...pedidos, presos };
      pedidos = {};
      return comandos;
    },
    trocar: () => void (pedidos.trocar = true),
  };
}
