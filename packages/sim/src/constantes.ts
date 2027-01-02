// Distâncias em metros, tempo em segundos.

export const PASSOS_POR_SEGUNDO = 60;
export const DT = 1 / PASSOS_POR_SEGUNDO;
/** Depois de uma travada, o jogo perde tempo em vez de tentar recuperar tudo de uma vez. */
export const MAXIMO_DE_PASSOS_POR_QUADRO = 5;

/** Os inimigos andam no mesmo ritmo: quem muda uma, muda as `FICHAS` e o tempo dos avisos no chão junto. */
export const VELOCIDADE_DO_JOGADOR = 4.76;
/** Alta de propósito: sai do zero à velocidade máxima em um décimo de segundo. */
export const ACELERACAO_DO_JOGADOR = 70;
export const RAIO_DO_JOGADOR = 0.45;
export const VIDA_DO_JOGADOR = 100;

export const POCOES_NO_COMECO = 3;
export const MAXIMO_DE_POCOES = 3;
export const CURA_DA_POCAO = 45;
export const RECARGA_DA_POCAO = 0.8;

/** Inimigos vivos ao mesmo tempo em uma onda. Os que passam disso esperam no trigal. */
export const LIMITE_DE_ATIVOS = 150;
export const DISTANCIA_MINIMA_DA_CHEGADA = 12;

export const SOPRO_MAXIMO = 100;
export const SOPRO_POR_SEGUNDO = 10;

export const CHANCE_DE_CRITICO = 0.05;
export const MULTIPLICADOR_DO_CRITICO = 2;

/** Uma habilidade em área nunca acerta mais que isto por vez. */
export const LIMITE_DE_ALVOS = 25;
