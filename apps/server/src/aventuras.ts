import { randomUUID } from 'node:crypto';
import {
  BASES,
  conjuntosDaConta,
  pecasDoConjunto,
  pontosDoAbate,
  rolarSaque,
  type Achado,
  type Conta,
  type Pedido,
  type Resposta,
} from '@segundo-sopro/itens';
import { FICHAS_DOS_ENTALHES, partidoDe, pontosDa, rolarEntalhe, temFruto, type ArvoreDaConta, type PedidoDaArvore } from '@segundo-sopro/arvore';
import type { PedidoDosPoderes } from '@segundo-sopro/historia';
import { cintosDaLuta, vestir, type Build, type Cintos, type Conjuntos, type Evento, type IdDeConsumivel, type Jogador, type Mundo } from '@segundo-sopro/sim';
import type { Contas, Lucro } from './conta/contas.ts';

/** Passos entre uma gravação e outra do que a luta rendeu: um segundo. */
const PASSOS_POR_GRAVACAO = 60;
const ALCANCE_DA_MAO = 1.6;
/** Com a bolsa cheia, só tenta de novo depois de tantos passos. */
const PASSOS_ATE_TENTAR = 180;
/** Distância da beirada: o que cai no trigal volta para onde dá para andar. */
const FOLGA_DA_BEIRADA = 1;

export interface OuvinteDaConta {
  aoMudar(conta: Conta): void;
  aoAchar(achados: readonly Achado[]): void;
  aoAvisar(texto: string): void;
}

/** O que um jogador precisa para entrar no mundo com as próprias coisas. */
export interface Bagagem {
  conjuntos: Conjuntos;
  build: Build;
  cintos: Cintos;
  consumivel: IdDeConsumivel | undefined;
  guardados: number;
}

interface Aventura {
  id: number;
  numero: number;
  conta: Conta;
  arvore: ArvoreDaConta;
  ouvinte: OuvinteDaConta;
  lucro: { prata: number; pilhas: Record<string, number>; pontos: Record<string, number>; semRara: number | undefined };
  achados: (Achado & { tentarEm: number })[];
}

const semLucro = (): Aventura['lucro'] => ({ prata: 0, pilhas: {}, pontos: {}, semRara: undefined });

/** Os Humanos aprendem 5% mais rápido. */
const GANHO_DOS_HUMANOS = 1.05;

