import { Group } from 'three';
import { emAndamento, FRASES_DOS_SUSSURROS, type Jornada, type Luz, type Servico } from '@segundo-sopro/historia';
import type { MapaPronto } from '@segundo-sopro/mapas';
import type { Interacao, Novidade, Pessoa, RespostaDaInteracao, SalaNaFoto, Situacao } from '@segundo-sopro/rede';
import type { Evento } from '@segundo-sopro/sim';
import type { Arte } from '../arte/carregar.ts';
import type { Atendimento } from '../bolsa/janela.ts';
import { escrever, marcar, recortar } from '../interface/pecas.ts';
import { coresDosTerrenos, type Marco } from '../interface/mapa.ts';
import { ehMapa } from '../mapas.ts';
import type { Vista } from '../rede/vista.ts';
import type { Tela } from '../tela.ts';
import { lugaresDoPasso, oQueHaPerto, rumo, type AlvoPerto } from './alvos.ts';
import { desenharContratos, desenharDiario, desenharFendas, desenharLista } from './diario.ts';
import { criarDialogo } from './dialogo.ts';
import { criarLegenda } from './legenda.ts';
import { criarMapaGrande } from './mapaGrande.ts';
import { criarMoradores } from './moradores.ts';
import { criarNomes } from './nomes.ts';
import { criarQuadro } from './quadro.ts';

const OURO = '#ffd75e';
const CORES = { portal: '#b68cff', farol: '#f2ead8', morador: '#d8c79a', fenda: '#7f5bd6', luz: '#ffffff' };
/** Segundos entre uma frase de Sussurro e a próxima. */
const ENTRE_FRASES = [5, 11] as const;
const OUVE_O_SUSSURRO = 8;
const DURACAO_DA_COLETA = 1000;
const ALTURA_DO_JOGADOR = 2.3;
/** O servidor aceita até 9 metros. */
const ALCANCE_DO_ATENDIMENTO = 8.5;

export interface Mundo {
  grupo: Group;
  /** Uma conversa ou janela que pede atenção: o jogo de quem está sozinho espera. */
  readonly ocupado: boolean;
  readonly conversando: boolean;
  readonly situacao: Situacao | undefined;
  readonly coletasVazias: ReadonlySet<number>;
  entrarEm(mapa: MapaPronto | undefined): void;
  receberSituacao(situacao: Situacao): void;
  receberColetas(vazias: readonly number[]): void;
  receberGente(gente: readonly Pessoa[]): void;
  saber(novidade: Novidade): void;
  ouvir(evento: Evento): void;
  atualizar(vista: Vista, segundos: number): void;
  /** O que o mapa redondo mostra além dos inimigos. */
  marcos(vista: Vista): Marco[];
  /** Quem está perto para atender na janela da oficina e da loja. */
  atendimento(): Atendimento;
  fecharTudo(): void;
}

export interface AjudaDoMundo {
  interagir(interacao: Interacao): Promise<RespostaDaInteracao>;
  avisar(texto: string): void;
  abrirServico(servico: Exclude<Servico, 'farol' | 'contratos'>): void;
  /** O retrato de quem joga, para quando a fala é sua. */
  rosto(): string | undefined;
  /** Outra janela está aberta: a tecla G é dela. */
  outraJanela(): boolean;
  fecharOutraJanela(): void;
  /** As luzes que guardam um poder que falta aprender, em todos os mapas. */
  luzes(): readonly Luz[];
}

