import type { Area, Desenho } from '../../desenhar.ts';
import { Obra } from '../obra.ts';
import type { NomeDePredio } from '../predios.ts';
import * as casas from './casas.ts';
import * as doMato from './doMato.ts';
import * as farois from './farois.ts';
import * as moinhos from './moinhos.ts';
import * as muralha from './muralhaAlta.ts';
import * as oficios from './oficios.ts';

/** Quem constrói cada prédio. A origem é o meio da base, no chão. */
const CONSTRUTORES: Readonly<Record<NomeDePredio, (o: Obra) => void>> = {
  casaPequena: casas.casaPequena,
  casaPequena2: casas.casaPequena2,
  casaGrande: casas.casaGrande,
  sobrado: casas.sobrado,
  celeiro: moinhos.celeiro,
  moinho: moinhos.moinho,
  moinhoQuebrado: moinhos.moinhoQuebrado,
  farol: farois.farol,
  farolPequeno: farois.farolPequeno,
  oficina: oficios.oficina,
  salao: oficios.salao,
  banco: oficios.banco,
  portaoDaRainha: muralha.portaoDaRainha,
  casaDoAntigo: doMato.casaDoAntigo,
  capela: doMato.capela,
  torre: muralha.torre,
  tendaGrande: doMato.tendaGrande,
};

export function construir(nome: NomeDePredio, area: Area): Desenho {
  const obra = new Obra();
  CONSTRUTORES[nome](obra);
  return obra.desenhar(area);
}
