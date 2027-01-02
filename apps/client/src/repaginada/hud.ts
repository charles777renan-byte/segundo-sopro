import { conjuntosDaConta, MATERIAIS, nomeDoItem, pecasDoConjunto, type Item, type NumeroDoConjunto } from '@segundo-sopro/itens';
import { CONSUMIVEIS, type BotaoDePoder, type Evento, type Jogador } from '@segundo-sopro/sim';
import type { Vista } from '../rede/vista.ts';
import { no } from '../bolsa/pecas.ts';
import { desenhoDaPeca, nomeDaArma } from '../bolsa/textos.ts';
import { criarAlvo } from '../interface/alvo.ts';
import { marcar } from '../interface/pecas.ts';
import { comCartao, figura, tecla } from './comum.ts';
import type { Exemplo } from './dados.ts';
import type { Desenhos } from './bolsa.ts';

// O que a tela de luta ganha: o menu no lugar da lista de teclas, as três armas à vista, o que está valendo
// em você com o tempo que falta, o estado do alvo, a missão com barra e o que acabou de cair.

export type Janela = 'bolsa' | 'poderes' | 'teia' | 'diario' | 'mapa' | 'opcoes';
const MENU: readonly (readonly [Janela, string, string])[] = [['bolsa', 'Bolsa e personagem', 'B'], ['poderes', 'Poderes', 'P'], ['teia', 'Teia', 'T'], ['diario', 'Diário', 'J'], ['mapa', 'Mapa', 'M'], ['opcoes', 'Opções', 'Esc']];
const DURA_O_SAQUE = 5000;
const MAXIMO_DE_SAQUE = 6;
const RATOS = 20;

export interface Hud {
  raiz: HTMLElement;
  ouvir(evento: Evento): void;
  atualizar(vista: Vista, segundos: number): void;
  saque(pilhas: Readonly<Record<string, number>>, prata: number, item?: Item): void;
  aviso(texto: string): void;
  /** Leva Vida e Sopro para cima da barra, ou de volta ao canto. */
  porVida(onde: 'canto' | 'barra'): void;
}

