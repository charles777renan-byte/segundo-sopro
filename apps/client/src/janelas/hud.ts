import { maosDaConta, MATERIAIS, nomeDoItem, pecasDaMao, type Conta } from '@segundo-sopro/itens';
import { CONSUMIVEIS, outraMao, type BotaoDePoder, type IdDeConsumivel, type Jogador, type Mao } from '@segundo-sopro/sim';
import type { PoderesDaConta } from '@segundo-sopro/historia';
import type { Vista } from '../rede/vista.ts';
import { no } from '../bolsa/pecas.ts';
import { desenhoDaPeca, nomeDaArma } from '../bolsa/textos.ts';
import type { Alvo } from '../interface/alvo.ts';
import { marcar } from '../interface/pecas.ts';
import { comCartao, figura, tecla } from './comum.ts';
import { tempoEscrito, type Ganho } from './contas.ts';

// O que fica em volta da luta: o menu, a arma da mão e a reserva, o que está valendo em você com o tempo que falta,
// o estado do alvo e o que acabou de cair. Só lê a vista e a conta.

export interface DesenhosDaInterface {
  icones: Readonly<Record<string, string>>;
  materiais: Readonly<Record<string, string>>;
  sinais: Readonly<Record<string, string>>;
  silhuetas: Readonly<Record<string, string>>;
  menu: Readonly<Record<string, string>>;
}

export type BotaoDoMenu = 'bolsa' | 'poderes' | 'teia' | 'diario' | 'mapa' | 'oficina' | 'opcoes';
/** O que cada botão marca na página é como a janela dele o acha: as do mundo, a oficina e a teia se ligam sozinhas. */
const MENU: readonly { id: BotaoDoMenu; nome: string; letra: string; dados: Readonly<Record<string, string>> }[] = [
  { id: 'bolsa', nome: 'Bolsa e personagem', letra: 'B', dados: {} },
  { id: 'poderes', nome: 'Poderes', letra: 'P', dados: {} },
  { id: 'teia', nome: 'Teia', letra: 'T', dados: {} },
  { id: 'diario', nome: 'Diário', letra: 'J', dados: { mundo: 'diario' } },
  { id: 'mapa', nome: 'Mapa', letra: 'M', dados: { mundo: 'mapa' } },
  { id: 'oficina', nome: 'Oficina', letra: 'O', dados: { abrir: 'restaurar' } },
  { id: 'opcoes', nome: 'Opções', letra: 'Esc', dados: {} },
];
const DIZ: Readonly<Partial<Record<BotaoDoMenu, string>>> = {
  diario: 'As suas missões', mapa: 'Onde você está e para onde ir', oficina: 'Restaurar e criar, perto da Gorete', opcoes: 'Tamanho, teclas e luta',
};

/** Precisa existir antes das janelas: elas procuram o botão delas na página. */
export function criarMenu(onde: HTMLElement, desenhos: Pick<DesenhosDaInterface, 'menu'>): { botao(id: BotaoDoMenu): HTMLElement; dizer(id: BotaoDoMenu, texto: string, novo: boolean): void } {
  const ditos = new Map<BotaoDoMenu, string>();
  const botoes = new Map(MENU.map(({ id, nome, letra, dados }) => {
    // O primeiro texto é de quem a janela quiser: a da teia diz ali quantos pontos sobram
    const b = no('button', { rotulo: `${nome} (${letra})`, dados }, no('span', { classe: 'escondido' }), figura(desenhos.menu[id]), tecla(letra));
    b.addEventListener('click', () => b.blur());
    return [id, comCartao(b, () => [no('strong', {}, nome), no('p', { classe: 'dito' }, ditos.get(id) ?? DIZ[id] ?? '')])] as const;
  }));
  onde.append(no('nav', { classe: 'menu-novo', rotulo: 'Menu' }, ...botoes.values()));
  return {
    botao: (id) => botoes.get(id)!,
    dizer(id, texto, novo) {
      ditos.set(id, texto);
      marcar(botoes.get(id)!, 'data-novo', novo);
    },
  };
}

const DURA_O_SAQUE = 5000;
const MAXIMO_DE_SAQUE = 6;
/** Abaixo desta parte da durabilidade, vale avisar. */
export const GASTA = 0.35;

export interface Hud {
  atualizar(vista: Vista, alvo: Alvo | undefined): void;
  /** A roupa ou as teclas mudaram. */
  receber(conta: Conta | undefined, poderes: PoderesDaConta | undefined): void;
  saque(ganho: Ganho): void;
  aviso(texto: string): void;
  /** Leva Vida e Sopro para cima da barra, ou de volta ao canto. */
  porVida(onde: 'canto' | 'barra'): void;
}