/** Liga o que acontece na luta à conta de cada um. As regras não sabem de itens, e a conta não sabe de luta. */
export function criarAventuras(contas: Contas, sorte: () => number = Math.random, { valor, depois = (fazer) => fazer() }: { valor?: number; /** Repete até dar certo o que o banco recusou. */ depois?: (fazer: () => void) => void } = {}) {
  const todas = new Map<number, Aventura>();
  let mundo: Mundo;
  /** Separa as chaves de uma partida das de outra. */
  let partida = randomUUID();
  let ultimaChave = 0;
  const novaChave = () => `luta:${partida}:${++ultimaChave}`;

  function bagagem(numero: number, conta: Conta): Bagagem {
    const { consumivel } = conta;
    return { conjuntos: conjuntosDaConta(conta), build: contas.build(numero), cintos: cintosDaLuta(contas.poderes(numero).cintos), consumivel, guardados: (consumivel && conta.pilhas[consumivel]) ?? 0 };
  }

  /** Lê a conta de novo e leva o que mudou para o jogador e para a tela. */
  function atualizar(aventura: Aventura, comRoupa = false): void {
    aventura.conta = contas.ver(aventura.numero);
    if (comRoupa) aventura.arvore = contas.arvore(aventura.numero);
    const { conjuntos, build, cintos, consumivel, guardados } = bagagem(aventura.numero, aventura.conta);
    if (comRoupa) vestir(mundo, aventura.id, conjuntos, build, cintos);
    const jogador = mundo.jogadores.find(({ id }) => id === aventura.id);
    if (jogador) Object.assign(jogador, { consumivel, guardados });
    aventura.ouvinte.aoMudar(aventura.conta);
  }

  /** O que a luta rendeu e dá para gravar, e a sobra. */
  function fecharLucro(aventura: Aventura): { lucro: Lucro; sobra: Record<string, number> } | undefined {
    const { prata, pilhas, semRara } = aventura.lucro;
    // O banco guarda pontos inteiros: a sobra espera a próxima gravação
    const pontos: Record<string, number> = {};
    const sobra: Record<string, number> = {};
    for (const [familia, quantos] of Object.entries(aventura.lucro.pontos)) {
      const inteiros = Math.floor(quantos + 1e-9);
      if (inteiros > 0) pontos[familia] = inteiros;
      if (quantos - inteiros > 1e-9) sobra[familia] = quantos - inteiros;
    }
    if (prata === 0 && Object.keys(pontos).length === 0 && semRara === undefined) return undefined;
    return { lucro: { prata, pilhas, pontos, ...(semRara !== undefined && { semRara }) }, sobra };
  }

  function gravar(aventura: Aventura): boolean {
    const fechado = fecharLucro(aventura);
    if (!fechado) return false;
    try {
      contas.receber(aventura.numero, novaChave(), fechado.lucro);
    } catch (erro) {
      // Nada foi gravado: o ganho continua aqui, e a próxima gravação tenta de novo
      console.error('O ganho da luta ainda não foi salvo:', erro);
      return false;
    }
    aventura.lucro = { ...semLucro(), pontos: fechado.sobra };
    return true;
  }

  /** Maestria para cada família que a pessoa está usando. */
  function ensinar({ conta, lucro }: Aventura, conjunto: Jogador['conjunto'], pontos: number): void {
    const pecas = pecasDoConjunto(conta, conjunto);
    const familias = new Set([pecas.arma, pecas.peito, pecas.elmo, pecas.botas].map((peca) => BASES[peca!.base]!.familia));
    const ganho = pontos * (conta.raca === 'humano' ? GANHO_DOS_HUMANOS : 1);
    for (const familia of familias) lucro.pontos[familia] = (lucro.pontos[familia] ?? 0) + ganho;
  }

  function render(aventura: Aventura, jogador: Jogador, evento: Evento & { tipo: 'abate' }, ultimo: boolean): void {
    const { lucro, numero } = aventura;
    const onda = valor ?? mundo.chegada.onda;
    const daConta = contas.sorteDeReliquia(numero);
    const semRara = lucro.semRara ?? daConta.semRara;
    const primeira = daConta.primeira && aventura.achados.length === 0;
    const { prata, materiais, reliquia } = rolarSaque(sorte, { inimigo: evento.inimigo, onda, ultimo, semRara, primeira });
    lucro.prata += prata;
    for (const [id, quantos] of Object.entries(materiais)) lucro.pilhas[id] = (lucro.pilhas[id] ?? 0) + quantos;
    if (ultimo) lucro.semRara = reliquia?.raridade === 'rara' ? 0 : semRara + 1;
    const pontos = pontosDoAbate(evento.inimigo, ultimo);
    ensinar(aventura, jogador.conjunto, pontos);
    acharEntalhe(aventura, pontos, ultimo);

    if (!reliquia) return;
    const { meiaLargura, meiaProfundidade } = mundo.arena;
    const dentro = (valor: number, meia: number) => Math.max(FOLGA_DA_BEIRADA - meia, Math.min(meia - FOLGA_DA_BEIRADA, valor));
    const [x, z] = [dentro(evento.x, meiaLargura), dentro(evento.z, meiaProfundidade)];
    aventura.achados.push({ id: ++ultimaChave, x, z, item: reliquia, tentarEm: 0 });
    mostrarAchados(aventura);
  }

  /** Vai direto para a bolsa: é pequeno, e ninguém deve perder um por não ver no chão. */
  function acharEntalhe({ arvore, lucro, ouvinte }: Aventura, pontos: number, ultimo: boolean): void {
    if (!temFruto(pontosDa(arvore))) return;
    const qual = rolarEntalhe(sorte, { pontos, ultimo, meus: arvore.meus });
    if (!qual) return;
    lucro.pilhas[partidoDe(qual)] = (lucro.pilhas[partidoDe(qual)] ?? 0) + 1;
    ouvinte.aoAvisar(`Entalhe partido: ${FICHAS_DOS_ENTALHES[qual].nome}. A Gorete sabe restaurar.`);
  }

  function mostrarAchados({ achados, ouvinte }: Aventura): void {
    ouvinte.aoAchar(achados.map(({ id, x, z, item }) => ({ id, x, z, item })));
  }

  function tentarPegar({ numero }: Aventura, { id, item }: Achado, mesmoCheia: boolean): Resposta {
    try {
      return contas.pegar(numero, `achado:${partida}:${id}`, item, { mesmoCheia });
    } catch (erro) {
      console.error('A relíquia ainda não foi salva:', erro);
      return { ok: false, porque: 'Não deu para salvar. A relíquia continua no chão.' };
    }
  }

  /** Tenta guardar os achados escolhidos. O que não coube continua no chão. */
  function pegar(aventura: Aventura, quais: readonly Aventura['achados'][number][], mesmoCheia = false): void {
    if (quais.length === 0) return;
    const pegos = new Set<number>();
    for (const achado of quais) {
      const resposta = tentarPegar(aventura, achado, mesmoCheia);
      if (resposta.ok) pegos.add(achado.id);
      else {
        achado.tentarEm = mundo.passo + PASSOS_ATE_TENTAR;
        aventura.ouvinte.aoAvisar(resposta.porque);
      }
    }
    if (pegos.size === 0) return;
    aventura.achados = aventura.achados.filter(({ id }) => !pegos.has(id));
    mostrarAchados(aventura);
    atualizar(aventura);
  }

  function atender(id: number, fazer: (numero: number) => Resposta): Resposta {
    const aventura = todas.get(id);
    if (!aventura) return { ok: false, porque: 'Você não está na partida.' };
    // A prata que acabou de cair já conta
    const rendeu = gravar(aventura);
    const resposta = fazer(aventura.numero);
    if (resposta.ok || rendeu) atualizar(aventura, resposta.ok);
    return resposta;
  }

  return {
    /** O que a conta veste, para entrar no mundo já com ela. */
    preparar: (numero: number): Bagagem => bagagem(numero, contas.ver(numero)),

    entrar(noMundo: Mundo, id: number, numero: number, ouvinte: OuvinteDaConta): void {
      mundo = noMundo;
      const aventura: Aventura = { id, numero, conta: contas.ver(numero), arvore: contas.arvore(numero), ouvinte, lucro: semLucro(), achados: [] };
      todas.set(id, aventura);
      ouvinte.aoMudar(aventura.conta);
    },

    /** Guarda tudo o que ainda estava por gravar, até o que ficou no chão. */
    sair(id: number): void {
      const aventura = todas.get(id);
      if (!aventura) return;
      todas.delete(id);
      const { numero, achados } = aventura;
      const chave = novaChave();
      const resto = fecharLucro(aventura);
      if (resto) depois(() => contas.receber(numero, chave, resto.lucro));
      // O chão vai sumir: guarda mesmo acima do limite, para não perder nada
      for (const achado of achados) depois(() => void contas.pegar(numero, `achado:${partida}:${achado.id}`, achado.item, { mesmoCheia: true }));
      if (achados.length > 0) mostrarAchados({ ...aventura, achados: [] });
    },

    /** Chamar a cada passo do mundo. */
    passou(agora: Mundo): void {
      mundo = agora;
      const ultimoAbate = mundo.eventos.findLast(({ tipo }) => tipo === 'abate');
      const acabou = mundo.chegada.modo === 'ondas' && mundo.inimigos.length === 0 && mundo.chegada.fila.length === 0;
      for (const evento of mundo.eventos) {
        if (evento.tipo !== 'abate' && evento.tipo !== 'consumo' && evento.tipo !== 'queda') continue;
        const aventura = todas.get(evento.jogador);
        const jogador = mundo.jogadores.find(({ id }) => id === evento.jogador);
        if (!aventura || !jogador) continue;
        const chave = novaChave();
        if (evento.tipo === 'consumo') {
          depois(() => {
            contas.consumir(aventura.numero, chave, evento.consumivel);
            atualizar(aventura);
          });
        } else if (evento.tipo === 'queda') {
          const { conjunto } = jogador;
          depois(() => {
            contas.cair(aventura.numero, chave, conjunto);
            atualizar(aventura, true);
          });
        } else if (!mundo.imortal && !evento.semSaque) render(aventura, jogador, evento, evento.elite || (acabou && evento === ultimoAbate));
      }
      for (const aventura of todas.values()) {
        if (aventura.achados.length > 0) {
          const jogador = mundo.jogadores.find(({ id }) => id === aventura.id);
          const naMao = aventura.achados.filter(
            ({ x, z, tentarEm }) =>
              jogador && jogador.vida > 0 && mundo.passo >= tentarEm && Math.hypot(x - jogador.x, z - jogador.z) < ALCANCE_DA_MAO,
          );
          pegar(aventura, naMao);
        }
        if (mundo.passo % PASSOS_POR_GRAVACAO === 0 && gravar(aventura)) atualizar(aventura);
      }
    },

    /** Chamar quando o mundo estiver parado, como na bolsa aberta: a tela não pode mostrar menos do que a pessoa tem. */
    descansar(): void {
      for (const aventura of todas.values()) if (gravar(aventura)) atualizar(aventura);
    },

    /** Outro mundo começou. O que tinha ficado no chão do antigo vai para a bolsa. */
    recomecou(novo: Mundo): void {
      mundo = novo;
      for (const aventura of todas.values()) {
        gravar(aventura);
        pegar(aventura, aventura.achados, true);
        atualizar(aventura, true);
      }
      partida = randomUUID();
    },

    /** Pontos que não vêm de um abate: o chefe que se rende. */
    ensinar(id: number, pontos: number): void {
      const aventura = todas.get(id);
      const jogador = mundo.jogadores.find((j) => j.id === id);
      if (aventura && jogador) ensinar(aventura, jogador.conjunto, pontos);
    },

    /** A conta mudou por fora da luta: um prêmio, um personagem novo. */
    mudou(id: number): void {
      const aventura = todas.get(id);
      if (aventura) atualizar(aventura, true);
    },

    pedir: (id: number, chave: string, pedido: Pedido): Resposta => atender(id, (numero) => contas.pedir(numero, `pedido:${chave}`, pedido)),
    pedirNaArvore: (id: number, chave: string, pedido: PedidoDaArvore): Resposta => atender(id, (numero) => contas.pedirNaArvore(numero, `arvore:${chave}`, pedido)),
    pedirNosPoderes: (id: number, chave: string, pedido: PedidoDosPoderes): Resposta => atender(id, (numero) => contas.pedirNosPoderes(numero, `poderes:${chave}`, pedido)),
  };
}
export type Aventuras = ReturnType<typeof criarAventuras>;
