import { armaDe, tiroDe, type TipoDeArma } from './armas.ts';
import { outraMao } from './atributos.ts';
import { alcanceAPe } from './alcance.ts';
import { resolverParedes } from './colisao.ts';
import type { Comandos } from './comandos.ts';
import {
  CURA_DA_POCAO,
  DT,
  LIMITE_DE_ALVOS,
  RECARGA_DA_POCAO,
  SOPRO_POR_SEGUNDO,
} from './constantes.ts';
import { consumir, consumivelDaVez, curar, parteDaPocao } from './consumiveis.ts';
import { LIMITES, NUMEROS } from './build.ts';
import { extra } from './condicoes.ts';
import { ferirInimigo, ferirNoArco, ganharSopro, type Golpe } from './dano.ts';
import { type Botao, type IdDeHabilidade } from './equipamento.ts';
import { prender, queimar } from './estados.ts';
import { areaDa, COM_DESCANSO, forcaDe, novoUso, recargaDe, type Forca, type Uso } from './ficha.ts';
import { aposUsar, disparar, passarGatilhos } from './gatilhos.ts';
import { FICHAS, type Inimigo } from './inimigos.ts';
import { custoDe, pagar, podePagar, pontoDaMira, soproMaximo, trocarRoupa, vidaMaxima, type Eco, type Jogador } from './jogador.ts';
import { mudarDeEstado } from './locomocao.ts';
import type { Mundo } from './mundo.ts';
import { BOTOES_DE_PODER, combina, ehPoder, noBotao, type Escolha } from './poderes/cinto.ts';
import { gruposDe } from './poderes/grupos.ts';
import { apertarPoder, comecarPasso, terminarPasso } from './poderes/index.ts';
import { atirar, estourarNaHora } from './projeteis.ts';
import { acenderChamas, cairTemporal } from './zonas.ts';

/** Um aperto dado um pouco antes da hora ainda vale: o jogo não engole comandos. */
const MEMORIA_DO_APERTO = 0.15;
const RECARGA_DA_TROCA = 0.4;
const ESPERA_ENTRE_AVISOS = 0.6;
const REPETIR = { depois: 0.5, dano: 0.35 };
const DEMORAR = 0.6;
const PROTEGER = { escudo: 10, duracao: 2, espera: 4 };
/** Sem bater por este tempo, a conta dos golpes seguidos recomeça. */
const FIM_DA_SEQUENCIA = 1;
/** Segundos entre uma queimada e outra do Corpo em brasa. */
const RITMO_DO_CORPO = 0.5;
/** Quanto a árvore pode devolver por segundo. */
const FOLGA = { sopro: LIMITES.soproPorSegundo, cura: NUMEROS.ultimaSeiva.porSegundo };
/** Parte do puxão inteiro que cada golpe do Redemoinho dá. */
const REDEMOINHO = 0.35;
/** Um passo de arqueiro que quase não freia. */
const PASSO_DO_TIRO_ANDANDO = 0.95;

const DANCA = { golpes: 7, intervalo: 0.2, dano: 16, danoFinal: 40, alcance: 2.6 };
const CORTE = { dano: 30, alcance: 2.7, abertura: (170 * Math.PI) / 180, empurrao: 11 };
const AVANCO_DO_CORTE = { velocidade: 15, duracao: 0.16 };
const CARGA = { velocidade: 20, duracao: 0.3, dano: 12, folga: 0.4 };
const ROLAMENTO = { velocidade: 14, duracao: 0.3 };
const RAIO_DA_PROVOCACAO = 11;
export const DURACAO_DA_PROVOCACAO = 4;
const DURACAO_DO_PEITO = { muralha: 5, instinto: 6, barreira: 7 };
const DURACAO_DA_MARCA = 8;
/** O mouse não precisa estar em cima da presa: basta perto. */
const FOLGA_DA_MARCA = 3;
const ALCANCE_DA_MARCA = 16;
const BARREIRA = { resistencia: 45 };
const SOPRO_RECUPERADO = 45;
const ALCANCE_DO_TELEPORTE = 5.5;
/** Sem poder parar na mira, tenta um pouco antes. */
const RECUO_DO_TELEPORTE = 0.5;
const ALCANCE_DO_TEMPORAL = 12;

/** Um ataque ou habilidade que ocupa as mãos por um tempo. */
export interface Acao {
  id: 'basico' | IdDeHabilidade;
  arma: TipoDeArma;
  tempo: number;
  duracao: number;
  /** Parte da velocidade que sobra durante a ação. */
  passo: number;
  /** Momentos em que algo acontece, e quantos já passaram. */
  etapas: readonly number[];
  etapa: number;
  /** Direção no começo da ação. */
  dirX: number;
  dirZ: number;
  /** O que é deste uso, do primeiro golpe ao último. Só o servidor precisa saber. */
  uso: Uso;
  /** As mãos fazem o gesto, mas quem age é um poder. */
  pose?: boolean;
}

