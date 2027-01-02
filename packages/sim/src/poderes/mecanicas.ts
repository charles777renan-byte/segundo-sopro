import { DT } from '../constantes.ts';
import { ferirEmVolta, ferirInimigo, ferirNoArco, type Golpe } from '../dano.ts';
import { prender } from '../estados.ts';
import { forcaDe, FORCA_DE_NINGUEM, type Forca } from '../ficha.ts';
import { FICHAS, type Inimigo } from '../inimigos.ts';
import { vidaMaxima, type Jogador } from '../jogador.ts';
import { resolverParedes } from '../colisao.ts';
import type { Mundo } from '../mundo.ts';
import { DEIXA_VOAR } from '../arena.ts';
import { obstaculosPerto } from '../vizinhanca.ts';
import { criarEnte, doJogador, type Ente, type EventoDePoder, type Origem, type Poderes } from './estado.ts';
import { DOS_PODERES as N, type IdDePoder } from './fichas.ts';

// O que cada poder faz. Todos recebem uma origem, e não quem joga: é o que deixa a sombra repetir qualquer um.

const VOLTA = Math.PI * 2;
/** Deste peso para cima, ninguém é arrastado nem trocado de lugar. */
const PESADO = 3;

type Ponto = { x: number; z: number };
type TipoSimples = Extract<EventoDePoder, { raio: number }>['tipo'];

function contar({ eventos }: Poderes, tipo: TipoSimples, { x, z }: Ponto, raio = 0, dirX = 0, dirZ = 0): void {
  eventos.push({ tipo, x, z, raio, dirX, dirZ });
}

const distancia = (a: Ponto, b: Ponto): number => Math.hypot(a.x - b.x, a.z - b.z);
const deQuem = (mundo: Mundo, id: number): Jogador | undefined => mundo.jogadores.find((j) => j.id === id);
const vivo = (mundo: Mundo, id: number): Inimigo | undefined => mundo.inimigos.find((i) => i.id === id && i.estado !== 'rendido');

/** Sem crítico e sem a árvore de hoje: os poderes ainda não conhecem os pontos dela. */
function forca(mundo: Mundo, dono: number, fator: number): Forca {
  const jogador = deQuem(mundo, dono);
  return { ...(jogador ? forcaDe(jogador, 'reacao') : FORCA_DE_NINGUEM), fator };
}

function maisPerto(mundo: Mundo, ponto: Ponto, raio: number, menos?: (i: Inimigo) => boolean): Inimigo | undefined {
  let [perto, menor]: [Inimigo | undefined, number] = [undefined, raio];
  for (const inimigo of mundo.inimigos) {
    if (inimigo.estado === 'rendido' || menos?.(inimigo)) continue;
    const longe = distancia(inimigo, ponto) - inimigo.raio;
    if (longe <= menor) [perto, menor] = [inimigo, longe];
  }
  return perto;
}

/** O ponto da mira, sem passar do alcance. */
function naMira({ x, z, miraX, miraZ }: Origem, alcance: number): Ponto {
  const [dx, dz] = [miraX - x, miraZ - z];
  const longe = Math.hypot(dx, dz);
  const quanto = longe > alcance ? alcance / longe : 1;
  return { x: x + dx * quanto, z: z + dz * quanto };
}

function atordoar(inimigo: Inimigo, tempo: number): void {
  if (FICHAS[inimigo.tipo].peso < PESADO) inimigo.atordoado = Math.max(inimigo.atordoado, tempo);
}

// --- Começar -----------------------------------------------------------------------------------------

