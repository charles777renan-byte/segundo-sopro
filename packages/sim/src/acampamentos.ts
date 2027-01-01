import { DT, PASSOS_POR_SEGUNDO } from './constantes.ts';
import { FICHAS, surgir, type Inimigo, type TipoDeInimigo } from './inimigos.ts';
import type { Jogador } from './jogador.ts';
import { frear, irPara, mudarDeEstado, olharPara } from './locomocao.ts';
import { TODOS_OS_MODIFICADORES, type Modificador } from './modificadores.ts';
import type { Mundo } from './mundo.ts';
import { sortear } from './sorteio.ts';
import { obstaculosPerto } from './vizinhanca.ts';

/** Um lugar com inimigos que o guardam, em uma região aberta. */
export interface FichaDeAcampamento {
  nome: string;
  x: number;
  z: number;
  raio: number;
  inimigos: Partial<Record<TipoDeInimigo, number>>;
  /** Quantos deles são elites. */
  elites: number;
  /** O tipo do elite. Sem isto, é um dos presentes. */
  tipoDoElite?: TipoDeInimigo;
}
export interface Acampamento extends FichaDeAcampamento {
  /** O passo em que o último caiu. Zero enquanto há alguém. */
  limpoEm: number;
}

/** Mais longe que isto de todos os jogadores, ninguém pensa. É mais do que a tela mostra. */
const DORME_ALEM_DE = 58;
const SEGUNDOS_PARA_VOLTAR = 240;
/** Ninguém nasce na frente de quem está olhando. */
const LONGE_PARA_VOLTAR = 30;
/** Distância em que percebem alguém. */
const VISTA = 11.5;
const VISTA_DE_LONGE = 13.5;
/** O espantalho só se mexe se lhe derem as costas ou chegarem perto demais. */
const VISTA_DO_ESPANTALHO = 3.6;
/** Quem percebe avisa quem está a esta distância. */
const GRITO = 9;
/** Metros do lugar dele até desistir. */
const COLEIRA = 36;
const PRESSA_DA_VOLTA = 1.25;
const MAXIMO_VOLTANDO = 9;
const CURA_DA_VOLTA = 0.35;
const PASSOS_ENTRE_CONFERENCIAS = 6;
const VIDA_DO_ELITE = 3.2;
const FORCA_DO_ELITE = 1.25;

export function criarAcampamentos(fichas: readonly FichaDeAcampamento[]): Acampamento[] {
  return fichas.map((ficha) => ({ ...ficha, limpoEm: 0 }));
}

/** Põe cada um no seu lugar, espalhados pelo acampamento. */
export function povoar(mundo: Mundo, qual: number): void {
  const acampamento = mundo.acampamentos[qual]!;
  acampamento.limpoEm = 0;
  const tipos = Object.entries(acampamento.inimigos).flatMap(([tipo, quantos]) => new Array<TipoDeInimigo>(quantos).fill(tipo as TipoDeInimigo));
  tipos.forEach((tipo, i) => nascerEm(mundo, acampamento, qual, tipo, i, tipos.length));
  for (let i = 0; i < acampamento.elites; i++) {
    const tipo = acampamento.tipoDoElite ?? tipos[Math.floor(sortear(mundo) * tipos.length)]!;
    promover(mundo, nascerEm(mundo, acampamento, qual, tipo, -1, tipos.length));
  }
}

/** Alguém precisa deste lugar cheio: se está vazio, ele volta assim que ninguém estiver olhando. */
export function apressarVolta(mundo: Mundo, qual: number): void {
  const acampamento = mundo.acampamentos[qual];
  if (acampamento && acampamento.limpoEm > 0) acampamento.limpoEm = mundo.passo - SEGUNDOS_PARA_VOLTAR * PASSOS_POR_SEGUNDO;
}