/** Tudo o que se faz fora da luta: conversas, diário, coleta, mapa e os nomes das pessoas. */
export function criarMundo(arte: Arte, tela: Tela, { interagir, avisar, abrirServico, outraJanela, fecharOutraJanela, rosto, luzes }: AjudaDoMundo): Mundo {
  const achar = (id: string) => document.querySelector<HTMLElement>(`#${id}`)!;
  const nomes = criarNomes(achar('nomes'), tela);
  const moradores = criarMoradores(arte);
  const dialogo = criarDialogo(achar('dialogo'), recortar(arte.retratosDeMoradores), rosto);
  const legenda = criarLegenda(achar('vozes'), achar('faixa'));
  const quadro = criarQuadro(achar('quadro'));
  const mapaGrande = criarMapaGrande(achar('mapa-grande'), coresDosTerrenos(arte.terrenos));
  const [agir, missoes] = [achar('agir'), achar('missoes')];

  let mapa: MapaPronto | undefined;
  let situacao: Situacao | undefined;
  let coletasVazias: ReadonlySet<number> = new Set();
  let gente: readonly Pessoa[] = [];
  let vista: Vista | undefined;
  let alvo: AlvoPerto | undefined;
  let esperando = false;
  let colhendoAte = 0;
  let proximaFrase = 4;
  /** O que o quadro mostra, para se refazer quando o diário mudar. */
  let mostrando: 'diario' | 'contratos' | 'fendas' | undefined;

  async function pedir(interacao: Interacao): Promise<RespostaDaInteracao | undefined> {
    if (esperando) return undefined;
    esperando = true;
    try {
      const resposta = await interagir(interacao);
      if (!resposta.ok) avisar(resposta.porque);
      return resposta;
    } finally {
      esperando = false;
    }
  }

  /** Nos textos, {nome} é como quem joga se chama. */
  const comNome = (falas: readonly string[]) => falas.map((fala) => fala.replaceAll('{nome}', situacao?.personagem?.nome ?? ''));

  async function conversar(com: string): Promise<void> {
    const resposta = await pedir({ tipo: 'falar', com });
    if (!resposta?.ok || !resposta.conversa) return;
    const { conversa } = resposta;
    const fim = await dialogo.conversar({ ...conversa, falas: comNome(conversa.falas) });
    // Interrompida no meio: quem não leu até o fim ouve de novo
    if (!fim) return;
    const { opcao } = fim;
    if (conversa.missao) {
      const ouviu = await pedir({ tipo: 'ouvi', com, ...(opcao !== undefined && { opcao }) });
      if (ouviu?.ok && ouviu.falas?.length) await dialogo.conversar({ com, falas: comNome(ouviu.falas), opcoes: [] });
      // Com assunto de história, o serviço fica para a próxima conversa, a não ser que a história peça a oficina
      const pedeOficina = situacao && emAndamento(situacao.jornada).some(({ missao, passo }) => missao.id === conversa.missao && passo.tipo === 'restaurar');
      if (pedeOficina && conversa.servico === 'oficina') abrirServico('oficina');
      return;
    }
    if (conversa.servico === 'contratos') abrirQuadro('contratos');
    else if (conversa.servico === 'oficina' || conversa.servico === 'loja') abrirServico(conversa.servico);
  }

  function fazer({ fazer: oque }: AlvoPerto): void {
    if (oque.tipo === 'escolherFenda') return abrirQuadro('fendas');
    if (oque.tipo === 'falar') return void conversar(oque.com);
    void pedir(oque).then((resposta) => {
      if (resposta?.ok && oque.tipo === 'colher') colhendoAte = performance.now() + DURACAO_DA_COLETA;
      if (resposta?.ok && oque.tipo === 'descansar') avisar('Vida, Sopro e poções cheios.');
    });
  }

  function abrirQuadro(qual: NonNullable<typeof mostrando>): void {
    if (!situacao) return;
    fecharOutraJanela();
    mapaGrande.fechar();
    mostrando = qual;
    if (qual === 'diario') return quadro.abrir('Diário', ...desenharDiario(situacao, (contrato) => void pedir({ tipo: 'desistir', contrato })));
    if (qual === 'contratos') return quadro.abrir('A mesa de Mestra Corva', ...desenharContratos(situacao, (contrato) => void pedir({ tipo: 'aceitar', contrato })));
    quadro.abrir('Fenda de Caça', ...desenharFendas(situacao, (nivel) => {
      quadro.fechar();
      void pedir({ tipo: 'entrarNaFenda', nivel });
    }));
  }

  function destinos(jornada: Jornada) {
    return emAndamento(jornada).map(({ passo, andamento }) => lugaresDoPasso(passo, andamento.alvos));
  }

  function abrirMapa(): void {
    if (!mapa || !vista || !situacao) return;
    fecharOutraJanela();
    quadro.fechar();
    const { x, z } = vista.jogador;
    mapaGrande.abrir({ aqui: mapa.id, mapa, x, z, farois: situacao.farois, destinos: destinos(situacao.jornada).flat(), luzes: luzes() });
  }

  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !mapa || document.querySelector('dialog[open]')) return;
    if (e.target instanceof HTMLInputElement) return;
    if (e.code === 'KeyG') {
      if (dialogo.aberto) dialogo.avancar();
      else if (alvo && !quadro.aberto && !mapaGrande.aberto && !outraJanela()) fazer(alvo);
    } else if (dialogo.aberto) return;
    else if (e.code === 'KeyM') {
      if (mapaGrande.aberto) mapaGrande.fechar();
      else abrirMapa();
    } else if (e.code === 'KeyJ') {
      if (quadro.aberto && mostrando === 'diario') quadro.fechar();
      else abrirQuadro('diario');
    } else if (e.code === 'KeyB' || e.code === 'KeyO') {
      quadro.fechar();
      mapaGrande.fechar();
    }
  });
  for (const [nome, abrir] of [['diario', () => abrirQuadro('diario')], ['mapa', abrirMapa]] as const) {
    document.querySelector(`[data-mundo="${nome}"]`)?.addEventListener('click', (e) => {
      (e.currentTarget as HTMLElement).blur();
      abrir();
    });
  }

  function fecharTudo(): void {
    dialogo.fechar();
    quadro.fechar();
    mapaGrande.fechar();
  }

  /** O nome e o que se diz do lugar embaixo do mapa redondo. */
  function dizerLugar({ jogador, salas }: Vista): void {
    if (!mapa) return;
    escrever(document.querySelector('#mapa .nome')!, mapa.nome);
    const acampamento = mapa.acampamentos.find(({ x, z, raio }) => Math.hypot(x - jogador.x, z - jogador.z) < raio + 4);
    escrever(achar('onda'), mapa.salas ? dizerSala(mapa.salas, salas) : (acampamento?.nome ?? (mapa.seguro ? 'Cidade' : `Nível ${mapa.nivel}`)));
  }

  return {
    grupo: moradores.grupo,
    get ocupado() {
      return dialogo.aberto || quadro.aberto || mapaGrande.aberto;
    },
    get conversando() {
      return dialogo.aberto;
    },
    get situacao() {
      return situacao;
    },
    get coletasVazias() {
      return coletasVazias;
    },
    entrarEm(novo) {
      mapa = novo;
      alvo = undefined;
      colhendoAte = 0;
      nomes.limpar();
      dialogo.fechar();
      quadro.fechar();
      mapaGrande.fechar();
      legenda.limparFaixas();
      if (novo) legenda.anunciar(novo.nome, novo.id === 'fenda' ? `Nível ${'I'.repeat(novo.nivel)}` : novo.seguro ? 'Cidade' : `Nível ${novo.nivel}`);
    },
    receberSituacao(nova) {
      situacao = nova;
      desenharLista(missoes, nova);
      if (quadro.aberto && mostrando) abrirQuadro(mostrando);
    },
    receberColetas: (vazias) => void (coletasVazias = new Set(vazias)),
    receberGente: (nova) => void (gente = nova),
    saber(novidade) {
      legenda.mostrar({ ...novidade, ...(novidade.falas && { falas: comNome(novidade.falas) }) });
      // O que se colheu cabe no canto: uma faixa a cada pedra cansaria
      if (!novidade.missao && novidade.premio) for (const ganho of novidade.premio) avisar(ganho);
    },
    ouvir(evento) {
      if (evento.tipo === 'ferido') colhendoAte = 0;
      if (evento.tipo === 'limpo') legenda.anunciar(mapa?.acampamentos[evento.acampamento]?.nome ?? '', 'Limpo por enquanto');
      if (evento.tipo === 'sala' && mapa?.salas) {
        const { nome, tipo } = mapa.salas[evento.qual]!;
        if (evento.estado === 'lutando') legenda.anunciar(nome, tipo === 'chefe' ? 'O Carrasco de Halmere' : undefined);
        else if (tipo === 'chefe') legenda.anunciar('Fenda vencida', 'A saída abriu no fundo do pátio (tecla G)');
      }
    },
    atualizar(nova, segundos) {
      vista = nova;
      const { jogador, inimigos, outros, salas } = nova;
      if (jogador.vida <= 0 && (dialogo.aberto || quadro.aberto || mapaGrande.aberto)) fecharTudo();
      dizerLugar(nova);
      nomes.comecar();
      moradores.atualizar(mapa, situacao?.jornada, jogador, segundos, nomes);
      for (const { id, x, z, vida } of outros) {
        const pessoa = gente.find((p) => p.id === id);
        if (pessoa?.nome && vida > 0) nomes.por(`pessoa-${id}`, x, z, ALTURA_DO_JOGADOR, pessoa.nome, { titulo: pessoa.titulo });
      }
      if ((proximaFrase -= segundos) <= 0) {
        proximaFrase = ENTRE_FRASES[0] + Math.random() * (ENTRE_FRASES[1] - ENTRE_FRASES[0]);
        const perto = inimigos.filter(({ tipo, x, z }) => tipo === 'sussurro' && Math.hypot(x - jogador.x, z - jogador.z) < OUVE_O_SUSSURRO);
        const quem = perto[Math.floor(Math.random() * perto.length)];
        if (quem) nomes.dizer(FRASES_DOS_SUSSURROS[Math.floor(Math.random() * FRASES_DOS_SUSSURROS.length)]!, quem.x, quem.z, 1.9);
      }
      nomes.terminar(segundos);

      alvo = mapa && situacao ? oQueHaPerto({ mapa, jogador, jornada: situacao.jornada, coletasVazias, salas, luzes: luzes().filter((l) => l.mapa === mapa!.id) }) : undefined;
      const colhendo = performance.now() < colhendoAte;
      if (colhendo && Math.hypot(jogador.velX, jogador.velZ) > 1) colhendoAte = 0;
      marcar(agir, 'hidden', !alvo || dialogo.aberto || quadro.aberto || mapaGrande.aberto || outraJanela());
      marcar(agir, 'data-colhendo', colhendo);
      if (alvo) escrever(agir.querySelector('span')!, colhendo ? 'Colhendo…' : alvo.texto);
    },
    marcos({ jogador }) {
      if (!mapa) return [];
      const lista: Marco[] = [
        ...mapa.portais.filter(({ fechado }) => !fechado).map(({ x, z }) => ({ x, z, cor: CORES.portal, tamanho: 3 })),
        ...mapa.pontos.filter(({ tipo }) => tipo === 'farol' || tipo === 'fenda').map(({ x, z, tipo }) => ({ x, z, cor: CORES[tipo as 'farol' | 'fenda'], tamanho: 4 })),
        ...mapa.moradores.map(({ x, z }) => ({ x, z, cor: CORES.morador, tamanho: 2 })),
      ];
      // Só aparece perto: de longe, quem conta é o mapa grande
      for (const luz of luzes()) if (luz.mapa === mapa.id) lista.push({ x: luz.x, z: luz.z, cor: CORES.luz, tamanho: 3 });
      if (situacao && ehMapa(mapa.id)) {
        // A primeira do diário encosta na beirada do mapa, e aponta o caminho mesmo de longe
        destinos(situacao.jornada).forEach((lugares, i) => {
          const para = rumo(lugares, mapa!.id, jogador);
          if (para) lista.push({ x: para.x, z: para.z, cor: OURO, tamanho: i === 0 ? 4 : 3, ...(i === 0 && { sempre: true }) });
        });
      }
      return lista;
    },
    atendimento() {
      const perto = (quem: string) => {
        const dele = mapa?.moradores.find(({ id }) => id === quem);
        return dele !== undefined && vista !== undefined && Math.hypot(dele.x - vista.jogador.x, dele.z - vista.jogador.z) < ALCANCE_DO_ATENDIMENTO;
      };
      const gorete = perto('gorete');
      return { oficina: gorete, loja: gorete || perto('zita') };
    },
    fecharTudo,
  };
}

function dizerSala(fichas: NonNullable<MapaPronto['salas']>, salas: readonly SalaNaFoto[]): string {
  const qual = salas.findIndex(({ estado }) => estado !== 'limpa');
  if (qual < 0) return 'Vencida';
  return `Sala ${qual + 1} de ${fichas.length}`;
}