/** Põe o poder no mundo. Responde se ele saiu: o que não achou alvo não gasta nada. */
export function soltar(mundo: Mundo, poderes: Poderes, dono: number, id: IdDePoder, origem: Origem, nivel = 0): boolean {
  const { x, z, dirX, dirZ, fator } = origem;
  switch (id) {
    case 'corvos': {
      const meus = poderes.entes.filter((e) => e.tipo === 'corvo' && e.dono === dono && e.fator === fator);
      const n = N.corvos;
      for (const corvo of meus) corvo.fase = 3;
      for (let i = 0; i < n.quantos; i++) {
        criarEnte(poderes, 'corvo', dono, x, z, { duracao: n.duracao, fator, deX: i / n.quantos, espera: 0.5 + i * 0.16 });
      }
      return true;
    }
    case 'semente': {
      const alvo = naMira(origem, N.semente.alcance);
      const minhas = poderes.entes.filter((e) => e.tipo === 'semente' && e.dono === dono);
      if (minhas.length >= 8) minhas[0]!.duracao = 0;
      criarEnte(poderes, 'semente', dono, alvo.x, alvo.z, { duracao: N.semente.duracao, fator, deX: x, deZ: z });
      return true;
    }
    case 'sino': {
      const alvo = { ...naMira(origem, N.sino.alcance), raio: 0.6 };
      resolverParedes(alvo, mundo.arena);
      for (const e of poderes.entes) if (e.tipo === 'sino' && e.dono === dono && e.fator === fator) e.duracao = Math.min(e.duracao, e.tempo);
      criarEnte(poderes, 'sino', dono, alvo.x, alvo.z, { duracao: N.sino.duracao, fator, espera: 0.5, raio: 0.6 });
      return true;
    }
    case 'aurora': {
      const n = N.aurora;
      const [comprimento, largura] = [n.alcance[nivel]!, n.largura[nivel]!];
      ferirNaLinha(mundo, dono, origem, comprimento, largura, { dano: n.dano[nivel]!, empurrao: 5 + nivel * 3, forca: forca(mundo, dono, fator) });
      poderes.eventos.push({ tipo: 'feixe', x, z, dirX, dirZ, comprimento, largura, nivel });
      if (nivel === 2) criarEnte(poderes, 'racha', dono, x, z, { duracao: n.racha, fator, velX: dirX, velZ: dirZ, raio: largura, deX: comprimento });
      return true;
    }
    case 'poco': {
      const alvo = naMira(origem, N.poco.alcance);
      criarEnte(poderes, 'poco', dono, alvo.x, alvo.z, { duracao: N.poco.duracao, fator, raio: N.poco.raio });
      return true;
    }
    case 'lua':
      criarEnte(poderes, 'lua', dono, x + dirX * 0.8, z + dirZ * 0.8, {
        duracao: N.lua.duracao, fator, raio: N.lua.raio, velX: dirX * N.lua.velocidade, velZ: dirZ * N.lua.velocidade,
      });
      return true;
    case 'fio':
      return correrOFio(mundo, poderes, dono, origem);
    case 'troca':
      return trocarDeLugar(mundo, poderes, dono, origem);
    case 'pele': {
      // A sombra não se transforma: ela só repete o que sai das mãos
      if (fator < 1) return true;
      doJogador(poderes, dono).lobo = N.pele.duracao;
      contar(poderes, 'virouLobo', origem);
      return true;
    }
    case 'sombra':
      if (fator < 1) return true;
      doJogador(poderes, dono).sombra = N.sombra.duracao;
      return true;
    default:
      return true;
  }
}

function ferirNaLinha(mundo: Mundo, dono: number, { x, z, dirX, dirZ }: Pick<Origem, 'x' | 'z' | 'dirX' | 'dirZ'>, comprimento: number, largura: number, golpe: Golpe): void {
  for (const inimigo of [...mundo.inimigos]) {
    const [dx, dz] = [inimigo.x - x, inimigo.z - z];
    const aoLongo = dx * dirX + dz * dirZ;
    const aoLado = dx * dirZ - dz * dirX;
    if (aoLongo < -0.3 || aoLongo > comprimento + inimigo.raio || Math.abs(aoLado) > largura + inimigo.raio) continue;
    // Quem está na beirada do feixe é jogado para o lado dele
    const abre = Math.sign(aoLado) * 0.6;
    ferirInimigo(mundo, dono, inimigo, golpe, dirX + dirZ * abre, dirZ - dirX * abre);
  }
}

function correrOFio(mundo: Mundo, poderes: Poderes, dono: number, origem: Origem): boolean {
  const n = N.fio;
  const primeiro = maisPerto(mundo, naMira(origem, n.alcance), n.mira);
  if (!primeiro) return false;
  const quem = new Map<number, number>();
  let onde: Inimigo = primeiro;
  quem.set(onde.id, onde.vida);
  while (quem.size < n.alvos) {
    const proximo = maisPerto(mundo, onde, n.salto, (i) => quem.has(i.id));
    if (!proximo) break;
    quem.set(proximo.id, proximo.vida);
    onde = proximo;
  }
  // O raio corre de um em um; só depois os fios amarram todos
  criarEnte(poderes, 'fio', dono, origem.x, origem.z, { duracao: quem.size * n.entre + n.preso, fator: origem.fator, quem });
  return true;
}

