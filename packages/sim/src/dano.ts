import { alertar } from './acampamentos.ts';
import { LIMITES, NUMEROS, type Soma } from './build.ts';
import { extra, extraNoGolpe, quantosPerto, type Alvo } from './condicoes.ts';
import { DT, LIMITE_DE_ALVOS, PASSOS_POR_SEGUNDO } from './constantes.ts';
import { abalar, INTERVALO_DO_FOGO, prender, queimar } from './estados.ts';
import { forcaDe, FORCA_DE_NINGUEM, prontaDe, type Forca } from './ficha.ts';
import { disparar } from './gatilhos.ts';
import { FICHAS, type Inimigo } from './inimigos.ts';
import { soproMaximo, vidaMaxima, type Jogador } from './jogador.ts';
import { mudarDeEstado } from './locomocao.ts';
import { aparar, beberSangue, despedir } from './modificadores.ts';
import type { Mundo } from './mundo.ts';
import { DURACAO_DO_CORPO } from './rezadeira.ts';
import { render } from './carrasco.ts';
import { ehPoder, type Escolha } from './poderes/cinto.ts';
import { largarPoderes } from './poderes/estado.ts';
import { sortear } from './sorteio.ts';

const TEMPO_ATORDOADO = 0.2;
/** Deste peso para cima, um golpe comum não interrompe o inimigo. */
const PESO_FIRME = 3;
/** Tempo em que o inimigo aparece branco depois de um golpe. */
const DURACAO_DO_CLARAO = 0.1;
/** Colado no jogador, o ângulo não quer dizer nada: o golpe acerta. */
const DISTANCIA_COLADA = 0.5;

