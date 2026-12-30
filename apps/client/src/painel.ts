const INTERVALO = 500;
const numero = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export interface Painel {
  /** Chamar uma vez por quadro, com tudo em milissegundos. */
  registrar(duracaoDoQuadro: number, trabalho: number, quantosInimigos: number): void;
}

export function criarPainel(elemento: HTMLElement): Painel {
  const fps = criarLinha(elemento, 'FPS');
  const quadro = criarLinha(elemento, 'Tempo de quadro');
  const pior = criarLinha(elemento, 'Pior quadro');
  const processador = criarLinha(elemento, 'Processador');
  const inimigos = criarLinha(elemento, 'Inimigos');

  let quadros = 0;
  let tempo = 0;
  let tempoDeTrabalho = 0;
  let maior = 0;

  return {
    registrar(duracaoDoQuadro, trabalho, quantosInimigos) {
      quadros++;
      tempo += duracaoDoQuadro;
      tempoDeTrabalho += trabalho;
      maior = Math.max(maior, duracaoDoQuadro);
      if (tempo < INTERVALO) return;

      fps.textContent = String(Math.round((quadros * 1000) / tempo));
      quadro.textContent = `${numero.format(tempo / quadros)} ms`;
      pior.textContent = `${numero.format(maior)} ms`;
      inimigos.textContent = String(quantosInimigos);
      processador.textContent = `${numero.format(tempoDeTrabalho / quadros)} ms`;
      quadros = tempo = tempoDeTrabalho = maior = 0;
    },
  };
}

function criarLinha(elemento: HTMLElement, nome: string): HTMLElement {
  const titulo = document.createElement('dt');
  titulo.textContent = nome;
  const valor = document.createElement('dd');
  valor.textContent = '–';
  elemento.append(titulo, valor);
  return valor;
}