/** Só estas ocupam as mãos. As outras saem na hora, até no meio de um ataque. */
const COM_ACAO: Partial<Record<IdDeHabilidade, Pick<Acao, 'duracao' | 'passo' | 'etapas'>>> = {
  corteQueAvanca: { duracao: 0.4, passo: 0.3, etapas: [0.13] },
  danca: {
    duracao: 0.1 + DANCA.golpes * DANCA.intervalo,
    passo: 0.75,
    etapas: Array.from({ length: DANCA.golpes }, (_, i) => 0.08 + i * DANCA.intervalo),
  },
  flechaDividida: { duracao: 0.4, passo: 0.4, etapas: [0.16] },
  temporal: { duracao: 0.5, passo: 0.3, etapas: [0.25] },
  esfera: { duracao: 0.4, passo: 0.4, etapas: [0.16] },
  chamas: { duracao: 0.55, passo: 0.2, etapas: [0.3] },
};

export function avancarAcoes(mundo: Mundo, jogador: Jogador, comandos: Comandos): void {
  passarTempo(mundo, jogador, comandos);
  comecarPasso(mundo, jogador, comandos);
  beber(mundo, jogador, comandos.beber);
  if (jogador.impulso?.id === 'carga') atropelar(mundo, jogador);
  const { acao } = jogador;
  if (acao) {
    const antes = acao.etapa;
    avancarAcao(mundo, jogador, acao);
    // A espadada ou o tiro saiu das mãos agora: a sombra vai fazer igual
    if (acao.id === 'basico' && acao.etapa > antes) jogador.poderes.feitos.push({ basico: true, nivel: 0 });
  }
  avancarEcos(mundo, jogador);
  // Entre o fim de um golpe e o começo do próximo, para trocar mesmo com o ataque segurado
  trocarDeArma(mundo, jogador, comandos.trocar);

  const { pedidos } = jogador;
  pedidos.basico = comandos.atacar ? MEMORIA_DO_APERTO : Math.max(0, pedidos.basico - DT);
  // As botas vêm primeiro: escapar tem prioridade sobre atacar
  for (const botao of ['botas', 'peito', 'elmo', 'principal', 'suprema', 'quarto'] as const) {
    const poder = noBotao(jogador, botao);
    if (botao !== 'botas' && poder && ehPoder(poder)) {
      apertarPoder(mundo, jogador, botao, poder, comandos);
      continue;
    }
    pedidos[botao] = comandos[botao] ? MEMORIA_DO_APERTO : Math.max(0, pedidos[botao] - DT);
    if (pedidos[botao] > 0 && usar(mundo, jogador, comandos, botao)) pedidos[botao] = 0;
  }
  reagirSozinha(mundo, jogador, comandos);
  // Como lobo, o ataque é o bote
  if (pedidos.basico > 0 && !jogador.acao && !jogador.impulso && jogador.poderes.lobo <= 0) {
    pedidos.basico = 0;
    atacar(jogador);
  }
  terminarPasso(mundo, jogador, comandos);
}

/** Estas fazem outra coisa quando são apertadas de novo. */
const QUE_VOLTAM: ReadonlySet<Escolha> = new Set<Escolha>(['corteQueAvanca', 'esfera']);

function passarTempo(mundo: Mundo, jogador: Jogador, comandos: Comandos): void {
  for (const campo of [
    'invulneravel',
    'muralha',
    'instinto',
    'preso',
    'tempoDaBarreira',
    'recargaDaPocao',
    'recargaDaTroca',
    'esperaDoAviso',
    'oleo',
    'ensopado',
    'pao',
    'emCombate',
    'ligeiro',
    'volta',
    'reaperto',
    'esperaDoProteger',
    'esperaDoCorpo',
    'aposBotas',
    'aposSuprema',
    'esperaDoAindaNao',
  ] as const) {
    jogador[campo] = Math.max(0, jogador[campo] - DT);
  }
  if (jogador.tempoDaBarreira === 0) jogador.barreira = 0;
  jogador.vida = Math.min(vidaMaxima(jogador), jogador.vida);
  passarGatilhos(jogador);
  const { tem } = jogador.ficha;
  jogador.sopro = Math.min(soproMaximo(jogador), jogador.sopro + soproPorSegundo(jogador) * DT);
  if (tem.has('semRosto')) jogador.semRosto += DT;

  jogador.semDano += DT;
  jogador.semAtirar += DT;
  jogador.folgaDeSopro = Math.min(FOLGA.sopro, jogador.folgaDeSopro + FOLGA.sopro * DT);
  jogador.folgaDeCura = Math.min(FOLGA.cura, jogador.folgaDeCura + FOLGA.cura * DT);
  // Com o botão segurado a habilidade se repete; apertar de novo é outra coisa
  const presa = BOTOES_DE_PODER.some((botao) => comandos[botao] && QUE_VOLTAM.has(noBotao(jogador, botao)!));
  if (presa && !jogador.principalPresa) jogador.reaperto = MEMORIA_DO_APERTO;
  jogador.principalPresa = presa ? 1 : 0;
  if (tem.has('seiva') && jogador.semDano >= NUMEROS.seiva.espera) {
    const maxima = vidaMaxima(jogador);
    jogador.vida = Math.min(maxima, jogador.vida + maxima * NUMEROS.seiva.porSegundo * jogador.atributos.curaRecebida * DT);
  }
  if (tem.has('corpoEmBrasa') && jogador.esperaDoCorpo === 0) queimarEmVolta(mundo, jogador);

  for (const id in jogador.usos) {
    const uso = jogador.usos[id as IdDeHabilidade];
    uso.descanso = Math.max(0, uso.descanso - DT);
    const { cargas } = jogador.ficha.habilidades[id as IdDeHabilidade];
    if (uso.cargas >= cargas) continue;
    uso.recarga -= DT;
    if (uso.recarga > 0) continue;
    uso.cargas++;
    uso.recarga = uso.cargas < cargas ? recargaDe(jogador, id as IdDeHabilidade) : 0;
  }
}

