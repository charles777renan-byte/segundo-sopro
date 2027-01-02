import { ARCO, ARMAS, CAJADO_DE_BRASA, ESPADA_LONGA, type TipoDeArma } from './armas.ts';
import { alcanceAPe } from './alcance.ts';
import { resolverParedes } from './colisao.ts';
import type { Comandos } from './comandos.ts';
import {
  CURA_DA_POCAO,
  DT,
  RECARGA_DA_POCAO,
  SOPRO_POR_SEGUNDO,
} from './constantes.ts';
import { consumir, consumivelDaVez, curar } from './consumiveis.ts';
import { ferirInimigo, ferirNoArco, ganharSopro, type Golpe } from './dano.ts';
import { habilidadeDoBotao, HABILIDADES, type Botao, type IdDeHabilidade } from './equipamento.ts';
import { FICHAS, type Inimigo } from './inimigos.ts';
import { custoDe, pontoDaMira, soproMaximo, trocarRoupa, vidaMaxima, type Jogador } from './jogador.ts';
import { mudarDeEstado } from './locomocao.ts';
import type { Mundo } from './mundo.ts';
import { atirar } from './projeteis.ts';
import { acenderChamas, cairTemporal } from './zonas.ts';

/** Um aperto dado um pouco antes da hora ainda vale: o jogo não engole comandos. */
const MEMORIA_DO_APERTO = 0.15;
const RECARGA_DA_TROCA = 0.4;
const ESPERA_ENTRE_AVISOS = 0.6;

const DANCA = { golpes: 7, intervalo: 0.2, dano: 16, danoFinal: 40, alcance: 2.6 };
const CORTE = { dano: 30, alcance: 2.7, abertura: (170 * Math.PI) / 180, empurrao: 11 };
const CARGA = { velocidade: 20, duracao: 0.3, dano: 12, folga: 0.4 };
const ROLAMENTO = { velocidade: 14, duracao: 0.3 };
const RAIO_DA_PROVOCACAO = 11;
export const DURACAO_DA_PROVOCACAO = 4;
const DURACAO_DA_MURALHA = 5;
const DURACAO_DO_INSTINTO = 6;
const DURACAO_DA_MARCA = 8;
/** O mouse não precisa estar em cima da presa: basta perto. */
const FOLGA_DA_MARCA = 3;
const ALCANCE_DA_MARCA = 16;
const BARREIRA = { resistencia: 45, duracao: 7 };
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
  passarTempo(jogador);
  beber(mundo, jogador, comandos.beber);
  if (jogador.impulso?.id === 'carga') atropelar(mundo, jogador);
  if (jogador.acao) avancarAcao(mundo, jogador, jogador.acao);
  // Entre o fim de um golpe e o começo do próximo, para trocar mesmo com o ataque segurado
  trocarConjunto(mundo, jogador, comandos.conjunto);

  const { pedidos } = jogador;
  pedidos.basico = comandos.atacar ? MEMORIA_DO_APERTO : Math.max(0, pedidos.basico - DT);
  // As botas vêm primeiro: escapar tem prioridade sobre atacar
  for (const botao of ['botas', 'peito', 'elmo', 'principal', 'suprema'] as const) {
    pedidos[botao] = comandos[botao] ? MEMORIA_DO_APERTO : Math.max(0, pedidos[botao] - DT);
    if (pedidos[botao] > 0 && usar(mundo, jogador, comandos, botao)) pedidos[botao] = 0;
  }
  if (pedidos.basico > 0 && !jogador.acao && !jogador.impulso) {
    pedidos.basico = 0;
    atacar(jogador);
  }
}

function passarTempo(jogador: Jogador): void {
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
  ] as const) {
    jogador[campo] = Math.max(0, jogador[campo] - DT);
  }
  if (jogador.tempoDaBarreira === 0) jogador.barreira = 0;
  jogador.vida = Math.min(vidaMaxima(jogador), jogador.vida);
  jogador.sopro = Math.min(soproMaximo(jogador), jogador.sopro + SOPRO_POR_SEGUNDO * DT);

  for (const id in jogador.usos) {
    const uso = jogador.usos[id as IdDeHabilidade];
    const { cargas, recarga } = HABILIDADES[id as IdDeHabilidade];
    if (uso.cargas >= cargas) continue;
    uso.recarga -= DT;
    if (uso.recarga > 0) continue;
    uso.cargas++;
    uso.recarga = uso.cargas < cargas ? recarga * jogador.atributos.recarga : 0;
  }
}