function trocarDeLugar(mundo: Mundo, poderes: Poderes, dono: number, origem: Origem): boolean {
  const n = N.troca;
  const jogador = deQuem(mundo, dono);
  const alvo = maisPerto(mundo, naMira(origem, n.alcance), n.mira, (i) => FICHAS[i.tipo].peso >= PESADO);
  if (!alvo || !jogador) return false;
  const [x, z] = [alvo.x, alvo.z];
  const daqui = { x: origem.x, z: origem.z };
  Object.assign(alvo, { x: daqui.x, z: daqui.z, xAnterior: daqui.x, zAnterior: daqui.z, velX: 0, velZ: 0 });
  resolverParedes(alvo, mundo.arena);
  atordoar(alvo, n.tonto);
  if (origem.fator === 1) {
    Object.assign(jogador, { x, z, xAnterior: x, zAnterior: z, impulso: undefined, preso: 0 });
    jogador.invulneravel = Math.max(jogador.invulneravel, 0.3);
    resolverParedes(jogador, mundo.arena);
  }
  criarEnte(poderes, 'vacuo', dono, daqui.x, daqui.z, { duracao: n.espera, fator: origem.fator, raio: n.raio, deX: x, deZ: z });
  return true;
}

// --- Segurar e ligar ---------------------------------------------------------------------------------

/** A boca do forno cresce enquanto se segura. */
export const alcanceDoForno = (tempo: number): number => N.forno.alcance + N.forno.cresce * Math.min(1, tempo / N.forno.tempoDeCrescer);

export function soprarOForno(mundo: Mundo, dono: number, { x, z, dirX, dirZ, fator }: Origem, tempo: number): void {
  const golpe: Golpe = { dano: N.forno.dano, queima: true, repetido: true, empurrao: 1.2, forca: forca(mundo, dono, fator) };
  ferirNoArco(mundo, dono, golpe, { x, z, dirX, dirZ, alcance: alcanceDoForno(tempo), abertura: N.forno.abertura });
}

/** O frio se junta em quem fica perto; quem junta demais vira gelo, e o gelo quebra com qualquer golpe. */
export function avancarFrio(mundo: Mundo, poderes: Poderes): void {
  const n = N.inverno;
  const donos = mundo.jogadores.filter((j) => j.vida > 0 && poderes.de[j.id]?.inverno);
  for (const inimigo of [...mundo.inimigos]) {
    const dentro = donos.find((j) => distancia(j, inimigo) <= n.raio + inimigo.raio);
    let frio = poderes.frio.get(inimigo.id);
    if (!frio) {
      if (!dentro) continue;
      poderes.frio.set(inimigo.id, (frio = { quanto: 0, gelo: 0, vida: inimigo.vida, folga: 0, x: inimigo.x, z: inimigo.z }));
    }
    if (frio.gelo > 0) {
      const apanhou = inimigo.vida < frio.vida - 0.5;
      frio.gelo -= DT;
      inimigo.velX = inimigo.velZ = 0;
      inimigo.atordoado = Math.max(inimigo.atordoado, DT * 2);
      Object.assign(frio, { vida: inimigo.vida, x: inimigo.x, z: inimigo.z });
      if (!apanhou && frio.gelo > 0) continue;
      Object.assign(frio, { gelo: 0, quanto: 0, folga: n.folga });
      if (apanhou) quebrarOGelo(mundo, poderes, inimigo, dentro ?? donos[0]);
      else contar(poderes, 'quebrou', inimigo, 0.8);
      continue;
    }
    frio.folga = Math.max(0, frio.folga - DT);
    frio.quanto = Math.max(0, frio.quanto + (dentro && frio.folga === 0 ? DT / n.congela : -DT / 2));
    if (dentro) inimigo.lento = Math.max(inimigo.lento, 0.15);
    if (frio.quanto >= 1 && FICHAS[inimigo.tipo].peso < PESADO) {
      Object.assign(frio, { gelo: n.gelo, vida: inimigo.vida, x: inimigo.x, z: inimigo.z });
      contar(poderes, 'congelou', inimigo);
    } else if (frio.quanto === 0 && frio.folga === 0) poderes.frio.delete(inimigo.id);
  }
  // Quem caiu congelado também quebra
  if (poderes.frio.size === 0) return;
  const vivos = new Set(mundo.inimigos.map((i) => i.id));
  for (const [id, frio] of [...poderes.frio]) {
    if (vivos.has(id)) continue;
    poderes.frio.delete(id);
    if (frio.gelo > 0) quebrarOGelo(mundo, poderes, frio, donos[0]);
  }
}

