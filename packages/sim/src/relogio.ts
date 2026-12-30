import { DT, MAXIMO_DE_PASSOS_POR_QUADRO } from './constantes.ts';

export interface Relogio {
  /** Recebe a duração do quadro e responde quantos passos da simulação rodar agora. */
  avancar(segundos: number): number;
  /** Quanto do próximo passo já se passou, de 0 a 1. O desenho usa isso para suavizar. */
  fracao(): number;
}

export function criarRelogio(): Relogio {
  let sobra = 0;
  return {
    avancar(segundos) {
      sobra += segundos;
      const passos = Math.floor(sobra / DT);
      if (passos > MAXIMO_DE_PASSOS_POR_QUADRO) {
        sobra = 0;
        return MAXIMO_DE_PASSOS_POR_QUADRO;
      }
      sobra -= passos * DT;
      return passos;
    },
    fracao: () => Math.min(sobra / DT, 1),
  };
}
