/** Milissegundos com o mouse parado sobre o botão. Sem espera, a explicação piscaria no meio da luta. */
const ESPERA = 250;

export interface Explicado {
  elemento: HTMLElement;
  nome: string;
  detalhe: string;
}

/** Explica o botão sob o mouse. O mouse passa pela interface, então a posição é que diz onde ele está. */
export function criarDica(dica: HTMLElement, explicados: readonly Explicado[]) {
  let lugares: DOMRect[] = [];
  let sob = -1;
  let espera: ReturnType<typeof setTimeout> | undefined;

  function mostrar(): void {
    const { nome, detalhe } = explicados[sob]!;
    const { left, width, top } = lugares[sob]!;
    const linhas = document.createElement('small');
    linhas.textContent = detalhe;
    dica.replaceChildren(nome, linhas);
    dica.style.left = `${left + width / 2}px`;
    dica.style.top = `${top}px`;
    dica.hidden = false;
  }
  function esconder(): void {
    clearTimeout(espera);
    sob = -1;
    dica.hidden = true;
  }

  addEventListener('pointermove', ({ clientX: x, clientY: y }) => {
    const agora = lugares.findIndex((l) => x >= l.left && x < l.right && y >= l.top && y < l.bottom);
    // Depois de aberta, a explicação fica; antes disso, qualquer movimento recomeça a espera
    if (agora === sob && (sob < 0 || !dica.hidden)) return;
    esconder();
    sob = agora;
    if (sob >= 0) espera = setTimeout(mostrar, ESPERA);
  });
  document.documentElement.addEventListener('pointerleave', esconder);

  return {
    esconder,
    /** Chamar quando os botões mudam de lugar. */
    medir() {
      esconder();
      lugares = explicados.map(({ elemento }) => elemento.getBoundingClientRect());
    },
  };
}
