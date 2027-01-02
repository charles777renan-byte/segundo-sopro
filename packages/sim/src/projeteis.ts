import { DEIXA_VOAR, type Arena } from './arena.ts';
import type { Corpo } from './colisao.ts';
import { DT } from './constantes.ts';
import { LIMITES, NUMEROS } from './build.ts';
import { ferirEmVolta, ferirInimigo, ferirJogador } from './dano.ts';
import { areaDa, forcaDe, FORCA_DE_NINGUEM, type Forca } from './ficha.ts';
import type { Mundo } from './mundo.ts';
import { obstaculosPerto } from './vizinhanca.ts';
import { deixarRescaldo } from './zonas.ts';

export type TipoDeProjetil = 'flecha' | 'flechaDividida' | 'brasa' | 'esfera' | 'lagrima' | 'onda';

export const VELOCIDADE_DA_LAGRIMA = 5.5;
export const ALCANCE_DA_LAGRIMA = 12;
/** Estes atravessam paredes. */
const FANTASMAS: ReadonlySet<TipoDeProjetil> = new Set(['lagrima']);
const VELOCIDADE_DA_ONDA = 14;

const FORMAS: Record<TipoDeProjetil, { raio: number; duracao: number; queima: boolean }> = {
  flecha: { raio: 0.15, duracao: 1.6, queima: false },
  flechaDividida: { raio: 0.2, duracao: 0.28, queima: false },
  brasa: { raio: 0.2, duracao: 0.9, queima: true },
  esfera: { raio: 0.35, duracao: 0.95, queima: true },
  // A Lâmina de Sopro
  onda: { raio: 0.9, duracao: NUMEROS.laminaDeSopro.alcance / VELOCIDADE_DA_ONDA, queima: false },
  // Lenta: some depois de 12 metros
  lagrima: { raio: 0.35, duracao: ALCANCE_DA_LAGRIMA / VELOCIDADE_DA_LAGRIMA, queima: false },
};

export const RAIO_DA_EXPLOSAO = 2.3;
const LEQUE = { flechas: 5, abertura: (56 * Math.PI) / 180, dano: 14, perfura: 2 };
const SAIDA = 0.6;
/** O Juntar: parte do dano de todas as flechas somadas. */
const DANO_JUNTO = 0.7;
/** Ângulo entre as esferas do Partir. */
const ENTRE_ESFERAS = 0.28;
const DANO_DO_ESTILHACO = 8;
/** As flechas que voltam param ao chegar a esta distância de quem atirou. */
const DE_VOLTA = 0.6;
/** As que voltam não vão até o fim: assim a volta ainda pega o mesmo bando. */
const TEMPO_DA_IDA = 0.55;
const TEMPO_DA_VOLTA = 2;
const ATRAVESSA_TODOS = 99;

export interface Projetil extends Corpo {
  id: number;
  tipo: TipoDeProjetil;
  /** Id do jogador que atirou, ou zero se foi um inimigo. */
  dono: number;
  xAnterior: number;
  zAnterior: number;
  velX: number;
  velZ: number;
  dano: number;
  empurrao: number;
  comOleo: boolean;
  /** Quantos inimigos ainda atravessa. */
  perfura: number;
  /** Quem já foi atingido, para não ferir duas vezes ao atravessar. */
  atingidos: number[];
  /** Segundos até perder a força. */
  resta: number;
  /** A de quem atirou, na hora em que atirou. */
  forca: Forca;
  /** Flechas que voltam: 1 ainda vai voltar, 2 já está voltando. */
  volta: 0 | 1 | 2;
}

export interface Tiro {
  velocidade: number;
  dano: number;
  empurrao?: number;
  perfura?: number;
  comOleo?: boolean;
  forca?: Forca;
  volta?: 0 | 1;
  /** Segundos no ar, quando não são os do tipo. */
  noAr?: number;
}

type Origem = Record<'x' | 'z' | 'olharX' | 'olharZ', number>;

