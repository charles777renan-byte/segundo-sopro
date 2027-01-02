export type TipoDeObstaculo = 'parede' | 'cerca' | 'feno' | 'trigo' | 'agua' | 'objeto' | 'porta' | 'pilar';

/** Baixos ou vazados: param quem anda, mas não o que voa. */
export const DEIXA_VOAR: ReadonlySet<TipoDeObstaculo> = new Set(['cerca', 'agua']);

/** Retângulo no chão, alinhado aos eixos. x e z são o centro. */
export interface Obstaculo {
  tipo: TipoDeObstaculo;
  x: number;
  z: number;
  meiaLargura: number;
  meiaProfundidade: number;
}

/** O centro da arena é o ponto (0, 0). Na tela isométrica, x desce para a direita e z desce para a esquerda. */
export interface Arena {
  meiaLargura: number;
  meiaProfundidade: number;
  obstaculos: readonly Obstaculo[];
  /** Quais já não estão lá, pela ordem na lista: a porta que abriu, o pilar que caiu. Trocar a lista inteira, nunca mudá-la. */
  abertos?: readonly number[];
}

/**
 * Um terreiro nos Campos de Halmere: centro livre para a horda, cobertura nas beiradas.
 * Paredes e fardos começam e terminam em metros inteiros, porque são desenhados em ladrilhos de 1 metro.
 */
export const ARENA_DE_HALMERE: Arena = {
  meiaLargura: 24,
  meiaProfundidade: 24,
  obstaculos: [
    // Celeiro em ruínas
    { tipo: 'parede', x: 12, z: -15.5, meiaLargura: 5, meiaProfundidade: 0.5 },
    { tipo: 'parede', x: 16.5, z: -11.5, meiaLargura: 0.5, meiaProfundidade: 3.5 },
    { tipo: 'parede', x: 8.5, z: -7.5, meiaLargura: 1.5, meiaProfundidade: 0.5 },
    // Muro caído
    { tipo: 'parede', x: 1, z: 16.5, meiaLargura: 3, meiaProfundidade: 0.5 },
    // Cercas
    { tipo: 'cerca', x: -11.5, z: -5, meiaLargura: 0.25, meiaProfundidade: 5 },
    { tipo: 'cerca', x: -11, z: 9.5, meiaLargura: 4, meiaProfundidade: 0.25 },
    // Fardos de feno
    { tipo: 'feno', x: -4, z: -13, meiaLargura: 1, meiaProfundidade: 1 },
    { tipo: 'feno', x: -6, z: -14, meiaLargura: 1, meiaProfundidade: 1 },
    { tipo: 'feno', x: 9, z: 6, meiaLargura: 1, meiaProfundidade: 1 },
    { tipo: 'feno', x: 10, z: 8, meiaLargura: 1, meiaProfundidade: 1 },
    { tipo: 'feno', x: 17, z: 15, meiaLargura: 1, meiaProfundidade: 1 },
    { tipo: 'feno', x: -17, z: 16, meiaLargura: 1, meiaProfundidade: 1 },
  ],
};