/** O que volta sozinho. Dois Juramentos mexem na parte comum; o que vem de pontos continua inteiro com um deles. */
function soproPorSegundo(jogador: Jogador): number {
  const { somas, tem } = jogador.ficha;
  const comum = tem.has('marSemFundo') ? 0 : SOPRO_POR_SEGUNDO;
  return (comum + somas.soproPorSegundo + extra(jogador, 'soproPorSegundo')) * (tem.has('aguaSalgada') ? NUMEROS.aguaSalgada.volta : 1);
}

function queimarEmVolta(mundo: Mundo, jogador: Jogador): void {
  jogador.esperaDoCorpo = RITMO_DO_CORPO;
  const forca = forcaDe(jogador, 'reacao');
  for (const inimigo of maisPerto(mundo, jogador, NUMEROS.corpoEmBrasa.raio)) queimar(mundo, jogador.id, inimigo, forca, { comum: true });
}

/** Os mais próximos de alguém, até o limite de alvos. */
function maisPerto({ inimigos }: Mundo, { x, z }: Jogador, raio: number): Inimigo[] {
  const dentro = inimigos.filter((i) => Math.hypot(i.x - x, i.z - z) <= raio && i.estado !== 'rendido');
  if (dentro.length <= LIMITE_DE_ALVOS) return dentro;
  const longe = (i: Inimigo) => Math.hypot(i.x - x, i.z - z);
  return dentro.sort((a, b) => longe(a) - longe(b) || a.id - b.id).slice(0, LIMITE_DE_ALVOS);
}

function trocarDeArma({ eventos, roupas, builds, cintos }: Mundo, jogador: Jogador, pediu: boolean): void {
  if (pediu) jogador.vaiTrocar = true;
  if (!jogador.vaiTrocar || jogador.acao || jogador.impulso || jogador.recargaDaTroca > 0) return;
  jogador.vaiTrocar = false;
  const mao = outraMao(jogador.mao);
  const roupa = roupas[jogador.id]?.[mao - 1];
  // Sem nada na reserva, a tecla não faz nada
  if (!roupa) return;
  jogador.mao = mao;
  trocarRoupa(jogador, roupa, builds[jogador.id], cintos[jogador.id]?.[mao - 1]);
  jogador.recargaDaTroca = RECARGA_DA_TROCA;
  eventos.push({ tipo: 'troca', jogador: jogador.id, mao });
}

const POCOES: ReadonlySet<string> = new Set(['pocaoVermelha', 'pocaoDeSopro']);
/** A tecla F: o que veio da bolsa e, quando acaba, a poção do Farol. */
function beber(mundo: Mundo, jogador: Jogador, pediu: boolean): void {
  if (!pediu || jogador.recargaDaPocao > 0) return;
  const daBolsa = consumivelDaVez(jogador);
  if (daBolsa) {
    if (consumir(mundo, jogador, daBolsa) && POCOES.has(daBolsa)) disparar(mundo, jogador, 'beber');
    return;
  }
  if (jogador.pocoes <= 0 || !curar(mundo, jogador, CURA_DA_POCAO * parteDaPocao(jogador))) return;
  jogador.pocoes--;
  jogador.recargaDaPocao = RECARGA_DA_POCAO;
  disparar(mundo, jogador, 'beber');
}

