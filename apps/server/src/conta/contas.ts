import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import {
  BASES,
  conjuntosDaConta,
  custoDeConsertar,
  custoDeCriar,
  custoDeRestaurar,
  ehConsumivel,
  itemNovo,
  LOJA_DE_CONSUMIVEIS,
  LUGARES_FIXOS,
  LUGARES_NA_BOLSA,
  maestriaPedida,
  materialDoDesmanche,
  MATERIAIS,
  maximaDepoisDoConserto,
  nivelDe,
  OFICINA,
  PECAS_INICIAIS,
  podeCriar,
  podeVestir,
  PONTOS_DA_OFICINA,
  qualidadeDaOficina,
  GRAUS,
  RARIDADES,
  sortearAtributos,
  vestidosEmAlgum,
  type Conta,
  type Custo,
  type Item,
  type ItemNovo,
  type Lugar,
  type NumeroDoConjunto,
  type Pedido,
  type Resposta,
} from '@segundo-sopro/itens';
import {
  atualizarPontos, buildDaConta, CONTA_DE_TESTES, custoDeRefazer, custoDoEntalhe, DIAS_GRATIS_DEPOIS_DE_MUDAR, DONA_DA_HABILIDADE, FEITOS, FICHAS_DOS_ENTALHES,
  inteiroDe, MAXIMO_DE_PONTOS, partidoDe, plantaVazia, PO_DE_ENTALHE, PO_DO_MOIDO, pontosDa, problemaDe, problemaDoEncaixe, saldoDe, TEMPO_GRATIS, VERSAO_DA_ARVORE,
  type ArvoreDaConta, type Historia, type NumeroDaPlanta, type PedidoDaArvore, type Planta,
} from '@segundo-sopro/arvore';
import {
  arrumarCintos, chaveDoNome, encaixar, jornadaNova, PODERES_DE_ACHAR, PODERES_DO_COMECO, problemaDoCinto,
  type Aparencia, type IdDeBencao, type Jornada, type PedidoDosPoderes, type Personagem, type PersonagemNovo, type PoderesDaConta,
} from '@segundo-sopro/historia';
import {
  BOTOES_DE_PODER, cintoDasPecas, ENTALHES, habilidadeDoBotao, type Build, type Cintos, type Equipamento, type Escolha, type IdDeConsumivel, type IdDeEntalhe, type TipoDeArma,
} from '@segundo-sopro/sim';
import { abrirBanco, hoje } from './banco.ts';

/** O que a luta rendeu desde a última vez. */
export interface Lucro {
  prata?: number;
  pilhas?: Readonly<Record<string, number>>;
  /** Pontos de Maestria por família. */
  pontos?: Readonly<Record<string, number>>;
  /** Quantos últimos de onda seguidos já caíram sem uma Rara. */
  semRara?: number;
}

/** Onde alguém parou na história e no mundo. */
export interface Estado {
  jornada: Jornada;
  /** Os mapas com Farol visitado, e o último deles. */
  farois: string[];
  farol: string;
  /** O maior nível de fenda já vencido. */
  fenda: number;
  /** Os contratos já pagos do turno atual. */
  pagos: string[];
  /** Sem isto, acorda no Farol. */
  lugar?: { mapa: string; x: number; z: number; conjunto: NumeroDoConjunto };
  /** Os lugares escondidos que já achou: cada um vale um ponto da árvore. */
  descobertas: string[];
  /** Inimigos de nome próprio derrubados sem achar o poder que um deles guarda. */
  elites: number;
  /** Segundos de jogo. */
  jogado: number;
}
export const estadoNovo = (): Estado => ({ jornada: jornadaNova(), farois: ['halmere'], farol: 'halmere', fenda: 0, pagos: [], descobertas: [], elites: 0, jogado: 0 });

export interface Premio extends Lucro {
  itens?: readonly ItemNovo[];
  titulo?: string;
}

/**
 * O único lugar que cria, move e destrói item e prata. Cada operação tem uma chave: a mudança e a
 * chave são gravadas juntas, e repetir a chave devolve a mesma resposta sem fazer de novo.
 */