function quebrarOGelo(mundo: Mundo, poderes: Poderes, { x, z }: Ponto, dono = mundo.jogadores[0]): void {
  const { dano, estilhaco } = N.inverno;
  contar(poderes, 'quebrou', { x, z }, estilhaco);
  if (dono) ferirEmVolta(mundo, dono.id, { dano, empurrao: 4, forca: forca(mundo, dono.id, 1) }, x, z, estilhaco);
}

// --- O que fica no mundo -----------------------------------------------------------------------------

export function avancarEntes(mundo: Mundo, poderes: Poderes): void {
  for (const ente of [...poderes.entes]) {
    Object.assign(ente, { xAnterior: ente.x, zAnterior: ente.z });
    ente.tempo += DT;
    ente.espera -= DT;
    AVANCAR[ente.tipo](mundo, poderes, ente);
  }
  poderes.entes = poderes.entes.filter((e) => e.tempo < e.duracao);
}

const AVANCAR: Record<Ente['tipo'], (mundo: Mundo, poderes: Poderes, ente: Ente) => void> = {
  corvo: avancarCorvo,
  semente: avancarSemente,
  sino: avancarSino,
  onda: avancarOnda,
  racha: avancarRacha,
  poco: avancarPoco,
  lua: avancarLua,
  fio: avancarFio,
  vacuo: avancarVacuo,
};

/** Em volta de quem chamou, um por vez mergulha em um inimigo, bica e volta para o lugar dele na roda. */
function avancarCorvo(mundo: Mundo, poderes: Poderes, corvo: Ente): void {
  const n = N.corvos;
  const dono = deQuem(mundo, corvo.dono);
  if (!dono) return void (corvo.duracao = 0);
  if (corvo.fase === 3) {
    // Mandado embora: sobe e some
    corvo.duracao = Math.min(corvo.duracao, corvo.tempo + 0.01);
    return contar(poderes, 'sumiu', corvo);
  }
  let alvo = corvo.fase === 1 ? vivo(mundo, corvo.alvo) : undefined;
  if (corvo.fase === 0 && corvo.espera <= 0) {
    const outros = new Set(poderes.entes.filter((e) => e.tipo === 'corvo' && e.fase === 1).map((e) => e.alvo));
    alvo = maisPerto(mundo, dono, n.visao, (i) => outros.has(i.id)) ?? maisPerto(mundo, dono, n.visao);
    if (alvo) Object.assign(corvo, { fase: 1, alvo: alvo.id });
    else corvo.espera = 0.2;
  }
  if (corvo.fase === 1 && !alvo) corvo.fase = 2;
  const angulo = (corvo.deX + corvo.tempo * 0.42) * VOLTA;
  const casa = { x: dono.x + Math.sin(angulo) * n.roda, z: dono.z + Math.cos(angulo) * n.roda };
  const para = alvo ?? casa;
  const [dx, dz] = [para.x - corvo.x, para.z - corvo.z];
  const longe = Math.hypot(dx, dz);
  if (alvo && longe < alvo.raio + 0.35) {
    ferirInimigo(mundo, corvo.dono, alvo, { dano: n.dano, empurrao: 2, forca: forca(mundo, corvo.dono, corvo.fator) }, dx / (longe || 1), dz / (longe || 1));
    contar(poderes, 'bicada', alvo, 0, corvo.velX, corvo.velZ);
    corvo.vezes++;
    corvo.fase = 2;
  }
  if (corvo.fase === 2 && longe < 0.5) Object.assign(corvo, { fase: 0, espera: n.espera });
  // Na roda ele plana; para bicar, acelera. A curva é aberta: um pássaro não vira no lugar
  const rapido = corvo.fase === 1 ? n.velocidade : corvo.fase === 2 ? n.velocidade * 0.75 : Math.min(n.velocidade * 0.7, 3 + longe * 5);
  const curva = corvo.fase === 1 ? 9 + corvo.tempo % 1 : 7;
  const quanto = Math.min(1, curva * DT);
  corvo.velX += ((dx / (longe || 1)) * rapido - corvo.velX) * quanto;
  corvo.velZ += ((dz / (longe || 1)) * rapido - corvo.velZ) * quanto;
  corvo.x += corvo.velX * DT;
  corvo.z += corvo.velZ * DT;
}

