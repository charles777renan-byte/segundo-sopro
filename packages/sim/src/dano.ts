import { alertar } from './acampamentos.ts';
import { atributosBase } from './atributos.ts';
import { DT, LIMITE_DE_ALVOS, PASSOS_POR_SEGUNDO } from './constantes.ts';
import { FICHAS, type Inimigo } from './inimigos.ts';
import { soproMaximo, type Jogador } from './jogador.ts';
import { mudarDeEstado } from './locomocao.ts';
import { aparar, beberSangue, despedir } from './modificadores.ts';
import type { Mundo } from './mundo.ts';
import { DURACAO_DO_CORPO } from './rezadeira.ts';
import { render } from './carrasco.ts';
import { sortear } from './sorteio.ts';

const TEMPO_ATORDOADO = 0.2;
/** Deste peso para cima, um golpe comum não interrompe o inimigo. */
const PESO_FIRME = 3;
/** Tempo em que o inimigo aparece branco depois de um golpe. */
const DURACAO_DO_CLARAO = 0.1;
/** Colado no jogador, o ângulo não quer dizer nada: o golpe acerta. */
const DISTANCIA_COLADA = 0.5;

const DURACAO_DO_FOGO = 3;
const INTERVALO_DO_FOGO = 0.5;
const DANO_DO_FOGO = 3;

const DANO_NA_PRESA = 1.6;
const SOPRO_DA_PRESA = 30;
const CRITICO_DO_INSTINTO = 0.5;
const DANO_ATRAS_DA_MURALHA = 0.35;
/** Segundos até a Rezadeira tentar cantar de novo depois de interrompida. */
const PAUSA_DO_CANTO = 1.5;
/** Segundos sem ferir nem ser ferido até a luta contar como terminada. */
const DURACAO_DA_LUTA = 4;
/** De quem já saiu do jogo. */
const NINGUEM = atributosBase();

export interface Golpe {
  dano: number;
  empurrao?: number;
  /** É fogo: vale o dano de Brasa, e o alvo fica Queimando. */
  queima?: boolean;
  /** Só deixa Queimando. */
  comOleo?: boolean;
  /** Um de muitos toques seguidos: não faz o alvo piscar, para a tela não virar um pisca-pisca. */
  repetido?: boolean;
  /** Segundos em que o alvo anda pela metade da velocidade. */
  lento?: number;
}

/** O autor é o id do jogador. Ele pode já ter saído: o que lançou continua valendo. */
export function ferirInimigo(
  mundo: Mundo,
  autor: number,
  inimigo: Inimigo,
  golpe: Golpe,
  dirX: number,
  dirZ: number,
): void {
  if (inimigo.estado === 'rendido') return;
  const jogador = mundo.jogadores.find(({ id }) => id === autor);
  const atributos = jogador?.atributos ?? NINGUEM;
  const chance = atributos.chanceDeCritico + (jogador && jogador.instinto > 0 ? CRITICO_DO_INSTINTO : 0);
  const critico = sortear(mundo) < chance;
  const dano =
    golpe.dano *
    atributos.dano *
    (golpe.queima ? atributos.danoDeBrasa : 1) *
    (critico ? atributos.danoCritico : 1) *
    (inimigo.marcado > 0 ? DANO_NA_PRESA : 1) *
    aparar(inimigo, dirX, dirZ);
  if (jogador) jogador.emCombate = DURACAO_DA_LUTA;

  if (golpe.queima || golpe.comOleo) {
    // Quem já queima mantém o ritmo do fogo e só ganha mais tempo
    if (inimigo.queimando <= 0) inimigo.proximaQueimadura = INTERVALO_DO_FOGO;
    inimigo.queimando = DURACAO_DO_FOGO * atributos.duracao;
    inimigo.queimandoPor = autor;
  }
  if (golpe.lento) inimigo.lento = Math.max(inimigo.lento, golpe.lento * atributos.duracao);
  if (!golpe.repetido) inimigo.clarao = DURACAO_DO_CLARAO;
  if (perderVida(mundo, autor, inimigo, dano, dirX, dirZ, critico, false)) return;
  alertar(mundo, inimigo);
  // Qualquer golpe cala o canto da Rezadeira e a trompa do Capitão
  if (inimigo.estado === 'cantando' || inimigo.estado === 'tocando') {
    mundo.eventos.push({ tipo: 'calou', x: inimigo.x, z: inimigo.z });
    inimigo.recarga = Math.max(inimigo.recarga, PAUSA_DO_CANTO);
    mudarDeEstado(inimigo, 'recuperando');
  }

  const { peso } = FICHAS[inimigo.tipo];
  if (!golpe.empurrao || peso >= PESO_FIRME) return;
  inimigo.velX = (dirX * golpe.empurrao) / peso;
  inimigo.velZ = (dirZ * golpe.empurrao) / peso;
  inimigo.atordoado = Math.max(inimigo.atordoado, TEMPO_ATORDOADO);
  mudarDeEstado(inimigo, 'perseguindo');
}