export function atirar(mundo: Mundo, tipo: TipoDeProjetil, dono: number, quem: Origem, tiro: Tiro): void {
  const { olharX: dirX, olharZ: dirZ } = quem;
  const x = quem.x + dirX * SAIDA;
  const z = quem.z + dirZ * SAIDA;
  const dele = mundo.jogadores.find(({ id }) => id === dono);
  const forca = tiro.forca ?? (dele ? forcaDe(dele, 'basico') : FORCA_DE_NINGUEM);
  const { entalhes, projeteis, perfura } = tipo === 'flechaDividida' || tipo === 'esfera' ? forca.ficha.habilidades[tipo] : SEM_MUDANCA;
  const pronto = { ...tiro, forca, perfura: (tiro.perfura ?? 0) + (tipo === 'esfera' ? perfura : 0) };
  if (tipo === 'flechaDividida' && entalhes.has('juntar')) {
    // Nenhuma se abre: uma flecha só leva o dano de todas
    const { quantas, dano } = oLeque(forca);
    lancar(mundo, 'flecha', dono, x, z, dirX, dirZ, { ...pronto, dano: dano * quantas * DANO_JUNTO, perfura: LEQUE.perfura + perfura, noAr: 0.9, volta: volta(forca) }, []);
  } else if (tipo === 'esfera' && projeteis > 0) {
    const centro = Math.atan2(dirX, dirZ);
    for (let i = 0; i <= projeteis; i++) {
      const angulo = centro + (i - projeteis / 2) * ENTRE_ESFERAS;
      lancar(mundo, tipo, dono, x, z, Math.sin(angulo), Math.cos(angulo), pronto, []);
    }
  } else lancar(mundo, tipo, dono, x, z, dirX, dirZ, pronto, []);
  mundo.eventos.push({ tipo: 'disparo', projetil: tipo, jogador: dono, x, z, dirX, dirZ });
}

const SEM_MUDANCA = FORCA_DE_NINGUEM.ficha.habilidades.flechaDividida;
const volta = ({ ficha }: Forca): 0 | 1 => (ficha.tem.has('flechasQueVoltam') ? 1 : 0);

/** As flechas em que a Flecha dividida se abre. */
function oLeque({ ficha: { tem, habilidades } }: Forca): { quantas: number; dano: number; abertura: number } {
  return {
    quantas: Math.min(LIMITES.projeteis, LEQUE.flechas + habilidades.flechaDividida.projeteis),
    dano: LEQUE.dano * (tem.has('setePontas') ? 1 + NUMEROS.setePontas.dano : 1),
    abertura: LEQUE.abertura * (tem.has('lequeFechado') ? NUMEROS.lequeFechado.abertura : 1),
  };
}

/** Apertar de novo com a Esfera no ar. Responde se havia uma. */
export function estourarNaHora({ projeteis }: Mundo, dono: number): boolean {
  const minhas = projeteis.filter((p) => p.tipo === 'esfera' && p.dono === dono);
  for (const esfera of minhas) Object.assign(esfera, { resta: 0, dano: esfera.dano * (1 + NUMEROS.estouroNaHora.dano) });
  return minhas.length > 0;
}

function lancar(
  mundo: Mundo,
  tipo: TipoDeProjetil,
  dono: number,
  x: number,
  z: number,
  dirX: number,
  dirZ: number,
  { velocidade: base, dano, empurrao = 0, perfura = 0, comOleo = false, forca = FORCA_DE_NINGUEM, volta: vaiVoltar = 0, noAr }: Tiro,
  atingidos: number[],
): void {
  const { raio } = FORMAS[tipo];
  const { somas, tem } = forca.ficha;
  const pesada = tipo === 'esfera' && tem.has('esferaPesada') ? 1 + NUMEROS.esferaPesada.velocidade : 1;
  const maisRapido = (1 + somas.velocidadeDosProjeteis) * pesada;
  const maisLonge = 1 + somas.alcanceDosProjeteis + (forca.origem === 'basico' ? somas.alcanceDoBasico : 0);
  const velocidade = base * maisRapido;
  // Mais rápido chega ao mesmo lugar antes: só o alcance leva mais longe
  const duracao = ((noAr ?? FORMAS[tipo].duracao) * maisLonge) / maisRapido;
  mundo.projeteis.push({
    id: mundo.proximoId++,
    tipo,
    dono,
    x,
    z,
    raio,
    xAnterior: x,
    zAnterior: z,
    velX: dirX * velocidade,
    velZ: dirZ * velocidade,
    dano,
    empurrao,
    comOleo,
    perfura,
    atingidos,
    resta: duracao,
    forca,
    volta: vaiVoltar,
  });
}