function atacar(jogador: Jogador): void {
  const { arma } = jogador.equipamento;
  const { duracao, instante, passo, jeito } = armaDe(arma);
  const { somas, tem } = jogador.ficha;
  const ritmo = 1 + somas.ritmoDoBasico + extra(jogador, 'ritmoDoBasico');
  jogador.ladoDoGolpe = jogador.ladoDoGolpe ? 0 : 1;
  // Conta até doze: serve para quem espera o terceiro e para quem espera o quarto
  jogador.seguidos = jogador.semAtirar > FIM_DA_SEQUENCIA ? 1 : (jogador.seguidos % 12) + 1;
  const acao = comecar(jogador, 'basico', { duracao: duracao / ritmo, passo: jeito === 'flecha' && tem.has('tiroAndando') ? PASSO_DO_TIRO_ANDANDO : passo, etapas: [instante / ritmo] });
  acao.uso.perfeita = jeito === 'flecha' && tem.has('flechaPerfeita') && jogador.semAtirar >= NUMEROS.flechaPerfeita.espera;
  jogador.semAtirar = 0;
}

function comecar(jogador: Jogador, id: Acao['id'], ficha: Pick<Acao, 'duracao' | 'passo' | 'etapas'>): Acao {
  const { olharX: dirX, olharZ: dirZ, equipamento } = jogador;
  return (jogador.acao = { id, arma: equipamento.arma, tempo: 0, etapa: 0, dirX, dirZ, uso: novoUso(), ...ficha });
}

/** Como a habilidade ocupa as mãos, já com o que o galho muda. */
function fichaDaAcao({ ficha: { tem } }: Jogador, id: IdDeHabilidade): Pick<Acao, 'duracao' | 'passo' | 'etapas'> | undefined {
  const ficha = COM_ACAO[id];
  const passo = ficha && tem.has('pesLivres') && gruposDe(id).includes('golpe') ? 1 : ficha?.passo;
  if (id !== 'danca' || !ficha) return ficha && { ...ficha, passo: passo! };
  if (!tem.has('oitavoGolpe')) return { ...ficha, passo: passo! };
  return { passo: passo!, ...comMaisUmGolpe(ficha) };
}

function comMaisUmGolpe({ duracao, etapas }: Pick<Acao, 'duracao' | 'etapas'>): Pick<Acao, 'duracao' | 'etapas'> {
  return { duracao: duracao + DANCA.intervalo, etapas: [...etapas, etapas.at(-1)! + DANCA.intervalo] };
}

/** O Reagir: a habilidade sai sozinha quando a vida cai abaixo da metade. */
function reagirSozinha(mundo: Mundo, jogador: Jogador, comandos: Comandos): void {
  if (jogador.vida >= vidaMaxima(jogador) / 2) return;
  for (const botao of BOTOES_DE_PODER) {
    const id = noBotao(jogador, botao);
    if (id && !ehPoder(id) && jogador.ficha.habilidades[id].entalhes.has('reagir')) usar(mundo, jogador, comandos, botao, true);
  }
}

/** Apertar de novo logo depois, sem custo: o corte volta, ou a Esfera estoura no ar. */
function usarDeNovo(mundo: Mundo, jogador: Jogador, id: IdDeHabilidade): boolean {
  if (jogador.reaperto <= 0) return false;
  if (id === 'esfera' && jogador.ficha.tem.has('estouroNaHora')) return estourarNaHora(mundo, jogador.id);
  // O corte já acertou: dá para voltar antes de o movimento dele acabar
  const livre = !jogador.acao || (jogador.acao.id === 'corteQueAvanca' && jogador.acao.etapa > 0);
  if (id !== 'corteQueAvanca' || jogador.volta <= 0 || !livre || jogador.impulso) return false;
  const { x, z, voltaX: dirX, voltaZ: dirZ, miraX: alvoX, miraZ: alvoZ } = jogador;
  jogador.volta = 0;
  mundo.eventos.push({ tipo: 'habilidade', jogador: jogador.id, id, x, z, dirX, dirZ, alvoX, alvoZ });
  Object.assign(comecar(jogador, id, COM_ACAO[id]!), { dirX, dirZ });
  avancarComOCorte(jogador, dirX, dirZ);
  return true;
}

function avancarComOCorte(jogador: Jogador, dirX: number, dirZ: number): void {
  const metros = jogador.ficha.tem.has('passoLargo') ? NUMEROS.passoLargo.metros : 0;
  impulsionar(jogador, 'corteQueAvanca', dirX, dirZ, AVANCO_DO_CORTE.velocidade, AVANCO_DO_CORTE.duracao + metros / AVANCO_DO_CORTE.velocidade);
}