/** Responde se o inimigo caiu. */
function perderVida(
  mundo: Mundo,
  autor: number,
  inimigo: Inimigo,
  dano: number,
  dirX: number,
  dirZ: number,
  critico: boolean,
  queimadura: boolean,
): boolean {
  const { x, z, tipo, olharX, olharZ, elite, semSaque, casa } = inimigo;
  if (inimigo.estado === 'rendido') return false;
  inimigo.vida -= dano;
  mundo.eventos.push({ tipo: 'acerto', jogador: autor, x, z, dirX, dirZ, dano, critico, queimadura });
  if (inimigo.vida > 0) return false;
  if (tipo === 'carrasco') {
    render(mundo, inimigo, autor);
    return true;
  }

  mundo.inimigos.splice(mundo.inimigos.indexOf(inimigo), 1);
  mundo.abatidos++;
  mundo.eventos.push({ tipo: 'abate', jogador: autor, inimigo: tipo, x, z, dirX, dirZ, olharX, olharZ, elite, semSaque, casa });
  guardarCorpo(mundo, inimigo);
  despedir(mundo, inimigo);
  const cacador = mundo.jogadores.find(({ id }) => id === inimigo.marcadoPor);
  if (inimigo.marcado > 0 && cacador) ganharSopro(mundo, cacador, SOPRO_DA_PRESA);
  const quemDerrubou = mundo.jogadores.find(({ id }) => id === autor);
  if (quemDerrubou && quemDerrubou.atributos.soproPorMorte > 0) ganharSopro(mundo, quemDerrubou, quemDerrubou.atributos.soproPorMorte);
  return true;
}

/** A Rezadeira só levanta quem caiu há pouco, e ninguém duas vezes. */
function guardarCorpo(mundo: Mundo, { tipo, x, z, casa, elite, semSaque }: Inimigo): void {
  if (elite || semSaque || !['rato', 'espantalho', 'arqueiro', 'lobo'].includes(tipo)) return;
  const { passo, mortos } = mundo;
  mundo.mortos = [...mortos.filter((m) => passo - m.passo < DURACAO_DO_CORPO * PASSOS_POR_SEGUNDO), { tipo, x, z, passo, casa }].slice(-40);
}

/** Quanto as peças aumentam o tamanho das habilidades de alguém. */
export function areaDe({ jogadores }: Mundo, dono: number): number {
  return (jogadores.find(({ id }) => id === dono)?.atributos ?? NINGUEM).area;
}

export function ganharSopro({ eventos }: Mundo, jogador: Jogador, quanto: number): void {
  const ganho = Math.min(quanto, soproMaximo(jogador) - jogador.sopro);
  jogador.sopro += ganho;
  if (ganho >= 1) eventos.push({ tipo: 'sopro', jogador: jogador.id, x: jogador.x, z: jogador.z, quanto: ganho });
}

