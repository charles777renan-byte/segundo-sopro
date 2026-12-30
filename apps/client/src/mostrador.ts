import { VIDA_DO_JOGADOR, type Mundo } from '@segundo-sopro/sim';

/** Tempo para ver o Sopro subir antes de o aviso aparecer. */
const ESPERA_DO_AVISO = 900;

export interface Mostrador {
  atualizar(mundo: Mundo): void;
}

/** Barra de vida e aviso de queda. Só mexe na página quando algum valor muda. */
export function criarMostrador(aoRecomecar: () => void): Mostrador {
  const barra = document.querySelector<HTMLElement>('#vida')!;
  const numero = document.querySelector<HTMLElement>('#vida-numero')!;
  const queda = document.querySelector<HTMLDialogElement>('#queda')!;
  const resumo = document.querySelector<HTMLElement>('#queda-resumo')!;
  let vidaMostrada = -1;

  // Enter funciona sozinho: o botão recebe o foco quando o aviso abre
  document.querySelector('#recomecar')!.addEventListener('click', () => {
    queda.close();
    aoRecomecar();
  });
  // Esc fecharia o aviso e deixaria o jogador preso, sem personagem e sem botão
  queda.addEventListener('cancel', (e) => e.preventDefault());

  return {
    atualizar(mundo) {
      const { vida } = mundo.jogador;
      if (vida === vidaMostrada) return;
      vidaMostrada = vida;
      barra.style.setProperty('--quanto', String(vida / VIDA_DO_JOGADOR));
      barra.setAttribute('aria-valuenow', String(vida));
      numero.textContent = `${vida} / ${VIDA_DO_JOGADOR}`;
      if (vida > 0) return;
      const { abatidos } = mundo;
      resumo.textContent =
        abatidos === 0
          ? 'Sua alma voltou ao Farol.'
          : `Sua alma voltou ao Farol. ${abatidos} ${abatidos === 1 ? 'rato ficou' : 'ratos ficaram'} pelo caminho.`;
      setTimeout(() => queda.showModal(), ESPERA_DO_AVISO);
    },
  };
}
