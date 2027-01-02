import { randomInt, randomUUID } from 'node:crypto';
import {
  acontecer, ALCANCE_DA_LUZ, contratosDoTurno, conversar, emAndamento, LUZES, poderesMerecidos, PODERES_DOS_ELITES, podeUsar, respostaDe, SORTE_DO_ELITE, turnoDe, type Fato, type Missao, type PedidoDosPoderes,
  type PoderesDaConta, type Premio as PremioDaMissao,
} from '@segundo-sopro/historia';
import {
  colher, conjuntosDaConta, ehConsumivel, MATERIAIS, nomeDoItem, pecasDoConjunto, reliquiaDaMissao, saqueDoBau, saqueDoChefe, VALOR_DOS_LUGARES,
  type Achado, type Conta, type ItemNovo, type Pedido, type Resposta,
} from '@segundo-sopro/itens';
import { ALCANCE_DA_DESCOBERTA, DESCOBERTAS, FEITOS, PONTOS_POR_FEITO, type ArvoreDaConta, type PedidoDaArvore } from '@segundo-sopro/arvore';
import { acampamentosDe, arenaDe, gerarFenda, type IdDeMapa, type MapaPronto, type NivelDaFenda } from '@segundo-sopro/mapas';
import {
  type ComandoNumerado, type Interacao, type MapaDoServidor, type Modo, type Novidade, type Pessoa, type RespostaDaInteracao, type Situacao,
} from '@segundo-sopro/rede';
import {
  apressarVolta, cabe, CONSUMIVEIS, criarMundo, DT, escolherNaSala, fendaVencida, PASSOS_POR_SEGUNDO, reviver, soproMaximo, surgir, vestir, vidaMaxima,
  type Escolha, type Evento, type Jogador, type Mundo, type TipoDeInimigo,
} from '@segundo-sopro/sim';
import { criarAventuras, type Aventuras } from './aventuras.ts';
import { estadoNovo, type Contas, type Estado, type Premio } from './conta/contas.ts';
import { aoLadoDe, ehMapa, LUGARES_DE_CONTRATO, MAPAS } from './mapas.ts';
import { contarIds, contarPartidas, criarPartida, type Partida } from './partida.ts';

/** O que chega à tela de quem joga. */
export interface Tela {
  foto(bytes: Uint8Array): void;
  mapa(mapa: MapaDoServidor): void;
  situacao(situacao: Situacao): void;
  novidade(novidade: Novidade): void;
  /** Os números das coletas vazias. */
  coletas(vazias: readonly number[]): void;
  gente(pessoas: readonly Pessoa[]): void;
  conta(conta: Conta): void;
  arvore(arvore: ArvoreDaConta): void;
  poderes(poderes: PoderesDaConta): void;
  achados(achados: readonly Achado[]): void;
  aviso(texto: string): void;
}

/** Um mapa aberto, uma fenda ou a arena, com a partida que roda nele. */
interface Lugar {
  chave: string;
  id: MapaDoServidor['id'];
  nivel: number;
  semente: number;
  mapa: MapaPronto | undefined;
  partida: Partida;
  aventuras: Aventuras;
  /** Coleta vazia, e o passo em que ela volta. */
  vazias: Map<number, number>;
  /** O que precisa acontecer dentro de um passo do mundo. */
  noPasso: ((mundo: Mundo) => void)[];
  /** Das fendas: de onde se entrou. */
  volta: { mapa: IdDeMapa; x: number; z: number } | undefined;
}

interface Viajante {
  id: number;
  conta: number;
  tela: Tela;
  lugar: Lugar | undefined;
  estado: Estado;
  /** Já pediu para mudar de mapa, e a mudança espera o fim do passo. */
  indo: boolean;
  colhendo: { qual: number; ate: number; x: number; z: number } | undefined;
  /** Passo em que o tempo de uma missão acaba. */
  prazos: Map<string, number>;
  /** Quem saiu do mato por causa de uma missão, para não se somar a quem vier na próxima tentativa. */
  emboscados: Map<string, { lugar: Lugar; ids: number[] }>;
  /** O que o banco recusou. Repete até dar certo. */
  porGuardar: (() => void)[];
  /** Metros andados que o diário ainda não contou. */
  andou: number;
  /** Segundos de jogo que o estado ainda não contou. */
  jogou: number;
  conversas: number;
  /** A última árvore mandada à tela. */
  arvore: ArvoreDaConta | undefined;
  /** Os últimos poderes mandados, escritos. */
  poderes: string;
}

const ALCANCE = { conversa: 3.8, uso: 3.2, coleta: 2.4, farol: 6.5, visita: 12, fenda: 5, lugar: 5.5 };
/** Mais largo que o da mão: quem abriu a janela pode dar um passo para o lado. */
const ALCANCE_DA_OFICINA = 9;
/** Parte da vida que volta por segundo onde ninguém luta. */
const VIDA_NA_CIDADE = 0.05;
const PORTAL = { aoLongo: 2.6, atraves: 1.3 };
const PASSOS_DA_COLETA = PASSOS_POR_SEGUNDO;
const PASSO_MAXIMO_COLHENDO = 0.5;
const PASSOS_ATE_RENASCER = 150 * PASSOS_POR_SEGUNDO;
const PASSOS_ENTRE_OLHADAS = 12;
const PASSOS_ENTRE_GRAVACOES = 20 * PASSOS_POR_SEGUNDO;
const PRESSA_DA_FOME = 10;
const DA_GORETE: readonly Pedido['tipo'][] = ['restaurar', 'consertar', 'consertarTudo', 'criar', 'desmanchar', 'desmancharVarias'];

/**
 * Todos os mapas abertos e quem anda neles. Cada mapa é uma partida à parte, e só anda quando há alguém
 * lá. As regras da luta não sabem de mapas nem de história: aqui o que aconteceu vira portal, diário e prêmio.
 */
