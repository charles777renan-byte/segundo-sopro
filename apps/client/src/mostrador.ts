import type { Evento } from '@segundo-sopro/sim';
import type { Vista } from './rede/vista.ts';

/** Tempo para ver o Sopro subir antes de o aviso aparecer. */
const ESPERA_DO_AVISO = 900;

export interface Mostrador {
  ouvir(evento: Evento): void;
  /** Com o nome do Farol, é um mapa: quem cai volta para lá. Sem ele, é a arena, com as ondas. */
  atualizar(vista: Vista, farol?: string): void;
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
    limpar();
    aoRecomecar();
  });
  // Esc fecharia o aviso e deixaria o jogador preso, sem personagem e sem botão
  queda.addEventListener('cancel', (e) => e.preventDefault());

  function limpar(): void {
    clearTimeout(espera);
    espera = undefined;
    queda.close();
  }

  return {
    limpar,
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
    },
    atualizar({ abatidos, chegada, inimigos, jogador, outros }, farol) {
      if (farol === undefined) escrever(
        achar('onda'),
        chegada.modo !== 'ondas'
          ? 'Teste: você não morre'
          : chegada.onda === 0
            ? 'Prepare-se'
            : `Onda ${chegada.onda} · faltam ${inimigos.length + chegada.faltaChegar}`,
      );
      // Na arena, enquanto alguém do grupo está de pé, a partida continua
      if (jogador.vida > 0 || (farol === undefined && outros.some(({ vida }) => vida > 0))) {
        if (espera !== undefined) limpar();
        return;
      }
      espera ??= setTimeout(() => queda.showModal(), ESPERA_DO_AVISO);
      if (farol !== undefined) return escrever(achar('queda-resumo'), `O ${farol} chamou a sua alma de volta. O que você veste se gastou um pouco.`);
      const caidos = abatidos === 1 ? '1 inimigo abatido' : `${abatidos} inimigos abatidos`;
      escrever(achar('queda-resumo'), `Sua alma voltou ao Farol. Onda ${chegada.onda}, ${caidos}.`);
    },
  };
}