function trocarConjunto({ eventos, roupas }: Mundo, jogador: Jogador, pedido: Comandos['conjunto']): void {
  if (pedido !== 0) jogador.proximoConjunto = pedido;
  const conjunto = jogador.proximoConjunto;
  if (conjunto === 0 || jogador.acao || jogador.impulso || jogador.recargaDaTroca > 0) return;
  jogador.proximoConjunto = 0;
  if (conjunto === jogador.conjunto) return;
  jogador.conjunto = conjunto;
  trocarRoupa(jogador, roupas[jogador.id]![conjunto - 1]!);
  jogador.recargaDaTroca = RECARGA_DA_TROCA;
  eventos.push({ tipo: 'troca', jogador: jogador.id, conjunto });
}

/** A tecla F: o que veio da bolsa e, quando acaba, a poção do Farol. */
function beber(mundo: Mundo, jogador: Jogador, pediu: boolean): void {
  if (!pediu || jogador.recargaDaPocao > 0) return;
  const daBolsa = consumivelDaVez(jogador);
  if (daBolsa) {
    consumir(mundo, jogador, daBolsa);
    return;
  }
  if (jogador.pocoes <= 0 || !curar(mundo, jogador, CURA_DA_POCAO)) return;
  jogador.pocoes--;
  jogador.recargaDaPocao = RECARGA_DA_POCAO;
}

function atacar(jogador: Jogador): void {
  const { arma } = jogador.equipamento;
  const { duracao, instante, passo } = ARMAS[arma];
  jogador.ladoDoGolpe = jogador.ladoDoGolpe ? 0 : 1;
  comecar(jogador, 'basico', { duracao, passo, etapas: [instante] });
}

function comecar(jogador: Jogador, id: Acao['id'], ficha: Pick<Acao, 'duracao' | 'passo' | 'etapas'>): void {
  const { olharX: dirX, olharZ: dirZ, equipamento } = jogador;
  jogador.acao = { id, arma: equipamento.arma, tempo: 0, etapa: 0, dirX, dirZ, ...ficha };
}

