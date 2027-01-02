import { NUMEROS } from '../build.ts';
import { DT } from '../constantes.ts';
import { ferirEmVolta, ferirInimigo, ferirNoArco, type Golpe } from '../dano.ts';
import { prender } from '../estados.ts';
import { areaDoPoder, forcaDe, FORCA_DE_NINGUEM, type Forca } from '../ficha.ts';
import { FICHAS, type Inimigo } from '../inimigos.ts';
import { vidaMaxima, type Jogador } from '../jogador.ts';
import { resolverParedes } from '../colisao.ts';
import type { Mundo } from '../mundo.ts';
import { DEIXA_VOAR } from '../arena.ts';
import { obstaculosPerto } from '../vizinhanca.ts';
import { criarEnte, type Ente, type EventoDePoder, type Origem } from './estado.ts';
import { DOS_PODERES as N, type IdDePoder } from './fichas.ts';

// O que cada poder faz. Todos recebem uma origem, e não quem joga: é o que deixa a sombra repetir qualquer um.

const VOLTA = Math.PI * 2;
/** Deste peso para cima, ninguém é arrastado nem trocado de lugar. */
const PESADO = 3;

type Ponto = { x: number; z: number };
type TipoSimples = Extract<EventoDePoder, { raio: number }>['tipo'];

export function contarPoder({ eventos }: Mundo, jogador: number, que: EventoDePoder): void {
  eventos.push({ tipo: 'poder', jogador, que });
}
function contar(mundo: Mundo, jogador: number, tipo: TipoSimples, { x, z }: Ponto, raio = 0, dirX = 0, dirZ = 0): void {
  contarPoder(mundo, jogador, { tipo, x, z, raio, dirX, dirZ });
}

const distancia = (a: Ponto, b: Ponto): number => Math.hypot(a.x - b.x, a.z - b.z);
const deQuem = (mundo: Mundo, id: number): Jogador | undefined => mundo.jogadores.find((j) => j.id === id);
const vivo = (mundo: Mundo, id: number): Inimigo | undefined => mundo.inimigos.find((i) => i.id === id && i.estado !== 'rendido');