function nascerEm(mundo: Mundo, { x, z, raio }: Acampamento, casa: number, tipo: TipoDeInimigo, i: number, quantos: number): Inimigo {
  const corpo = FICHAS[tipo].raio;
  let [ondeX, ondeZ] = [x, z];
  // Uma espiral espalha por igual; quem cairia em uma parede tenta o lugar ao lado
  for (let tentativa = 0; tentativa < 24; tentativa++) {
    const angulo = (i + 1) * 2.39996 + tentativa * 1.3 + sortear(mundo) * 0.5;
    const longe = i < 0 ? tentativa * 0.4 : raio * Math.sqrt((i + 0.6) / quantos) * (1 - tentativa * 0.02);
    [ondeX, ondeZ] = [x + Math.cos(angulo) * longe, z + Math.sin(angulo) * longe];
    if (cabe(mundo, ondeX, ondeZ, corpo + 0.1)) break;
  }
  const angulo = sortear(mundo) * Math.PI * 2;
  return surgir(mundo, tipo, ondeX, ondeZ, {
    casa,
    estado: 'vigiando',
    olharX: Math.sin(angulo),
    olharZ: Math.cos(angulo),
    espera: sortear(mundo) * 4,
  });
}

export function cabe({ arena }: Pick<Mundo, 'arena'>, x: number, z: number, folga: number): boolean {
  if (Math.abs(x) > arena.meiaLargura - folga || Math.abs(z) > arena.meiaProfundidade - folga) return false;
  return !obstaculosPerto(arena, x, z).some((o) => Math.abs(x - o.x) < o.meiaLargura + folga && Math.abs(z - o.z) < o.meiaProfundidade + folga);
}

/** Transforma alguém em elite. O Capitão já é forte: ganha só os modificadores. */
export function promover(mundo: Mundo, inimigo: Inimigo, quantos = inimigo.tipo === 'capitao' && sortear(mundo) < 0.4 ? 2 : 1): void {
  const sobram = [...TODOS_OS_MODIFICADORES];
  const modificadores: Modificador[] = [];
  for (let i = 0; i < quantos; i++) modificadores.push(...sobram.splice(Math.floor(sortear(mundo) * sobram.length), 1));
  const vezes = inimigo.tipo === 'capitao' ? 1 : VIDA_DO_ELITE;
  Object.assign(inimigo, { elite: true, modificadores, forca: inimigo.forca * FORCA_DO_ELITE });
  inimigo.vida = inimigo.vidaMaxima *= vezes;
}

/** Quem dorme, quem acorda e quando um acampamento volta. */
export function avancarAcampamentos(mundo: Mundo): void {
  const { acampamentos, inimigos, jogadores, passo, eventos } = mundo;
  if (acampamentos.length === 0 || passo % PASSOS_ENTRE_CONFERENCIAS !== 0) return;
  const vivos = new Array<number>(acampamentos.length).fill(0);
  const maisPerto = (x: number, z: number) => Math.min(...jogadores.map((j) => Math.hypot(j.x - x, j.z - z)), Infinity);

  for (const inimigo of inimigos) {
    if (inimigo.casa < 0) continue;
    // Chamados e levantados não seguram o acampamento
    if (!inimigo.semSaque) vivos[inimigo.casa]!++;
    inimigo.dormindo = maisPerto(inimigo.x, inimigo.z) > DORME_ALEM_DE;
    if (inimigo.dormindo && inimigo.estado !== 'vigiando') voltarDeVez(inimigo);
  }
  acampamentos.forEach((acampamento, i) => {
    if (vivos[i]! > 0) return;
    if (acampamento.limpoEm === 0) {
      acampamento.limpoEm = passo;
      const { x, z } = acampamento;
      eventos.push({ tipo: 'limpo', acampamento: i, x, z });
      return;
    }
    const descansou = passo - acampamento.limpoEm >= SEGUNDOS_PARA_VOLTAR * PASSOS_POR_SEGUNDO;
    if (descansou && maisPerto(acampamento.x, acampamento.z) - acampamento.raio >= LONGE_PARA_VOLTAR) povoar(mundo, i);
  });
}

function voltarDeVez(inimigo: Inimigo): void {
  const { larX: x, larZ: z, vidaMaxima: vida } = inimigo;
  Object.assign(inimigo, { x, z, xAnterior: x, zAnterior: z, vida, velX: 0, velZ: 0, queimando: 0 });
  mudarDeEstado(inimigo, 'vigiando');
}