/** Espera no chão. Quem pisa faz brotar os espinhos, e uma semente que brota acorda as vizinhas. */
function avancarSemente(mundo: Mundo, poderes: Poderes, semente: Ente): void {
  const n = N.semente;
  const pronta = semente.tempo >= n.voo + n.arma;
  if (semente.fase === 0 && semente.tempo >= n.voo) {
    semente.fase = 1;
    contar(poderes, 'plantou', semente);
  }
  if (semente.fase === 1 && pronta && maisPerto(mundo, semente, n.gatilho)) Object.assign(semente, { fase: 2, espera: 0.08 });
  if (semente.fase !== 2 || semente.espera > 0) return;
  semente.duracao = 0;
  contar(poderes, 'brotou', semente, n.raio);
  const dela = forca(mundo, semente.dono, semente.fator);
  const feridos = new Set(ferirEmVolta(mundo, semente.dono, { dano: n.dano, forca: dela }, semente.x, semente.z, n.raio));
  for (const inimigo of mundo.inimigos) if (feridos.has(inimigo.id)) prender(mundo, semente.dono, inimigo, dela, { tempo: n.preso });
  for (const outra of poderes.entes) {
    if (outra.tipo !== 'semente' || outra.fase !== 1 || distancia(outra, semente) > n.vizinha) continue;
    Object.assign(outra, { fase: 2, espera: 0.14 });
  }
}

/** Toca sozinho de tempo em tempo, e também quando quem o plantou bate nele. */
function avancarSino(mundo: Mundo, poderes: Poderes, sino: Ente): void {
  const n = N.sino;
  const batido = sino.tempo - sino.deX > n.entreToques && mundo.eventos.some(
    (e) => e.tipo === 'golpe' && 'jogador' in e && e.jogador === sino.dono && distancia(e, sino) < e.alcance + sino.raio && (sino.x - e.x) * e.dirX + (sino.z - e.z) * e.dirZ > 0,
  ) || mundo.projeteis.some((p) => p.dono === sino.dono && distancia(p, sino) < sino.raio + 0.2 && sino.tempo - sino.deX > n.entreToques);
  if (sino.espera > 0 && !batido) return;
  if (!batido || sino.vezes === 0) sino.espera = n.intervalo;
  sino.deX = sino.tempo;
  sino.vezes++;
  contar(poderes, 'tocou', sino, n.raio);
  criarEnte(poderes, 'onda', sino.dono, sino.x, sino.z, { duracao: n.raio / n.onda, fator: sino.fator });
}

/** O som cresce do sino para fora: fere e empurra na hora em que passa por cada um, e cura quem o plantou. */
function avancarOnda(mundo: Mundo, _: Poderes, onda: Ente): void {
  const n = N.sino;
  onda.raio = Math.min(n.raio, onda.tempo * n.onda);
  for (const inimigo of [...mundo.inimigos]) {
    const longe = distancia(inimigo, onda);
    if (onda.quem.has(inimigo.id) || longe > onda.raio + inimigo.raio) continue;
    onda.quem.set(inimigo.id, 0);
    const [dx, dz] = [(inimigo.x - onda.x) / (longe || 1), (inimigo.z - onda.z) / (longe || 1)];
    ferirInimigo(mundo, onda.dono, inimigo, { dano: n.dano, empurrao: n.empurrao, forca: forca(mundo, onda.dono, onda.fator) }, dx, dz);
    atordoar(inimigo, n.tonto);
  }
  const dono = deQuem(mundo, onda.dono);
  if (!dono || onda.fase || dono.vida <= 0 || distancia(dono, onda) > onda.raio) return;
  onda.fase = 1;
  dono.vida = Math.min(vidaMaxima(dono), dono.vida + n.cura);
}

/** O rasgo que a lança cheia deixa no chão estoura um instante depois. */
function avancarRacha(mundo: Mundo, poderes: Poderes, racha: Ente): void {
  if (racha.fase || racha.tempo < racha.duracao - DT * 1.5) return;
  racha.fase = 1;
  const reta = { x: racha.x, z: racha.z, dirX: racha.velX, dirZ: racha.velZ };
  ferirNaLinha(mundo, racha.dono, reta, racha.deX, racha.raio, { dano: N.aurora.danoDaRacha, empurrao: 6, forca: forca(mundo, racha.dono, racha.fator) });
  contar(poderes, 'rachou', racha, racha.deX, racha.velX, racha.velZ);
}