/** Acerta quem está no arco à frente de um ponto. Abertura de 2π acerta em volta toda. */
export function ferirNoArco(
  mundo: Mundo,
  autor: number,
  golpe: Golpe,
  { x, z, dirX, dirZ, alcance, abertura }: Record<'x' | 'z' | 'dirX' | 'dirZ' | 'alcance' | 'abertura', number>,
): void {
  const limite = abertura >= Math.PI * 2 ? -2 : Math.cos(abertura / 2);
  let restam = LIMITE_DE_ALVOS;
  // De trás para a frente, porque quem cai sai da lista
  for (let i = mundo.inimigos.length - 1; i >= 0 && restam > 0; i--) {
    const inimigo = mundo.inimigos[i]!;
    const dx = inimigo.x - x;
    const dz = inimigo.z - z;
    const distancia = Math.hypot(dx, dz);
    if (distancia > alcance + inimigo.raio) continue;
    const colado = distancia < DISTANCIA_COLADA;
    if (!colado && (dx * dirX + dz * dirZ) / distancia < limite) continue;
    restam--;
    ferirInimigo(mundo, autor, inimigo, golpe, colado ? dirX : dx / distancia, colado ? dirZ : dz / distancia);
  }
}

export function ferirEmVolta(mundo: Mundo, autor: number, golpe: Golpe, x: number, z: number, raio: number): void {
  ferirNoArco(mundo, autor, golpe, { x, z, dirX: 0, dirZ: 1, alcance: raio, abertura: Math.PI * 2 });
}

export function avancarFogo(mundo: Mundo): void {
  for (let i = mundo.inimigos.length - 1; i >= 0; i--) {
    const inimigo = mundo.inimigos[i]!;
    if (inimigo.queimando <= 0) continue;
    inimigo.queimando -= DT;
    inimigo.proximaQueimadura -= DT;
    if (inimigo.proximaQueimadura > 0) continue;
    inimigo.proximaQueimadura += INTERVALO_DO_FOGO;
    const { dano: arma, danoDeBrasa } = mundo.jogadores.find(({ id }) => id === inimigo.queimandoPor)?.atributos ?? NINGUEM;
    const dano = DANO_DO_FOGO * arma * danoDeBrasa * (inimigo.marcado > 0 ? DANO_NA_PRESA : 1);
    perderVida(mundo, inimigo.queimandoPor, inimigo, dano, 0, 0, false, true);
  }
}

/** Um golpe pesado de inimigo que acerta um círculo do chão. */
export function baterNoChao(mundo: Mundo, x: number, z: number, raio: number, dano: number, quem?: Inimigo): void {
  mundo.eventos.push({ tipo: 'impacto', x, z, raio });
  for (const jogador of mundo.jogadores) {
    if (Math.hypot(jogador.x - x, jogador.z - z) < raio + jogador.raio) ferirJogador(mundo, jogador, dano, quem);
  }
}

export function ferirJogador(mundo: Mundo, jogador: Jogador, danoBruto: number, quem?: Inimigo): void {
  const { eventos } = mundo;
  if (jogador.vida <= 0 || jogador.invulneravel > 0) return;
  const { id, x, z } = jogador;
  const inteiro = Math.max(1, Math.round(danoBruto * (jogador.muralha > 0 ? DANO_ATRAS_DA_MURALHA : 1)));
  let dano = inteiro * (1 - jogador.atributos.resistencia);
  jogador.emCombate = DURACAO_DA_LUTA;
  if (quem) beberSangue(quem, dano);

  const absorvido = Math.min(dano, jogador.barreira);
  if (absorvido > 0) {
    jogador.barreira -= absorvido;
    dano -= absorvido;
    eventos.push({ tipo: 'absorvido', jogador: id, x, z, dano: absorvido });
    if (dano === 0) return;
  }

  if (!mundo.imortal) jogador.vida = Math.max(0, jogador.vida - dano);
  eventos.push({ tipo: 'ferido', jogador: id, x, z, dano });
  if (jogador.vida > 0) return;
  jogador.acao = undefined;
  jogador.impulso = undefined;
  jogador.velX = jogador.velZ = 0;
  eventos.push({ tipo: 'queda', jogador: id, x, z });
}
