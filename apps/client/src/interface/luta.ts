import { PLACA } from '@segundo-sopro/arte/interface';
import { vidaMaxima, type Evento } from '@segundo-sopro/sim';
import type { Arte } from '../arte/carregar.ts';
import type { Vista } from '../rede/vista.ts';
import { criarAlvo, type Alvo } from './alvo.ts';
import { criarBotoes } from './botoes.ts';
import { criarDica } from './dica.ts';
import { criarMapa, type MapaPintado, type Marco } from './mapa.ts';
import { forcaDoPerigo } from './medidor.ts';
import { criarNumeros, criarMedida, marcar, recortar } from './pecas.ts';
import { criarQuadroDoAlvo, criarQuadroDoJogador } from './quadros.ts';
import type { Tamanhos } from '../janelas/tamanhos.ts';
import { alvoAoLado } from './zoom.ts';

export interface InterfaceDeLuta {
  /** Só o que aconteceu com o próprio jogador. */
  ouvir(evento: Evento): void;
  /** Responde o alvo do quadro de cima. */
  atualizar(vista: Vista, segundos: number, marcos?: readonly Marco[]): Alvo | undefined;
  usarMapa(mapa: MapaPintado): void;
  identificar(nome: string | undefined, rosto: string | undefined): void;
  /** Chamar ao começar outra partida. */
  limpar(): void;
  /** Refaz os tamanhos, quando as opções mudam. */
  ajustar(): void;
}

/** Retrato, alvo, mapa e barra. Só lê a vista; nunca decide regra. */
export function criarInterfaceDeLuta(arte: Arte, tamanhos: (largura: number, altura: number) => Tamanhos): InterfaceDeLuta {
  const achar = (id: string) => document.querySelector<HTMLElement>(`#${id}`)!;
  const raiz = document.documentElement;
  for (const folha of ['placa', 'corujas', 'molduras', 'quadros', 'aro'] as const) {
    for (const [nome, imagem] of Object.entries(recortar(arte[folha]))) {
      raiz.style.setProperty(`--${folha}-${nome}`, imagem);
    }
  }
  const retratos = recortar(arte.retratos);
  const escreverNumeros = criarNumeros(arte.algarismos, 'claro');
  const jogador = criarQuadroDoJogador(retratos, escreverNumeros);
  const doAlvo = criarQuadroDoAlvo(retratos, escreverNumeros);
  const mapa = criarMapa(achar('mapa'));
  const botoes = criarBotoes(achar('habilidades'), arte);
  const dica = criarDica(achar('dica'), botoes.explicados);
  const alvo = criarAlvo();
  const perigo = achar('perigo');
  const acender = criarMedida(perigo, '--forca');

  function ajustar(): void {
    const largura = Math.round(innerWidth * devicePixelRatio);
    const { zoom, letra, baixa, muitoBaixa, apertada } = tamanhos(largura, Math.round(innerHeight * devicePixelRatio));
    const naPagina = (pixels: number) => `${pixels / devicePixelRatio}px`;
    raiz.style.setProperty('--p', naPagina(zoom));
    // Os segundos da recarga são maiores que os outros números, mas também em pixels inteiros
    raiz.style.setProperty('--p-grande', naPagina(zoom + Math.max(1, Math.floor(zoom / 2))));
    raiz.style.setProperty('--x-da-barra', naPagina(Math.round((largura - PLACA.largura * zoom) / 2)));
    marcar(raiz, 'data-alvo-embaixo', !alvoAoLado(largura, zoom));
    marcar(raiz, 'data-baixa', baixa);
    marcar(raiz, 'data-muito-baixa', muitoBaixa);
    marcar(raiz, 'data-apertada', apertada);
    raiz.style.setProperty('--t', `${letra}px`);
    raiz.style.setProperty('--z', String(letra / 15));
    raiz.style.setProperty('--p-menor', naPagina(apertada ? Math.max(1, zoom - 1) : zoom));
    dica.medir();
  }
  addEventListener('resize', ajustar);
  ajustar();

  return {
    ajustar,
    ouvir({ tipo }) {
      if (tipo === 'semSopro') jogador.faltouSopro();
      // A explicação aberta seria a da roupa antiga
      else if (tipo === 'troca') dica.esconder();
    },
    usarMapa: mapa.usar,
    identificar: jogador.identificar,
    atualizar(vista, segundos, marcos = []) {
      jogador.atualizar(vista.jogador, segundos);
      const quem = alvo.atualizar(vista, segundos);
      doAlvo.atualizar(quem);
      botoes.atualizar(vista.jogador);
      mapa.atualizar(vista, marcos, segundos);
      const forca = forcaDoPerigo(vista.jogador.vida / vidaMaxima(vista.jogador));
      marcar(perigo, 'hidden', forca === 0);
      acender(Math.round(forca * 50) / 50);
      return quem;
    },
    limpar() {
      alvo.limpar();
      botoes.limpar();
      dica.esconder();
    },
  };
}
