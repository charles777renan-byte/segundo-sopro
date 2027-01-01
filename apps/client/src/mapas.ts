import bosque from '@segundo-sopro/mapas/prontos/bosque.json' with { type: 'json' };
import halmere from '@segundo-sopro/mapas/prontos/halmere.json' with { type: 'json' };
import moinhos from '@segundo-sopro/mapas/prontos/moinhos.json' with { type: 'json' };
import trigais from '@segundo-sopro/mapas/prontos/trigais.json' with { type: 'json' };
import { gerarFenda, type Destino, type IdDeMapa, type MapaPronto, type NivelDaFenda } from '@segundo-sopro/mapas';
import type { MapaDoServidor } from '@segundo-sopro/rede';

export const MAPAS = { halmere, trigais, moinhos, bosque } as unknown as Readonly<Record<IdDeMapa, MapaPronto>>;
export const ehMapa = (id: string): id is IdDeMapa => Object.hasOwn(MAPAS, id);

/** Os que ainda não abriram têm nome, para a barricada dizer aonde o caminho vai. */
const FECHADOS: Record<Exclude<Destino, IdDeMapa>, string> = {
  ribeira: 'Ribeira dos Faróis', pedreira: 'Pedreira Baixa', vila: 'Vila do Velório', forcas: 'Campo das Forcas',
};
export const nomeDoDestino = (para: Destino): string => (ehMapa(para) ? MAPAS[para].nome : FECHADOS[para]);

/** O mapa de que o servidor falou. A arena de testes não é um deles. */
export function mapaDe({ id, semente, nivel }: MapaDoServidor): MapaPronto | undefined {
  if (id === 'arena') return undefined;
  return id === 'fenda' ? gerarFenda(semente, nivel as NivelDaFenda) : MAPAS[id];
}

/** Por qual portal sair para chegar a outro mapa pelo caminho mais curto. */
export function portalPara(de: IdDeMapa, para: IdDeMapa): MapaPronto['portais'][number] | undefined {
  const fila = MAPAS[de].portais.filter(({ fechado }) => !fechado).map((portal) => ({ portal, em: portal.para }));
  const vistos = new Set<string>([de]);
  for (const { portal, em } of fila) {
    if (em === para) return portal;
    if (!ehMapa(em) || vistos.has(em)) continue;
    vistos.add(em);
    for (const seguinte of MAPAS[em].portais) if (!seguinte.fechado) fila.push({ portal, em: seguinte.para });
  }
  return undefined;
}