/** Arrasta em espiral para o meio; no fim a água sobe, e cada um que estava preso a deixa mais forte. */
function avancarPoco(mundo: Mundo, poderes: Poderes, poco: Ente): void {
  const n = N.poco;
  const dele = forca(mundo, poco.dono, poco.fator);
  const acaba = poco.tempo >= poco.duracao - DT / 2;
  let presos = 0;
  for (const inimigo of [...mundo.inimigos]) {
    const longe = distancia(inimigo, poco);
    if (longe > n.raio + inimigo.raio || FICHAS[inimigo.tipo].peso >= PESADO) continue;
    presos++;
    const [dx, dz] = [(poco.x - inimigo.x) / (longe || 1), (poco.z - inimigo.z) / (longe || 1)];
    const perto = Math.min(1, longe / 1.2);
    inimigo.velX = (dx * n.forca + dz * n.giro) * perto;
    inimigo.velZ = (dz * n.forca - dx * n.giro) * perto;
    inimigo.atordoado = Math.max(inimigo.atordoado, DT * 3);
    if (poco.espera <= 0) ferirInimigo(mundo, poco.dono, inimigo, { dano: n.dano, repetido: true, forca: dele }, dx, dz);
    // Atordoado, ele freia: a água empurra à mão
    inimigo.x += inimigo.velX * DT;
    inimigo.z += inimigo.velZ * DT;
    resolverParedes(inimigo, mundo.arena);
  }
  if (poco.espera <= 0) poco.espera = n.intervalo;
  if (!acaba) return;
  poco.duracao = 0;
  contar(poderes, 'jorro', poco, n.raioDoJorro);
  ferirEmVolta(mundo, poco.dono, { dano: n.jorro + presos * n.porPreso, empurrao: n.empurrao, forca: dele }, poco.x, poco.z, n.raioDoJorro);
}

/** Bate em alguém, acha outro e bate de novo, cada vez mais rápida. No fim volta: quem a pega a tem de novo. */
function avancarLua(mundo: Mundo, poderes: Poderes, lua: Ente): void {
  const n = N.lua;
  const dono = deQuem(mundo, lua.dono);
  const rapida = n.velocidade * (1 + lua.vezes * n.porBatida);
  const voltando = lua.vezes >= n.batidas || lua.tempo > n.duracao - 2;
  if (voltando && dono) {
    const longe = distancia(dono, lua);
    if (longe < 0.8) {
      lua.duracao = 0;
      const uso = poderes.de[lua.dono]?.usos.lua;
      if (uso && lua.fator === 1) uso.recarga = Math.max(0, uso.recarga - n.devolve);
      return contar(poderes, 'pegou', dono);
    }
    virar(lua, (dono.x - lua.x) / longe, (dono.z - lua.z) / longe, rapida, 0.25);
  } else {
    const alvo = vivo(mundo, lua.alvo);
    if (alvo) {
      const longe = distancia(alvo, lua) || 1;
      virar(lua, (alvo.x - lua.x) / longe, (alvo.z - lua.z) / longe, rapida, 0.16);
    }
  }
  lua.x += lua.velX * DT;
  lua.z += lua.velZ * DT;
  if (!voltando) quicarNaParede(mundo, poderes, lua);
  for (const [id, resta] of lua.quem) {
    if (resta <= DT) lua.quem.delete(id);
    else lua.quem.set(id, resta - DT);
  }
  // Um fôlego entre duas batidas: no meio do bando, elas não saem todas de uma vez
  const tocado = lua.espera <= 0 ? maisPerto(mundo, lua, lua.raio, (i) => lua.quem.has(i.id)) : undefined;
  if (!tocado) return;
  lua.espera = n.folego;
  const tamanho = Math.hypot(lua.velX, lua.velZ) || 1;
  const golpe = { dano: n.dano * (1 + lua.vezes * n.danoPorBatida), empurrao: 3, forca: forca(mundo, lua.dono, lua.fator) };
  ferirInimigo(mundo, lua.dono, tocado, golpe, lua.velX / tamanho, lua.velZ / tamanho);
  lua.quem.set(tocado.id, 0.5);
  lua.vezes++;
  contar(poderes, 'batida', tocado, lua.vezes, lua.velX / tamanho, lua.velZ / tamanho);
  // Prefere quem está um pouco mais longe: o caminho dela tem de aparecer
  const livre = (i: Inimigo) => lua.quem.has(i.id);
  lua.alvo = (maisPerto(mundo, lua, n.busca, (i) => livre(i) || distancia(i, lua) < n.salto) ?? maisPerto(mundo, lua, n.busca, livre))?.id ?? 0;
  const proximo = vivo(mundo, lua.alvo);
  // Sai da batida já apontada para o próximo; sem ninguém, volta por onde veio
  const [dx, dz] = proximo ? [proximo.x - lua.x, proximo.z - lua.z] : [-lua.velX, -lua.velZ];
  const longe = Math.hypot(dx, dz) || 1;
  Object.assign(lua, { velX: (dx / longe) * rapida, velZ: (dz / longe) * rapida });
}