interface Efeito {
  id: string;
  nome: string;
  faz: string;
  resta?: number;
}
/** O que está valendo em quem joga. */
export function efeitosDe(j: Jogador): Efeito[] {
  const p = j.poderes;
  const doConsumivel = (id: IdDeConsumivel, faz: string, resta: number): Efeito => ({ id, nome: CONSUMIVEIS[id].nome, faz, resta });
  return [
    j.ensopado > 0 && doConsumivel('ensopadoDeHalmere', 'Mais Vida máxima', j.ensopado),
    j.pao > 0 && doConsumivel('paoDeSal', 'Os poderes gastam menos Sopro', j.pao),
    j.oleo > 0 && doConsumivel('oleoDeBrasa', 'A sua arma deixa queimando', j.oleo),
    j.muralha > 0 && { id: 'muralha', nome: 'Muralha de escudo', faz: 'Você sofre muito menos dano', resta: j.muralha },
    j.instinto > 0 && { id: 'instinto', nome: 'Instinto', faz: 'Mais chance de crítico', resta: j.instinto },
    j.barreira > 0 && { id: 'barreira', nome: 'Barreira de Sopro', faz: 'Segura dano no seu lugar', resta: j.tempoDaBarreira },
    p.inverno && { id: 'inverno', nome: 'Inverno em Volta', faz: 'Ligado: gasta Sopro aos poucos' },
    p.sombra > 0 && { id: 'sombra', nome: 'Sombra Atrasada', faz: 'Ela repete o que você faz', resta: p.sombra },
    p.lobo > 0 && { id: 'pele', nome: 'Pele de Lobo', faz: 'Cada queda estica o tempo', resta: p.lobo },
  ].filter((e): e is Efeito => !!e);
}