/** Tenta usar a habilidade de um botão. Responde se ela saiu. `sozinha` é o Reagir, que não escuta a tecla. */
function usar(mundo: Mundo, jogador: Jogador, comandos: Comandos, botao: Botao, sozinha = false): boolean {
  const { eventos } = mundo;
  const id = noBotao(jogador, botao);
  // Um lobo não tem mãos
  if (!id || ehPoder(id) || (botao !== 'botas' && (jogador.poderes.lobo > 0 || !combina(id, jogador.equipamento.arma)))) return false;
  const custo = custoDe(jogador, id);
  const recarga = recargaDe(jogador, id);
  const uso = jogador.usos[id];
  const pronta = jogador.ficha.habilidades[id];
  const plantado = botao === 'botas' && jogador.ficha.tem.has('plantado');
  if (pronta.entalhes.has('reagir') && !sozinha) return false;
  if (QUE_VOLTAM.has(id) && usarDeNovo(mundo, jogador, id)) {
    jogador.reaperto = 0;
    return true;
  }
  const ficha = fichaDaAcao(jogador, id);
  const ocupado = (ficha && (jogador.acao || jogador.impulso)) || (botao === 'botas' && jogador.impulso);
  if (uso.cargas <= 0 || uso.descanso > 0 || ocupado) return false;

  const presa = id === 'marcar' ? acharPresa(mundo, jogador) : undefined;
  if (id === 'marcar' && !presa) return false;
  if (id === 'recuperar' && jogador.sopro >= soproMaximo(jogador) - 1) return false;
  if (!podePagar(jogador, custo)) {
    if (jogador.esperaDoAviso === 0 && !sozinha) eventos.push({ tipo: 'semSopro', jogador: jogador.id });
    jogador.esperaDoAviso = ESPERA_ENTRE_AVISOS;
    return false;
  }

  pagar(jogador, custo);
  if (uso.recarga <= 0) uso.recarga = recarga;
  uso.cargas--;
  const { x, z, olharX: dirX, olharZ: dirZ, miraX: alvoX, miraZ: alvoZ } = jogador;
  eventos.push({ tipo: 'habilidade', jogador: jogador.id, id, x, z, dirX, dirZ, alvoX, alvoZ });
  // Sair do lugar cancela o ataque em andamento
  if (botao === 'botas') jogador.acao = undefined;
  if (ficha) comecar(jogador, id, ficha);
  if (QUE_VOLTAM.has(id)) jogador.reaperto = 0;
  if (pronta.entalhes.has('proteger')) proteger(mundo, jogador);
  if (botao === 'botas' && jogador.ficha.tem.has('peLeve')) jogador.ligeiro = Math.max(jogador.ligeiro, NUMEROS.peLeve.tempo);
  if (botao === 'botas') jogador.aposBotas = NUMEROS.quando.botas;
  aposUsar(mundo, jogador, botao, id);
  if (COM_DESCANSO.has(id)) uso.descanso = DURACAO_DO_PEITO[id as keyof typeof DURACAO_DO_PEITO] + pronta.duracao + LIMITES.descanso;
  if (plantado) {
    criarRaizes(mundo, jogador);
    return true;
  }

  switch (id) {
    case 'corteQueAvanca':
      avancarComOCorte(jogador, dirX, dirZ);
      if (jogador.ficha.tem.has('idaEVolta')) Object.assign(jogador, { volta: NUMEROS.idaEVolta.tempo, voltaX: -dirX, voltaZ: -dirZ });
      break;
    case 'muralha':
      jogador.muralha = DURACAO_DO_PEITO.muralha + pronta.duracao;
      break;
    case 'provocar':
      provocar(mundo, jogador);
      break;
    case 'carga':
      avancarCarga(jogador, dirX, dirZ, forcaDe(jogador, id));
      if (pronta.entalhes.has('repetir')) ecoar(jogador, comoAcao(jogador, id), REPETIR.depois, REPETIR.dano);
      break;
    case 'instinto':
      jogador.instinto = DURACAO_DO_PEITO.instinto + pronta.duracao;
      break;
    case 'marcar':
      // Uma presa por caçador: a marca nova apaga a antiga dele, e não a dos outros
      for (const inimigo of mundo.inimigos) if (inimigo.marcadoPor === jogador.id) inimigo.marcado = 0;
      presa!.marcado = DURACAO_DA_MARCA * jogador.atributos.duracao;
      presa!.marcadoPor = jogador.id;
      break;
    case 'rolamento': {
      const { moverX, moverZ } = comandos;
      const andar = Math.hypot(moverX, moverZ);
      const [paraX, paraZ] = andar > 0.1 ? [moverX / andar, moverZ / andar] : [dirX, dirZ];
      impulsionar(jogador, id, paraX, paraZ, ROLAMENTO.velocidade, ROLAMENTO.duracao);
      jogador.invulneravel = ROLAMENTO.duracao;
      break;
    }
    case 'barreira':
      jogador.barreira = BARREIRA.resistencia;
      jogador.tempoDaBarreira = DURACAO_DO_PEITO.barreira + pronta.duracao;
      break;
    case 'recuperar':
      ganharSopro(mundo, jogador, SOPRO_RECUPERADO);
      break;
    case 'teleporte':
      teleportar(mundo, jogador);
      break;
  }
  return true;
}

