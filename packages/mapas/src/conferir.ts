import { cabe } from '@segundo-sopro/sim';
import { chegadas } from './grade.ts';
import { arenaDe } from './ler.ts';
import type { MapaPronto } from './tipos.ts';

/** Distância de onde a tecla G alcança. */
const PERTO = 2.2;

/** Anda pelo mapa a partir de cada portal e diz o que não se alcança. Vazio quer dizer que está certo. */
export function conferirMapa(mapa: MapaPronto): string[] {
  const arena = arenaDe(mapa);
  const erros: string[] = [];
  const falta = (oQue: string, de: string) => erros.push(`${mapa.id}: não se chega a "${oQue}" vindo de ${de}`);
  for (const portal of mapa.portais) {
    const de = `portal de ${portal.para}`;
    if (!cabe({ arena }, portal.chegadaX, portal.chegadaZ, 0.5)) erros.push(`${mapa.id}: a chegada do ${de} está dentro de algo`);
    const { chega } = chegadas(arena, portal.chegadaX, portal.chegadaZ);
    for (const outro of mapa.portais) if (!chega(outro.x, outro.z, outro.fechado ? PERTO : 0)) falta(`portal de ${outro.para}`, de);
    for (const { nome, x, z, tipo } of mapa.pontos) if (!chega(x, z, tipo === 'lugar' ? 8 : 4.5)) falta(nome, de);
    for (const { nome, x, z } of mapa.acampamentos) if (!chega(x, z, 1)) falta(nome, de);
    for (const { id, x, z } of mapa.moradores) if (!chega(x, z, 1)) falta(id, de);
    for (const { tipo, x, z } of mapa.coletas) if (!chega(x, z)) falta(tipo, de);
  }
  return erros;
}