export interface Contas {
  /** Abre a conta, e a cria na primeira vez. Responde o número dela. */
  entrar(nome: string): number;
  ver(conta: number): Conta;
  sorteDeReliquia(conta: number): { semRara: number; primeira: boolean };
  receber(conta: number, chave: string, lucro: Lucro): void;
  /** Com a bolsa cheia recusa, a não ser que o item fosse se perder. */
  pegar(conta: number, chave: string, item: ItemNovo, opcoes?: { mesmoCheia?: boolean }): Resposta;
  /** Morrer gasta a durabilidade do conjunto que estava vestido. */
  cair(conta: number, chave: string, conjunto: NumeroDoConjunto): void;
  consumir(conta: number, chave: string, consumivel: IdDeConsumivel): void;
  /** Vazio para quem ainda não criou o personagem. */
  personagem(conta: number): { personagem: Personagem; estado: Estado } | undefined;
  criarPersonagem(conta: number, chave: string, novo: PersonagemNovo): Resposta;
  /** O diário e o prêmio são gravados juntos: nunca um sem o outro. */
  guardar(conta: number, chave: string, estado: Estado, premio?: Premio): void;
  /** O que o jogador pediu na bolsa ou na oficina. */
  pedir(conta: number, chave: string, pedido: Pedido): Resposta;
  /** A árvore como ela está guardada, com o que dá para gastar agora. */
  arvore(conta: number): ArvoreDaConta;
  /** O que a árvore muda na luta. */
  build(conta: number): Build;
  /** Pontos e entalhes. O lugar seguro é conferido por quem sabe onde a pessoa está. */
  pedirNaArvore(conta: number, chave: string, pedido: PedidoDaArvore): Resposta;
  /** Os poderes que a pessoa já achou, e o que está em cada botão. */
  poderes(conta: number): PoderesDaConta;
  /** Responde se ele é novo para a pessoa. */
  acharPoder(conta: number, id: Escolha): boolean;
  pedirNosPoderes(conta: number, chave: string, pedido: PedidoDosPoderes): Resposta;
  /** Compara tudo o que existe com o livro. Vazio quer dizer que nada sobrou nem faltou. */
  conferir(): string[];
  fechar(): void;
}

const PERDA_AO_CAIR = 10;
const CHANCE_DA_MAO_QUENTE = 0.03;

/** O galho de cada arma cresce com a Maestria da família dela. */
const FAMILIA_DA_ARMA: Record<TipoDeArma, string> = { espada: 'espadaLonga', arco: 'arco', cajado: 'cajadoDeBrasa' };

/** O pedido não pode ser atendido. Desfaz a operação inteira. */
class Recusa extends Error {}
const recusar = (porque: string): never => {
  throw new Recusa(porque);
};

interface LinhaDeItem {
  id: number;
  base: string;
  raridade: Item['raridade'];
  atributos: string;
  qualidade: number;
  durabilidade: number;
  durabilidade_maxima: number;
  quebrada: number;
  famosa: string | null;
  trancada: number;
  nova: number;
}

interface LinhaDaArvore {
  versao: number;
  planta: NumeroDaPlanta;
  plantas: string;
  gratis_ate: string | null;
}

interface LinhaDePersonagem {
  nome: string;
  aparencia: string;
  origem: string;
  bencao: string;
  titulo: string | null;
  estado: string;
}