/** A força de um poder na hora em que ele sai. A da sombra é menor. */
function forcaDoPoder(mundo: Mundo, dono: number, id: IdDePoder, fator: number): Forca {
  const jogador = deQuem(mundo, dono);
  return { ...(jogador ? forcaDe(jogador, id) : FORCA_DE_NINGUEM), fator };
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
export function soltar(mundo: Mundo, dono: number, id: IdDePoder, origem: Origem, nivel = 0): boolean {
  const { x, z, dirX, dirZ, fator } = origem;
  const forca = forcaDoPoder(mundo, dono, id, fator);
  const area = areaDoPoder(forca, id);
  const { tem, poderes } = forca.ficha;
  /** Segundos que a teia soma a quem fica. */
  const { duracao: aMais } = poderes[id];
  const [grande, longo] = [tem.has('companhiaGrande') && NUMEROS.companhiaGrande, tem.has('saltoLongo') && NUMEROS.saltoLongo];
  switch (id) {
    case 'corvos': {
      const meus = mundo.poderes.entes.filter((e) => e.tipo === 'corvo' && e.dono === dono && e.fator === fator);
      const n = N.corvos;
      for (const corvo of meus) corvo.fase = 3;
      const quantos = n.quantos + (grande ? grande.corvos : 0);
      for (let i = 0; i < quantos; i++) {
        criarEnte(mundo, 'corvo', dono, x, z, { duracao: n.duracao + aMais, fator, forca, deX: i / quantos, espera: 0.5 + i * 0.16 });
      }
      return true;
    }
    case 'semente': {
      const alvo = naMira(origem, N.semente.alcance);
      const minhas = mundo.poderes.entes.filter((e) => e.tipo === 'semente' && e.dono === dono);
      if (minhas.length >= 8) minhas[0]!.duracao = 0;
      criarEnte(mundo, 'semente', dono, alvo.x, alvo.z, { duracao: N.semente.duracao + aMais, fator, forca, area, deX: x, deZ: z });
      return true;
    }
    case 'sino': {
      const alvo = { ...naMira(origem, N.sino.alcance), raio: 0.6 };
      resolverParedes(alvo, mundo.arena);
      for (const e of mundo.poderes.entes) if (e.tipo === 'sino' && e.dono === dono && e.fator === fator) e.duracao = Math.min(e.duracao, e.tempo);
      criarEnte(mundo, 'sino', dono, alvo.x, alvo.z, { duracao: N.sino.duracao + aMais, fator, forca, area, espera: 0.5, raio: 0.6 });
      return true;
    }
    case 'aurora': {
      const n = N.aurora;
      const [comprimento, largura] = [n.alcance[nivel]!, n.largura[nivel]! * area * (longo ? 1 + longo.largura : 1)];
      ferirNaLinha(mundo, dono, origem, comprimento, largura, { dano: n.dano[nivel]!, empurrao: 5 + nivel * 3, forca });
      contarPoder(mundo, dono, { tipo: 'feixe', x, z, dirX, dirZ, comprimento, largura, nivel });
      if (nivel === 2) criarEnte(mundo, 'racha', dono, x, z, { duracao: n.racha, fator, forca, velX: dirX, velZ: dirZ, raio: largura, deX: comprimento });
      return true;
    }
    case 'poco': {
      const alvo = naMira(origem, N.poco.alcance);
      criarEnte(mundo, 'poco', dono, alvo.x, alvo.z, { duracao: N.poco.duracao + aMais, fator, forca, area, raio: N.poco.raio * area });
      return true;
    }
    case 'lua':
      criarEnte(mundo, 'lua', dono, x + dirX * 0.8, z + dirZ * 0.8, {
        duracao: N.lua.duracao, fator, forca, raio: N.lua.raio, velX: dirX * N.lua.velocidade, velZ: dirZ * N.lua.velocidade,
      });
      return true;
    case 'fio':
      return correrOFio(mundo, dono, origem, forca);
    case 'troca':
      return trocarDeLugar(mundo, dono, origem, forca, area);
    case 'pele': {
      // A sombra não se transforma: ela só repete o que sai das mãos
      if (fator < 1) return true;
      deQuem(mundo, dono)!.poderes.lobo = N.pele.duracao + aMais;
      contar(mundo, dono, 'virouLobo', origem);
      return true;
    }
    case 'sombra':
      if (fator < 1) return true;
      deQuem(mundo, dono)!.poderes.sombra = N.sombra.duracao + aMais + (grande ? grande.sombra : 0);
      return true;
    default:
      return true;
  }
}

function ferirNaLinha(mundo: Mundo, dono: number, { x, z, dirX, dirZ }: Pick<Origem, 'x' | 'z' | 'dirX' | 'dirZ'>, comprimento: number, largura: number, golpe: Golpe): void {
  // O primeiro do caminho leva primeiro: a Uma flecha só fere só a ele
  const emOrdem = [...mundo.inimigos].sort((a, b) => (a.x - b.x) * dirX + (a.z - b.z) * dirZ);
  for (const inimigo of emOrdem) {
    const [dx, dz] = [inimigo.x - x, inimigo.z - z];
    const aoLongo = dx * dirX + dz * dirZ;
    const aoLado = dx * dirZ - dz * dirX;
    if (aoLongo < -0.3 || aoLongo > comprimento + inimigo.raio || Math.abs(aoLado) > largura + inimigo.raio) continue;
    // Quem está na beirada do feixe é jogado para o lado dele
    const abre = Math.sign(aoLado) * 0.6;
    ferirInimigo(mundo, dono, inimigo, golpe, dirX + dirZ * abre, dirZ - dirX * abre);
  }
}

function correrOFio(mundo: Mundo, dono: number, origem: Origem, forca: Forca): boolean {
  const n = N.fio;
  const primeiro = maisPerto(mundo, naMira(origem, n.alcance), n.mira);
  if (!primeiro) return false;
  const quem = new Map<number, number>();
  let onde: Inimigo = primeiro;
  quem.set(onde.id, onde.vida);
  const alvos = n.alvos + (forca.ficha.tem.has('saltoLongo') ? NUMEROS.saltoLongo.amarrados : 0);
  while (quem.size < alvos) {
    const proximo = maisPerto(mundo, onde, n.salto, (i) => quem.has(i.id));
    if (!proximo) break;
    quem.set(proximo.id, proximo.vida);
    onde = proximo;
  }
  // O raio corre de um em um; só depois os fios amarram todos
  criarEnte(mundo, 'fio', dono, origem.x, origem.z, { duracao: quem.size * n.entre + n.preso, fator: origem.fator, forca, quem });
  return true;
}

function trocarDeLugar(mundo: Mundo, dono: number, origem: Origem, forca: Forca, area: number): boolean {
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
  criarEnte(mundo, 'vacuo', dono, daqui.x, daqui.z, { duracao: n.espera, fator: origem.fator, forca, area, raio: n.raio * area, deX: x, deZ: z });
  return true;
}

// --- Segurar e ligar ---------------------------------------------------------------------------------

/** A boca do forno cresce enquanto se segura. */
export const alcanceDoForno = (tempo: number): number => N.forno.alcance + N.forno.cresce * Math.min(1, tempo / N.forno.tempoDeCrescer);

export function soprarOForno(mundo: Mundo, dono: number, { x, z, dirX, dirZ, fator }: Origem, tempo: number): void {
  const forca = forcaDoPoder(mundo, dono, 'forno', fator);
  const golpe: Golpe = { dano: N.forno.dano, queima: true, repetido: true, empurrao: 1.2, forca };
  ferirNoArco(mundo, dono, golpe, { x, z, dirX, dirZ, alcance: alcanceDoForno(tempo) * areaDoPoder(forca, 'forno'), abertura: N.forno.abertura });
}

/** O frio se junta em quem fica perto; quem junta demais vira gelo, e o gelo quebra com qualquer golpe. */
export function avancarFrio(mundo: Mundo): void {
  const n = N.inverno;
  const donos = mundo.jogadores.filter((j) => j.vida > 0 && j.poderes.inverno);
  if (donos.length === 0 && mundo.poderes.frio.size === 0) return;
  const raios = donos.map((j) => n.raio * areaDoPoder(j, 'inverno'));
  for (const inimigo of [...mundo.inimigos]) {
    const dentro = donos.find((j, i) => distancia(j, inimigo) <= raios[i]! + inimigo.raio);
    let frio = mundo.poderes.frio.get(inimigo.id);
    if (!frio) {
      if (!dentro) continue;
      mundo.poderes.frio.set(inimigo.id, (frio = { quanto: 0, gelo: 0, vida: inimigo.vida, folga: 0, x: inimigo.x, z: inimigo.z, dono: dentro.id }));
    }
    if (dentro) frio.dono = dentro.id;
    if (frio.gelo > 0) {
      const apanhou = inimigo.vida < frio.vida - 0.5;
      frio.gelo -= DT;
      inimigo.velX = inimigo.velZ = 0;
      inimigo.atordoado = Math.max(inimigo.atordoado, DT * 2);
      Object.assign(frio, { vida: inimigo.vida, x: inimigo.x, z: inimigo.z });
      if (!apanhou && frio.gelo > 0) continue;
      Object.assign(frio, { gelo: 0, quanto: 0, folga: n.folga });
      if (apanhou) quebrarOGelo(mundo, inimigo, frio.dono);
      else contar(mundo, frio.dono, 'quebrou', inimigo, 0.8);
      continue;
    }
    frio.folga = Math.max(0, frio.folga - DT);
    frio.quanto = Math.max(0, frio.quanto + (dentro && frio.folga === 0 ? DT / n.congela : -DT / 2));
    if (dentro) inimigo.lento = Math.max(inimigo.lento, 0.15);
    if (frio.quanto >= 1 && FICHAS[inimigo.tipo].peso < PESADO) {
      Object.assign(frio, { gelo: n.gelo, vida: inimigo.vida, x: inimigo.x, z: inimigo.z });
      contar(mundo, frio.dono, 'congelou', inimigo);
    } else if (frio.quanto === 0 && frio.folga === 0) mundo.poderes.frio.delete(inimigo.id);
  }
  // Quem caiu congelado também quebra
  if (mundo.poderes.frio.size === 0) return;
  const vivos = new Set(mundo.inimigos.map((i) => i.id));
  for (const [id, frio] of [...mundo.poderes.frio]) {
    if (vivos.has(id)) continue;
    mundo.poderes.frio.delete(id);
    if (frio.gelo > 0) quebrarOGelo(mundo, frio, frio.dono);
  }
}

function quebrarOGelo(mundo: Mundo, { x, z }: Ponto, dono: number): void {
  const { dano, estilhaco } = N.inverno;
  const forca = forcaDoPoder(mundo, dono, 'inverno', 1);
  const raio = estilhaco * areaDoPoder(forca, 'inverno');
  contar(mundo, dono, 'quebrou', { x, z }, raio);
  ferirEmVolta(mundo, dono, { dano, empurrao: 4, forca }, x, z, raio);
}

// --- O que fica no mundo -----------------------------------------------------------------------------

export function avancarEntes(mundo: Mundo): void {
  const { repetidos } = mundo.poderes;
  if (repetidos.length > 0) {
    for (const r of repetidos) r.resta -= DT;
    mundo.poderes.repetidos = repetidos.filter(({ resta }) => resta > 0);
    for (const { resta, dono, poder, nivel, origem } of repetidos) {
      if (resta > 0) continue;
      // O forno é muitos sopros: repetido, ele solta um só, com a força de um segundo deles
      if (poder === 'forno') soprarOForno(mundo, dono, { ...origem, fator: origem.fator * SOPROS_DO_REPETIDO }, nivel);
      else if (!soltar(mundo, dono, poder, origem, nivel)) continue;
      const { x, z, dirX, dirZ } = origem;
      contarPoder(mundo, dono, { tipo: 'usou', poder, x, z, dirX, dirZ, nivel, daSombra: true });
    }
  }
  for (const ente of [...mundo.poderes.entes]) {
    Object.assign(ente, { xAnterior: ente.x, zAnterior: ente.z });
    ente.tempo += DT;
    ente.espera -= DT;
    AVANCAR[ente.tipo](mundo, ente);
  }
  mundo.poderes.entes = mundo.poderes.entes.filter((e) => e.tempo < e.duracao);
}

const SOPROS_DO_REPETIDO = 8;

const AVANCAR: Record<Ente['tipo'], (mundo: Mundo, ente: Ente) => void> = {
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
function avancarCorvo(mundo: Mundo, corvo: Ente): void {
  const n = N.corvos;
  const dono = deQuem(mundo, corvo.dono);
  if (!dono || dono.vida <= 0) corvo.fase = 3;
  if (corvo.fase === 3) {
    // Mandado embora: sobe e some
    corvo.duracao = Math.min(corvo.duracao, corvo.tempo + 0.01);
    return contar(mundo, corvo.dono, 'sumiu', corvo);
  }
  if (!dono) return;
  let alvo = corvo.fase === 1 ? vivo(mundo, corvo.alvo) : undefined;
  if (corvo.fase === 0 && corvo.espera <= 0) {
    const outros = new Set(mundo.poderes.entes.filter((e) => e.tipo === 'corvo' && e.dono === corvo.dono && e.fase === 1).map((e) => e.alvo));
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
    ferirInimigo(mundo, corvo.dono, alvo, { dano: n.dano, empurrao: 2, forca: corvo.forca }, dx / (longe || 1), dz / (longe || 1));
    contar(mundo, corvo.dono, 'bicada', alvo, 0, corvo.velX, corvo.velZ);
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
function avancarSemente(mundo: Mundo, semente: Ente): void {
  const n = N.semente;
  const pronta = semente.tempo >= n.voo + n.arma;
  if (semente.fase === 0 && semente.tempo >= n.voo) {
    semente.fase = 1;
    contar(mundo, semente.dono, 'plantou', semente);
  }
  if (semente.fase === 1 && pronta && maisPerto(mundo, semente, n.gatilho)) Object.assign(semente, { fase: 2, espera: 0.08 });
  if (semente.fase !== 2 || semente.espera > 0) return;
  semente.duracao = 0;
  const [raio, dela] = [n.raio * semente.area, semente.forca];
  contar(mundo, semente.dono, 'brotou', semente, raio);
  const feridos = new Set(ferirEmVolta(mundo, semente.dono, { dano: n.dano, forca: dela }, semente.x, semente.z, raio));
  for (const inimigo of mundo.inimigos) if (feridos.has(inimigo.id)) prender(mundo, semente.dono, inimigo, dela, { tempo: n.preso });
  for (const outra of mundo.poderes.entes) {
    if (outra.tipo !== 'semente' || outra.fase !== 1 || distancia(outra, semente) > n.vizinha * semente.area) continue;
    Object.assign(outra, { fase: 2, espera: 0.14 });
  }
}

/** Toca sozinho de tempo em tempo, e também quando quem o plantou bate nele. */
function avancarSino(mundo: Mundo, sino: Ente): void {
  const n = N.sino;
  const batido = sino.tempo - sino.deX > n.entreToques && mundo.eventos.some(
    (e) => e.tipo === 'golpe' && 'jogador' in e && e.jogador === sino.dono && distancia(e, sino) < e.alcance + sino.raio && (sino.x - e.x) * e.dirX + (sino.z - e.z) * e.dirZ > 0,
  ) || mundo.projeteis.some((p) => p.dono === sino.dono && distancia(p, sino) < sino.raio + 0.2 && sino.tempo - sino.deX > n.entreToques);
  if (sino.espera > 0 && !batido) return;
  if (!batido || sino.vezes === 0) sino.espera = n.intervalo * (sino.forca.ficha.tem.has('companhiaGrande') ? 1 - NUMEROS.companhiaGrande.sino : 1);
  sino.deX = sino.tempo;
  sino.vezes++;
  const { dono, x, z, fator, forca, area } = sino;
  contar(mundo, dono, 'tocou', sino, n.raio * area);
  criarEnte(mundo, 'onda', dono, x, z, { duracao: (n.raio * area) / n.onda, fator, forca, area });
}

/** O som cresce do sino para fora: fere e empurra na hora em que passa por cada um, e cura quem o plantou. */
function avancarOnda(mundo: Mundo, onda: Ente): void {
  const n = N.sino;
  onda.raio = Math.min(n.raio * onda.area, onda.tempo * n.onda);
  for (const inimigo of [...mundo.inimigos]) {
    const longe = distancia(inimigo, onda);
    if (onda.quem.has(inimigo.id) || longe > onda.raio + inimigo.raio) continue;
    onda.quem.set(inimigo.id, 0);
    const [dx, dz] = [(inimigo.x - onda.x) / (longe || 1), (inimigo.z - onda.z) / (longe || 1)];
    ferirInimigo(mundo, onda.dono, inimigo, { dano: n.dano, empurrao: n.empurrao, forca: onda.forca }, dx, dz);
    atordoar(inimigo, n.tonto);
  }
  const dono = deQuem(mundo, onda.dono);
  if (!dono || onda.fase || dono.vida <= 0 || distancia(dono, onda) > onda.raio) return;
  onda.fase = 1;
  dono.vida = Math.min(vidaMaxima(dono), dono.vida + n.cura * dono.atributos.curaRecebida);
}

/** O rasgo que a lança cheia deixa no chão estoura um instante depois. */
function avancarRacha(mundo: Mundo, racha: Ente): void {
  if (racha.fase || racha.tempo < racha.duracao - DT * 1.5) return;
  racha.fase = 1;
  const reta = { x: racha.x, z: racha.z, dirX: racha.velX, dirZ: racha.velZ };
  ferirNaLinha(mundo, racha.dono, reta, racha.deX, racha.raio, { dano: N.aurora.danoDaRacha, empurrao: 6, forca: racha.forca });
  contar(mundo, racha.dono, 'rachou', racha, racha.deX, racha.velX, racha.velZ);
}

/** Arrasta em espiral para o meio; no fim a água sobe, e cada um que estava preso a deixa mais forte. */
function avancarPoco(mundo: Mundo, poco: Ente): void {
  const n = N.poco;
  const dele = poco.forca;
  const acaba = poco.tempo >= poco.duracao - DT / 2;
  let presos = 0;
  for (const inimigo of [...mundo.inimigos]) {
    const longe = distancia(inimigo, poco);
    if (inimigo.estado === 'rendido' || longe > poco.raio + inimigo.raio) continue;
    presos++;
    // O pesado fica onde está: a água só bate nele
    const pesado = FICHAS[inimigo.tipo].peso >= PESADO;
    const [dx, dz] = [(poco.x - inimigo.x) / (longe || 1), (poco.z - inimigo.z) / (longe || 1)];
    if (poco.espera <= 0) ferirInimigo(mundo, poco.dono, inimigo, { dano: n.dano, repetido: true, forca: dele }, dx, dz);
    if (pesado) continue;
    const perto = Math.min(1, longe / 1.2);
    inimigo.velX = (dx * n.forca + dz * n.giro) * perto;
    inimigo.velZ = (dz * n.forca - dx * n.giro) * perto;
    inimigo.atordoado = Math.max(inimigo.atordoado, DT * 3);
    // Atordoado, ele freia: a água empurra à mão
    inimigo.x += inimigo.velX * DT;
    inimigo.z += inimigo.velZ * DT;
    resolverParedes(inimigo, mundo.arena);
  }
  if (poco.espera <= 0) poco.espera = n.intervalo;
  if (!acaba) return;
  poco.duracao = 0;
  const raio = n.raioDoJorro * poco.area;
  contar(mundo, poco.dono, 'jorro', poco, raio);
  ferirEmVolta(mundo, poco.dono, { dano: n.jorro + presos * n.porPreso, empurrao: n.empurrao, forca: dele }, poco.x, poco.z, raio);
}

/** Bate em alguém, acha outro e bate de novo, cada vez mais rápida. No fim volta: quem a pega a tem de novo. */
function avancarLua(mundo: Mundo, lua: Ente): void {
  const n = N.lua;
  const dono = deQuem(mundo, lua.dono);
  const rapida = n.velocidade * (1 + lua.vezes * n.porBatida);
  const batidas = n.batidas + (lua.forca.ficha.tem.has('saltoLongo') ? NUMEROS.saltoLongo.batidas : 0);
  const voltando = lua.vezes >= batidas || lua.tempo > n.duracao - 2;
  if (voltando && dono) {
    const longe = distancia(dono, lua);
    if (longe < 0.8) {
      lua.duracao = 0;
      const uso = dono.poderes.usos.lua;
      if (uso && lua.fator === 1) uso.recarga = Math.max(0, uso.recarga - n.devolve);
      return contar(mundo, lua.dono, 'pegou', dono);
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
  if (!voltando) quicarNaParede(mundo, lua);
  for (const [id, resta] of lua.quem) {
    if (resta <= DT) lua.quem.delete(id);
    else lua.quem.set(id, resta - DT);
  }
  // Um fôlego entre duas batidas: no meio do bando, elas não saem todas de uma vez
  const tocado = lua.espera <= 0 ? maisPerto(mundo, lua, lua.raio, (i) => lua.quem.has(i.id)) : undefined;
  if (!tocado) return;
  lua.espera = n.folego;
  const tamanho = Math.hypot(lua.velX, lua.velZ) || 1;
  const golpe = { dano: n.dano * (1 + lua.vezes * n.danoPorBatida), empurrao: 3, forca: lua.forca };
  ferirInimigo(mundo, lua.dono, tocado, golpe, lua.velX / tamanho, lua.velZ / tamanho);
  lua.quem.set(tocado.id, 0.5);
  lua.vezes++;
  contar(mundo, lua.dono, 'batida', tocado, lua.vezes, lua.velX / tamanho, lua.velZ / tamanho);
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

function quicarNaParede(mundo: Mundo, lua: Ente): void {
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
  contar(mundo, lua.dono, 'batida', lua, lua.vezes);
}

/** O raio salta de um em um. Depois, quem foi tocado fica amarrado: o que fere um passa em parte para os outros. */
function avancarFio(mundo: Mundo, fio: Ente): void {
  const n = N.fio;
  const ids = [...fio.quem.keys()];
  const dele = fio.forca;
  while (fio.vezes < ids.length && fio.tempo >= fio.vezes * n.entre) {
    const alvo = vivo(mundo, ids[fio.vezes]!);
    if (alvo) {
      contarPoder(mundo, fio.dono, { tipo: 'salto', x: fio.x, z: fio.z, paraX: alvo.x, paraZ: alvo.z });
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
      const antes = inimigo.vida;
      ferirInimigo(mundo, fio.dono, inimigo, { dano: dor * n.partilha, repetido: true, forca: FORCA_DE_NINGUEM }, 0, 0);
      // O que veio por um fio não passa por outro: dois juntos dobrariam a dor para sempre
      for (const outro of mundo.poderes.entes) {
        const lembrava = outro !== fio && outro.tipo === 'fio' ? outro.quem.get(id) : undefined;
        if (lembrava !== undefined) outro.quem.set(id, lembrava - (antes - inimigo.vida));
      }
    }
    fio.espera = 0.18;
  }
  for (const id of fio.quem.keys()) fio.quem.set(id, vivo(mundo, id)?.vida ?? 0);
}

/** Onde se estava fica um vazio, que se fecha um instante depois sobre quem foi trocado. */
function avancarVacuo(mundo: Mundo, vacuo: Ente): void {
  const n = N.troca;
  for (const inimigo of mundo.inimigos) {
    const longe = distancia(inimigo, vacuo);
    if (longe > vacuo.raio || longe < 0.3 || FICHAS[inimigo.tipo].peso >= PESADO) continue;
    inimigo.x += ((vacuo.x - inimigo.x) / longe) * 2.5 * DT;
    inimigo.z += ((vacuo.z - inimigo.z) / longe) * 2.5 * DT;
  }
  if (vacuo.tempo < vacuo.duracao - DT * 1.5 || vacuo.fase) return;
  vacuo.fase = 1;
  contar(mundo, vacuo.dono, 'vacuo', vacuo, vacuo.raio);
  ferirEmVolta(mundo, vacuo.dono, { dano: n.dano, empurrao: 8, forca: vacuo.forca }, vacuo.x, vacuo.z, vacuo.raio);
}

// --- O lobo ------------------------------------------------------------------------------------------

/** Como lobo, o ataque básico vira um bote com mordida. Cada queda estica o tempo dele. */
export function avancarLobo(mundo: Mundo, jogador: Jogador, atacar: boolean): void {
  const n = N.pele;
  const meu = jogador.poderes;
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
      const forca = forcaDoPoder(mundo, jogador.id, 'pele', 1);
      const raio = n.raio * areaDoPoder(forca, 'pele');
      ferirEmVolta(mundo, jogador.id, { dano: n.dano, empurrao: 5, forca }, onde.x, onde.z, raio);
      contar(mundo, jogador.id, 'mordida', onde, raio, bote.dirX, bote.dirZ);
      meu.lobo = Math.min(n.maximo, meu.lobo + (mundo.abatidos - antes) * n.porMorte);
    }
    if (bote.tempo >= n.bote + n.recuperar) meu.bote = undefined;
  } else if (atacar) {
    meu.bote = { tempo: 0, dirX: jogador.olharX, dirZ: jogador.olharZ, mordeu: false };
    contar(mundo, jogador.id, 'bote', jogador, 0, jogador.olharX, jogador.olharZ);
  }
  jogador.x += passo.x;
  jogador.z += passo.z;
  resolverParedes(jogador, mundo.arena);
  if (meu.lobo === 0) voltarASerGente(mundo, jogador);
}

export function voltarASerGente(mundo: Mundo, jogador: Jogador): void {
  const n = N.pele;
  Object.assign(jogador.poderes, { lobo: 0, bote: undefined });
  const forca = forcaDoPoder(mundo, jogador.id, 'pele', 1);
  const raio = n.uivo * areaDoPoder(forca, 'pele');
  contar(mundo, jogador.id, 'virouGente', jogador, raio);
  const feridos = new Set(ferirEmVolta(mundo, jogador.id, { dano: n.danoDoUivo, empurrao: 11, forca }, jogador.x, jogador.z, raio));
  for (const inimigo of mundo.inimigos) if (feridos.has(inimigo.id)) atordoar(inimigo, 0.8);
}