function virar(ente: Ente, dirX: number, dirZ: number, rapida: number, quanto: number): void {
  const [x, z] = [ente.velX + (dirX * rapida - ente.velX) * quanto, ente.velZ + (dirZ * rapida - ente.velZ) * quanto];
  const tamanho = Math.hypot(x, z) || 1;
  Object.assign(ente, { velX: (x / tamanho) * rapida, velZ: (z / tamanho) * rapida });
}

function quicarNaParede(mundo: Mundo, poderes: Poderes, lua: Ente): void {
  const { arena } = mundo;
  let bateu = false;
  for (const o of obstaculosPerto(arena, lua.x, lua.z)) {
    if (DEIXA_VOAR.has(o.tipo)) continue;
    const [dx, dz] = [lua.x - o.x, lua.z - o.z];
    const [foraX, foraZ] = [o.meiaLargura + 0.3 - Math.abs(dx), o.meiaProfundidade + 0.3 - Math.abs(dz)];
    if (foraX <= 0 || foraZ <= 0) continue;
    if (foraX < foraZ) {
      lua.velX = Math.abs(lua.velX) * (Math.sign(dx) || 1);
      lua.x += Math.sign(dx) * foraX;
    } else {
      lua.velZ = Math.abs(lua.velZ) * (Math.sign(dz) || 1);
      lua.z += Math.sign(dz) * foraZ;
    }
    bateu = true;
  }
  if (Math.abs(lua.x) > arena.meiaLargura) [lua.velX, bateu] = [-Math.abs(lua.velX) * Math.sign(lua.x), true];
  if (Math.abs(lua.z) > arena.meiaProfundidade) [lua.velZ, bateu] = [-Math.abs(lua.velZ) * Math.sign(lua.z), true];
  if (!bateu) return;
  lua.alvo = 0;
  lua.vezes++;
  contar(poderes, 'batida', lua, lua.vezes);
}

/** O raio salta de um em um. Depois, quem foi tocado fica amarrado: o que fere um passa em parte para os outros. */
function avancarFio(mundo: Mundo, poderes: Poderes, fio: Ente): void {
  const n = N.fio;
  const ids = [...fio.quem.keys()];
  const dele = forca(mundo, fio.dono, fio.fator);
  while (fio.vezes < ids.length && fio.tempo >= fio.vezes * n.entre) {
    const alvo = vivo(mundo, ids[fio.vezes]!);
    if (alvo) {
      poderes.eventos.push({ tipo: 'salto', x: fio.x, z: fio.z, paraX: alvo.x, paraZ: alvo.z });
      const longe = distancia(alvo, fio) || 1;
      const [dx, dz] = [(alvo.x - fio.x) / longe, (alvo.z - fio.z) / longe];
      Object.assign(fio, { x: alvo.x, z: alvo.z });
      ferirInimigo(mundo, fio.dono, alvo, { dano: n.dano * (1 + fio.vezes * n.porSalto), empurrao: 1, forca: dele }, dx, dz);
      fio.quem.set(alvo.id, alvo.vida);
    }
    fio.vezes++;
    if (fio.vezes === ids.length) fio.fase = 1;
  }
  if (!fio.fase) return;
  let dor = 0;
  let quantos = 0;
  for (const [id, antes] of fio.quem) {
    const inimigo = vivo(mundo, id);
    // Quem caiu passa adiante o que ainda tinha
    dor += Math.max(0, antes - (inimigo?.vida ?? 0));
    if (inimigo) quantos++;
    else fio.quem.delete(id);
  }
  if (quantos === 0) return void (fio.duracao = 0);
  if (dor > 0.5) {
    for (const id of [...fio.quem.keys()]) {
      const inimigo = vivo(mundo, id);
      if (!inimigo) continue;
      ferirInimigo(mundo, fio.dono, inimigo, { dano: dor * n.partilha, repetido: true, forca: FORCA_DE_NINGUEM }, 0, 0);
    }
    fio.espera = 0.18;
  }
  for (const id of fio.quem.keys()) fio.quem.set(id, vivo(mundo, id)?.vida ?? 0);
}

