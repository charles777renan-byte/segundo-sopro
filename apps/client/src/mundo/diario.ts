import { emAndamento, MISSOES, type Andamento, type Missao, type Passo } from '@segundo-sopro/historia';
import { MATERIAIS } from '@segundo-sopro/itens';
import { CONSUMIVEIS, type IdDeConsumivel } from '@segundo-sopro/sim';
import type { Situacao } from '@segundo-sopro/rede';
import { no } from '../bolsa/pecas.ts';
import { MAPAS } from '../mapas.ts';

/** Quantas missões cabem ao lado do jogo. */
const NA_TELA = 3;

/** "12 de 40", quando o passo se conta. */
export function quantoFalta(passo: Passo, { feito }: Andamento): string | undefined {
  if (passo.tipo === 'andar') return `${Math.floor(feito)} de ${passo.quantos} metros`;
  if (passo.tipo === 'usar' && passo.alvos) return `${feito} de ${passo.alvos.length}`;
  if ((passo.tipo === 'restaurar' || passo.tipo === 'vestir' || passo.tipo === 'elite') && passo.quantos > 1) return `${feito} de ${passo.quantos}`;
  return undefined;
}

/** Que parte do passo já foi feita, de 0 a 1, quando ele se conta. */
export function parteFeita(passo: Passo, { feito }: Andamento): number | undefined {
  const quantos = passo.tipo === 'usar' ? passo.alvos?.length : 'quantos' in passo ? passo.quantos : undefined;
  return quantos !== undefined && quantos > 1 ? Math.min(1, feito / quantos) : undefined;
}

/** As missões de agora, ao lado do jogo. A primeira é a que o mapa aponta. */
export function desenharLista(lista: HTMLElement, { jornada }: Situacao): void {
  const abertas = emAndamento(jornada);
  lista.replaceChildren(
    ...abertas.slice(0, NA_TELA).map(({ missao, passo, andamento }) => {
      const quanto = quantoFalta(passo, andamento);
      const parte = parteFeita(passo, andamento);
      const barra = parte !== undefined && no('i');
      if (barra) barra.style.setProperty('--parte', String(parte));
      return no('li', { dados: { tipo: missao.tipo } }, no('strong', {}, missao.nome), no('span', {}, passo.texto, quanto !== undefined && no('b', {}, ` ${quanto}`)), barra);
    }),
    ...(abertas.length > NA_TELA ? [no('li', { classe: 'mais' }, `e mais ${abertas.length - NA_TELA} no diário (J)`)] : []),
  );
}

const nomeDaPilha = (id: string) => MATERIAIS[id]?.nome ?? CONSUMIVEIS[id as IdDeConsumivel]?.nome ?? id;

export function escreverPremioDe({ premio }: Missao): string {
  const partes = [
    premio.prata && `${premio.prata} de prata`,
    ...Object.entries(premio.pilhas ?? {}).map(([id, quantos]) => `${quantos} ${nomeDaPilha(id)}`),
    premio.reliquia && 'uma relíquia',
    premio.titulo && `o título "${premio.titulo}"`,
  ].filter((parte): parte is string => !!parte);
  return partes.join(', ');
}

export function desenharDiario({ jornada }: Situacao, aoDesistir: (contrato: string) => void): HTMLElement[] {
  const abertas = emAndamento(jornada);
  const grupo = (titulo: string, tipo: Missao['tipo']) => {
    const dele = abertas.filter(({ missao }) => missao.tipo === tipo);
    return dele.length > 0 && no(
      'section', {}, no('h2', {}, titulo),
      ...dele.map(({ missao, passo, andamento }) => no(
        'article', {},
        no('h3', {}, missao.nome, no('small', {}, ` ${MAPAS[missao.mapa as keyof typeof MAPAS]?.nome ?? ''}`)),
        no('p', { classe: 'dito' }, missao.texto),
        no('ol', {}, ...missao.passos.slice(0, andamento.passo).map(({ texto }) => no('li', { classe: 'feito' }, texto)), no('li', {}, passo.texto, no('small', {}, ` ${quantoFalta(passo, andamento) ?? ''}`))),
        no('p', { classe: 'premio' }, `Prêmio: ${escreverPremioDe(missao)}`),
        missao.tipo === 'contrato' && no('button', { classe: 'acao', aoClicar: () => aoDesistir(missao.id) }, 'Desistir'),
      )),
    );
  };
  const feitas = jornada.feitas.map((id) => MISSOES.find((m) => m.id === id)?.nome).filter((nome) => nome !== undefined);
  return [
    grupo('A sua história', 'ato1'), grupo('Pela região', 'regional'), grupo('Contratos', 'contrato'),
    abertas.length === 0 && no('p', { classe: 'dito' }, 'Nada pendente. Mestra Corva tem contratos novos a cada turno.'),
    feitas.length > 0 && no('section', {}, no('h2', {}, 'Já feito'), no('p', { classe: 'dito' }, feitas.join(', '))),
  ].filter((parte): parte is HTMLElement => !!parte);
}

export function desenharContratos({ ofertas, jornada }: Situacao, aoAceitar: (contrato: string) => void): HTMLElement[] {
  if (!jornada.feitas.includes('assinar')) return [no('p', { classe: 'dito' }, 'Corva só mostra a mesa a quem já assinou o livro dela.')];
  const aceitos = jornada.contratos.map((contrato) => no('article', {}, no('h3', {}, contrato.nome), no('p', { classe: 'dito' }, 'Já é seu. Está no diário.')));
  return [
    no('p', { classe: 'dito' }, 'A mesa muda de madrugada, de manhã, de tarde e de noite.'),
    ...ofertas.map((contrato) => no(
      'article', {},
      no('h3', {}, contrato.nome, no('small', {}, ` ${MAPAS[contrato.mapa as keyof typeof MAPAS]?.nome ?? ''}`)),
      no('p', { classe: 'dito' }, contrato.texto),
      no('p', { classe: 'premio' }, `Paga ${escreverPremioDe(contrato)}`),
      no('button', { classe: 'acao', aoClicar: () => aoAceitar(contrato.id) }, 'Aceitar'),
    )),
    ...aceitos,
    ofertas.length === 0 && aceitos.length === 0 && no('p', {}, 'Nenhum contrato agora. Volte no próximo turno.'),
  ].filter((parte): parte is HTMLElement => !!parte);
}

const NIVEIS = [
  { nivel: 1, nome: 'Nível I', texto: 'Três salas e o pátio. Dá para entrar com a roupa do começo.' },
  { nivel: 2, nome: 'Nível II', texto: 'Quatro salas, com mais gente em cada uma.' },
  { nivel: 3, nome: 'Nível III', texto: 'Cinco salas cheias. O Carrasco não está de brincadeira.' },
] as const;

export function desenharFendas({ fenda }: Situacao, aoEntrar: (nivel: 1 | 2 | 3) => void): HTMLElement[] {
  return [
    no('p', { classe: 'dito' }, 'Um eco de Halmere no dia dos enforcamentos. Cada entrada é diferente, e a saída fica no fundo.'),
    ...NIVEIS.map(({ nivel, nome, texto }) => {
      const fechado = nivel > fenda + 1;
      return no(
        'article', {}, no('h3', {}, nome, no('small', {}, nivel <= fenda ? ' já vencida' : '')), no('p', { classe: 'dito' }, texto),
        no('button', { classe: 'acao', desligado: fechado, aoClicar: () => aoEntrar(nivel) }, fechado ? `Vença antes o ${NIVEIS[nivel - 2]!.nome}` : 'Entrar'),
      );
    }),
  ];
}
