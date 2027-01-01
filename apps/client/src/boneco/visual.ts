/** Os números são índices nas listas de `docs/conteudo/aparencia.json`. */
export interface Aparencia {
  raca: 'humano' | 'kharu';
  /** 0 é o A, mais estreito; 1 é o B, mais largo. */
  corpo: 0 | 1;
  pele: number;
  cabelo: number;
  corDoCabelo: number;
  barba: number;
  /** Orelhas, cauda e pelagem só valem para os Kharu. */
  orelhas: number;
  cauda: number;
  pelagem: number;
  /** Rosto, olhos e marca só aparecem no retrato. */
  rosto: number;
  olhos: number;
  corDosOlhos: number;
  marca: number;
}

/** O id da peça do catálogo em cada lugar. Um id vazio ou sem desenho deixa aquela parte do corpo à mostra. */
export interface PecasDoVisual {
  arma: string;
  peito: string;
  elmo: string;
  botas: string;
  capa?: string;
}

/** Tudo o que decide como um personagem aparece. */
export interface Visual {
  aparencia: Aparencia;
  pecas: PecasDoVisual;
  mostrarElmo: boolean;
}

/** O herói de sempre: cabelo curto e espetado, castanho. */
export const APARENCIA_PADRAO: Aparencia = {
  raca: 'humano',
  corpo: 0,
  pele: 1,
  cabelo: 2,
  corDoCabelo: 3,
  barba: 0,
  orelhas: 0,
  cauda: 0,
  pelagem: 0,
  rosto: 0,
  olhos: 0,
  corDosOlhos: 0,
  marca: 0,
};
