import type { Area } from '../desenhar.ts';
import type { Coisa } from './coisasDaCidade.ts';
import * as cidade from './coisasDaCidade.ts';
import * as campo from './coisasDoCampo.ts';
import { Obra } from './obra.ts';

// Objetos soltos dos mapas: cada nome é uma animação da folha, e cada quadro, uma variação dele.

export const AREA_DAS_COISAS: Area = { largura: 240, altura: 260, ancoraX: 120, ancoraY: 180 };

const COISAS = {
  barril: [2, cidade.barris],
  caixote: [2, cidade.caixotes],
  carroca: [1, cidade.carroca(false)],
  carrocaQuebrada: [1, cidade.carroca(true)],
  poco: [1, cidade.poco],
  banca: [3, cidade.banca],
  lapide: [3, campo.lapide],
  caixao: [1, campo.caixao],
  cepo: [1, cidade.cepo],
  vela: [2, campo.velas],
  barricada: [1, campo.barricada],
  tenda: [1, campo.tenda],
  fogueira: [4, cidade.fogueira],
  placa: [1, cidade.placa],
  saco: [2, cidade.sacos],
  boneco: [1, cidade.boneco],
  banco: [1, cidade.assento],
  flores: [2, cidade.flores],
  bandeira: [4, cidade.bandeira],
  paMoinho: [1, campo.paMoinho],
  pilar: [1, campo.pilar],
  pilarQuebrado: [1, campo.pilarQuebrado],
  altar: [1, campo.altar],
  mesa: [1, cidade.mesa],
  bau: [2, cidade.bau],
  fonte: [1, cidade.fonte],
  bigorna: [1, cidade.bigorna],
  ossos: [1, campo.ossos],
} satisfies Record<string, readonly [quadros: number, fazer: Coisa]>;

export type NomeDeCoisa = keyof typeof COISAS;
export const QUADROS_DAS_COISAS: Readonly<Record<string, number>> = Object.fromEntries(Object.entries(COISAS).map(([nome, [quadros]]) => [nome, quadros]));

export function desenharCoisa(nome: NomeDeCoisa, variacao: number): Int32Array {
  const obra = new Obra();
  COISAS[nome][1](obra, variacao);
  return obra.desenhar(AREA_DAS_COISAS).cores;
}