const DANO_NA_PRESA = 1.6;
const SOPRO_DA_PRESA = 30;
const CRITICO_DO_INSTINTO = 0.5;
const DANO_ATRAS_DA_MURALHA = 0.35;
/** Segundos até a Rezadeira tentar cantar de novo depois de interrompida. */
const PAUSA_DO_CANTO = 1.5;
/** Segundos sem ferir nem ser ferido até a luta contar como terminada. */
const DURACAO_DA_LUTA = 4;
/** Somando tudo, um golpe nunca vale menos que isto. */
const MENOR_DANO = 0.1;
/** Quem está Abalado voa mais longe. */
const EMPURRAO_NO_ABALADO = 2;
/** O Puxar leva até o meio do golpe em um quinto de segundo, sem passar de uma velocidade. */
const PUXAO = { porMetro: 6, maximo: 11 };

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
  /** Com que força ele saiu. Sem isto, vale a de quem o deu, agora. */
  forca?: Forca;
  /** Leva o alvo para este ponto, em vez de empurrar. `quanto` é a parte do puxão inteiro. */
  puxa?: { x: number; z: number; quanto: number };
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
  const forca = golpe.forca ?? (jogador ? forcaDe(jogador, 'basico') : FORCA_DE_NINGUEM);
  const { atributos, ficha, origem } = forca;
  const pronta = prontaDe(ficha, origem);
  const distancia = jogador ? Math.hypot(inimigo.x - jogador.x, inimigo.z - jogador.z) : Infinity;

  const alvo: Alvo = { inimigo, dirX, dirZ, distancia };
  /** O que só vale agora: o que a força guardou, e o que este inimigo e os que estão em volta mudam. */
  const aMais = (soma: Soma) => (forca.agora[soma] ?? 0) + (jogador && ficha.doGolpe.length > 0 ? extraNoGolpe(mundo, jogador, soma, alvo) : 0);

  const sorteado = sortear(mundo) < chanceDeCritico(mundo, autor, jogador, inimigo, forca, distancia, aMais);
  const critico = sorteado && origem !== 'reacao';
  let soma = atributos.dano;
  if (origem !== 'reacao') {
    soma += forca.soma + aMais('dano') + (pronta ? pronta.dano : ficha.somas.danoDoBasico + aMais('danoDoBasico'));
    if (pronta?.daArma === 'principal') soma += aMais('danoDaPrincipal');
    if (distancia <= NUMEROS.danoDePerto.distancia + inimigo.raio) soma += ficha.somas.danoDePerto + aMais('danoDePerto');
    if (jogador && ficha.tem.has('umSoNome') && quantosPerto(mundo, jogador) > 1) soma += NUMEROS.umSoNome.dano;
    if (ficha.tem.has('pira')) soma += NUMEROS.pira.diretos;
    if (!critico && ficha.tem.has('tudoOuNada')) soma += NUMEROS.tudoOuNada.outros;
  }
  const dano =
    golpe.dano *
    Math.max(MENOR_DANO, soma) *
    forca.fator *
    (pronta?.fator ?? 1) *
    (golpe.queima ? atributos.danoDeBrasa : 1) *
    (critico ? atributos.danoCritico * (1 + aMais('danoCritico')) + (ficha.tem.has('tudoOuNada') ? 1 : 0) : 1) *
    (jogador && doSemRosto(mundo, jogador, forca) ? NUMEROS.semRosto.dano : 1) *
    (inimigo.marcado > 0 ? DANO_NA_PRESA : 1) *
    aparar(inimigo, dirX, dirZ);
  if (jogador && origem !== 'reacao') jogador.emCombate = DURACAO_DA_LUTA;
  if (jogador) renderNoAcerto(mundo, jogador, inimigo, forca, critico, golpe);

  if (golpe.lento) inimigo.lento = Math.max(inimigo.lento, golpe.lento * atributos.duracao);
  if (!golpe.repetido) inimigo.clarao = DURACAO_DO_CLARAO;
  if (perderVida(mundo, autor, inimigo, dano, dirX, dirZ, critico, false, forca)) return;
  deixarEstados(mundo, autor, inimigo, golpe, forca, critico);
  alertar(mundo, inimigo);
  // Qualquer golpe cala o canto da Rezadeira e a trompa do Capitão
  if (inimigo.estado === 'cantando' || inimigo.estado === 'tocando') {
    mundo.eventos.push({ tipo: 'calou', x: inimigo.x, z: inimigo.z });
    inimigo.recarga = Math.max(inimigo.recarga, PAUSA_DO_CANTO);
    mudarDeEstado(inimigo, 'recuperando');
  }

  const { peso } = FICHAS[inimigo.tipo];
  if ((!golpe.empurrao && !golpe.puxa) || peso >= PESO_FIRME) return;
  if (golpe.puxa) {
    const [dx, dz] = [golpe.puxa.x - inimigo.x, golpe.puxa.z - inimigo.z];
    const longe = Math.hypot(dx, dz);
    const rapidez = Math.min(PUXAO.maximo, longe * PUXAO.porMetro) * golpe.puxa.quanto;
    inimigo.velX = longe > 0.05 ? (dx / longe) * rapidez : 0;
    inimigo.velZ = longe > 0.05 ? (dz / longe) * rapidez : 0;
  } else {
    const empurrao = golpe.empurrao! * (pronta?.empurrao ?? 1) * (inimigo.abalado > 0 ? EMPURRAO_NO_ABALADO : 1);
    inimigo.velX = (dirX * empurrao) / peso;
    inimigo.velZ = (dirZ * empurrao) / peso;
  }
  inimigo.atordoado = Math.max(inimigo.atordoado, TEMPO_ATORDOADO);
  mudarDeEstado(inimigo, 'perseguindo');
}

/** O golpe que sai das sombras: todos os que ele pega no mesmo instante levam o triplo, e a conta recomeça. */
function doSemRosto({ passo }: Mundo, jogador: Jogador, { ficha, origem, uso }: Forca): boolean {
  if (origem === 'reacao' || !ficha.tem.has('semRosto')) return false;
  if (uso.semRosto === passo) return true;
  if (jogador.semRosto < NUMEROS.semRosto.espera) return false;
  jogador.semRosto = 0;
  uso.semRosto = passo;
  return true;
}

function chanceDeCritico(
  mundo: Mundo, autor: number, jogador: Jogador | undefined, inimigo: Inimigo, { atributos, ficha, origem }: Forca, distancia: number, aMais: (soma: Soma) => number,
): number {
  if (ficha.tem.has('luzEmprestada') || (jogador && ficha.tem.has('semRosto') && jogador.semDano < NUMEROS.semRosto.semCritico)) return 0;
  let chance = atributos.chanceDeCritico + aMais('critico') + (jogador && jogador.instinto > 0 ? CRITICO_DO_INSTINTO : 0);
  if (origem === 'basico') chance += ficha.somas.criticoDoBasico;
  if (distancia !== Infinity && distancia > NUMEROS.criticoDeLonge.distancia) chance += ficha.somas.criticoDeLonge;
  if (ficha.tem.has('olhoDoTemporal') && mundo.zonas.some((z) => z.tipo === 'temporal' && z.dono === autor && Math.hypot(inimigo.x - z.x, inimigo.z - z.z) < z.raio)) {
    chance += NUMEROS.olhoDoTemporal.critico;
  }
  // As peças podem passar do limite sozinhas; o resto não empurra para além dele
  return Math.min(chance, Math.max(LIMITES.critico, atributos.chanceDeCritico));
}