function impulsionar(
  jogador: Jogador,
  id: IdDeHabilidade,
  dirX: number,
  dirZ: number,
  velocidade: number,
  duracao: number,
): void {
  jogador.impulso = { id, velX: dirX * velocidade, velZ: dirZ * velocidade, resta: duracao, atingidos: [] };
}

function avancarAcao(mundo: Mundo, jogador: Jogador, acao: Acao): void {
  acao.tempo += DT;
  estenderDanca(jogador, acao);
  while (acao.etapa < acao.etapas.length && acao.tempo >= acao.etapas[acao.etapa]! - DT / 2) {
    executar(mundo, jogador, acao);
    acao.etapa++;
  }
  if (acao.tempo >= acao.duracao - DT / 2) jogador.acao = undefined;
}

/** Dança sem fim: cada cinco derrubados somam um golpe. */
function estenderDanca({ ficha: { tem } }: Jogador, acao: Acao): void {
  if (acao.id !== 'danca' || !tem.has('dancaSemFim')) return;
  const { cada, maximo } = NUMEROS.dancaSemFim;
  const quantos = Math.min(maximo, COM_ACAO.danca!.etapas.length + (tem.has('oitavoGolpe') ? 1 : 0) + Math.floor(acao.uso.derrubados / cada));
  if (quantos > acao.etapas.length) Object.assign(acao, comMaisUmGolpe(acao));
}

function executar(mundo: Mundo, jogador: Jogador, acao: Acao): void {
  const forca = forcaDe(jogador, acao.id, acao.uso);
  if (acao.id === 'basico') return atacarComArma(mundo, jogador, acao, forca);
  const { entalhes } = jogador.ficha.habilidades[acao.id];
  const espera = entalhes.has('demorar') ? DEMORAR : 0;
  if (espera > 0) ecoar(jogador, acao, espera, 1);
  else golpearCom(mundo, jogador, acao, forca);
  if (entalhes.has('repetir')) ecoar(jogador, acao, espera + REPETIR.depois, REPETIR.dano);
}

// --- O que sai depois: Demorar e Repetir --------------------------------------------------------------

function ecoar(jogador: Jogador, acao: Acao, resta: number, fator: number): void {
  const forca = forcaDe(jogador, acao.id, fator < 1 ? novoUso() : acao.uso);
  jogador.ecos.push({ acao: { ...acao }, forca: { ...forca, fator }, resta });
}

const comoAcao = ({ equipamento, olharX: dirX, olharZ: dirZ }: Jogador, id: IdDeHabilidade): Acao =>
  ({ id, arma: equipamento.arma, tempo: 0, duracao: 0, passo: 1, etapas: [0], etapa: 0, dirX, dirZ, uso: novoUso() });

function avancarEcos(mundo: Mundo, jogador: Jogador): void {
  if (jogador.ecos.length === 0) return;
  const prontos: Eco[] = [];
  jogador.ecos = jogador.ecos.filter((eco) => {
    eco.resta -= DT;
    if (eco.resta > DT / 2) return true;
    prontos.push(eco);
    return false;
  });
  for (const { acao, forca } of prontos) golpearCom(mundo, jogador, acao, forca);
}

// --- Cada habilidade com as mãos ----------------------------------------------------------------------

/** Usa a força guardada, que pode ser a de outra arma: o que já começou não muda. */
function golpearCom(mundo: Mundo, jogador: Jogador, acao: Acao, forca: Forca): void {
  const { dirX, dirZ } = acao;
  const { tem } = forca.ficha;
  if (acao.id === 'basico') return;
  const { entalhes } = forca.ficha.habilidades[acao.id];
  const area = areaDa(forca, acao.id);
  const quem = { ...jogador, olharX: dirX, olharZ: dirZ };
  /** O meio do golpe, para onde o Puxar leva. */
  const puxando = (longe: number) => entalhes.has('puxar') && { puxa: { x: jogador.x + dirX * longe, z: jogador.z + dirZ * longe, quanto: 1 } };
  switch (acao.id) {
    case 'corteQueAvanca': {
      const alcance = CORTE.alcance * area;
      return golpear(mundo, jogador, { ...CORTE, forca, ...puxando(alcance * 0.6) }, alcance, CORTE.abertura, dirX, dirZ);
    }
    case 'danca': {
      const ultimo = acao.etapa >= acao.etapas.length - 1;
      const angulo = Math.atan2(dirX, dirZ) + (acao.etapa * Math.PI * 6) / DANCA.golpes;
      const golpe: Golpe = ultimo ? { dano: DANCA.danoFinal, empurrao: 12, forca } : { dano: DANCA.dano, empurrao: 1.5, repetido: true, forca };
      if (entalhes.has('puxar') || (tem.has('redemoinho') && !ultimo)) golpe.puxa = { x: jogador.x, z: jogador.z, quanto: entalhes.has('puxar') ? 1 : REDEMOINHO };
      return golpear(mundo, jogador, golpe, DANCA.alcance * area, Math.PI * 2, Math.sin(angulo), Math.cos(angulo));
    }
    case 'flechaDividida':
      return atirar(mundo, 'flechaDividida', jogador.id, forca.fator === 1 ? jogador : quem, { velocidade: 22, dano: 16, empurrao: 5, forca });
    case 'temporal': {
      const { x, z } = pontoDaMira(jogador, ALCANCE_DO_TEMPORAL);
      return cairTemporal(mundo, jogador.id, x, z, forca);
    }
    case 'esfera':
      return atirar(mundo, 'esfera', jogador.id, jogador, { velocidade: 13, dano: 24, empurrao: 7, forca });
    case 'chamas':
      return acenderChamas(mundo, jogador, forca);
    case 'carga':
      if (!jogador.impulso) avancarCarga(jogador, dirX, dirZ, forca);
  }
}

