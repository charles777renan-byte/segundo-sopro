import {
  ALCANCE_DO_BOTE, CORTE_DO_CARRASCO, ehAmeaca, FICHAS, RAIO_DA_VINGANCA, RAIO_DAS_CORDAS, RAIO_DO_IMPACTO, RAIO_DO_SABRE, SENTENCA,
} from '@segundo-sopro/sim';
import type { InimigoNaFoto, ZonaNaFoto } from '@segundo-sopro/rede';
import { cor } from './arte/cores.ts';
import type { Marcas } from './marcas.ts';
import type { Vista } from './rede/vista.ts';

const PERIGO = cor('#ff5a36');
const ALCANCE_DA_LINHA = 10;
/** Quanto o aviso aparece por cima de quem está em cima dele. */
const POR_CIMA = 0.4;

/** Todo ataque forte é avisado no chão. A marca enche até o momento do golpe. */
export function desenharAvisos({ inimigos, zonas }: Pick<Vista, 'inimigos' | 'zonas'>, marcas: Marcas): void {
  for (const inimigo of inimigos) if (inimigo.estado === 'preparando') avisarGolpe(inimigo, marcas);
  for (const zona of zonas) if (ehAmeaca(zona.tipo)) avisarAmeaca(zona, marcas);
}

function avisarGolpe({ tipo, tempo, x, z, raio, olharX, olharZ, alvoX, alvoZ }: InimigoNaFoto, marcas: Marcas): void {
  const progresso = Math.min(1, tempo / FICHAS[tipo].preparo);
  const linha = (comprimento: number, meiaLargura?: number) =>
    marcas.linha(x + olharX * raio, z + olharZ * raio, olharX, olharZ, comprimento, progresso, PERIGO, POR_CIMA, meiaLargura);
  switch (tipo) {
    case 'espantalho':
      return marcas.circulo(alvoX, alvoZ, RAIO_DO_IMPACTO, progresso, PERIGO, POR_CIMA);
    case 'capitao':
      return marcas.circulo(alvoX, alvoZ, RAIO_DO_SABRE, progresso, PERIGO, POR_CIMA);
    case 'arqueiro':
    case 'choro':
      return linha(ALCANCE_DA_LINHA);
    case 'lobo':
      return linha(ALCANCE_DO_BOTE, 0.5);
    // Os do bando miúdo são fracos e se veem no corpo; os do Carrasco são áreas do chão
    default:
  }
}

function avisarAmeaca({ tipo, tempo, duracao, x, z, dirX, dirZ }: ZonaNaFoto, marcas: Marcas): void {
  const progresso = Math.min(1, tempo / duracao);
  if (tipo === 'vinganca') marcas.circulo(x, z, RAIO_DA_VINGANCA, progresso, PERIGO, POR_CIMA);
  else if (tipo === 'cordas') marcas.circulo(x, z, RAIO_DAS_CORDAS, progresso, PERIGO, POR_CIMA);
  else if (tipo === 'corte') marcas.leque(x, z, CORTE_DO_CARRASCO.alcance, CORTE_DO_CARRASCO.abertura, dirX, dirZ, progresso, PERIGO, POR_CIMA);
  else marcas.linha(x, z, dirX, dirZ, SENTENCA.comprimento, progresso, PERIGO, POR_CIMA, SENTENCA.meiaLargura);
}