export function avancarProjeteis(mundo: Mundo): void {
  const voando = mundo.projeteis;
  // A flecha dividida lança outras durante a volta: elas entram direto na lista nova
  mundo.projeteis = [];
  for (const projetil of voando) {
    projetil.xAnterior = projetil.x;
    projetil.zAnterior = projetil.z;
    if (projetil.volta === 2 && !irDeVolta(mundo, projetil)) continue;
    projetil.x += projetil.velX * DT;
    projetil.z += projetil.velZ * DT;
    projetil.resta -= DT;
    const parou = projetil.dono > 0 ? acertarInimigos(mundo, projetil) : acertarJogador(mundo, projetil);
    const bateu = !parou && !FANTASMAS.has(projetil.tipo) && naParede(projetil.x, projetil.z, mundo.arena);
    if (!parou && !bateu && projetil.resta > 0) mundo.projeteis.push(projetil);
    else terminar(mundo, projetil, bateu);
  }
}

/** A flecha vira para quem a atirou. Responde falso quando ela chega, ou quando ele já não está. */
function irDeVolta({ jogadores }: Mundo, flecha: Projetil): boolean {
  const dono = jogadores.find(({ id }) => id === flecha.dono);
  if (!dono) return false;
  const [dx, dz] = [dono.x - flecha.x, dono.z - flecha.z];
  const longe = Math.hypot(dx, dz);
  if (longe < DE_VOLTA) return false;
  const velocidade = Math.hypot(flecha.velX, flecha.velZ);
  flecha.velX = (dx / longe) * velocidade;
  flecha.velZ = (dz / longe) * velocidade;
  return true;
}

/** Responde se o projétil parou em alguém. */
function acertarInimigos(mundo: Mundo, projetil: Projetil): boolean {
  const { dono, x, z, raio, atingidos, velX, velZ, dano, empurrao, comOleo, tipo, forca } = projetil;
  for (let i = mundo.inimigos.length - 1; i >= 0; i--) {
    const inimigo = mundo.inimigos[i]!;
    const alcance = raio + inimigo.raio;
    const dx = inimigo.x - x;
    const dz = inimigo.z - z;
    if (dx * dx + dz * dz > alcance * alcance || atingidos.includes(inimigo.id)) continue;
    if (tipo === 'esfera') {
      if (projetil.perfura-- <= 0) return true;
      // Com o Atravessar ela estoura em quem encontra e segue
      atingidos.push(inimigo.id);
      explodir(mundo, projetil);
      // Quem caiu saiu da lista
      i = Math.min(i, mundo.inimigos.length);
      continue;
    }
    atingidos.push(inimigo.id);
    const velocidade = Math.hypot(velX, velZ);
    const manso = tipo === 'brasa' && forca.origem === 'basico' && forca.ficha.tem.has('fogoManso');
    ferirInimigo(mundo, dono, inimigo, { dano, empurrao, comOleo, queima: FORMAS[tipo].queima && !manso, forca }, velX / velocidade, velZ / velocidade);
    if (tipo === 'brasa' && forca.origem === 'basico' && !manso && forca.ficha.tem.has('estouro')) {
      const { raio: perto } = NUMEROS.estouro;
      ferirEmVolta(mundo, dono, { dano, queima: true, forca }, x, z, perto, [inimigo.id]);
      mundo.eventos.push({ tipo: 'explosao', x, z, raio: perto });
      return true;
    }
    if (projetil.perfura-- <= 0) return true;
  }
  return false;
}

function acertarJogador(mundo: Mundo, { x, z, raio, dano }: Projetil): boolean {
  for (const jogador of mundo.jogadores) {
    if (jogador.vida <= 0 || jogador.invulneravel > 0) continue;
    if (Math.hypot(x - jogador.x, z - jogador.z) >= raio + jogador.raio) continue;
    ferirJogador(mundo, jogador, dano);
    return true;
  }
  return false;
}