/** O que acertar devolve a quem golpeou. */
function renderNoAcerto(mundo: Mundo, jogador: Jogador, inimigo: Inimigo, { origem, ficha, uso }: Forca, critico: boolean, { queima }: Golpe): void {
  if (critico) disparar(mundo, jogador, 'critico', { onde: inimigo });
  if (origem === 'basico') {
    if (!uso.acertou) {
      uso.acertou = true;
      disparar(mundo, jogador, 'acertar', { onde: inimigo });
    }
    if (ficha.tem.has('contraCorte') && inimigo.estado === 'preparando') devolverSopro(mundo, jogador, NUMEROS.contraCorte.sopro);
    if (!queima) return;
    if (ficha.tem.has('calorGuardado')) devolverSopro(mundo, jogador, NUMEROS.calorGuardado.sopro);
    if (ficha.tem.has('brasaViva') && inimigo.queimando > 0) cortarRecarga(jogador, 'esfera', NUMEROS.brasaViva.recarga);
  } else if (origem === 'flechaDividida' && critico && ficha.tem.has('boaMira') && uso.cortou < NUMEROS.boaMira.maximo - 0.01) {
    uso.cortou += NUMEROS.boaMira.recarga;
    cortarRecarga(jogador, 'flechaDividida', NUMEROS.boaMira.recarga);
  }
}

export function cortarRecarga({ usos, ficha, poderes }: Jogador, id: Escolha, segundos: number): void {
  if (ehPoder(id)) {
    const uso = poderes.usos[id];
    if (uso) uso.recarga = Math.max(0, uso.recarga - segundos);
    return;
  }
  if (usos[id].cargas < ficha.habilidades[id].cargas) usos[id].recarga = Math.max(0, usos[id].recarga - segundos);
}

function deixarEstados(mundo: Mundo, autor: number, inimigo: Inimigo, { queima, comOleo }: Golpe, forca: Forca, critico: boolean): void {
  const { ficha, origem, uso } = forca;
  const pronta = prontaDe(ficha, origem);
  const abala = (pronta?.abala ?? 0) + (critico && ficha.tem.has('golpeDeAr') ? 1 : 0);
  if (abala > 0) abalar(mundo, autor, inimigo, forca, abala);
  if (pronta && pronta.prende > 0 && !uso.prendeu) {
    uso.prendeu = true;
    prender(mundo, autor, inimigo, forca, { fontes: pronta.prende });
  }
  const fontes = Number(Boolean(queima || comOleo)) + (pronta?.queima ?? 0);
  if (fontes > 0) queimar(mundo, autor, inimigo, forca, { fontes });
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
  forca?: Forca,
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
  if (quemDerrubou) renderNaQueda(mundo, quemDerrubou, inimigo, forca);
  return true;
}