export function criarMundoAberto(
  contas: Contas,
  { sorte = Math.random, semente = () => randomInt(2 ** 31), relogio = Date.now }: { sorte?: () => number; semente?: () => number; relogio?: () => number } = {},
) {
  const lugares = new Map<string, Lugar>();
  const viajantes = new Map<number, Viajante>();
  const novoId = contarIds();
  const novoNumero = contarPartidas((n) => [...lugares.values()].some(({ partida }) => partida?.numero === n));
  /** O mesmo, do que já não depende de ninguém estar no jogo. */
  const porGuardar: (() => void)[] = [];
  let proximaTentativa = 0;
  let mudancas: (() => void)[] = [];
  let fendas = 0;

  const em = (lugar: Lugar) => [...viajantes.values()].filter((v) => v.lugar === lugar);
  const corpo = ({ id, lugar }: Viajante): Jogador | undefined => lugar?.partida.mundo.jogadores.find((j) => j.id === id);
  const perto = (v: Viajante, alvo: { x: number; z: number } | undefined, alcance: number): boolean => {
    const eu = corpo(v);
    return eu !== undefined && alvo !== undefined && eu.vida > 0 && Math.hypot(eu.x - alvo.x, eu.z - alvo.z) <= alcance;
  };

  // --- Quando o banco falha -----------------------------------------------------------------------------

  /** Faz agora. Se o banco recusar, fica na fila e é tentado de novo, sem segurar os outros. */
  function garantir(fila: (() => void)[], fazer: () => void): void {
    try {
      fazer();
    } catch (erro) {
      console.error('Ainda não foi salvo, e vai ser tentado de novo:', erro);
      fila.push(fazer);
    }
  }

  function esvaziar(fila: (() => void)[]): void {
    for (const fazer of fila.splice(0)) garantir(fila, fazer);
  }

  function tentarGuardar(agora: number): void {
    if (agora < proximaTentativa) return;
    proximaTentativa = agora + 1;
    esvaziar(porGuardar);
    for (const v of viajantes.values()) esvaziar(v.porGuardar);
  }

  // --- Os lugares -------------------------------------------------------------------------------------

  function abrirLugar(chave: string, id: Lugar['id'], dados: Partial<Pick<Lugar, 'nivel' | 'semente' | 'mapa' | 'volta'>> = {}): Lugar {
    const { mapa, nivel = 0 } = dados;
    const valor = id === 'fenda' ? VALOR_DOS_LUGARES.fenda[nivel]! : VALOR_DOS_LUGARES.mapa[mapa?.nivel ?? 0]!;
    const aventuras = criarAventuras(contas, sorte, { ...(mapa && { valor }), depois: (fazer) => garantir(porGuardar, fazer) });
    const lugar: Lugar = { chave, id, nivel, semente: 0, mapa, volta: undefined, aventuras, vazias: new Map(), noPasso: [], partida: undefined!, ...dados };
    lugar.partida = criarPartida({
      novoNumero,
      semente,
      aoPassar: (mundo) => passou(lugar, mundo),
      aoRecomecar: aventuras.recomecou,
      ...(mapa && {
        lugar: criarMundo(arenaDe(mapa), semente(), {
          acampamentos: acampamentosDe(mapa), ...(mapa.salas && { salas: mapa.salas }), ...(mapa.forca && { forca: mapa.forca }),
        }),
      }),
    });
    lugares.set(chave, lugar);
    return lugar;
  }

  function lugarDo(mapa: IdDeMapa): Lugar {
    return lugares.get(mapa) ?? abrirLugar(mapa, mapa, { mapa: MAPAS[mapa], nivel: MAPAS[mapa].nivel });
  }

  /** Leva alguém a outro lugar, ou põe no primeiro. A fenda vazia some. */
  function levar(v: Viajante, para: Lugar, x: number, z: number, arrumar?: (jogador: Jogador) => void): void {
    const de = v.lugar;
    esvaziar(v.porGuardar);
    de?.aventuras.sair(v.id);
    v.tela.mapa({ partida: para.partida.numero, id: para.id, semente: para.semente, nivel: para.nivel });
    v.tela.coletas([...para.vazias.keys()]);
    const conjunto = v.estado.lugar?.conjunto ?? 1;
    const vindo = de && { de: de.partida.mundo, recebido: de.partida.recebido(v.id) };
    const { conjuntos, build, cintos, consumivel, guardados } = para.aventuras.preparar(v.conta);
    // O número é o mesmo em todos os mapas: a sala inteira conhece a pessoa por ele
    para.partida.entrar(v.tela.foto, { id: v.id, conjuntos, build, cintos, conjunto, consumivel, guardados, x, z, ...(vindo && { vindo }), ...(arrumar && { arrumar }) });
    de?.partida.sair(v.id);
    v.lugar = para;
    Object.assign(v, { indo: false, colhendo: undefined });
    soltarPrazos(v);
    para.aventuras.entrar(para.partida.mundo, v.id, v.conta, {
      aoMudar: (conta) => {
        v.tela.conta(conta);
        mostrarArvore(v);
        mostrarPoderes(v);
        mostrarGente(para);
      },
      aoAchar: v.tela.achados,
      aoAvisar: v.tela.aviso,
    });
    if (de) {
      mostrarGente(de);
      if (de.id === 'fenda' && em(de).length === 0) lugares.delete(de.chave);
    }
    garantir(v.porGuardar, () => anotarLugar(v));
  }

  /** O prazo é contado nos passos de um mapa: fora dele, o que estava pela metade se desfaz. */
  function soltarPrazos(v: Viajante): void {
    v.prazos.clear();
    for (const { missao, passo, andamento } of emAndamento(v.estado.jornada)) {
      if (passo.tipo === 'usar' && passo.prazo && andamento.feito > 0) esgotar(v, missao.id);
    }
  }

  function esgotar(v: Viajante, missao: string): void {
    garantir(v.porGuardar, () => contar(v, { tipo: 'esgotou', missao }));
    const { lugar, ids } = v.emboscados.get(missao) ?? {};
    v.emboscados.delete(missao);
    lugar?.noPasso.push((mundo) => {
      for (const { id, x, z } of mundo.inimigos) if (ids!.includes(id)) mundo.eventos.push({ tipo: 'levantou', x, z });
      mundo.inimigos = mundo.inimigos.filter(({ id }) => !ids!.includes(id));
    });
  }

  /** Muda de mapa depois que o passo acabar: no meio dele, os outros ainda estão sendo contados. */
  function mudar(v: Viajante, fazer: () => void): void {
    if (v.indo) return;
    v.indo = true;
    mudancas.push(() => {
      try {
        fazer();
      } catch (erro) {
        console.error('A troca de mapa falhou:', erro);
      } finally {
        v.indo = false;
      }
    });
  }

  function fazerMudancas(): void {
    while (mudancas.length > 0) {
      const agora = mudancas;
      mudancas = [];
      for (const fazer of agora) fazer();
    }
  }

  function aoFarol(v: Viajante): { lugar: Lugar; x: number; z: number } {
    const lugar = lugarDo(ehMapa(v.estado.farol) ? v.estado.farol : 'halmere');
    const farol = lugar.mapa!.pontos.find(({ tipo }) => tipo === 'farol')!;
    return { lugar, ...aoLadoDe(lugar.partida.mundo, farol.x, farol.z) };
  }

  function comecar(v: Viajante): void {
    garantir(v.porGuardar, () => adiantar(v));
    const { lugar: onde } = v.estado;
    if (onde && ehMapa(onde.mapa)) {
      const lugar = lugarDo(onde.mapa);
      // O mapa pode ter mudado desde a última vez
      if (cabe(lugar.partida.mundo, onde.x, onde.z, 0.45)) return levar(v, lugar, onde.x, onde.z);
    }
    const { lugar, x, z } = aoFarol(v);
    levar(v, lugar, x, z);
  }

  /** Onde a pessoa vai acordar se sair agora. Nas fendas, é a porta por onde entrou. */
  function anotarLugar(v: Viajante): void {
    const eu = corpo(v);
    if (!eu || !v.lugar || v.lugar.id === 'arena') return;
    const { volta, id } = v.lugar;
    v.estado = { ...v.estado, jogado: v.estado.jogado + v.jogou };
    v.jogou = 0;
    const onde = volta ?? { mapa: id as IdDeMapa, x: eu.x, z: eu.z };
    if (eu.vida > 0) v.estado = { ...v.estado, lugar: { ...onde, conjunto: eu.conjunto } };
    else {
      const { lugar: _, ...resto } = v.estado;
      v.estado = resto;
    }
    contas.guardar(v.conta, '', v.estado);
  }

  // --- O que cada um vê ---------------------------------------------------------------------------------

  function ofertas({ estado }: Viajante): Missao[] {
    if (!estado.jornada.feitas.includes('assinar')) return [];
    const aceitos = estado.jornada.contratos.map(({ id }) => id);
    return contratosDoTurno(turnoDe(relogio()), LUGARES_DE_CONTRATO).filter(({ id }) => !aceitos.includes(id) && !estado.pagos.includes(id));
  }

  function mostrarSituacao(v: Viajante): void {
    const { jornada, farois, farol, fenda } = v.estado;
    v.tela.situacao({ personagem: contas.personagem(v.conta)?.personagem, jornada, farois, farol, fenda, ofertas: ofertas(v) });
    mostrarArvore(v);
    garantir(v.porGuardar, () => ensinar(v, poderesMerecidos({ missoes: jornada.feitas, fenda })));
    mostrarPoderes(v);
  }

  /** Aprender não se repete: pedir de novo um que já é da pessoa não faz nada. */
  function ensinar(v: Viajante, quais: readonly Escolha[]): void {
    const { achados } = contas.poderes(v.conta);
    const novos = quais.filter((id) => !achados.includes(id) && contas.acharPoder(v.conta, id));
    // O que entrou em uma tecla livre já vale na luta
    if (novos.length > 0) v.lugar?.aventuras.mudou(v.id);
  }

  /** Um inimigo de nome próprio caiu. Na quarta vez sem sorte, o poder vem do mesmo jeito. */
  function tentarNoElite(v: Viajante): void {
    const { achados } = contas.poderes(v.conta);
    const faltam = PODERES_DOS_ELITES.filter((id) => !achados.includes(id));
    if (faltam.length === 0) return;
    const elites = v.estado.elites + 1;
    const achou = elites >= SORTE_DO_ELITE.certeza || sorte() < SORTE_DO_ELITE.chance;
    if (achou) ensinar(v, [faltam[Math.floor(sorte() * faltam.length)]!]);
    v.estado = { ...v.estado, elites: achou ? 0 : elites };
    contas.guardar(v.conta, '', v.estado);
    mostrarPoderes(v);
  }

  /** Conta os poderes à tela quando eles mudam. */
  function mostrarPoderes(v: Viajante): void {
    const agora = contas.poderes(v.conta);
    const escritos = JSON.stringify(agora);
    if (escritos === v.poderes) return;
    v.poderes = escritos;
    v.tela.poderes(agora);
  }

  /** Conta a árvore à tela quando ela muda, e avisa de cada ponto novo. */
  function mostrarArvore(v: Viajante): void {
    const nova = contas.arvore(v.conta);
    const antes = v.arvore;
    if (antes && JSON.stringify(antes) === JSON.stringify(nova)) return;
    v.arvore = nova;
    v.tela.arvore(nova);
    if (!antes) return;
    if (nova.saldo <= antes.saldo) return;
    const escrever = (n: number) => (n === 1 ? 'mais 1 ponto' : `mais ${n} pontos`);
    const feitos = FEITOS.filter(({ id }) => nova.feitos.includes(id) && !antes.feitos.includes(id));
    for (const { nome } of feitos) v.tela.aviso(`${nome}: ${escrever(PONTOS_POR_FEITO)} na teia.`);
    if (feitos.length === 0) v.tela.aviso(`Maestria das armas: ${escrever(nova.saldo - antes.saldo)} na teia.`);
  }

  function mostrarGente(lugar: Lugar): void {
    const presentes = em(lugar);
    const pessoas = presentes.map((v): Pessoa => {
      const conta = contas.ver(v.conta);
      const dele = contas.personagem(v.conta)?.personagem;
      const roupa = (n: 1 | 2 | 3) => Object.fromEntries(Object.entries(pecasDoConjunto(conta, n)).map(([onde, item]) => [onde, item.base]));
      return {
        id: v.id, nome: dele?.nome ?? '', roupas: [roupa(1), roupa(2), roupa(3)], ...(dele && { aparencia: dele.aparencia }), ...(dele?.titulo && { titulo: dele.titulo }),
      };
    });
    for (const { tela } of presentes) tela.gente(pessoas);
  }

  // --- A história ---------------------------------------------------------------------------------------

  /** Conta um fato ao diário. O passo novo e o prêmio são gravados juntos antes de aparecer na tela. */
  function contar(v: Viajante, fato: Fato): void {
    const { jornada, passos, acabadas } = acontecer(v.estado.jornada, fato);
    if (jornada === v.estado.jornada) return;
    const antes = v.estado;
    v.estado = { ...antes, jornada, pagos: [...antes.pagos, ...acabadas.filter(({ tipo }) => tipo === 'contrato').map(({ id }) => id)].slice(-12) };
    if (passos.length === 0) return fato.tipo === 'andou' ? undefined : (contas.guardar(v.conta, '', v.estado), mostrarSituacao(v));

    const opcao = fato.tipo === 'falou' ? fato.opcao : undefined;
    const premio = juntarPremios(v, acabadas.map(({ premio: p }) => p), opcao);
    try {
      contas.guardar(v.conta, `historia:${randomUUID()}`, v.estado, premio);
    } catch (erro) {
      v.estado = antes;
      throw erro;
    }
    if (acabadas.length > 0) v.lugar?.aventuras.mudou(v.id);
    for (const { missao, passo } of passos) {
      const acabou = acabadas.includes(missao);
      const proximo = missao.passos[missao.passos.indexOf(passo) + 1];
      v.tela.novidade({
        missao: missao.nome,
        ...(passo.tipo !== 'falar' && passo.falas && { falas: passo.falas }),
        ...(acabou ? { premio: escreverPremio(premio) } : { passo: proximo!.texto }),
      });
    }
    prepararAlvos(v);
    mostrarSituacao(v);
    if (acabadas.length > 0 && v.lugar) mostrarGente(v.lugar);
    garantir(v.porGuardar, () => adiantar(v));
  }

  /** Quem já restaurou ou vestiu uma relíquia antes de o diário pedir não precisa achar outra. */
  function adiantar(v: Viajante): void {
    const pedem = (tipo: string) => emAndamento(v.estado.jornada).some(({ passo }) => passo.tipo === tipo);
    if (!pedem('restaurar') && !pedem('vestir')) return;
    const { itens, vestidos } = contas.ver(v.conta);
    const inteiras = itens.filter(({ quebrada, raridade }) => !quebrada && raridade !== 'comum');
    if (pedem('restaurar') && inteiras.length > 0 && !itens.some(({ quebrada }) => quebrada)) return contar(v, { tipo: 'restaurou' });
    const noCorpo = Object.values(vestidos).flatMap((conjunto) => Object.values(conjunto));
    if (pedem('vestir') && inteiras.some(({ id }) => noCorpo.includes(id))) contar(v, { tipo: 'vestiu' });
  }

  function juntarPremios(v: Viajante, premios: readonly PremioDaMissao[], opcao: string | undefined): Premio {
    const conta = contas.ver(v.conta);
    const { arma, peito, botas } = pecasDoConjunto(conta, corpo(v)?.conjunto ?? 1);
    const vestidas = { arma: arma!.base, peito: peito!.base, botas: botas!.base };
    const pilhas: Record<string, number> = {};
    const itens: ItemNovo[] = [];
    const total: Premio = { prata: 0, pilhas, itens };
    for (const { prata = 0, pilhas: dela = {}, reliquia, titulo } of premios) {
      total.prata! += prata;
      for (const [id, quantos] of Object.entries(dela)) pilhas[id] = (pilhas[id] ?? 0) + quantos;
      if (reliquia) itens.push(reliquiaDaMissao(sorte, reliquia, vestidas, conta.maestrias, opcao));
      if (titulo) total.titulo = titulo;
    }
    return total;
  }

  function premiar(v: Viajante, missao: string, premio: Premio): void {
    const chave = `premio:${randomUUID()}`;
    garantir(v.porGuardar, () => {
      contas.guardar(v.conta, chave, v.estado, premio);
      v.lugar?.aventuras.mudou(v.id);
      v.tela.novidade({ missao, premio: escreverPremio(premio) });
    });
  }

  /** Quem precisa limpar um lugar já vazio não espera os quatro minutos. */
  function prepararAlvos({ estado }: Viajante): void {
    for (const { passo } of emAndamento(estado.jornada)) {
      if (passo.tipo !== 'limpar') continue;
      for (const { mapa, partida } of lugares.values()) {
        const qual = mapa?.acampamentos.findIndex(({ id }) => id === passo.alvo) ?? -1;
        if (qual >= 0) apressarVolta(partida.mundo, qual);
      }
    }
  }

  // --- A cada passo de um mundo ---------------------------------------------------------------------------

  function passou(lugar: Lugar, mundo: Mundo): void {
    for (const fazer of lugar.noPasso.splice(0)) fazer(mundo);
    lugar.aventuras.passou(mundo);
    if (!lugar.mapa) return;
    for (const evento of mundo.eventos) aconteceu(lugar, mundo, evento);
    let renasceu = false;
    for (const [qual, quando] of lugar.vazias) if (mundo.passo >= quando) renasceu = lugar.vazias.delete(qual) || renasceu;
    if (renasceu) mostrarColetas(lugar);
    for (const v of em(lugar)) {
      const eu = mundo.jogadores.find((j) => j.id === v.id);
      if (!eu || v.indo) continue;
      try {
        olhar(v, lugar, mundo, eu);
      } catch (erro) {
        // O que não foi salvo agora acontece de novo na próxima olhada
        console.error('O que aconteceu no mapa ainda não foi salvo:', erro);
      }
    }
  }

  function aconteceu(lugar: Lugar, mundo: Mundo, evento: Evento): void {
    switch (evento.tipo) {
      case 'limpo': {
        const { id, raio } = lugar.mapa!.acampamentos[evento.acampamento]!;
        for (const v of em(lugar)) if (perto(v, evento, raio + 30)) garantir(v.porGuardar, () => contar(v, { tipo: 'limpou', alvo: id }));
        return;
      }
      case 'abate': {
        const v = viajantes.get(evento.jogador);
        if (!v || !evento.elite) return;
        const eu = corpo(v);
        if (eu && contas.personagem(v.conta)?.personagem.bencao === 'fome') eu.pressa = PRESSA_DA_FOME;
        garantir(v.porGuardar, () => tentarNoElite(v));
        return garantir(v.porGuardar, () => contar(v, { tipo: 'elite' }));
      }
      case 'ferido': {
        const v = viajantes.get(evento.jogador);
        if (v) v.colhendo = undefined;
        return;
      }
      case 'sala': {
        const sala = mundo.salas[evento.qual]!;
        if (sala.tipo !== 'escolha' || sala.escolha !== 'bau' || evento.estado !== 'limpa') return;
        for (const v of em(lugar)) premiar(v, 'Baú trancado', doSaque(saqueDoBau(sorte, lugar.nivel as NivelDaFenda)));
        return;
      }
      case 'rendeu': {
        const nivel = lugar.nivel as NivelDaFenda;
        for (const v of em(lugar)) {
          if (!corpo(v) || corpo(v)!.vida <= 0) continue;
          v.estado = { ...v.estado, fenda: Math.max(v.estado.fenda, nivel) };
          lugar.aventuras.ensinar(v.id, 60 * nivel);
          premiar(v, `Fenda de Caça ${'I'.repeat(nivel)} vencida`, doSaque(saqueDoChefe(sorte, nivel)));
          garantir(v.porGuardar, () => contar(v, { tipo: 'venceuFenda', nivel }));
          mostrarSituacao(v);
        }
      }
    }
  }

  function olhar(v: Viajante, lugar: Lugar, mundo: Mundo, eu: Jogador): void {
    const { passo } = mundo;
    const mapa = lugar.mapa!;
    for (const [missao, quando] of v.prazos) {
      if (passo < quando) continue;
      v.prazos.delete(missao);
      const antes = v.estado.jornada;
      esgotar(v, missao);
      if (v.estado.jornada !== antes) v.tela.aviso('O tempo acabou. As velas se apagaram.');
    }
    v.jogou += DT;
    if (eu.vida <= 0) return;
    if (mapa.seguro) eu.vida = Math.min(vidaMaxima(eu), eu.vida + vidaMaxima(eu) * VIDA_NA_CIDADE * DT);
    const deslocou = Math.hypot(eu.x - eu.xAnterior, eu.z - eu.zAnterior);
    if (deslocou < 1) v.andou += deslocou;

    if (v.colhendo) {
      const { qual, ate, x, z } = v.colhendo;
      if (Math.hypot(eu.x - x, eu.z - z) > PASSO_MAXIMO_COLHENDO || lugar.vazias.has(qual)) v.colhendo = undefined;
      else if (passo >= ate) acabarDeColher(v, lugar, qual);
    }

    for (const { para, x, z, eixo, fechado } of mapa.portais) {
      const [aoLongo, atraves] = eixo === 'x' ? [eu.x - x, eu.z - z] : [eu.z - z, eu.x - x];
      if (fechado || Math.abs(aoLongo) > PORTAL.aoLongo || Math.abs(atraves) > PORTAL.atraves) continue;
      if (lugar.volta) return mudar(v, () => sairDaFenda(v, lugar));
      if (!ehMapa(para)) continue;
      const chegada = MAPAS[para].portais.find((p) => p.para === mapa.id)!;
      return mudar(v, () => levar(v, lugarDo(para), chegada.chegadaX, chegada.chegadaZ));
    }

    if (passo % PASSOS_ENTRE_GRAVACOES === 0) anotarLugar(v);
    if (passo % PASSOS_ENTRE_OLHADAS !== 0) return;
    if (v.andou > 0) {
      contar(v, { tipo: 'andou', metros: v.andou });
      v.andou = 0;
    }
    for (const ponto of mapa.pontos) {
      if (ponto.tipo === 'farol' && perto(v, ponto, ALCANCE.visita)) visitarFarol(v, mapa.id as IdDeMapa, ponto.nome);
      if (ponto.tipo === 'lugar' && perto(v, ponto, ALCANCE.lugar)) contar(v, { tipo: 'chegou', alvo: ponto.id });
    }
    for (const lugarEscondido of DESCOBERTAS) {
      if (lugarEscondido.mapa !== mapa.id || v.estado.descobertas.includes(lugarEscondido.id) || !perto(v, lugarEscondido, ALCANCE_DA_DESCOBERTA)) continue;
      v.estado = { ...v.estado, descobertas: [...v.estado.descobertas, lugarEscondido.id] };
      contas.guardar(v.conta, '', v.estado);
      mostrarArvore(v);
    }
  }

  function visitarFarol(v: Viajante, mapa: IdDeMapa, nome: string): void {
    const { farois, farol } = v.estado;
    if (farol === mapa) return;
    const novo = !farois.includes(mapa);
    v.estado = { ...v.estado, farol: mapa, farois: novo ? [...farois, mapa] : farois };
    anotarLugar(v);
    v.tela.aviso(novo ? `${nome} aceso. Se você cair, volta para cá.` : `${nome}: se você cair, volta para cá.`);
    mostrarSituacao(v);
  }

  function mostrarColetas(lugar: Lugar): void {
    for (const { tela } of em(lugar)) tela.coletas([...lugar.vazias.keys()]);
  }

  function acabarDeColher(v: Viajante, lugar: Lugar, qual: number): void {
    v.colhendo = undefined;
    const { pilhas, oficio, pontos } = colher(sorte, lugar.mapa!.coletas[qual]!.tipo, contas.ver(v.conta).maestrias);
    contas.receber(v.conta, `coleta:${randomUUID()}`, { pilhas, pontos: { [oficio]: pontos } });
    lugar.vazias.set(qual, lugar.partida.mundo.passo + PASSOS_ATE_RENASCER);
    lugar.aventuras.mudou(v.id);
    mostrarColetas(lugar);
    v.tela.novidade({ premio: escreverPremio({ pilhas }) });
  }

  function sairDaFenda(v: Viajante, lugar: Lugar): void {
    const { mapa, x, z } = lugar.volta!;
    levar(v, lugarDo(mapa), x, z);
  }

  // --- O que se pede com a tecla G e com as janelas --------------------------------------------------------

  const nao = (porque: string): RespostaDaInteracao => ({ ok: false, porque });

  function interagir(v: Viajante, pedido: Interacao): RespostaDaInteracao {
    if (pedido.tipo === 'criar') {
      if (v.lugar) return nao('Você já tem um personagem.');
      const resposta = contas.criarPersonagem(v.conta, `personagem:${randomUUID()}`, pedido.personagem);
      if (!resposta.ok) return resposta;
      mostrarSituacao(v);
      comecar(v);
      return { ok: true };
    }
    const { lugar } = v;
    const eu = corpo(v);
    if (!lugar?.mapa || !eu) return nao('Isso não existe aqui.');
    const { mapa } = lugar;
    const { mundo } = lugar.partida;
    if (pedido.tipo === 'levantar') {
      if (eu.vida > 0) return nao('Você está de pé.');
      const farol = aoFarol(v);
      if (farol.lugar === lugar) reviver(eu, farol.x, farol.z);
      else levar(v, farol.lugar, farol.x, farol.z, (jogador) => reviver(jogador, farol.x, farol.z));
      anotarLugar(v);
      return { ok: true };
    }
    if (eu.vida <= 0) return nao('Você caiu.');
    switch (pedido.tipo) {
      case 'falar':
      case 'ouvi': {
        const { com } = pedido;
        // Quem já está na conversa pode ser empurrado um pouco
        const alcance = ALCANCE.conversa * (pedido.tipo === 'ouvi' ? 2 : 1);
        if (!perto(v, mapa.moradores.find(({ id }) => id === com), alcance)) return nao('Chegue mais perto.');
        const conversa = conversar(v.estado.jornada, com, v.conversas);
        if (!conversa) return nao('Ninguém responde.');
        if (pedido.tipo === 'falar') {
          v.conversas++;
          // A mesa dela muda com a hora
          if (conversa.servico === 'contratos') mostrarSituacao(v);
          return { ok: true, conversa };
        }
        if (!conversa.missao) return { ok: true };
        const { opcao } = pedido;
        const falas = opcao ? respostaDe(v.estado.jornada, com, opcao) : [];
        if (conversa.missao === 'acordar' && opcao) escolherRoupa(v, mundo, eu, opcao);
        contar(v, { tipo: 'falou', com, opcao, missao: conversa.missao });
        return { ok: true, falas };
      }
      case 'usar':
        return usar(v, lugar, mundo, pedido.alvo);
      case 'colher': {
        const { qual } = pedido;
        if (!perto(v, mapa.coletas[qual], ALCANCE.coleta)) return nao('Chegue mais perto.');
        if (lugar.vazias.has(qual)) return nao('Não sobrou nada aqui.');
        v.colhendo = { qual, ate: mundo.passo + PASSOS_DA_COLETA, x: eu.x, z: eu.z };
        return { ok: true };
      }
      case 'aprender': {
        const luz = LUZES.find(({ poder, mapa: onde }) => poder === pedido.poder && onde === mapa.id);
        if (!perto(v, luz, ALCANCE_DA_LUZ)) return nao('Chegue mais perto.');
        if (contas.poderes(v.conta).achados.includes(luz!.poder)) return nao('Você já aprendeu este.');
        if (eu.emCombate > 0) return nao('Com alguém atrás de você, não dá para aprender.');
        ensinar(v, [luz!.poder]);
        mostrarPoderes(v);
        return { ok: true };
      }
      case 'descansar': {
        if (!mapa.pontos.some((p) => p.tipo === 'farol' && perto(v, p, ALCANCE.farol))) return nao('Chegue mais perto do Farol.');
        if (eu.emCombate > 0) return nao('Com alguém atrás de você, não dá para descansar.');
        Object.assign(eu, { vida: vidaMaxima(eu), sopro: soproMaximo(eu), pocoes: 3 });
        return { ok: true };
      }
      case 'entrarNaFenda': {
        const { nivel } = pedido;
        const porta = mapa.pontos.find((p) => p.tipo === 'fenda' && perto(v, p, ALCANCE.fenda));
        if (!porta) return nao('Não há fenda aqui.');
        if (nivel > v.estado.fenda + 1) return nao('Vença antes uma fenda do nível anterior.');
        const dela = semente() | 0;
        const volta = { mapa: mapa.id as IdDeMapa, x: eu.x, z: eu.z };
        const fenda = abrirLugar(`fenda-${++fendas}`, 'fenda', { mapa: gerarFenda(dela, nivel), nivel, semente: dela, volta });
        const { chegadaX, chegadaZ } = fenda.mapa!.portais[0]!;
        levar(v, fenda, chegadaX, chegadaZ);
        return { ok: true };
      }
      case 'aceitar': {
        if (!perto(v, mapa.moradores.find(({ id }) => id === 'corva'), ALCANCE_DA_OFICINA)) return nao('Os contratos ficam com Mestra Corva.');
        const contrato = ofertas(v).find(({ id }) => id === pedido.contrato);
        if (!contrato) {
          mostrarSituacao(v);
          return nao('Esse contrato já não está na mesa.');
        }
        const { jornada } = v.estado;
        v.estado = { ...v.estado, jornada: { ...jornada, contratos: [...jornada.contratos, contrato] } };
        break;
      }
      case 'desistir': {
        const { jornada } = v.estado;
        const { [pedido.contrato]: _, ...andamento } = jornada.andamento;
        v.estado = { ...v.estado, jornada: { ...jornada, andamento, contratos: jornada.contratos.filter(({ id }) => id !== pedido.contrato) } };
      }
    }
    contas.guardar(v.conta, '', v.estado);
    prepararAlvos(v);
    mostrarSituacao(v);
    return { ok: true };
  }

  /** As três roupas da arca já são os três conjuntos: a escolha só diz qual vestir ao acordar. */
  function escolherRoupa(v: Viajante, mundo: Mundo, eu: Jogador, opcao: string): void {
    eu.conjunto = opcao === 'arco' ? 2 : opcao === 'cajado' ? 3 : 1;
    vestir(mundo, v.id, conjuntosDaConta(contas.ver(v.conta)));
  }

  function usar(v: Viajante, lugar: Lugar, mundo: Mundo, alvo: string): RespostaDaInteracao {
    const ponto = lugar.mapa!.pontos.find(({ id, tipo }) => id === alvo && tipo === 'uso');
    if (!perto(v, ponto, ALCANCE.uso)) return nao('Chegue mais perto.');
    if (lugar.volta) {
      if (alvo === 'fim') {
        if (!fendaVencida(mundo)) return nao('Ainda não acabou.');
        sairDaFenda(v, lugar);
        return { ok: true };
      }
      const qual = mundo.salas.findIndex(({ tipo }) => tipo === 'escolha');
      const escolha = alvo === 'bau' ? 'bau' : 'fonte';
      if (mundo.salas[qual]?.escolha) return nao('Você já escolheu.');
      // A fonte cura na hora: o acontecimento tem de cair dentro de um passo para aparecer
      lugar.noPasso.push((m) => void escolherNaSala(m, qual, escolha));
      return { ok: true };
    }
    if (!podeUsar(v.estado.jornada, alvo)) return nao('Melhor deixar como está.');
    const meus = emAndamento(v.estado.jornada).filter(({ passo }) => passo.tipo === 'usar');
    for (const { missao, passo, andamento } of meus) {
      if (passo.tipo !== 'usar' || !(passo.alvos ?? [passo.alvo]).includes(alvo)) continue;
      if (passo.prazo && andamento.feito === 0) v.prazos.set(missao.id, mundo.passo + passo.prazo * PASSOS_POR_SEGUNDO);
      const { emboscada } = passo;
      if (emboscada?.alvo === alvo) {
        lugar.noPasso.push((m) => {
          v.emboscados.set(missao.id, { lugar, ids: emboscar(m, v, emboscada.inimigos as Partial<Record<TipoDeInimigo, number>>) });
        });
      }
    }
    contar(v, { tipo: 'usou', alvo });
    return { ok: true };
  }

  /** Saem do mato em volta, longe o bastante para dar tempo de ver. Responde quem saiu. */
  function emboscar(mundo: Mundo, { id }: Viajante, inimigos: Partial<Record<TipoDeInimigo, number>>): number[] {
    const eu = mundo.jogadores.find((j) => j.id === id);
    if (!eu) return [];
    const ids: number[] = [];
    const tipos = Object.entries(inimigos).flatMap(([tipo, quantos]) => new Array<TipoDeInimigo>(quantos).fill(tipo as TipoDeInimigo));
    tipos.forEach((tipo, i) => {
      for (let tentativa = 0; tentativa < 30; tentativa++) {
        const angulo = (i / tipos.length) * Math.PI * 2 + tentativa * 0.7;
        const longe = 8 - tentativa * 0.12;
        const [x, z] = [eu.x + Math.cos(angulo) * longe, eu.z + Math.sin(angulo) * longe];
        if (!cabe(mundo, x, z, 0.6)) continue;
        ids.push(surgir(mundo, tipo, x, z, { alvo: id }).id);
        mundo.eventos.push({ tipo: 'levantou', x, z });
        return;
      }
    });
    return ids;
  }

  return {
    /** Põe alguém na sala. Sem personagem, ele espera a criação; na arena de testes não precisa. Responde o número dele. */
    entrar(conta: number, tela: Tela, { arena = false } = {}): number {
      const salvo = contas.personagem(conta);
      const v: Viajante = {
        id: novoId((n) => viajantes.has(n)), conta, tela, lugar: undefined, estado: salvo?.estado ?? estadoNovo(), indo: false, colhendo: undefined,
        prazos: new Map(), emboscados: new Map(), porGuardar: [], andou: 0, jogou: 0, conversas: 0, arvore: undefined, poderes: '',
      };
      const numero = v.id;
      viajantes.set(numero, v);
      mostrarSituacao(v);
      if (arena) levar(v, lugares.get('arena') ?? abrirLugar('arena', 'arena'), 0, 0);
      else if (salvo) comecar(v);
      else tela.conta(contas.ver(conta));
      return numero;
    },

    sair(id: number): void {
      const v = viajantes.get(id);
      if (!v) return;
      garantir(v.porGuardar, () => anotarLugar(v));
      esvaziar(v.porGuardar);
      const { lugar } = v;
      lugar?.aventuras.sair(id);
      lugar?.partida.sair(id);
      viajantes.delete(id);
      if (!lugar) return;
      if (lugar.id === 'fenda' && em(lugar).length === 0) lugares.delete(lugar.chave);
      else mostrarGente(lugar);
    },

    receber(id: number, comandos: readonly ComandoNumerado[], agora: number): void {
      tentarGuardar(agora);
      const lugar = viajantes.get(id)?.lugar;
      if (!lugar) return;
      lugar.partida.receber(id, comandos);
      lugar.partida.tentar(agora);
      fazerMudancas();
    },

    tentar(agora: number): void {
      tentarGuardar(agora);
      for (const lugar of [...lugares.values()]) lugar.partida.tentar(agora);
      fazerMudancas();
    },

    descansar(): void {
      for (const { aventuras } of lugares.values()) aventuras.descansar();
    },

    recomecar(id: number, modo: Modo): void {
      viajantes.get(id)?.lugar?.partida.recomecar(id, modo);
    },

    pedir(id: number, chave: string, pedido: Pedido): Resposta {
      const v = viajantes.get(id);
      if (!v?.lugar) return { ok: false, porque: 'Você não está na partida.' };
      const { mapa, aventuras } = v.lugar;
      if (mapa) {
        const com = (quem: string) => perto(v, mapa.moradores.find((m) => m.id === quem), ALCANCE_DA_OFICINA);
        if (DA_GORETE.includes(pedido.tipo) && !com('gorete')) return { ok: false, porque: 'Isso é com a Gorete, na oficina de Halmere.' };
        if (pedido.tipo === 'comprar' && !com('gorete') && !com('zita')) return { ok: false, porque: 'Não há ninguém vendendo aqui.' };
      }
      const resposta = aventuras.pedir(id, chave, pedido);
      if (!resposta.ok) return resposta;
      if (pedido.tipo === 'restaurar') contar(v, { tipo: 'restaurou' });
      if (pedido.tipo === 'vestir' && contas.ver(v.conta).itens.find((item) => item.id === pedido.item)?.raridade !== 'comum') contar(v, { tipo: 'vestiu' });
      if (mapa) garantir(v.porGuardar, () => adiantar(v));
      return resposta;
    },

    /** Pontos e entalhes. Mexer neles pede um lugar seguro e ninguém por perto. */
    pedirNaArvore(id: number, chave: string, pedido: PedidoDaArvore): Resposta {
      const v = viajantes.get(id);
      const eu = v && corpo(v);
      if (!v?.lugar || !eu) return { ok: false, porque: 'Você não está na partida.' };
      const { mapa, aventuras } = v.lugar;
      const naOficina = pedido.tipo === 'restaurarEntalhe' || pedido.tipo === 'moerEntalhe';
      if (mapa && naOficina && !perto(v, mapa.moradores.find((m) => m.id === 'gorete'), ALCANCE_DA_OFICINA)) {
        return { ok: false, porque: 'Isso é com a Gorete, na oficina de Halmere.' };
      }
      const noFarol = mapa?.pontos.some((p) => p.tipo === 'farol' && perto(v, p, ALCANCE.farol));
      if (mapa && !mapa.seguro && !noFarol) return { ok: false, porque: 'Só dá para mexer na teia na cidade ou junto de um Farol.' };
      if (eu.vida <= 0) return { ok: false, porque: 'Você caiu.' };
      if (eu.emCombate > 0) return { ok: false, porque: 'Espere a luta acabar.' };
      return aventuras.pedirNaArvore(id, chave, pedido);
    },

    /** Trocar o que está nos botões dá em qualquer lugar, fora da luta: quem acaba de achar um poder quer usá-lo já. */
    pedirNosPoderes(id: number, chave: string, pedido: PedidoDosPoderes): Resposta {
      const v = viajantes.get(id);
      const eu = v && corpo(v);
      if (!v?.lugar || !eu) return { ok: false, porque: 'Você não está na partida.' };
      if (eu.vida <= 0) return { ok: false, porque: 'Você caiu.' };
      if (eu.emCombate > 0) return { ok: false, porque: 'Espere a luta acabar.' };
      return v.lugar.aventuras.pedirNosPoderes(id, chave, pedido);
    },

    interagir(id: number, pedido: Interacao): RespostaDaInteracao {
      const v = viajantes.get(id);
      if (!v) return nao('Você não está na partida.');
      if (v.indo) return nao('Espere um instante.');
      return interagir(v, pedido);
    },

    /** Para provas: o mundo em que alguém está, e como ele está na história. */
    ver(id: number): { mundo: Mundo; mapa: MapaPronto | undefined; estado: Estado } | undefined {
      const v = viajantes.get(id);
      return v?.lugar && { mundo: v.lugar.partida.mundo, mapa: v.lugar.mapa, estado: v.estado };
    },
    lugares: () => [...lugares.keys()],
  };
}
export type MundoAberto = ReturnType<typeof criarMundoAberto>;

function doSaque({ prata, materiais, reliquia }: { prata: number; materiais: Record<string, number>; reliquia: ItemNovo | undefined }): Premio {
  return { prata, pilhas: materiais, itens: reliquia ? [reliquia] : [] };
}

function escreverPremio({ prata = 0, pilhas = {}, itens = [], titulo }: Premio): string[] {
  return [
    ...(prata > 0 ? [`+${prata} de prata`] : []),
    ...Object.entries(pilhas).map(([id, quantos]) => `+${quantos} ${MATERIAIS[id]?.nome ?? (ehConsumivel(id) ? CONSUMIVEIS[id].nome : id)}`),
    ...itens.map((item) => `${nomeDoItem(item)}${item.quebrada ? ' (quebrada)' : ''}`),
    ...(titulo ? [`Título: ${titulo}`] : []),
  ];
}