export function criarHud(onde: HTMLElement, desenhos: DesenhosDaInterface, { trocar, escolherPoder }: { trocar(): void; escolherPoder(botao: BotaoDePoder): void }): Hud {
  const armas = no('div', { classe: 'armas-novas', rotulo: 'Armas' });
  const valendo = no('ul', { classe: 'valendo', rotulo: 'O que está valendo em você' });
  const doAlvo = no('ul', { classe: 'do-alvo', rotulo: 'Como está o alvo' });
  const queda = no('ol', { classe: 'saque', rotulo: 'O que você ganhou' });
  const fala = no('p', { classe: 'aviso-novo' });
  fala.setAttribute('role', 'status');
  fala.hidden = true;
  const trilhos = no('div', { classe: 'trilhos' }, ...(['vida', 'sopro'] as const).map((qual) => no('div', { classe: 'trilho', dados: { qual } })));
  onde.append(trilhos, armas, valendo, doAlvo, queda, fala);
  let conta: Conta | undefined;
  let poderes: PoderesDaConta | undefined;

  // --- Armas -----------------------------------------------------------------------------------------

  let chaveDasArmas = '';
  function desenharArmas(mao: Mao): void {
    if (!conta) return;
    const daConta = conta;
    const maos = maosDaConta(daConta);
    const gasta = (qual: Mao): boolean => Object.values(pecasDaMao(daConta, qual)).some((p) => p.durabilidade / p.durabilidadeMaxima < GASTA);
    const armaDa = (qual: Mao) => maos[qual - 1]?.equipamento;
    const reserva = outraMao(mao);
    const gastas = [gasta(mao), pecasDaMao(daConta, reserva).arma !== undefined && gasta(reserva)];
    const chave = `${mao} ${maos.map((m) => m!.equipamento.arma).join()} ${gastas.join()}`;
    if (chave === chaveDasArmas) return;
    chaveDasArmas = chave;
    armas.replaceChildren(...([mao, reserva] as const).map((qual, i) => {
      const roupa = armaDa(qual);
      const naMao = i === 0;
      const nome = roupa ? nomeDaArma(roupa) : 'Reserva vazia';
      const b = no('button', { dados: { mao: naMao ? 'sim' : 'nao', vazia: roupa ? undefined : '' }, rotulo: naMao ? `${nome}, na mão` : roupa ? `Trocar para ${nome} (1)` : nome, aoClicar: () => (b.blur(), trocar()) }, figura(roupa ? desenhos.icones[roupa.arma] : desenhos.silhuetas['arma']), !naMao && tecla('1'));
      if (gastas[i]) b.append(figura(desenhos.sinais['gasta'], 'sinal alto'));
      return comCartao(b, () => [
        no('strong', {}, nome),
        no('p', { classe: gastas[i] ? 'pior solto' : 'dito' }, gastas[i] ? 'Há peça quase gasta no que você usa com ela. A Gorete conserta.' : naMao ? 'Na sua mão.' : roupa ? 'Na reserva. A tecla 1 troca, até no meio da luta.' : 'Abra a bolsa e ponha aqui outra arma, de qualquer tipo.'),
      ]);
    }));
  }

  // --- O que está valendo ----------------------------------------------------------------------------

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
      const texto = resta === undefined ? '' : tempoEscrito(resta);
      if (b.textContent !== texto) b.textContent = texto;
      marcar(li, 'data-acaba', resta !== undefined && resta < 5);
    });
  }

  let chaveDoAlvo = '';
  function desenharAlvo(alvo: Alvo | undefined): void {
    const quem = alvo?.inimigo;
    const estados = quem ? ([['queimando', 'Queimando'], ['abalado', 'Abalado'], ['preso', 'Preso'], ['marcado', 'Marcado']] as const).filter(([id]) => quem[id] > 0) : [];
    const chave = estados.map(([id]) => id).join();
    if (chave === chaveDoAlvo) return;
    chaveDoAlvo = chave;
    doAlvo.replaceChildren(...estados.map(([estado, nome]) => no('li', { dados: { estado } }, nome)));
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
      return void antes.elemento.animate([{ translate: '-6px 0' }, { translate: '0 0' }], { duration: 160, easing: 'ease-out' });
    }
    const elemento = no('li', { dados: { raridade } }, desenho, no('span', {}, nome), quantos > 0 && no('b', {}, `+${quantos}`));
    queda.append(elemento);
    linhas.set(chave, { elemento, quantos, some });
    while (queda.children.length > MAXIMO_DE_SAQUE) {
      const velha = [...linhas].find(([, l]) => l.elemento === queda.firstElementChild);
      queda.firstElementChild!.remove();
      if (!velha) continue;
      clearTimeout(velha[1].some);
      linhas.delete(velha[0]);
    }
  }

  // --- A barra ---------------------------------------------------------------------------------------

  // Uma casa vazia convida: o clique abre os poderes já naquela tecla
  const livres = [...document.querySelectorAll<HTMLElement>('#habilidades li')].filter((li) => !['basico', 'botas', 'pocao'].includes(li.dataset['botao']!));
  for (const li of livres) {
    const mais = no('button', { classe: 'mais-novo', rotulo: 'Escolher um poder para esta tecla', aoClicar: () => (mais.blur(), escolherPoder(li.dataset['botao'] as BotaoDePoder)) }, '+');
    li.append(mais);
  }

  let sumir = 0;
  const [vida, sopro] = ['vida', 'sopro'].map((id) => document.querySelector<HTMLElement>(`#${id}`)!) as [HTMLElement, HTMLElement];
  const voce = document.querySelector<HTMLElement>('#voce')!;

  return {
    atualizar({ jogador }, alvo) {
      desenharArmas(jogador.mao);
      desenharEfeitos(jogador);
      desenharAlvo(alvo);
      const cinto = poderes?.cintos[jogador.mao - 1];
      for (const li of livres) marcar(li, 'data-livre', cinto !== undefined && !cinto[li.dataset['botao'] as BotaoDePoder]);
    },
    receber(novaConta, novosPoderes) {
      conta = novaConta;
      poderes = novosPoderes;
    },
    saque({ prata, pilhas, itens }) {
      if (prata > 0) somar('prata', figura(desenhos.sinais['moeda'], 'moeda'), 'Prata', prata);
      for (const [id, q] of Object.entries(pilhas)) {
        const nome = MATERIAIS[id]?.nome ?? CONSUMIVEIS[id as IdDeConsumivel]?.nome;
        if (nome) somar(id, figura(desenhos.materiais[id] ?? desenhos.icones[id]), nome, q);
      }
      for (const item of itens) somar(`item-${item.id}`, figura(desenhos.icones[desenhoDaPeca(item.base)]), `${nomeDoItem(item)}${item.quebrada ? ' (quebrada)' : ''}`, 0, item.raridade);
    },
    aviso(texto) {
      fala.textContent = texto;
      fala.hidden = !texto;
      clearTimeout(sumir);
      if (texto) sumir = window.setTimeout(() => (fala.hidden = true), 2000 + texto.length * 45);
    },
    porVida(lugar) {
      if (lugar === 'canto') return voce.prepend(vida, sopro);
      trilhos.querySelector('[data-qual="vida"]')!.append(vida);
      trilhos.querySelector('[data-qual="sopro"]')!.append(sopro);
    },
  };
}