/** O que a árvore e os entalhes dão a quem deu o último golpe. O fogo derruba sem força: não é de nenhuma habilidade. */
function renderNaQueda(mundo: Mundo, jogador: Jogador, inimigo: Inimigo, forca: Forca | undefined): void {
  const { tem } = jogador.ficha;
  const deReacao = forca?.origem === 'reacao';
  disparar(mundo, jogador, 'derrubar', { onde: inimigo, deReacao });
  // A última queimadura chega quando o fogo acaba: quem cai por ela também caiu Queimando
  if (inimigo.queimando > 0 || !forca) {
    disparar(mundo, jogador, 'derrubarQueimando', { onde: inimigo, deReacao });
    if (tem.has('cinzaQuente')) devolverSopro(mundo, jogador, NUMEROS.cinzaQuente.sopro);
    // O fogo que já passou uma vez não passa de novo, nem o que nasceu de uma reação
    if (tem.has('fagulha') && !inimigo.fogoPassado && !inimigo.fogoDePalha && !deReacao) {
      mundo.reacoes.push({ tipo: 'fagulha', autor: jogador.id, fogo: inimigo.fogo, x: inimigo.x, z: inimigo.z, de: inimigo.id });
    }
  }
  if (tem.has('ultimaSeiva') && jogador.vida > 0) {
    const cura = Math.min(NUMEROS.ultimaSeiva.cura * jogador.atributos.curaRecebida, jogador.folgaDeCura, vidaMaxima(jogador) - jogador.vida);
    jogador.folgaDeCura -= Math.max(0, cura);
    jogador.vida += Math.max(0, cura);
  }
  if (!forca || forca.origem === 'basico' || forca.origem === 'reacao') return;
  const { origem, uso, ficha } = forca;
  uso.derrubados++;
  if (prontaDe(ficha, origem)?.entalhes.has('colher')) devolverSopro(mundo, jogador, 3);
  if (origem === 'corteQueAvanca' && ficha.tem.has('embalo') && uso.derrubados === NUMEROS.embalo.derrubados) {
    jogador.usos.corteQueAvanca.recarga *= NUMEROS.embalo.recarga;
  }
}

/** O que a árvore e os entalhes devolvem tem um limite por segundo, menos o que já é raro. */
export function devolverSopro(mundo: Mundo, jogador: Jogador, quanto: number, raro = false): void {
  if (raro) return ganharSopro(mundo, jogador, quanto);
  const cabe = Math.min(quanto, jogador.folgaDeSopro);
  if (cabe <= 0) return;
  jogador.folgaDeSopro -= cabe;
  ganharSopro(mundo, jogador, cabe);
}

/** A Rezadeira só levanta quem caiu há pouco, e ninguém duas vezes. */
function guardarCorpo(mundo: Mundo, { tipo, x, z, casa, elite, semSaque }: Inimigo): void {
  if (elite || semSaque || !['rato', 'espantalho', 'arqueiro', 'lobo'].includes(tipo)) return;
  const { passo, mortos } = mundo;
  mundo.mortos = [...mortos.filter((m) => passo - m.passo < DURACAO_DO_CORPO * PASSOS_POR_SEGUNDO), { tipo, x, z, passo, casa }].slice(-40);
}

export function ganharSopro({ eventos }: Mundo, jogador: Jogador, quanto: number): void {
  const ganho = Math.min(quanto, soproMaximo(jogador) - jogador.sopro);
  jogador.sopro += ganho;
  if (ganho >= 1) eventos.push({ tipo: 'sopro', jogador: jogador.id, x: jogador.x, z: jogador.z, quanto: ganho });
}

/** Acerta quem está no arco à frente de um ponto, menos os da lista. Abertura de 2π acerta em volta toda. Responde quem foi ferido. */
export function ferirNoArco(
  mundo: Mundo,
  autor: number,
  golpe: Golpe,
  { x, z, dirX, dirZ, alcance, abertura }: Record<'x' | 'z' | 'dirX' | 'dirZ' | 'alcance' | 'abertura', number>,
  menos: readonly number[] = [],
): number[] {
  const feridos: number[] = [];
  const limite = abertura >= Math.PI * 2 ? -2 : Math.cos(abertura / 2);
  let restam = LIMITE_DE_ALVOS;
  // De trás para a frente, porque quem cai sai da lista
  for (let i = mundo.inimigos.length - 1; i >= 0 && restam > 0; i--) {
    const inimigo = mundo.inimigos[i]!;
    if (menos.includes(inimigo.id)) continue;
    const dx = inimigo.x - x;
    const dz = inimigo.z - z;
    const distancia = Math.hypot(dx, dz);
    if (distancia > alcance + inimigo.raio) continue;
    const colado = distancia < DISTANCIA_COLADA;
    if (!colado && (dx * dirX + dz * dirZ) / distancia < limite) continue;
    restam--;
    feridos.push(inimigo.id);
    ferirInimigo(mundo, autor, inimigo, golpe, colado ? dirX : dx / distancia, colado ? dirZ : dz / distancia);
  }
  return feridos;
}

export function ferirEmVolta(mundo: Mundo, autor: number, golpe: Golpe, x: number, z: number, raio: number, menos?: readonly number[]): number[] {
  return ferirNoArco(mundo, autor, golpe, { x, z, dirX: 0, dirZ: 1, alcance: raio, abertura: Math.PI * 2 }, menos);
}