/** Tenta usar a habilidade de um botão. Responde se ela saiu. */
function usar(mundo: Mundo, jogador: Jogador, comandos: Comandos, botao: Botao): boolean {
  const { eventos } = mundo;
  const id = habilidadeDoBotao(jogador.equipamento, botao);
  const custo = custoDe(jogador, id);
  const recarga = HABILIDADES[id].recarga * jogador.atributos.recarga;
  const uso = jogador.usos[id];
  const ficha = COM_ACAO[id];
  const ocupado = (ficha && (jogador.acao || jogador.impulso)) || (botao === 'botas' && jogador.impulso);
  if (uso.cargas <= 0 || ocupado) return false;

  const presa = id === 'marcar' ? acharPresa(mundo, jogador) : undefined;
  if (id === 'marcar' && !presa) return false;
  if (id === 'recuperar' && jogador.sopro >= soproMaximo(jogador) - 1) return false;
  if (jogador.sopro < custo) {
    if (jogador.esperaDoAviso === 0) eventos.push({ tipo: 'semSopro', jogador: jogador.id });
    jogador.esperaDoAviso = ESPERA_ENTRE_AVISOS;
    return false;
  }

  jogador.sopro -= custo;
  if (uso.recarga <= 0) uso.recarga = recarga;
  uso.cargas--;
  const { x, z, olharX: dirX, olharZ: dirZ, miraX: alvoX, miraZ: alvoZ } = jogador;
  eventos.push({ tipo: 'habilidade', jogador: jogador.id, id, x, z, dirX, dirZ, alvoX, alvoZ });
  // Sair do lugar cancela o ataque em andamento
  if (botao === 'botas') jogador.acao = undefined;
  if (ficha) comecar(jogador, id, ficha);

  switch (id) {
    case 'corteQueAvanca':
      impulsionar(jogador, id, dirX, dirZ, 15, 0.16);
      break;
    case 'muralha':
      jogador.muralha = DURACAO_DA_MURALHA;
      break;
    case 'provocar':
      provocar(mundo, jogador);
      break;
    case 'carga':
      impulsionar(jogador, id, dirX, dirZ, CARGA.velocidade, CARGA.duracao);
      jogador.invulneravel = CARGA.duracao;
      break;
    case 'instinto':
      jogador.instinto = DURACAO_DO_INSTINTO;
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
      jogador.tempoDaBarreira = BARREIRA.duracao;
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
  while (acao.etapa < acao.etapas.length && acao.tempo >= acao.etapas[acao.etapa]! - DT / 2) {
    executar(mundo, jogador, acao);
    acao.etapa++;
  }
  if (acao.tempo >= acao.duracao - DT / 2) jogador.acao = undefined;
}

function executar(mundo: Mundo, jogador: Jogador, acao: Acao): void {
  switch (acao.id) {
    case 'basico':
      return atacarComArma(mundo, jogador, acao);
    case 'corteQueAvanca':
      return golpear(mundo, jogador, CORTE, CORTE.alcance * jogador.atributos.area, CORTE.abertura, acao.dirX, acao.dirZ);
    case 'danca': {
      const ultimo = acao.etapa === DANCA.golpes - 1;
      const angulo = Math.atan2(acao.dirX, acao.dirZ) + (acao.etapa * Math.PI * 6) / DANCA.golpes;
      const golpe = ultimo ? { dano: DANCA.danoFinal, empurrao: 12 } : { dano: DANCA.dano, empurrao: 1.5, repetido: true };
      return golpear(mundo, jogador, golpe, DANCA.alcance * jogador.atributos.area, Math.PI * 2, Math.sin(angulo), Math.cos(angulo));
    }
    case 'flechaDividida':
      return atirar(mundo, 'flechaDividida', jogador.id, jogador, { velocidade: 22, dano: 16, empurrao: 5 });
    case 'temporal': {
      const { x, z } = pontoDaMira(jogador, ALCANCE_DO_TEMPORAL);
      return cairTemporal(mundo, jogador.id, x, z);
    }
    case 'esfera':
      return atirar(mundo, 'esfera', jogador.id, jogador, { velocidade: 13, dano: 24, empurrao: 7 });
    case 'chamas':
      return acenderChamas(mundo, jogador);
  }
}

function atacarComArma(mundo: Mundo, jogador: Jogador, { arma, dirX, dirZ }: Acao): void {
  const comOleo = jogador.oleo > 0;
  switch (arma) {
    case 'espada':
      return golpear(mundo, jogador, { ...ESPADA_LONGA, comOleo }, ESPADA_LONGA.alcance, ESPADA_LONGA.abertura, dirX, dirZ);
    case 'arco':
      return atirar(mundo, 'flecha', jogador.id, jogador, { ...ARCO, comOleo });
    case 'cajado':
      return atirar(mundo, 'brasa', jogador.id, jogador, CAJADO_DE_BRASA);
  }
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

/** Na carga, quem está na frente leva dano uma vez e é carregado junto. */
function atropelar(mundo: Mundo, jogador: Jogador): void {
  const { velX, velZ, atingidos } = jogador.impulso!;
  for (let i = mundo.inimigos.length - 1; i >= 0; i--) {
    const inimigo = mundo.inimigos[i]!;
    const dx = inimigo.x - jogador.x;
    const dz = inimigo.z - jogador.z;
    if (Math.hypot(dx, dz) > inimigo.raio + jogador.raio + CARGA.folga || dx * velX + dz * velZ < 0) continue;
    if (!atingidos.includes(inimigo.id)) {
      atingidos.push(inimigo.id);
      const { velocidade } = CARGA;
      ferirInimigo(mundo, jogador.id, inimigo, { dano: CARGA.dano }, velX / velocidade, velZ / velocidade);
    }
    const { peso } = FICHAS[inimigo.tipo];
    inimigo.velX = velX / Math.sqrt(peso);
    inimigo.velZ = velZ / Math.sqrt(peso);
    inimigo.atordoado = Math.max(inimigo.atordoado, 0.45);
    mudarDeEstado(inimigo, 'perseguindo');
  }
}

function provocar({ inimigos }: Mundo, jogador: Jogador): void {
  for (const inimigo of inimigos) {
    if (Math.hypot(inimigo.x - jogador.x, inimigo.z - jogador.z) > RAIO_DA_PROVOCACAO) continue;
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

