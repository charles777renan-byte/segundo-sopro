import type { Evento, Mundo } from '@segundo-sopro/sim';

/** Tempo para ver o Sopro subir antes de o aviso aparecer. */
const ESPERA_DO_AVISO = 900;

export interface Mostrador {
  ouvir(evento: Evento): void;
  atualizar(mundo: Mundo): void;
  /** Chamar ao começar outra partida: o aviso da queda anterior não pode abrir por cima dela. */
  limpar(): void;
}

/** Onda e aviso de queda. Só mexe na página quando algum valor muda. */
export function criarMostrador(aoRecomecar: () => void): Mostrador {
  const achar = (id: string) => document.querySelector<HTMLElement>(`#${id}`)!;
  const anuncio = achar('anuncio');
  const queda = document.querySelector<HTMLDialogElement>('#queda')!;
  let espera: ReturnType<typeof setTimeout> | undefined;
  const ultimos = new Map<HTMLElement, string>();

  function escrever(elemento: HTMLElement, texto: string): void {
    if (ultimos.get(elemento) === texto) return;
    ultimos.set(elemento, texto);
    elemento.textContent = texto;
  }

  // Enter funciona sozinho: o botão recebe o foco quando o aviso abre
  achar('recomecar').addEventListener('click', () => {
    queda.close();
    aoRecomecar();
  });
  // Esc fecharia o aviso e deixaria o jogador preso, sem personagem e sem botão
  queda.addEventListener('cancel', (e) => e.preventDefault());

  return {
    limpar: () => clearTimeout(espera),
    ouvir(evento) {
      if (evento.tipo === 'onda') {
        anuncio.textContent = `Onda ${evento.numero}`;
        anuncio.getAnimations().forEach((animacao) => animacao.cancel());
        anuncio.animate(
          [
            { opacity: 0, translate: '-50% 12px' },
            { opacity: 1, translate: '-50% 0', offset: 0.15 },
            { opacity: 1, translate: '-50% 0', offset: 0.7 },
            { opacity: 0, translate: '-50% -8px' },
          ],
          { duration: 2200, easing: 'ease-out' },
        );
      }
      if (evento.tipo === 'queda') espera = setTimeout(() => queda.showModal(), ESPERA_DO_AVISO);
    },
    atualizar(mundo) {
      const { abatidos, chegada, inimigos, jogador } = mundo;
      escrever(
        achar('onda'),
        chegada.modo !== 'ondas'
          ? 'Teste: você não morre'
          : chegada.onda === 0
            ? 'Prepare-se'
            : `Onda ${chegada.onda} · faltam ${inimigos.length + chegada.fila.length}`,
      );
      if (jogador.vida > 0) return;
      const caidos = abatidos === 1 ? '1 inimigo abatido' : `${abatidos} inimigos abatidos`;
      escrever(achar('queda-resumo'), `Sua alma voltou ao Farol. Onda ${chegada.onda}, ${caidos}.`);
    },
  };
}