export function avancarFogo(mundo: Mundo): void {
  for (let i = mundo.inimigos.length - 1; i >= 0; i--) {
    const inimigo = mundo.inimigos[i]!;
    if (inimigo.queimando <= 0) continue;
    const passou = DT * (inimigo.fogoDePalha ? NUMEROS.fogoDePalha.ritmo : 1);
    inimigo.queimando -= passou;
    inimigo.proximaQueimadura -= passou;
    if (inimigo.proximaQueimadura > 0) continue;
    inimigo.proximaQueimadura += INTERVALO_DO_FOGO;
    const dano = inimigo.fogo * (inimigo.marcado > 0 ? DANO_NA_PRESA : 1);
    perderVida(mundo, inimigo.queimandoPor, inimigo, dano, 0, 0, false, true);
  }
}

/** Um golpe pesado de inimigo que acerta um círculo do chão. */
export function baterNoChao(mundo: Mundo, x: number, z: number, raio: number, dano: number, quem?: Inimigo): void {
  mundo.eventos.push({ tipo: 'impacto', x, z, raio });
  for (const jogador of mundo.jogadores) {
    if (Math.hypot(jogador.x - x, jogador.z - z) < raio + jogador.raio) ferirJogador(mundo, jogador, dano, quem, true);
  }
}

/** O aviso é a marca no chão que veio antes do ataque. */
export function ferirJogador(mundo: Mundo, jogador: Jogador, danoBruto: number, quem?: Inimigo, comAviso = false): void {
  const { eventos } = mundo;
  if (jogador.vida <= 0 || jogador.invulneravel > 0) return;
  const { id, x, z } = jogador;
  const inteiro = Math.max(1, Math.round(danoBruto * (jogador.muralha > 0 ? DANO_ATRAS_DA_MURALHA : 1)));
  const aMais = extra(jogador, 'defesa') + extraNoGolpe(mundo, jogador, 'defesa');
  let dano = inteiro * (1 - Math.min(LIMITES.defesa, jogador.atributos.resistencia + aMais)) * defesaDaArvore(jogador, comAviso);
  jogador.semDano = 0;
  jogador.semRosto = 0;
  jogador.emCombate = DURACAO_DA_LUTA;
  if (quem) beberSangue(quem, dano);

  const absorvido = Math.min(dano, jogador.barreira);
  if (absorvido > 0) {
    jogador.barreira -= absorvido;
    dano -= absorvido;
    eventos.push({ tipo: 'absorvido', jogador: id, x, z, dano: absorvido });
    if (dano === 0) return;
  }

  const salva = jogador.ficha.tem.has('aindaNao') && jogador.esperaDoAindaNao === 0 && dano >= jogador.vida;
  if (!mundo.imortal) jogador.vida = Math.max(salva ? 1 : 0, jogador.vida - dano);
  eventos.push({ tipo: 'ferido', jogador: id, x, z, dano });
  if (salva && !mundo.imortal) {
    jogador.esperaDoAindaNao = NUMEROS.aindaNao.espera;
    // Sem isto, o golpe do inimigo ao lado, no mesmo instante, derrubaria assim mesmo
    jogador.invulneravel = Math.max(jogador.invulneravel, NUMEROS.aindaNao.folga);
    eventos.push({ tipo: 'reacao', qual: 'escudo', x, z, paraX: x, paraZ: z, raio: jogador.raio });
  }
  if (jogador.vida > 0) return disparar(mundo, jogador, 'levarDano');
  jogador.acao = undefined;
  jogador.impulso = undefined;
  jogador.ecos = [];
  largarPoderes(jogador);
  jogador.velX = jogador.velZ = 0;
  eventos.push({ tipo: 'queda', jogador: id, x, z });
}

function defesaDaArvore({ ficha: { somas, tem }, parado }: Jogador, comAviso: boolean): number {
  const noChao = tem.has('meuChao') && parado >= NUMEROS.meuChao.espera ? 1 - NUMEROS.meuChao.defesa : 1;
  return noChao * (tem.has('plantado') ? 1 - NUMEROS.plantado.defesa : 1) * (comAviso ? 1 - somas.defesaDeAvisos : 1);
}
