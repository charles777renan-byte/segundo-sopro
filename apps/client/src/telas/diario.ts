import { emAndamento, MISSOES, type Missao } from '@segundo-sopro/historia';
import { MATERIAIS } from '@segundo-sopro/itens';
import type { Situacao } from '@segundo-sopro/rede';
import { no } from '../bolsa/pecas.ts';
import { criarFolha, figura } from '../janelas/comum.ts';
import type { DesenhosDaInterface } from '../janelas/hud.ts';
import { MAPAS } from '../mapas.ts';
import { parteFeita, quantoFalta } from '../mundo/diario.ts';

// O diário aberto: à esquerda a lista, à direita a página da missão, com o que já foi feito e o que fazer agora.

const GRUPOS: readonly (readonly [Missao['tipo'], string])[] = [['ato1', 'A sua história'], ['regional', 'Pela região'], ['contrato', 'Contratos']];
const NA_TELA = 3;

export function criarDiarioNovo(onde: HTMLElement, situacao: Situacao, desenhos: DesenhosDaInterface, { aviso, fechar, verNoMapa }: { aviso(texto: string): void; fechar(): void; verNoMapa(missao: string): void }) {
  const { raiz, cabeca, corpo } = criarFolha('diario-novo', 'Diário', 'J', fechar);
  onde.append(raiz);
  const conta = no('span', { classe: 'quantos-novo' });
  cabeca.querySelector('h1')!.after(conta);
  const seguidas = new Set(emAndamento(situacao.jornada).slice(0, NA_TELA).map(({ missao }) => missao.id));
  let vendo = emAndamento(situacao.jornada)[0]?.missao.id;
  let desistindo = false;
  const nomeDoMapa = (m: Missao) => MAPAS[m.mapa as keyof typeof MAPAS]?.nome ?? '';
  const escolher = (id: string) => ((vendo = id), (desistindo = false), desenhar());

  function pagina(): HTMLElement {
    const aberta = emAndamento(situacao.jornada).find(({ missao }) => missao.id === vendo);
    const missao = aberta?.missao ?? MISSOES.find((m) => m.id === vendo);
    if (!missao) return no('section', { classe: 'pagina' }, no('p', { classe: 'dito' }, 'Nada pendente. Mestra Corva tem contratos novos a cada turno.'));
    const passoAtual = aberta?.andamento.passo ?? missao.passos.length;
    const parte = aberta && parteFeita(aberta.passo, aberta.andamento);
    const barra = no('i');
    barra.style.setProperty('--parte', String(parte ?? 0));
    const { prata, pilhas = {}, reliquia, titulo } = missao.premio;
    const premio = (desenho: HTMLElement, texto: string) => no('li', {}, desenho, texto);
    return no('section', { classe: 'pagina', dados: { tipo: missao.tipo } },
      no('header', {}, no('h2', {}, missao.nome), no('small', {}, nomeDoMapa(missao))),
      no('p', { classe: 'conto' }, missao.texto),
      no('ol', { classe: 'passos-novos' }, ...missao.passos.slice(0, passoAtual + 1).map((passo, i) => no('li', { dados: { feito: i < passoAtual ? '' : undefined } }, no('span', {}, passo.texto, i === passoAtual && aberta ? no('b', {}, ` ${quantoFalta(passo, aberta.andamento) ?? ''}`) : false), i === passoAtual && parte !== undefined && barra)),
        ...(passoAtual + 1 < missao.passos.length ? [no('li', { classe: 'depois' }, 'E depois, só fazendo para saber.')] : [])),
      no('h3', {}, aberta ? 'Prêmio' : 'Você ganhou'),
      no('ul', { classe: 'premios' },
        prata !== undefined && premio(figura(desenhos.sinais['moeda'], 'moeda'), `${prata} de prata`),
        ...Object.entries(pilhas).map(([id, q]) => premio(figura(desenhos.materiais[id] ?? desenhos.icones[id]), `${q} ${MATERIAIS[id]?.nome ?? 'Poção vermelha'}`)),
        !!reliquia && premio(figura(desenhos.sinais['novo'], 'moeda'), 'Uma relíquia'), !!titulo && premio(figura(desenhos.sinais['novo'], 'moeda'), `O título "${titulo}"`)),
      !!aberta && no('footer', {},
        no('button', { classe: 'botao-novo forte', aoClicar: () => verNoMapa(missao.id) }, 'Ver no mapa'),
        no('button', { classe: 'botao-novo', aoClicar() {
          if (seguidas.delete(missao.id)) aviso('Saiu do lado do jogo.');
          else if (seguidas.size >= NA_TELA) aviso('Cabem três ao lado do jogo. Tire uma antes.');
          else (seguidas.add(missao.id), aviso('Está ao lado do jogo.'));
          desenhar();
        } }, seguidas.has(missao.id) ? 'Parar de seguir' : 'Seguir na tela'),
        missao.tipo === 'contrato' && no('button', { classe: 'botao-novo', aoClicar() {
          if (!desistindo) return ((desistindo = true), desenhar());
          situacao.jornada = { ...situacao.jornada, contratos: situacao.jornada.contratos.filter(({ id }) => id !== missao.id) };
          escolher(emAndamento(situacao.jornada)[0]?.missao.id ?? '');
          aviso('O contrato voltou para a mesa da Corva.');
        } }, desistindo ? 'Desistir mesmo' : 'Desistir')));
  }
  function linha(missao: Missao, parte?: number, feita = false): HTMLElement {
    const barra = no('i');
    if (parte !== undefined) barra.style.setProperty('--parte', String(parte));
    const b = no('button', { aoClicar: () => escolher(missao.id), dados: { tipo: missao.tipo, feita: feita ? '' : undefined } }, no('span', {}, missao.nome), no('small', {}, nomeDoMapa(missao)), parte !== undefined && barra, seguidas.has(missao.id) && !feita && figura(desenhos.sinais['novo'], 'sinal'));
    b.setAttribute('aria-pressed', String(missao.id === vendo));
    return no('li', {}, b);
  }
  function desenhar(): void {
    const abertas = emAndamento(situacao.jornada);
    const feitas = situacao.jornada.feitas.flatMap((id) => MISSOES.filter((m) => m.id === id));
    conta.textContent = `${abertas.length} abertas, ${feitas.length} feitas`;
    corpo.replaceChildren(
      no('nav', { classe: 'lista-do-diario', rotulo: 'Missões' },
        ...GRUPOS.flatMap(([tipo, nome]) => {
          const dele = abertas.filter(({ missao }) => missao.tipo === tipo);
          return dele.length === 0 ? [] : [no('h2', {}, nome), no('ul', {}, ...dele.map(({ missao, passo, andamento }) => linha(missao, parteFeita(passo, andamento))))];
        }),
        feitas.length > 0 && no('h2', {}, 'Já feito'), no('ul', {}, ...feitas.map((m) => linha(m, undefined, true))),
        no('p', { classe: 'dito' }, 'A estrela marca as que aparecem ao lado do jogo.')),
      pagina());
  }
  return { raiz, desenhar };
}
