import type { Arena, Jogador } from '@segundo-sopro/sim';
import type { EnteNaFoto, Foto, GeloNaFoto, InimigoNaFoto, ProjetilNaFoto, SalaNaFoto, ZonaNaFoto } from '@segundo-sopro/rede';

/**
 * O mundo como a tela mostra. O próprio jogador está adiantado; o resto é o que o servidor contou,
 * um ou dois passos atrás. O desenho e a interface só leem isto.
 */
export interface Vista {
  arena: Arena;
  passo: number;
  jogador: Jogador;
  outros: Jogador[];
  inimigos: InimigoNaFoto[];
  projeteis: ProjetilNaFoto[];
  zonas: ZonaNaFoto[];
  /** O que os poderes deixaram no mundo, e quem eles congelaram. */
  entes: EnteNaFoto[];
  gelos: readonly GeloNaFoto[];
  abatidos: number;
  chegada: Pick<Foto, 'modo' | 'quantos' | 'onda' | 'faltaChegar'>;
  /** Nas fendas, como está cada sala. */
  salas: SalaNaFoto[];
}

export function criarVista(arena: Arena, foto: Foto): Vista {
  const vista: Vista = {
    arena,
    passo: 0,
    jogador: { ...foto.eu },
    outros: [],
    inimigos: [],
    projeteis: [],
    zonas: [],
    entes: [],
    gelos: [],
    abatidos: 0,
    chegada: foto,
    salas: [],
  };
  mostrar(vista, foto);
  return vista;
}

/** Passa para a foto seguinte. Cada um continua sendo o mesmo objeto, e lembra de onde veio. */
export function mostrar(vista: Vista, foto: Foto): void {
  const { passo, abatidos, modo, quantos, onda, faltaChegar, jogadores, eu, salas, gelos } = foto;
  Object.assign(vista, { passo, abatidos, salas, gelos, chegada: { modo, quantos, onda, faltaChegar } });
  const conhecidos = new Map(vista.outros.map((outro) => [outro.id, outro]));
  // A foto já diz de onde cada jogador veio: quem se teleporta não desliza
  vista.outros = jogadores
    .filter(({ id }) => id !== eu.id)
    .map((novo) => Object.assign(conhecidos.get(novo.id) ?? novo, novo));
  const antigos = vista.inimigos;
  vista.inimigos = continuar(antigos, foto.inimigos);
  const vivos = new Set(vista.inimigos);
  for (const inimigo of antigos) if (!vivos.has(inimigo)) inimigo.vida = 0;
  vista.projeteis = continuar(vista.projeteis, foto.projeteis);
  vista.zonas = continuar(vista.zonas, foto.zonas);
  vista.entes = continuar(vista.entes, foto.entes);
}

/** Nada novo chegou: sem isto, o desenho repetiria o último deslize. */
export function parar(vista: Vista): void {
  for (const lista of [vista.inimigos, vista.projeteis, vista.zonas, vista.entes, vista.outros]) {
    for (const coisa of lista) {
      coisa.xAnterior = coisa.x;
      coisa.zAnterior = coisa.z;
    }
  }
}

interface Coisa {
  id: number;
  tipo: string;
  x: number;
  z: number;
  xAnterior: number;
  zAnterior: number;
}

function continuar<T extends Coisa>(antes: readonly T[], agora: readonly T[]): T[] {
  const conhecidos = new Map(antes.map((coisa) => [coisa.id, coisa]));
  return agora.map((nova) => {
    const mesma = conhecidos.get(nova.id);
    if (!mesma || mesma.tipo !== nova.tipo) return nova;
    const { x, z } = mesma;
    return Object.assign(mesma, nova, { xAnterior: x, zAnterior: z });
  });
}