function terminar(mundo: Mundo, projetil: Projetil, naParede: boolean): void {
  const { x, z, tipo } = projetil;
  if (tipo === 'esfera') {
    const raio = explodir(mundo, projetil);
    const { tem } = projetil.forca.ficha;
    if (tem.has('estilhacos')) soltarEstilhacos(mundo, projetil);
    if (tem.has('rescaldo')) deixarRescaldo(mundo, projetil.dono, x, z, raio, projetil.forca);
    return;
  }
  if (projetil.volta === 1) {
    // Ela vira de onde parou, ou de antes da parede, e fere de novo no caminho de volta
    if (naParede) Object.assign(projetil, { x: projetil.xAnterior, z: projetil.zAnterior });
    Object.assign(projetil, { volta: 2, atingidos: [], perfura: ATRAVESSA_TODOS, resta: TEMPO_DA_VOLTA, dano: projetil.dano * NUMEROS.flechasQueVoltam.dano });
    mundo.projeteis.push(projetil);
    return;
  }
  mundo.eventos.push({ tipo: 'estilhaco', projetil: tipo, x, z });
  if (tipo === 'flechaDividida' && !naParede) abrirLeque(mundo, projetil);
}

/** Explosões do mesmo uso não ferem o mesmo alvo duas vezes. Responde o raio. */
function explodir(mundo: Mundo, { dono, x, z, dano, empurrao, forca }: Projetil): number {
  const raio = RAIO_DA_EXPLOSAO * areaDa(forca, 'esfera');
  const { uso } = forca;
  const puxa = forca.ficha.habilidades.esfera.entalhes.has('puxar') && { puxa: { x, z, quanto: 1 } };
  mundo.eventos.push({ tipo: 'explosao', x, z, raio });
  uso.explodidos.push(...ferirEmVolta(mundo, dono, { dano, empurrao, queima: true, forca, ...puxa }, x, z, raio, uso.explodidos));
  return raio;
}

/** As três brasas não estouram: só ferem quem encontram. */
function soltarEstilhacos(mundo: Mundo, { dono, x, z, velX, velZ, forca }: Projetil): void {
  const { brasas } = NUMEROS.estilhacos;
  const centro = Math.atan2(velX, velZ);
  for (let i = 0; i < brasas; i++) {
    const angulo = centro + (i * Math.PI * 2) / brasas;
    lancar(mundo, 'brasa', dono, x, z, Math.sin(angulo), Math.cos(angulo), { velocidade: 12, dano: DANO_DO_ESTILHACO, noAr: 0.5, forca }, []);
  }
}

function abrirLeque(mundo: Mundo, { dono, x, z, velX, velZ, atingidos, forca }: Projetil): void {
  const centro = Math.atan2(velX, velZ);
  const { quantas, dano, abertura } = oLeque(forca);
  // A árvore entra de novo em cada flecha: aqui vai a velocidade sem ela
  const velocidade = Math.hypot(velX, velZ) / (1 + forca.ficha.somas.velocidadeDosProjeteis);
  for (let i = 0; i < quantas; i++) {
    const angulo = centro + (i / (quantas - 1) - 0.5) * abertura;
    const tiro = { velocidade, dano, empurrao: 4, perfura: LEQUE.perfura + forca.ficha.habilidades.flechaDividida.perfura, forca, volta: volta(forca), ...(volta(forca) && { noAr: TEMPO_DA_IDA }) };
    lancar(mundo, 'flecha', dono, x, z, Math.sin(angulo), Math.cos(angulo), tiro, [...atingidos]);
  }
}

function naParede(x: number, z: number, arena: Arena): boolean {
  if (Math.abs(x) > arena.meiaLargura || Math.abs(z) > arena.meiaProfundidade) return true;
  return obstaculosPerto(arena, x, z).some(
    (o) => !DEIXA_VOAR.has(o.tipo) && Math.abs(x - o.x) < o.meiaLargura && Math.abs(z - o.z) < o.meiaProfundidade,
  );
}