export function abrirContas(caminho: string, sorte: () => number = Math.random): Contas {
  const banco = abrirBanco(caminho);
  const sql = preparador(banco);

  function transacao<T>(fazer: () => T): T {
    banco.exec('BEGIN IMMEDIATE');
    try {
      const resposta = fazer();
      banco.exec('COMMIT');
      return resposta;
    } catch (erro) {
      banco.exec('ROLLBACK');
      throw erro;
    }
  }

  function executar(conta: number, chave: string, fazer: () => number | void): Resposta {
    try {
      return transacao(() => {
        const [feito] = sql<{ resposta: string }>('SELECT resposta FROM pedidos WHERE conta = ? AND chave = ?', conta, chave);
        if (feito) return JSON.parse(feito.resposta) as Resposta;
        const item = fazer();
        const resposta: Resposta = item === undefined ? { ok: true } : { ok: true, item };
        sql('INSERT INTO pedidos (conta, chave, resposta, dia) VALUES (?, ?, ?, ?)', conta, chave, JSON.stringify(resposta), hoje());
        return resposta;
      });
    } catch (erro) {
      if (erro instanceof Recusa) return { ok: false, porque: erro.message };
      throw erro;
    }
  }

  // --- As mudanças. Só rodam dentro de uma transação ------------------------------------------------

  function anotar(conta: number, motivo: string, coisa: string, quanto: number): void {
    const [entrou, saiu] = quanto > 0 ? [quanto, 0] : [0, -quanto];
    sql(
      `INSERT INTO livro (conta, dia, motivo, coisa, entrou, saiu) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT DO UPDATE SET entrou = entrou + excluded.entrou, saiu = saiu + excluded.saiu`,
      conta, hoje(), motivo, coisa, entrou, saiu,
    );
  }

  function mexerNaPrata(conta: number, motivo: string, quanto: number): void {
    if (quanto === 0) return;
    const { prata } = sql<{ prata: number }>('SELECT prata FROM contas WHERE id = ?', conta)[0]!;
    if (prata + quanto < 0) recusar(`Faltam ${-quanto - prata} de prata.`);
    sql('UPDATE contas SET prata = prata + ? WHERE id = ?', quanto, conta);
    anotar(conta, motivo, 'prata', quanto);
  }

  function mexerNaPilha(conta: number, motivo: string, id: string, quanto: number): void {
    if (quanto === 0) return;
    const tem = sql<{ quantos: number }>('SELECT quantos FROM pilhas WHERE conta = ? AND id = ?', conta, id)[0]?.quantos ?? 0;
    if (tem + quanto < 0) recusar(`Faltam ${-quanto - tem} de ${MATERIAIS[id]?.nome ?? id}.`);
    sql(
      'INSERT INTO pilhas (conta, id, quantos) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET quantos = excluded.quantos',
      conta, id, tem + quanto,
    );
    anotar(conta, motivo, id, quanto);
  }

  function pagar(conta: number, motivo: string, { prata, materiais }: Custo): void {
    const poupou = linhaDoPersonagem(conta)?.bencao === 'mao' && sorte() < CHANCE_DA_MAO_QUENTE;
    for (const [id, quantos] of Object.entries(materiais)) {
      if (poupou && MATERIAIS[id]!.tipo === 'deMonstro') mexerNaPilha(conta, motivo, id, 0);
      else mexerNaPilha(conta, motivo, id, -quantos);
    }
    mexerNaPrata(conta, motivo, -prata);
  }

  function darLucro(conta: number, motivo: string, { prata = 0, pilhas = {}, pontos = {}, semRara }: Lucro): void {
    mexerNaPrata(conta, motivo, prata);
    for (const [id, quantos] of Object.entries(pilhas)) mexerNaPilha(conta, motivo, id, quantos);
    for (const [familia, quantos] of Object.entries(pontos)) ensinar(conta, familia, quantos);
    if (semRara !== undefined) sql('UPDATE contas SET sem_rara = ? WHERE id = ?', semRara, conta);
  }

  function linhaDoPersonagem(conta: number): LinhaDePersonagem | undefined {
    return sql<LinhaDePersonagem>('SELECT * FROM personagens WHERE conta = ?', conta)[0];
  }

  function ensinar(conta: number, familia: string, pontos: number): void {
    sql(
      'INSERT INTO maestrias (conta, familia, pontos) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET pontos = pontos + excluded.pontos',
      conta, familia, pontos,
    );
  }

  function criarItem(conta: number, motivo: string, origem: string, item: ItemNovo): number {
    const { base, raridade, atributos, qualidade, durabilidade, durabilidadeMaxima, quebrada, famosa } = item;
    const [novo] = sql<{ id: number }>(
      `INSERT INTO itens (conta, origem, base, raridade, atributos, qualidade, durabilidade, durabilidade_maxima, quebrada, famosa, nova)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      conta, origem, base, raridade, JSON.stringify(atributos), qualidade, durabilidade, durabilidadeMaxima, Number(quebrada), famosa ?? null, Number(motivo !== 'inicio'),
    );
    anotar(conta, motivo, 'item', 1);
    return novo!.id;
  }

  function acabarItem(conta: number, motivo: string, id: number): void {
    sql('UPDATE itens SET fim = ? WHERE id = ?', motivo, id);
    anotar(conta, motivo, 'item', -1);
  }

  /** O mesmo que `naBolsa(ver(conta)).length`, sem ler a conta inteira: roda em todo pedido. */
  function quantosNaBolsa(conta: number): number {
    return sql<{ quantos: number }>(
      'SELECT count(*) AS quantos FROM itens WHERE conta = ? AND fim IS NULL AND id NOT IN (SELECT item FROM vestidos WHERE conta = ?)',
      conta, conta,
    )[0]!.quantos;
  }

  /** Quem já passou do limite ainda pode trocar uma peça por outra: só não pode aumentar. */
  function exigirLugarNaBolsa(conta: number, antes: number): void {
    const agora = quantosNaBolsa(conta);
    if (agora > LUGARES_NA_BOLSA && agora > antes) recusar('A bolsa está cheia.');
  }

  function itemDe(conta: number, id: number): Item {
    const [linha] = sql<LinhaDeItem>('SELECT * FROM itens WHERE conta = ? AND id = ? AND fim IS NULL', conta, id);
    return linha ? lerItem(linha) : recusar('Esse item não está com você.');
  }

  function consertar(conta: number, item: Item): void {
    mexerNaPrata(conta, 'consertar', -custoDeConsertar(item));
    const maxima = maximaDepoisDoConserto(item);
    sql('UPDATE itens SET durabilidade = ?, durabilidade_maxima = ? WHERE id = ?', maxima, maxima, item.id);
  }

  /** Ou todas, ou nenhuma: uma recusa no meio desfaz as de antes. */
  function desmanchar(conta: number, ids: readonly number[]): void {
    const vestidos = vestidosEmAlgum(ver(conta));
    for (const id of ids) {
      const item = itemDe(conta, id);
      if (vestidos.has(id)) recusar('Você está vestindo essa peça em um dos conjuntos.');
      if (item.trancada) recusar('Essa peça está trancada.');
      acabarItem(conta, 'desmanchar', id);
      for (const [material, quantos] of Object.entries(materialDoDesmanche(item))) mexerNaPilha(conta, 'desmanchar', material, quantos);
    }
  }

  function atender(conta: number, chave: string, pedido: Pedido): number | void {
    const antes = quantosNaBolsa(conta);
    switch (pedido.tipo) {
      case 'vestir': {
        const item = itemDe(conta, pedido.item);
        const { maestrias } = ver(conta);
        if (item.quebrada) recusar('Relíquia quebrada: a Gorete precisa restaurar primeiro.');
        if (!podeVestir(item, maestrias)) {
          const { familia, nivel } = maestriaPedida(item)!;
          recusar(`Pede Maestria ${nivel}. A sua é ${nivelDe(maestrias[familia])}.`);
        }
        const roupa = conjuntosDaConta(ver(conta))[pedido.conjunto - 1]!.equipamento;
        sql(
          'INSERT INTO vestidos (conta, conjunto, lugar, item) VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET item = excluded.item',
          conta, pedido.conjunto, BASES[item.base]!.lugar, item.id,
        );
        sql('UPDATE itens SET nova = 0 WHERE id = ?', item.id);
        trocarHabilidadesDaArma(conta, pedido.conjunto, roupa);
        return exigirLugarNaBolsa(conta, antes);
      }
      case 'tirar': {
        const { conjunto, lugar } = pedido;
        if ((LUGARES_FIXOS as readonly Lugar[]).includes(lugar)) recusar('Essa peça não pode faltar: vista outra no lugar.');
        const tirados = sql('DELETE FROM vestidos WHERE conta = ? AND conjunto = ? AND lugar = ? RETURNING item', conta, conjunto, lugar);
        if (tirados.length === 0) recusar('Não há nada nesse lugar.');
        return exigirLugarNaBolsa(conta, antes);
      }
      case 'restaurar': {
        const item = itemDe(conta, pedido.item);
        if (!item.quebrada) recusar('Essa peça já está inteira.');
        pagar(conta, 'restaurar', custoDeRestaurar(item));
        const qualidade = qualidadeDaOficina(nivelDe(ver(conta).maestrias[OFICINA]));
        sql('UPDATE itens SET quebrada = 0, qualidade = ? WHERE id = ?', qualidade, item.id);
        return ensinar(conta, OFICINA, PONTOS_DA_OFICINA.restaurar[item.raridade]);
      }
      case 'consertar': {
        const item = itemDe(conta, pedido.item);
        if (item.quebrada || custoDeConsertar(item) === 0) recusar('Essa peça não precisa de conserto.');
        return consertar(conta, item);
      }
      case 'consertarTudo': {
        const agora = ver(conta);
        const vestidos = vestidosEmAlgum(agora);
        const gastos = agora.itens.filter((item) => vestidos.has(item.id) && custoDeConsertar(item) > 0);
        if (gastos.length === 0) recusar('Nada do que você veste precisa de conserto.');
        for (const item of gastos) consertar(conta, item);
        return;
      }
      case 'desmanchar':
        return desmanchar(conta, [pedido.item]);
      case 'desmancharVarias':
        return desmanchar(conta, pedido.itens);
      case 'trancar':
        return void sql('UPDATE itens SET trancada = ? WHERE id = ?', Number(pedido.trancada), itemDe(conta, pedido.item).id);
      case 'vistas':
        return void sql('UPDATE itens SET nova = 0 WHERE conta = ? AND nova = 1', conta);
      case 'criar': {
        const { base, raridade } = pedido;
        if (!podeCriar(base, raridade)) recusar('Acessório só existe a partir de Incomum.');
        pagar(conta, 'criar', custoDeCriar(base, raridade));
        const atributos = sortearAtributos(sorte, base, RARIDADES[raridade].atributos, GRAUS[BASES[base]!.grau].faixa);
        const qualidade = qualidadeDaOficina(nivelDe(ver(conta).maestrias[OFICINA]));
        const novo = criarItem(conta, 'criar', `${conta}:${chave}`, { ...itemNovo(base, raridade, atributos), qualidade });
        ensinar(conta, OFICINA, PONTOS_DA_OFICINA.criar[raridade]);
        exigirLugarNaBolsa(conta, antes);
        return novo;
      }
      case 'comprar': {
        const { id, quantos } = pedido;
        const preco = ehConsumivel(id) ? LOJA_DE_CONSUMIVEIS[id].preco : MATERIAIS[id]?.preco;
        if (preco === undefined) return recusar('A Gorete não vende isso.');
        mexerNaPrata(conta, 'comprar', -preco * quantos);
        return mexerNaPilha(conta, 'comprar', id, quantos);
      }
      case 'escolher':
        sql('UPDATE contas SET consumivel = ? WHERE id = ?', pedido.consumivel ?? null, conta);
    }
  }

  // --- A árvore --------------------------------------------------------------------------------------

  function historiaDe(conta: number): { historia: Historia; jogado: number } {
    const linha = linhaDoPersonagem(conta);
    if (!linha) return { historia: { farois: [], fenda: 0, missoes: [], descobertas: [] }, jogado: 0 };
    const { farois, fenda, jornada, descobertas, jogado } = { ...estadoNovo(), ...(JSON.parse(linha.estado) as Estado) };
    return { historia: { farois, fenda, missoes: jornada.feitas, descobertas }, jogado };
  }

  const ehDeTestes = (conta: number): boolean => sql('SELECT id FROM contas WHERE id = ? AND nome = ?', conta, CONTA_DE_TESTES).length > 0;

  function arvore(conta: number): ArvoreDaConta {
    const [linha] = sql<LinhaDaArvore>('SELECT * FROM arvores WHERE conta = ?', conta);
    const { historia, jogado } = historiaDe(conta);
    const maestrias = Object.fromEntries(
      sql<{ familia: string; pontos: number }>('SELECT familia, pontos FROM maestrias WHERE conta = ?', conta).map(({ familia, pontos }) => [familia, pontos]),
    );
    const nivel = (arma: TipoDeArma) => nivelDe(maestrias[FAMILIA_DA_ARMA[arma]]);
    const deTestes = ehDeTestes(conta);
    const saldo = deTestes ? MAXIMO_DE_PONTOS : saldoDe(historia, { espada: nivel('espada'), arco: nivel('arco'), cajado: nivel('cajado') });
    const meus = sql<{ id: IdDeEntalhe }>('SELECT id FROM entalhes WHERE conta = ?', conta).map(({ id }) => id).filter((id) => ENTALHES.includes(id));
    const feitos = FEITOS.filter(({ feito }) => feito(historia)).map(({ id }) => id);
    const resto = { meus, saldo, feitos };
    if (!linha) return { planta: 0, plantas: [plantaVazia(), plantaVazia(), plantaVazia()], ...resto, gratis: deTestes || jogado < TEMPO_GRATIS };
    let plantas = JSON.parse(linha.plantas) as readonly [Planta, Planta, Planta];
    const mudou = linha.versao !== VERSAO_DA_ARVORE;
    if (mudou) {
      // Um ponto que sumiu, ou que ficou solto por causa dele, volta para gastar
      plantas = plantas.map(({ pontos = [], entalhes }) => ({ pontos: atualizarPontos(pontos), entalhes })) as unknown as [Planta, Planta, Planta];
    }
    const gratis = deTestes || jogado < TEMPO_GRATIS || mudou || (linha.gratis_ate !== null && linha.gratis_ate >= hoje());
    return { planta: linha.planta, plantas, ...resto, gratis };
  }

  function guardarArvore(conta: number, { planta, plantas }: Pick<ArvoreDaConta, 'planta' | 'plantas'>): void {
    const [antes] = sql<LinhaDaArvore>('SELECT * FROM arvores WHERE conta = ?', conta);
    const prazo = new Date(Date.now() + DIAS_GRATIS_DEPOIS_DE_MUDAR * 864e5).toISOString().slice(0, 10);
    const gratisAte = antes && antes.versao !== VERSAO_DA_ARVORE ? prazo : (antes?.gratis_ate ?? null);
    sql(
      `INSERT INTO arvores (conta, versao, planta, plantas, gratis_ate) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT DO UPDATE SET versao = excluded.versao, planta = excluded.planta, plantas = excluded.plantas, gratis_ate = excluded.gratis_ate`,
      conta, VERSAO_DA_ARVORE, planta, JSON.stringify(plantas), gratisAte,
    );
  }

  function atenderNaArvore(conta: number, pedido: PedidoDaArvore): void {
    const agora = arvore(conta);
    const trocarPlanta = (nova: Partial<Planta>) => agora.plantas.map((p, i) => (i === agora.planta ? { ...p, ...nova } : p)) as [Planta, Planta, Planta];
    const quantos = (id: string) => sql<{ quantos: number }>('SELECT quantos FROM pilhas WHERE conta = ? AND id = ?', conta, id)[0]?.quantos ?? 0;
    switch (pedido.tipo) {
      case 'plantar': {
        const { pontos } = pedido;
        const problema = problemaDe(pontos, agora.saldo);
        if (problema) recusar(problema);
        mexerNaPrata(conta, 'refazer', -custoDeRefazer(pontosDa(agora), pontos, agora.gratis));
        return guardarArvore(conta, { planta: agora.planta, plantas: trocarPlanta({ pontos }) });
      }
      case 'trocarPlanta':
        return guardarArvore(conta, { ...agora, planta: pedido.planta });
      case 'entalhar': {
        const { habilidade, entalhes } = pedido;
        const { vem } = DONA_DA_HABILIDADE[habilidade];
        const maestria = nivelDe(ver(conta).maestrias[vem in FAMILIA_DA_ARMA ? FAMILIA_DA_ARMA[vem as TipoDeArma] : vem]);
        const problema = problemaDoEncaixe(habilidade, entalhes, agora.meus, maestria);
        if (problema) recusar(problema);
        return guardarArvore(conta, { ...agora, plantas: trocarPlanta({ entalhes: { ...agora.plantas[agora.planta].entalhes, [habilidade]: entalhes } }) });
      }
      case 'restaurarEntalhe': {
        if (quantos(partidoDe(pedido.entalhe)) < 1) recusar(`Você não tem o entalhe partido ${FICHAS_DOS_ENTALHES[pedido.entalhe].nome}.`);
        mexerNaPilha(conta, 'restaurar', partidoDe(pedido.entalhe), -1);
        pagar(conta, 'restaurar', custoDoEntalhe(quantos(PO_DE_ENTALHE)));
        return mexerNaPilha(conta, 'restaurar', inteiroDe(pedido.entalhe), 1);
      }
      case 'gravarEntalhe': {
        const { nome } = FICHAS_DOS_ENTALHES[pedido.entalhe];
        if (agora.meus.includes(pedido.entalhe)) recusar(`${nome} já é seu para sempre. Este pode virar pó.`);
        if (quantos(inteiroDe(pedido.entalhe)) < 1) recusar(`Você não tem o entalhe ${nome} inteiro.`);
        mexerNaPilha(conta, 'gravar', inteiroDe(pedido.entalhe), -1);
        return void sql('INSERT INTO entalhes (conta, id) VALUES (?, ?)', conta, pedido.entalhe);
      }
      case 'moerEntalhe': {
        const [partidos, inteiros] = [quantos(partidoDe(pedido.entalhe)), quantos(inteiroDe(pedido.entalhe))];
        if (partidos + inteiros === 0) recusar('Você não tem esse entalhe para moer.');
        if (!agora.meus.includes(pedido.entalhe) && partidos + inteiros < 2) recusar('Esse não é repetido: restaure e grave antes.');
        mexerNaPilha(conta, 'moer', partidos > 0 ? partidoDe(pedido.entalhe) : inteiroDe(pedido.entalhe), -1);
        return mexerNaPilha(conta, 'moer', PO_DE_ENTALHE, PO_DO_MOIDO);
      }
    }
  }

  // --- Os poderes ------------------------------------------------------------------------------------

  const TODOS: readonly Escolha[] = PODERES_DE_ACHAR;

  function poderes(conta: number): PoderesDaConta {
    const guardados = new Set(sql<{ id: string }>('SELECT id FROM poderes WHERE conta = ?', conta).map(({ id }) => id));
    const achados = ehDeTestes(conta) ? TODOS : TODOS.filter((id) => guardados.has(id));
    const [linha] = sql<{ cintos: string }>('SELECT cintos FROM cintos WHERE conta = ?', conta);
    return { achados, cintos: arrumarCintos(linha && JSON.parse(linha.cintos)) };
  }

  function atenderNosPoderes(conta: number, { conjunto, cinto }: PedidoDosPoderes): void {
    const { achados, cintos } = poderes(conta);
    const arma = conjuntosDaConta(ver(conta))[conjunto - 1]!.equipamento.arma;
    const problema = problemaDoCinto(cinto, arma, achados);
    if (problema) recusar(problema);
    guardarCintos(conta, cintos.map((antes, i) => (i === conjunto - 1 ? cinto : antes)) as unknown as Cintos);
  }

  /** Aprende, e põe na tecla de quem a tem livre. Diz se era novo. */
  function acharPoder(conta: number, id: Escolha): boolean {
    if (sql('INSERT INTO poderes (conta, id, dia) VALUES (?, ?, ?) ON CONFLICT DO NOTHING RETURNING id', conta, id, hoje()).length === 0) return false;
    const { cintos } = poderes(conta);
    const roupas = conjuntosDaConta(ver(conta));
    guardarCintos(conta, cintos.map((cinto, i) => encaixar(cinto, id, roupas[i]!.equipamento)) as unknown as Cintos);
    return true;
  }

  /** Quem trocou de arma fica com a habilidade da nova no lugar da que só servia à antiga, se já a achou. */
  function trocarHabilidadesDaArma(conta: number, conjunto: NumeroDoConjunto, antes: Equipamento): void {
    const { achados, cintos } = poderes(conta);
    const agora = conjuntosDaConta(ver(conta))[conjunto - 1]!.equipamento;
    if (agora.arma === antes.arma) return;
    const cinto = { ...cintos[conjunto - 1]! };
    for (const botao of BOTOES_DE_PODER) {
      const grupo = (['principal', 'suprema'] as const).find((qual) => cinto[botao] === habilidadeDoBotao(antes, qual));
      if (!grupo) continue;
      const nova = habilidadeDoBotao(agora, grupo);
      if (achados.includes(nova) && !Object.values(cinto).includes(nova)) cinto[botao] = nova;
    }
    guardarCintos(conta, cintos.map((c, i) => (i === conjunto - 1 ? cinto : c)) as unknown as Cintos);
  }

  function guardarCintos(conta: number, cintos: Cintos): void {
    sql('INSERT INTO cintos (conta, cintos) VALUES (?, ?) ON CONFLICT DO UPDATE SET cintos = excluded.cintos', conta, JSON.stringify(cintos));
  }

  function ver(conta: number): Conta {
    const { nome, prata, consumivel } = sql<{ nome: string; prata: number; consumivel: string | null }>(
      'SELECT nome, prata, consumivel FROM contas WHERE id = ?', conta,
    )[0]!;
    const vestidos: Conta['vestidos'] = { 1: {}, 2: {}, 3: {} };
    const linhas = sql<{ conjunto: NumeroDoConjunto; lugar: Lugar; item: number }>(
      'SELECT conjunto, lugar, item FROM vestidos WHERE conta = ?', conta,
    );
    for (const { conjunto, lugar, item } of linhas) vestidos[conjunto][lugar] = item;
    const pilhas = sql<{ id: string; quantos: number }>('SELECT id, quantos FROM pilhas WHERE conta = ? AND quantos > 0', conta);
    const dele = linhaDoPersonagem(conta);
    const maestrias = sql<{ familia: string; pontos: number }>('SELECT familia, pontos FROM maestrias WHERE conta = ?', conta);
    return {
      nome,
      prata,
      itens: sql<LinhaDeItem>('SELECT * FROM itens WHERE conta = ? AND fim IS NULL ORDER BY id', conta).map(lerItem),
      vestidos,
      pilhas: Object.fromEntries(pilhas.map(({ id, quantos }) => [id, quantos])),
      maestrias: Object.fromEntries(maestrias.map(({ familia, pontos }) => [familia, pontos])),
      consumivel: ehConsumivel(consumivel) ? consumivel : undefined,
      ...(dele && { raca: (JSON.parse(dele.aparencia) as Aparencia).raca, bencao: dele.bencao }),
    };
  }

  // Uma vez só, para quem jogava antes: o botão vazio fica com a habilidade que a peça dava
  transacao(() => {
    for (const { id } of sql<{ id: number }>('SELECT id FROM contas WHERE botoes_das_pecas = 1')) {
      const roupas = conjuntosDaConta(ver(id));
      guardarCintos(id, poderes(id).cintos.map((cinto, i) => ({ ...cintoDasPecas(roupas[i]!.equipamento), ...cinto })) as unknown as Cintos);
      sql('UPDATE contas SET botoes_das_pecas = 0 WHERE id = ?', id);
    }
  });

  return {
    entrar(nome) {
      return transacao(() => {
        const [existe] = sql<{ id: number }>('SELECT id FROM contas WHERE nome = ?', nome);
        if (existe) return existe.id;
        const { id } = sql<{ id: number }>('INSERT INTO contas (nome) VALUES (?) RETURNING id', nome)[0]!;
        PECAS_INICIAIS.forEach((pecas, i) => {
          for (const base of pecas) {
            const item = criarItem(id, 'inicio', `${id}:inicio:${base}`, itemNovo(base, 'comum'));
            sql('INSERT INTO vestidos (conta, conjunto, lugar, item) VALUES (?, ?, ?, ?)', id, i + 1, BASES[base]!.lugar, item);
          }
        });
        for (const poder of PODERES_DO_COMECO) acharPoder(id, poder);
        // A de testes já sabe tudo: começa com as teclas cheias
        if (nome === CONTA_DE_TESTES) guardarCintos(id, conjuntosDaConta(ver(id)).map(({ equipamento }) => cintoDasPecas(equipamento)) as unknown as Cintos);
        return id;
      });
    },

    ver,

    sorteDeReliquia(conta) {
      const [linha] = sql<{ reliquias: number; sem_rara: number }>('SELECT reliquias, sem_rara FROM contas WHERE id = ?', conta);
      return { semRara: linha!.sem_rara, primeira: linha!.reliquias === 0 };
    },

    receber(conta, chave, lucro) {
      executar(conta, chave, () => darLucro(conta, 'luta', lucro));
    },

    personagem(conta) {
      const linha = linhaDoPersonagem(conta);
      if (!linha) return undefined;
      const { nome, aparencia, origem, bencao, titulo, estado } = linha;
      const personagem: Personagem = { nome, aparencia: JSON.parse(aparencia) as Aparencia, origem, bencao: bencao as IdDeBencao };
      if (titulo !== null) personagem.titulo = titulo;
      // Um campo que ainda não existia quando foi guardado começa do zero
      return { personagem, estado: { ...estadoNovo(), ...(JSON.parse(estado) as Estado) } };
    },

    criarPersonagem(conta, chave, { nome, aparencia, origem, bencao }) {
      return executar(conta, chave, () => {
        if (linhaDoPersonagem(conta)) recusar('Você já tem um personagem.');
        const daChave = chaveDoNome(nome);
        if (sql('SELECT conta FROM personagens WHERE chave = ?', daChave).length > 0) recusar('Esse nome já é de alguém. Tente outro.');
        sql(
          'INSERT INTO personagens (conta, nome, chave, aparencia, origem, bencao, estado) VALUES (?, ?, ?, ?, ?, ?, ?)',
          conta, nome, daChave, JSON.stringify(aparencia), origem, bencao, JSON.stringify(estadoNovo()),
        );
      });
    },

    guardar(conta, chave, estado, premio) {
      const guardarEstado = () => sql('UPDATE personagens SET estado = ? WHERE conta = ?', JSON.stringify(estado), conta);
      // Só o lugar não precisa de chave: repetir dá no mesmo
      if (!premio) return void guardarEstado();
      executar(conta, chave, () => {
        guardarEstado();
        darLucro(conta, 'missao', premio);
        // Prêmio de missão nunca se perde, nem com a bolsa cheia
        (premio.itens ?? []).forEach((item, i) => {
          criarItem(conta, 'missao', `${conta}:${chave}:${i}`, item);
          sql('UPDATE contas SET reliquias = reliquias + 1 WHERE id = ?', conta);
        });
        if (premio.titulo) sql('UPDATE personagens SET titulo = ? WHERE conta = ?', premio.titulo, conta);
      });
    },

    pegar(conta, chave, item, { mesmoCheia = false } = {}) {
      return executar(conta, chave, () => {
        const antes = quantosNaBolsa(conta);
        const id = criarItem(conta, 'achar', `${conta}:${chave}`, item);
        sql('UPDATE contas SET reliquias = reliquias + 1 WHERE id = ?', conta);
        if (!mesmoCheia) exigirLugarNaBolsa(conta, antes);
        return id;
      });
    },

    cair(conta, chave, conjunto) {
      executar(conta, chave, () => {
        sql(
          `UPDATE itens SET durabilidade = max(0, durabilidade - ?)
           WHERE id IN (SELECT item FROM vestidos WHERE conta = ? AND conjunto = ?)`,
          PERDA_AO_CAIR, conta, conjunto,
        );
      });
    },

    consumir(conta, chave, consumivel) {
      executar(conta, chave, () => mexerNaPilha(conta, 'usar', consumivel, -1));
    },

    pedir: (conta, chave, pedido) => executar(conta, chave, () => atender(conta, chave, pedido)),

    arvore,
    build: (conta) => buildDaConta(arvore(conta)),
    pedirNaArvore: (conta, chave, pedido) => executar(conta, chave, () => atenderNaArvore(conta, pedido)),

    poderes,
    acharPoder: (conta, id) => transacao(() => acharPoder(conta, id)),
    pedirNosPoderes: (conta, chave, pedido) => executar(conta, chave, () => atenderNosPoderes(conta, pedido)),

    conferir() {
      const erros: string[] = [];
      const comparar = (oQue: string, consulta: string) => {
        for (const linha of sql<{ conta: number; coisa: string; tem: number; livro: number }>(consulta)) {
          if (linha.tem !== linha.livro) erros.push(`${oQue}: conta ${linha.conta}, ${linha.coisa}: tem ${linha.tem} e o livro diz ${linha.livro}`);
        }
      };
      const doLivro = (conta: string, coisa: string) =>
        `coalesce((SELECT sum(entrou - saiu) FROM livro WHERE livro.conta = ${conta} AND livro.coisa = ${coisa}), 0)`;
      comparar('prata', `SELECT id AS conta, 'prata' AS coisa, prata AS tem, ${doLivro('contas.id', "'prata'")} AS livro FROM contas`);
      comparar('pilha', `SELECT conta, id AS coisa, quantos AS tem, ${doLivro('pilhas.conta', 'pilhas.id')} AS livro FROM pilhas`);
      comparar(
        'itens',
        `SELECT id AS conta, 'item' AS coisa, (SELECT count(*) FROM itens WHERE itens.conta = contas.id AND fim IS NULL) AS tem,
         ${doLivro('contas.id', "'item'")} AS livro FROM contas`,
      );
      const soltos = sql<{ item: number }>(
        'SELECT v.item FROM vestidos v JOIN itens i ON i.id = v.item WHERE i.fim IS NOT NULL OR i.conta <> v.conta OR i.quebrada = 1',
      );
      for (const { item } of soltos) erros.push(`vestido: o item ${item} não podia estar vestido`);
      return erros;
    },

    fechar: () => banco.close(),
  };
}

function lerItem(linha: LinhaDeItem): Item {
  const { id, base, raridade, atributos, qualidade, durabilidade, durabilidade_maxima: durabilidadeMaxima, quebrada, famosa } = linha;
  const item: Item = {
    id, base, raridade, atributos: JSON.parse(atributos) as Item['atributos'], qualidade, durabilidade, durabilidadeMaxima, quebrada: quebrada === 1,
  };
  if (famosa !== null) item.famosa = famosa;
  if (linha.trancada) item.trancada = true;
  if (linha.nova) item.nova = true;
  return item;
}

/** Guarda cada comando pronto: preparar de novo a cada uso custaria mais que o próprio comando. */
function preparador(banco: DatabaseSync) {
  const prontos = new Map<string, ReturnType<DatabaseSync['prepare']>>();
  return <T>(texto: string, ...valores: SQLInputValue[]): T[] => {
    let pronto = prontos.get(texto);
    if (!pronto) prontos.set(texto, (pronto = banco.prepare(texto)));
    return pronto.all(...valores) as T[];
  };
}
