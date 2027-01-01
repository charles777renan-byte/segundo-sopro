import { GOLPES_DO_CARRASCO } from '@segundo-sopro/sim';
import type { InimigoNaFoto } from '@segundo-sopro/rede';
import { quadroDe } from './arte/folha.ts';
import guia from './arte/imagens/guia.json' with { type: 'json' };
import { PARADO, passoDe } from './quadros.ts';

// Os inimigos da fase 4: qual quadro mostrar para o que cada um está fazendo.

const daFolha =
  (folha: 'lobo' | 'rezadeira' | 'capitao' | 'sussurro' | 'choro' | 'carrasco') =>
  (nome: string, i = 0): number =>
    quadroDe(guia[folha], nome, i);

/** O quadro de um movimento que não se repete: o último fica até ele acabar. */
const ate = (tempo: number, ...viradas: number[]): number => viradas.filter((v) => tempo >= v).length;
const andando = ({ velX, velZ }: InimigoNaFoto): boolean => Math.hypot(velX, velZ) >= PARADO;

const doLobo = daFolha('lobo');
export function colunaDoLobo(lobo: InimigoNaFoto, relogio: number, andou: number): number {
  const { estado, tempo, id } = lobo;
  if (estado === 'preparando') return doLobo('preparar', ate(tempo, 0.25));
  if (estado === 'atacando') return doLobo('bote', ate(tempo, 0.14));
  return andando(lobo) ? doLobo('correr', passoDe('lobo', guia.lobo.animacoes.correr[1]!, andou, id)) : doLobo('parado', relogio * 4 + id * 1.7);
}

const daRezadeira = daFolha('rezadeira');
export function colunaDaRezadeira(rezadeira: InimigoNaFoto, relogio: number, andou: number): number {
  const { estado, atordoado, id } = rezadeira;
  if (estado === 'cantando') return daRezadeira('cantar', relogio * 5);
  if (atordoado > 0) return daRezadeira('ferido');
  if (!andando(rezadeira)) return daRezadeira('parado', relogio * 3 + id * 1.7);
  return daRezadeira('andar', passoDe('rezadeira', guia.rezadeira.animacoes.andar[1]!, andou, id));
}

const doCapitao = daFolha('capitao');
export function colunaDoCapitao(capitao: InimigoNaFoto, relogio: number, andou: number): number {
  const { estado, tempo, atordoado } = capitao;
  if (estado === 'tocando') return doCapitao('trompa', ate(tempo, 0.25, 0.5));
  // O sabre sobe e treme no alto até descer
  if (estado === 'preparando') return doCapitao('preparar', tempo < 0.3 ? 0 : tempo < 0.6 ? 1 : 2 + (Math.floor(tempo * 14) % 2));
  if (estado === 'recuperando' && tempo < 0.6) return doCapitao('golpe', ate(tempo, 0.1, 0.35));
  if (atordoado > 0) return doCapitao('ferido');
  return andando(capitao) ? doCapitao('andar', passoDe('capitao', guia.capitao.animacoes.andar[1]!, andou, capitao.id)) : doCapitao('parado', relogio * 3.5);
}

const doSussurro = daFolha('sussurro');
export function colunaDoSussurro({ estado, tempo, id }: InimigoNaFoto, relogio: number): number {
  if (estado === 'preparando') return doSussurro('preparar', ate(tempo, 0.15));
  if (estado === 'atacando') return doSussurro('bote', ate(tempo, 0.1));
  return doSussurro('flutuar', relogio * 7 + id * 1.9);
}

const doChoro = daFolha('choro');
export function colunaDoChoro({ estado, tempo, id }: InimigoNaFoto, relogio: number): number {
  if (estado === 'preparando') return doChoro('preparar', ate(tempo, 0.25, 0.5));
  if (estado === 'recuperando' && tempo < 0.4) return doChoro('soltar', ate(tempo, 0.18));
  return doChoro('flutuar', relogio * 6 + id * 1.9);
}

const doCarrasco = daFolha('carrasco');
export function colunaDoCarrasco(carrasco: InimigoNaFoto, relogio: number, andou: number): number {
  const { estado, tempo, golpe } = carrasco;
  const { corte, sentenca, cordas } = GOLPES_DO_CARRASCO;
  if (estado === 'rendido') return doCarrasco('ajoelhado', relogio * 2);
  if (estado === 'preparando') {
    if (golpe === corte) return doCarrasco('prepararCorte', ate(tempo, 0.35));
    if (golpe === sentenca) return doCarrasco('prepararSentenca', ate(tempo, 0.4, 0.9, 2.6));
    return doCarrasco(golpe === cordas ? 'cordas' : 'plateia', ate(tempo, 0.3, 0.7));
  }
  if (estado === 'recuperando') {
    if (golpe === corte && tempo < 0.7) return doCarrasco('corte', ate(tempo, 0.1, 0.35));
    if (golpe === sentenca && tempo < 1.3) return doCarrasco('sentenca', ate(tempo, 0.1, 0.5));
  }
  return andando(carrasco) ? doCarrasco('andar', passoDe('carrasco', guia.carrasco.animacoes.andar[1]!, andou, carrasco.id)) : doCarrasco('parado', relogio * 3);
}

/** No ar, batendo no chão e estendido. */
export function caidoDe(folha: Parameters<typeof daFolha>[0]): (tempo: number) => number {
  const em = daFolha(folha);
  return (tempo) => em('caido', ate(tempo, 0.12, 0.25));
}