export function criarHud(onde: HTMLElement, exemplo: Exemplo, desenhos: Desenhos, menu: Readonly<Record<string, string>>, { abrir, trocar, escolherPoder }: { abrir(qual: Janela): void; trocar(n: NumeroDoConjunto): void; escolherPoder(botao: BotaoDePoder): void }): Hud {
  const botoes = new Map<Janela, HTMLElement>();
  const doMenu = no('nav', { classe: 'menu-novo', rotulo: 'Menu' }, ...MENU.map(([id, nome, letra]) => {
    const b = no('button', { rotulo: `${nome} (${letra})`, aoClicar: () => (b.blur(), abrir(id)) }, figura(menu[id]), tecla(letra));
    botoes.set(id, b);
    return comCartao(b, () => [no('strong', {}, nome), no('p', { classe: 'dito' }, ({ bolsa: `${exemplo.novos.size} novidades`, teia: '31 pontos para gastar', poderes: `${exemplo.poderes.achados.length} achados`, diario: '2 missões', mapa: 'Trigais do Rei', opcoes: 'Tamanho, teclas e luta' } as const)[id])]);
  }));
  const armas = no('div', { classe: 'armas-novas', rotulo: 'Armas' });
  const valendo = no('ul', { classe: 'valendo', rotulo: 'O que está valendo em você' });
  const doAlvo = no('ul', { classe: 'do-alvo' });
  const queda = no('ol', { classe: 'saque', rotulo: 'O que você ganhou' });
  const fala = no('p', { classe: 'aviso-novo' });
  fala.setAttribute('role', 'status');
  fala.hidden = true;
  const missao = no('section', { classe: 'missoes-novas', rotulo: 'Missões' });
  const trilhos = no('div', { classe: 'trilhos' }, no('div', { classe: 'trilho', dados: { qual: 'vida' } }), no('div', { classe: 'trilho', dados: { qual: 'sopro' } }));
  const raiz = no('div', { classe: 'hud-novo' }, trilhos, armas, doMenu, valendo, doAlvo, missao, queda, fala);
  onde.append(raiz);
  const alvo = criarAlvo();

  // --- Armas -----------------------------------------------------------------------------------------

  let chaveDasArmas = '';
  function desenharArmas(emUso: number): void {
    const conjuntos = conjuntosDaConta(exemplo.conta);
    const gastas = conjuntos.map((_, i) => Object.values(pecasDoConjunto(exemplo.conta, (i + 1) as NumeroDoConjunto)).some((p) => p.durabilidade / p.durabilidadeMaxima < 0.35));
    const chave = `${emUso} ${conjuntos.map((c) => c.equipamento.arma).join()} ${gastas.join()}`;
    if (chave === chaveDasArmas) return;
    chaveDasArmas = chave;
    armas.replaceChildren(...conjuntos.map((c, i) => {
      const n = (i + 1) as NumeroDoConjunto;
      const b = no('button', { rotulo: `${nomeDaArma(c.equipamento)} (${n})`, aoClicar: () => (b.blur(), trocar(n)) }, figura(desenhos.icones[c.equipamento.arma]), tecla(String(n)));
      b.setAttribute('aria-pressed', String(n === emUso));
      if (gastas[i]) b.append(figura(desenhos.sinais['gasta'], 'sinal alto'));
      return comCartao(b, () => [no('strong', {}, nomeDaArma(c.equipamento)), no('p', { classe: gastas[i] ? 'pior solto' : 'dito' }, gastas[i] ? 'Há peça quase gasta neste conjunto. Conserte com a Gorete.' : `Conjunto ${n}`)]);
    }));
  }

  // --- O que está valendo ----------------------------------------------------------------------------

  const tempo = (s: number): string => (s >= 90 ? `${Math.round(s / 60)} min` : `${Math.ceil(s)} s`);
  function efeitosDe(j: Jogador): { id: string; nome: string; faz: string; resta?: number }[] {
    const p = j.poderes;
    return [
      j.ensopado > 0 && { id: 'ensopadoDeHalmere', nome: CONSUMIVEIS.ensopadoDeHalmere.nome, faz: 'Vida máxima 15% maior', resta: j.ensopado },
      j.pao > 0 && { id: 'paoDeSal', nome: CONSUMIVEIS.paoDeSal.nome, faz: 'Poderes gastam 20% menos Sopro', resta: j.pao },
      j.oleo > 0 && { id: 'oleoDeBrasa', nome: CONSUMIVEIS.oleoDeBrasa.nome, faz: 'Espada e arco deixam queimando', resta: j.oleo },
      j.muralha > 0 && { id: 'muralha', nome: 'Muralha de escudo', faz: 'Você sofre muito menos dano', resta: j.muralha },
      j.instinto > 0 && { id: 'instinto', nome: 'Instinto', faz: 'Mais chance de crítico', resta: j.instinto },
      j.barreira > 0 && { id: 'barreira', nome: 'Barreira de Sopro', faz: 'Segura dano no seu lugar', resta: j.tempoDaBarreira },
      p.inverno && { id: 'inverno', nome: 'Inverno em Volta', faz: 'Ligado: gasta Sopro aos poucos' },
      p.sombra > 0 && { id: 'sombra', nome: 'Sombra Atrasada', faz: 'Ela repete o que você faz', resta: p.sombra },
      p.lobo > 0 && { id: 'pele', nome: 'Pele de Lobo', faz: 'Cada queda estica o tempo', resta: p.lobo },
    ].filter((e): e is { id: string; nome: string; faz: string; resta: number } => !!e);
  }
  let chaveDosEfeitos = '';
  function desenharEfeitos(j: Jogador): void {
    const efeitos = efeitosDe(j);
    const chave = efeitos.map(({ id }) => id).join();
    if (chave !== chaveDosEfeitos) {
      chaveDosEfeitos = chave;
      valendo.replaceChildren(...efeitos.map(({ id, nome, faz }) => comCartao(no('li', { dados: { id } }, figura(desenhos.icones[id]), no('b')), () => [no('strong', {}, nome), no('p', {}, faz)])));
    }
    efeitos.forEach(({ resta }, i) => {
      const li = valendo.children[i] as HTMLElement;
      const b = li.querySelector('b')!;
      const texto = resta === undefined ? '' : tempo(resta);
      if (b.textContent !== texto) b.textContent = texto;
      marcar(li, 'data-acaba', resta !== undefined && resta < 5);
    });
  }

  // --- Missão ----------------------------------------------------------------------------------------

  let feitos = 7;
  const barra = no('i');
  const conta = no('b');
  function desenharMissao(): void {
    barra.style.setProperty('--parte', String(feitos / RATOS));
    conta.textContent = `${feitos} de ${RATOS}`;
    missao.toggleAttribute('data-feita', feitos >= RATOS);
  }
  missao.append(
    no('div', { dados: { tipo: 'ato1' } }, no('h2', {}, 'Os ratos do celeiro'), no('p', {}, 'Derrube ratos de celeiro ', conta), barra),
    no('div', { dados: { tipo: 'contrato' } }, no('h2', {}, 'Contrato: palha demais'), no('p', {}, 'Leve 20 de Palha negra para Corva ', no('b', {}, '17 de 20'))),
  );
  desenharMissao();

  // --- Estados do alvo -------------------------------------------------------------------------------

  let chaveDoAlvo = '';
  function desenharAlvo(vista: Vista, segundos: number): void {
    const quem = alvo.atualizar(vista, segundos)?.inimigo;
    const estados = quem ? [quem.queimando > 0 && ['queimando', 'Queimando'], quem.abalado > 0 && ['abalado', 'Abalado'], quem.preso > 0 && ['preso', 'Preso'], quem.marcado > 0 && ['marcado', 'Marcado']].filter((e): e is string[] => !!e) : [];
    const chave = estados.map(([id]) => id).join();
    if (chave === chaveDoAlvo) return;
    chaveDoAlvo = chave;
    doAlvo.replaceChildren(...estados.map(([id, nome]) => no('li', { dados: { estado: id } }, nome!)));
  }

  // --- Saque -----------------------------------------------------------------------------------------

  const linhas = new Map<string, { elemento: HTMLElement; quantos: number; some: number }>();
  function somar(chave: string, desenho: HTMLElement, nome: string, quantos: number, raridade?: string): void {
    const antes = linhas.get(chave);
    const some = window.setTimeout(() => {
      linhas.get(chave)?.elemento.remove();
      linhas.delete(chave);
    }, raridade ? DURA_O_SAQUE * 2 : DURA_O_SAQUE);
    if (antes) {
      clearTimeout(antes.some);
      antes.quantos += quantos;
      antes.some = some;
      antes.elemento.querySelector('b')!.textContent = `+${antes.quantos}`;
      antes.elemento.animate([{ translate: '-6px 0' }, { translate: '0 0' }], { duration: 160, easing: 'ease-out' });
      return;
    }
    const elemento = no('li', { dados: { raridade } }, desenho, no('span', {}, nome), quantos > 0 && no('b', {}, `+${quantos}`));
    queda.append(elemento);
    linhas.set(chave, { elemento, quantos, some });
    while (queda.children.length > MAXIMO_DE_SAQUE) {
      const [velha] = [...linhas].find(([, l]) => l.elemento === queda.firstElementChild) ?? [];
      queda.firstElementChild!.remove();
      if (velha) linhas.delete(velha);
    }
  }

  // --- A barra --------------------------------------------------------------------------------------

  // Uma casa vazia convida: o clique abre os poderes já naquela tecla
  for (const li of document.querySelectorAll<HTMLElement>('#habilidades li')) {
    const botao = li.dataset['botao'] as BotaoDePoder;
    if (!['principal', 'suprema', 'peito', 'elmo', 'quarto'].includes(botao)) continue;
    const mais = no('button', { classe: 'mais-novo', rotulo: 'Escolher um poder para esta tecla', aoClicar: () => (mais.blur(), escolherPoder(botao)) }, '+');
    li.append(mais);
  }

  let sumir = 0;
  const [vida, sopro] = ['vida', 'sopro'].map((id) => document.querySelector<HTMLElement>(`#${id}`)!) as [HTMLElement, HTMLElement];
  const voce = document.querySelector<HTMLElement>('#voce')!;

  return {
    raiz,
    ouvir(e) {
      if (e.tipo !== 'abate' || e.inimigo !== 'rato' || feitos >= RATOS) return;
      feitos++;
      desenharMissao();
    },
    atualizar(vista, segundos) {
      desenharArmas(vista.jogador.conjunto);
      desenharEfeitos(vista.jogador);
      desenharAlvo(vista, segundos);
      const cinto = exemplo.poderes.cintos[vista.jogador.conjunto - 1]!;
      for (const li of document.querySelectorAll<HTMLElement>('#habilidades li')) marcar(li, 'data-livre', li.querySelector('.mais-novo') !== null && !cinto[li.dataset['botao'] as BotaoDePoder]);
      botoes.get('bolsa')!.toggleAttribute('data-novo', exemplo.novos.size > 0);
      botoes.get('teia')!.toggleAttribute('data-novo', true);
    },
    saque(pilhas, prata, item) {
      if (prata > 0) somar('prata', figura(desenhos.sinais['moeda'], 'moeda'), 'Prata', prata);
      for (const [id, q] of Object.entries(pilhas)) somar(id, figura(desenhos.materiais[id]), MATERIAIS[id]!.nome, q);
      if (item) somar(`item-${item.id}`, figura(desenhos.icones[desenhoDaPeca(item.base)]), `${nomeDoItem(item)}${item.quebrada ? ' (quebrada)' : ''}`, 0, item.raridade);
    },
    aviso(texto) {
      fala.textContent = texto;
      fala.hidden = false;
      clearTimeout(sumir);
      sumir = window.setTimeout(() => (fala.hidden = true), 3200);
    },
    porVida(onde) {
      if (onde === 'canto') voce.prepend(vida, sopro);
      else {
        trilhos.querySelector('[data-qual="vida"]')!.append(vida);
        trilhos.querySelector('[data-qual="sopro"]')!.append(sopro);
      }
    },
  };
}