function atacarComArma(mundo: Mundo, jogador: Jogador, { arma, dirX, dirZ, uso }: Acao, forca: Forca): void {
  const comOleo = jogador.oleo > 0;
  const { somas, tem } = forca.ficha;
  const { seguidos } = jogador;
  const dela = armaDe(arma);
  switch (dela.jeito) {
    case 'corte': {
      const terceiro = seguidos % 3 === 0;
      const abertura = terceiro && tem.has('voltaInteira') ? Math.PI * 2 : dela.abertura;
      golpear(mundo, jogador, { dano: dela.dano, empurrao: dela.empurrao, comOleo, forca }, dela.alcance * (1 + somas.alcanceDoBasico), abertura, dirX, dirZ);
      if (terceiro && tem.has('laminaDeSopro')) atirar(mundo, 'onda', jogador.id, { x: jogador.x, z: jogador.z, olharX: dirX, olharZ: dirZ }, { ...ONDA, forca });
      return;
    }
    case 'flecha': {
      const perfura = (dela.perfura ?? 0) + (tem.has('cordaTensa') && seguidos % NUMEROS.cordaTensa.cada === 0 ? NUMEROS.cordaTensa.atravessa : 0);
      const perfeita = uso.perfeita && { dano: dela.dano * NUMEROS.flechaPerfeita.dano, perfura: ATRAVESSA_TODOS };
      const { sopro, flechas, abertura } = NUMEROS.aljavaDeSopro;
      const tres = tem.has('aljavaDeSopro');
      if (tres) {
        if (jogador.sopro < sopro) return void mundo.eventos.push({ tipo: 'semSopro', jogador: jogador.id });
        jogador.sopro -= sopro;
      }
      for (let i = 0; i < (tres ? flechas : 1); i++) {
        atirar(mundo, 'flecha', jogador.id, tres ? girar(jogador, (i - 1) * abertura) : jogador, { ...tiroDe(dela), perfura, comOleo, forca, ...perfeita });
      }
      return;
    }
    case 'brasa': {
      const lados = tem.has('brasaDupla') && seguidos % NUMEROS.brasaDupla.cada === 0 ? [-LADO_DA_BRASA_DUPLA, LADO_DA_BRASA_DUPLA] : [0];
      for (const lado of lados) atirar(mundo, 'brasa', jogador.id, girar(jogador, lado), { ...tiroDe(dela), ...(tem.has('fogoManso') && { perfura: ATRAVESSA_TODOS }), forca });
    }
  }
}

const ATRAVESSA_TODOS = 99;
const ONDA = { velocidade: 14, dano: 15, empurrao: 4, perfura: ATRAVESSA_TODOS };
const LADO_DA_BRASA_DUPLA = 0.09;

function girar({ x, z, olharX, olharZ }: Jogador, angulo: number): Record<'x' | 'z' | 'olharX' | 'olharZ', number> {
  if (angulo === 0) return { x, z, olharX, olharZ };
  const [seno, cosseno] = [Math.sin(angulo), Math.cos(angulo)];
  return { x, z, olharX: olharX * cosseno + olharZ * seno, olharZ: olharZ * cosseno - olharX * seno };
}

function golpear(
  mundo: Mundo,
  { id, x, z, ladoDoGolpe: lado }: Jogador,
  golpe: Golpe,
  alcance: number,
  abertura: number,
  dirX: number,
  dirZ: number,
): void {
  mundo.eventos.push({ tipo: 'golpe', jogador: id, x, z, dirX, dirZ, lado, alcance });
  ferirNoArco(mundo, id, golpe, { x, z, dirX, dirZ, alcance, abertura });
}

// --- Plantado e Proteger ------------------------------------------------------------------------------

/** As botas de quem está Plantado: em vez de sair do lugar, prendem quem está em volta. */
function criarRaizes(mundo: Mundo, jogador: Jogador): void {
  const { raio, preso: tempo } = NUMEROS.plantado;
  const forca = forcaDe(jogador, 'reacao');
  for (const inimigo of maisPerto(mundo, jogador, raio)) prender(mundo, jogador.id, inimigo, forca, { tempo });
  const { x, z } = jogador;
  mundo.eventos.push({ tipo: 'reacao', qual: 'raizes', x, z, paraX: x, paraZ: z, raio });
}