/** Onde se estava fica um vazio, que se fecha um instante depois sobre quem foi trocado. */
function avancarVacuo(mundo: Mundo, poderes: Poderes, vacuo: Ente): void {
  const n = N.troca;
  for (const inimigo of mundo.inimigos) {
    const longe = distancia(inimigo, vacuo);
    if (longe > vacuo.raio || longe < 0.3 || FICHAS[inimigo.tipo].peso >= PESADO) continue;
    inimigo.x += ((vacuo.x - inimigo.x) / longe) * 2.5 * DT;
    inimigo.z += ((vacuo.z - inimigo.z) / longe) * 2.5 * DT;
  }
  if (vacuo.tempo < vacuo.duracao - DT * 1.5 || vacuo.fase) return;
  vacuo.fase = 1;
  contar(poderes, 'vacuo', vacuo, n.raio);
  ferirEmVolta(mundo, vacuo.dono, { dano: n.dano, empurrao: 8, forca: forca(mundo, vacuo.dono, vacuo.fator) }, vacuo.x, vacuo.z, n.raio);
}

// --- O lobo ------------------------------------------------------------------------------------------

/** Como lobo, o ataque básico vira um bote com mordida. Cada queda estica o tempo dele. */
export function avancarLobo(mundo: Mundo, poderes: Poderes, jogador: Jogador, atacar: boolean): void {
  const n = N.pele;
  const meu = doJogador(poderes, jogador.id);
  if (meu.lobo <= 0) return;
  meu.lobo = Math.max(0, meu.lobo - DT);
  // Corre mais do que gente, sem mexer na regra de andar
  const passo = { x: jogador.velX * n.velocidade * DT, z: jogador.velZ * n.velocidade * DT };
  if (meu.bote) {
    const { bote } = meu;
    bote.tempo += DT;
    const pulando = bote.tempo < n.bote;
    if (pulando) {
      passo.x = bote.dirX * n.velocidadeDoBote * DT - jogador.velX * DT;
      passo.z = bote.dirZ * n.velocidadeDoBote * DT - jogador.velZ * DT;
      jogador.invulneravel = Math.max(jogador.invulneravel, DT * 2);
    } else if (!bote.mordeu) {
      bote.mordeu = true;
      const antes = mundo.abatidos;
      const onde = { x: jogador.x + bote.dirX * 0.8, z: jogador.z + bote.dirZ * 0.8 };
      ferirEmVolta(mundo, jogador.id, { dano: n.dano, empurrao: 5, forca: forca(mundo, jogador.id, 1) }, onde.x, onde.z, n.raio);
      contar(poderes, 'mordida', onde, n.raio, bote.dirX, bote.dirZ);
      meu.lobo = Math.min(n.maximo, meu.lobo + (mundo.abatidos - antes) * n.porMorte);
    }
    if (bote.tempo >= n.bote + n.recuperar) meu.bote = undefined;
  } else if (atacar) {
    meu.bote = { tempo: 0, dirX: jogador.olharX, dirZ: jogador.olharZ, mordeu: false };
    contar(poderes, 'bote', jogador, 0, jogador.olharX, jogador.olharZ);
  }
  jogador.x += passo.x;
  jogador.z += passo.z;
  resolverParedes(jogador, mundo.arena);
  if (meu.lobo === 0) voltarASerGente(mundo, poderes, jogador);
}

export function voltarASerGente(mundo: Mundo, poderes: Poderes, jogador: Jogador): void {
  const n = N.pele;
  Object.assign(doJogador(poderes, jogador.id), { lobo: 0, bote: undefined });
  contar(poderes, 'virouGente', jogador, n.uivo);
  const feridos = new Set(ferirEmVolta(mundo, jogador.id, { dano: n.danoDoUivo, empurrao: 11, forca: forca(mundo, jogador.id, 1) }, jogador.x, jogador.z, n.uivo));
  for (const inimigo of mundo.inimigos) if (feridos.has(inimigo.id)) atordoar(inimigo, 0.8);
}
