// Distâncias em metros, tempo em segundos.

export const PASSOS_POR_SEGUNDO = 60;
export const DT = 1 / PASSOS_POR_SEGUNDO;
/** Depois de uma travada, o jogo perde tempo em vez de tentar recuperar tudo de uma vez. */
export const MAXIMO_DE_PASSOS_POR_QUADRO = 5;

export const VELOCIDADE_DO_JOGADOR = 7;
/** Alta de propósito: sai do zero à velocidade máxima em um décimo de segundo. */
export const ACELERACAO_DO_JOGADOR = 70;
export const RAIO_DO_JOGADOR = 0.45;
export const VIDA_DO_JOGADOR = 100;

/** Espera entre a chegada de dois inimigos, para eles não surgirem todos no mesmo passo. */
export const ESPERA_ENTRE_CHEGADAS = 1.2;
export const DISTANCIA_MINIMA_DA_CHEGADA = 12;