function proteger(mundo: Mundo, jogador: Jogador): void {
  if (jogador.esperaDoProteger > 0) return;
  jogador.esperaDoProteger = PROTEGER.espera;
  jogador.barreira = Math.max(jogador.barreira, PROTEGER.escudo);
  jogador.tempoDaBarreira = Math.max(jogador.tempoDaBarreira, PROTEGER.duracao);
  const { x, z } = jogador;
  mundo.eventos.push({ tipo: 'reacao', qual: 'escudo', x, z, paraX: x, paraZ: z, raio: jogador.raio });
}

function avancarCarga(jogador: Jogador, dirX: number, dirZ: number, forca: Forca): void {
  impulsionar(jogador, 'carga', dirX, dirZ, CARGA.velocidade, CARGA.duracao);
  jogador.impulso!.forca = forca;
  jogador.invulneravel = Math.max(jogador.invulneravel, CARGA.duracao);
}

/** Na carga, quem está na frente leva dano uma vez e é carregado junto. */
function atropelar(mundo: Mundo, jogador: Jogador): void {
  const { velX, velZ, atingidos, forca } = jogador.impulso!;
  for (let i = mundo.inimigos.length - 1; i >= 0; i--) {
    const inimigo = mundo.inimigos[i]!;
    const dx = inimigo.x - jogador.x;
    const dz = inimigo.z - jogador.z;
    if (Math.hypot(dx, dz) > inimigo.raio + jogador.raio + CARGA.folga || dx * velX + dz * velZ < 0) continue;
    if (!atingidos.includes(inimigo.id)) {
      if (atingidos.length >= LIMITE_DE_ALVOS) continue;
      atingidos.push(inimigo.id);
      const { velocidade } = CARGA;
      ferirInimigo(mundo, jogador.id, inimigo, { dano: CARGA.dano, ...(forca && { forca }) }, velX / velocidade, velZ / velocidade);
    }
    const { peso } = FICHAS[inimigo.tipo];
    inimigo.velX = velX / Math.sqrt(peso);
    inimigo.velZ = velZ / Math.sqrt(peso);
    inimigo.atordoado = Math.max(inimigo.atordoado, 0.45);
    mudarDeEstado(inimigo, 'perseguindo');
  }
}

function provocar(mundo: Mundo, jogador: Jogador): void {
  for (const inimigo of maisPerto(mundo, jogador, RAIO_DA_PROVOCACAO * areaDa(forcaDe(jogador, 'provocar'), 'provocar'))) {
    inimigo.provocado = DURACAO_DA_PROVOCACAO;
    inimigo.provocadoPor = jogador.id;
    if (inimigo.tipo === 'arqueiro' && inimigo.estado === 'preparando') mudarDeEstado(inimigo, 'perseguindo');
  }
}

function acharPresa({ inimigos }: Mundo, jogador: Jogador): Inimigo | undefined {
  let presa: Inimigo | undefined;
  let menor = FOLGA_DA_MARCA;
  for (const inimigo of inimigos) {
    if (Math.hypot(inimigo.x - jogador.x, inimigo.z - jogador.z) > ALCANCE_DA_MARCA) continue;
    const distancia = Math.hypot(inimigo.x - jogador.miraX, inimigo.z - jogador.miraZ);
    if (distancia >= menor) continue;
    menor = distancia;
    presa = inimigo;
  }
  return presa;
}

/** Atravessa muro, mas só até onde também se chegaria andando: nunca além de uma porta trancada nem em um vão sem saída. */
function teleportar({ arena }: Mundo, jogador: Jogador): void {
  const { x: deX, z: deZ } = jogador;
  const { x, z } = pontoDaMira(jogador, ALCANCE_DO_TELEPORTE);
  const chega = alcanceAPe(arena, deX, deZ);
  const passos = Math.ceil(Math.hypot(x - deX, z - deZ) / RECUO_DO_TELEPORTE);
  // Do ponto da mira para trás, até servir
  for (let falta = passos; falta > 0; falta--) {
    const lugar = { x: deX + ((x - deX) * falta) / passos, z: deZ + ((z - deZ) * falta) / passos, raio: jogador.raio };
    resolverParedes(lugar, arena);
    if (!chega(lugar.x, lugar.z)) continue;
    Object.assign(jogador, lugar);
    break;
  }
  // Sem isto o desenho mostraria o personagem deslizando de um ponto ao outro
  jogador.xAnterior = jogador.x;
  jogador.zAnterior = jogador.z;
  jogador.preso = 0;
  jogador.invulneravel = Math.max(jogador.invulneravel, 0.15);
}