/** Acorda alguém e quem está perto dele no mesmo acampamento. */
export function alertar(mundo: Mundo, inimigo: Inimigo): void {
  acordar(inimigo);
  if (inimigo.casa < 0) return;
  for (const outro of mundo.inimigos) {
    if (outro.casa !== inimigo.casa || outro.estado !== 'vigiando' || outro.tipo === 'espantalho') continue;
    if (Math.hypot(outro.x - inimigo.x, outro.z - inimigo.z) < GRITO) acordar(outro);
  }
}

function acordar(inimigo: Inimigo): void {
  if (inimigo.estado === 'vigiando' || inimigo.estado === 'voltando') mudarDeEstado(inimigo, 'perseguindo');
}

/** Responde se ele está ocupado com o acampamento, e não com o jogador. */
export function cuidarDoLugar(mundo: Mundo, inimigo: Inimigo, jogador: Jogador | undefined): boolean {
  if (inimigo.casa < 0) return false;
  const { estado, larX, larZ } = inimigo;
  const doLar = Math.hypot(inimigo.x - larX, inimigo.z - larZ);

  if (estado === 'vigiando') {
    if (jogador && percebe(inimigo, jogador)) {
      alertar(mundo, inimigo);
      return false;
    }
    rondar(mundo, inimigo, doLar);
    return true;
  }
  if (estado === 'voltando') {
    inimigo.vida = Math.min(inimigo.vidaMaxima, inimigo.vida + inimigo.vidaMaxima * CURA_DA_VOLTA * DT);
    if (doLar < 1.2) mudarDeEstado(inimigo, 'vigiando');
    else if (inimigo.tempo > MAXIMO_VOLTANDO) voltarDeVez(inimigo);
    else irPara(inimigo, larX, larZ, FICHAS[inimigo.tipo].velocidade * PRESSA_DA_VOLTA);
    return true;
  }
  const desistiu = !jogador || jogador.vida <= 0 || (doLar > COLEIRA && inimigo.provocado <= 0);
  if (estado !== 'perseguindo' || !desistiu) return false;
  mudarDeEstado(inimigo, 'voltando');
  return true;
}

function percebe(inimigo: Inimigo, { x, z, olharX, olharZ, vida }: Jogador): boolean {
  if (vida <= 0) return false;
  const [dx, dz] = [inimigo.x - x, inimigo.z - z];
  const distancia = Math.hypot(dx, dz);
  if (inimigo.tipo === 'espantalho') {
    const deCostas = dx * olharX + dz * olharZ < 0;
    return distancia < VISTA_DO_ESPANTALHO || (deCostas && distancia < VISTA * 0.75);
  }
  return distancia < (['arqueiro', 'choro', 'lobo'].includes(inimigo.tipo) ? VISTA_DE_LONGE : VISTA);
}

/** Passos curtos em volta do lugar dele, para o acampamento parecer vivo. */
function rondar(mundo: Mundo, inimigo: Inimigo, doLar: number): void {
  if (inimigo.tipo === 'espantalho' && doLar < 1.2) return frear(inimigo);
  if (inimigo.espera <= 0) {
    inimigo.espera = 2.5 + sortear(mundo) * 5;
    const angulo = sortear(mundo) * Math.PI * 2;
    inimigo.alvoX = inimigo.larX + Math.cos(angulo) * 1.6;
    inimigo.alvoZ = inimigo.larZ + Math.sin(angulo) * 1.6;
    inimigo.tempo = 0;
  }
  const falta = Math.hypot(inimigo.alvoX - inimigo.x, inimigo.alvoZ - inimigo.z);
  if (inimigo.tempo > 1.6 || falta < 0.3 || (inimigo.alvoX === 0 && inimigo.alvoZ === 0)) return frear(inimigo);
  irPara(inimigo, inimigo.alvoX, inimigo.alvoZ, FICHAS[inimigo.tipo].velocidade * 0.3);
  olharPara(inimigo, inimigo.alvoX, inimigo.alvoZ);
}
