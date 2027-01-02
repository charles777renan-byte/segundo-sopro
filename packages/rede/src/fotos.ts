import {
  AMEACAS,
  atributosBase,
  COM_DESCANSO,
  DT,
  fichaDe,
  FICHAS,
  novoUso,
  PODERES_EM_ORDEM,
  SEM_BUILD,
  SEM_CINTO,
  semPoderes,
  TODOS_OS_MODIFICADORES,
  type Acao,
  type Atributos,
  type Chegada,
  type Ente,
  type Equipamento,
  type EstadoDeInimigo,
  type Evento,
  type IdDeConsumivel,
  type Inimigo,
  type Jogador,
  type Linha,
  type Mundo,
  type PoderesDoJogador,
  type Projetil,
  type Sala,
  type TipoDeArma,
  type Zona,
} from '@segundo-sopro/sim';
import { Escritor, Leitor } from './bytes.ts';
import { CONSUMIVEIS_EM_ORDEM, escreverEvento, HABILIDADES_EM_ORDEM, INIMIGOS_EM_ORDEM, lerEvento, PROJETEIS_EM_ORDEM } from './eventos.ts';

/** O que se vê de um inimigo. O resto só interessa às regras. */
export type InimigoNaFoto = Pick<
  Inimigo,
  | 'id' | 'tipo' | 'x' | 'z' | 'raio' | 'xAnterior' | 'zAnterior' | 'velX' | 'velZ' | 'olharX' | 'olharZ'
  | 'vida' | 'estado' | 'tempo' | 'atordoado' | 'clarao' | 'queimando' | 'marcado' | 'provocado' | 'alvoX' | 'alvoZ'
  | 'vidaMaxima' | 'elite' | 'modificadores' | 'golpe' | 'abalado' | 'preso'
>;
export type ProjetilNaFoto = Pick<Projetil, 'id' | 'tipo' | 'dono' | 'x' | 'z' | 'xAnterior' | 'zAnterior' | 'velX' | 'velZ'>;
export type ZonaNaFoto = Omit<Zona, 'proximoPulso' | 'golpe' | 'forca' | 'alvo' | 'quebra'>;
/** O que se vê do que um poder deixou no mundo. Com que força e atrás de quem, só as regras precisam saber. */
export type EnteNaFoto = Omit<Ente, 'forca' | 'alvo' | 'quem'> & { amarrados: readonly number[] };
export interface GeloNaFoto {
  /** O número do inimigo congelado. */
  id: number;
  resta: number;
}
export type SalaNaFoto = Pick<Sala, 'estado' | 'leva' | 'escolha'>;

/** O mundo em um passo, como o servidor o viu. */
export interface Foto {
  /** Muda quando a partida recomeça: nada da anterior serve para a nova. */
  partida: number;
  passo: number;
  abatidos: number;
  modo: Chegada['modo'];
  /** Nos modos de teste, quantos inimigos manter. Zero nas ondas. */
  quantos: number;
  onda: number;
  /** Quem ainda vai chegar nesta onda. */
  faltaChegar: number;
  /** Os obstáculos que já saíram do caminho. */
  abertos: number[];
  /** Nas fendas, como está cada sala. */
  salas: SalaNaFoto[];
  jogadores: Jogador[];
  inimigos: InimigoNaFoto[];
  projeteis: ProjetilNaFoto[];
  zonas: ZonaNaFoto[];
  entes: EnteNaFoto[];
  gelos: GeloNaFoto[];
  /** O que aconteceu desde a foto anterior. */
  eventos: Evento[];
  /** Quem recebe a foto, com todos os números exatos: é daqui que o navegador adianta. */
  eu: Jogador;
  /** O último comando de quem recebe que já entrou nesta foto. */
  ultimoComando: number;
}

const MODOS: readonly Chegada['modo'][] = ['nenhuma', 'ondas', 'constante'];
const ESTADOS: readonly EstadoDeInimigo[] = ['perseguindo', 'preparando', 'atacando', 'recuperando', 'vigiando', 'voltando', 'cantando', 'tocando', 'rendido'];
const ARMAS_EM_ORDEM: readonly TipoDeArma[] = ['espada', 'arco', 'cajado'];
const LINHAS: readonly Linha[] = ['guardiao', 'cacador', 'arcanista'];
const ACOES: readonly Acao['id'][] = ['basico', ...HABILIDADES_EM_ORDEM];
const ZONAS: readonly Zona['tipo'][] = ['temporal', 'chamas', 'rescaldo', ...(Object.keys(AMEACAS) as (keyof typeof AMEACAS)[])];
const ENTES: readonly Ente['tipo'][] = ['corvo', 'semente', 'sino', 'onda', 'racha', 'poco', 'lua', 'fio', 'vacuo'];
const CENTESIMOS = 100;
const ESTADOS_DA_SALA: readonly Sala['estado'][] = ['fechada', 'lutando', 'limpa'];
const ESCOLHAS: readonly Sala['escolha'][] = [undefined, 'bau', 'fonte'];
/** Mais longe que isto de todos os jogadores, a tela não mostra nem precisa saber. */
const ALCANCE_DA_FOTO = 52;
/** Efeitos ligados cabem em um bit cada: a tela só precisa saber se estão ligados. */
const LIGADOS = ['atordoado', 'clarao', 'queimando', 'marcado'] as const;
const DECIMOS = 10;
/** O último bit da rapidez diz que o inimigo está Abalado ou Preso: quase nunca está, e assim não custa nada. */
const TEM_ESTADOS = 128;
const RAPIDEZ_MAXIMA = 127;
const PROVOCADO = 50;

/** A parte igual para todos. Feita uma vez por foto, e não uma vez por jogador. */
export function fotografar(mundo: Mundo, partida: number, eventos: readonly Evento[]): Uint8Array {
  const { arena, chegada, jogadores, projeteis, salas, zonas } = mundo;
  const inimigos = mundo.inimigos.filter(
    ({ dormindo, x, z }) => !dormindo && jogadores.some((j) => Math.abs(j.x - x) < ALCANCE_DA_FOTO && Math.abs(j.z - z) < ALCANCE_DA_FOTO),
  );
  const e = new Escritor(256 + inimigos.length * 22 + eventos.length * 16);
  e.byte(partida % 256);
  e.u32(mundo.passo);
  e.u32(mundo.abatidos);
  e.byte(MODOS.indexOf(chegada.modo));
  e.u16(chegada.quantos);
  e.u16(chegada.onda);
  e.u16(chegada.fila.length);
  e.byte(arena.abertos?.length ?? 0);
  for (const qual of arena.abertos ?? []) e.u16(qual);
  e.byte(salas.length);
  for (const { estado, leva, escolha } of salas) e.byte(ESTADOS_DA_SALA.indexOf(estado) | (ESCOLHAS.indexOf(escolha) << 2) | (leva << 4));

  e.byte(jogadores.length);
  for (const jogador of jogadores) escreverJogador(e, jogador, (valor) => e.f32(valor), false);

  e.u16(inimigos.length);
  for (const inimigo of inimigos) {
    e.byte(INIMIGOS_EM_ORDEM.indexOf(inimigo.tipo) | (ESTADOS.indexOf(inimigo.estado) << 4));
    let resumo = (Number(inimigo.elite) << 4) | (inimigo.golpe << 5) | (Number(inimigo.provocado > 0) << 7);
    LIGADOS.forEach((campo, i) => (resumo |= Number(inimigo[campo] > 0) << i));
    e.byte(resumo);
    e.u16(inimigo.id % 65536);
    e.metros(inimigo.x);
    e.metros(inimigo.z);
    e.direcao(inimigo.olharX, inimigo.olharZ);
    const daArvore = Number(inimigo.abalado > 0) | (Number(inimigo.preso > 0) << 1);
    e.byte(Math.min(RAPIDEZ_MAXIMA, Math.floor(Math.hypot(inimigo.velX, inimigo.velZ) * DECIMOS)) | (daArvore ? TEM_ESTADOS : 0));
    if (daArvore) e.byte(daArvore);
    e.byte(inimigo.tempo / DT);
    if (!temVidaGrande(inimigo)) e.byte(Math.ceil(inimigo.vida));
    else {
      e.u16(Math.ceil(inimigo.vida));
      e.u16(Math.ceil(inimigo.vidaMaxima));
    }
    if (inimigo.elite) {
      let modificadores = 0;
      for (const m of inimigo.modificadores) modificadores |= 1 << TODOS_OS_MODIFICADORES.indexOf(m);
      e.byte(modificadores);
    }
    if (inimigo.provocado > 0) e.byte(inimigo.provocado * PROVOCADO);
    if (marcaOChao(inimigo)) {
      e.metros(inimigo.alvoX);
      e.metros(inimigo.alvoZ);
    }
  }

  e.u16(projeteis.length);
  for (const { id, tipo, dono, x, z, velX, velZ } of projeteis) {
    e.u16(id % 65536);
    e.byte(PROJETEIS_EM_ORDEM.indexOf(tipo));
    e.byte(dono);
    e.metros(x);
    e.metros(z);
    e.metros(velX);
    e.metros(velZ);
  }

  e.byte(zonas.length);
  for (const { id, tipo, dono, x, z, dirX, dirZ, raio, tempo, duracao } of zonas) {
    e.u16(id % 65536);
    e.byte(ZONAS.indexOf(tipo));
    e.byte(dono);
    e.metros(x);
    e.metros(z);
    e.direcao(dirX, dirZ);
    e.metros(raio);
    e.f32(tempo);
    e.f32(duracao);
  }

  const { entes, frio } = mundo.poderes;
  e.u16(entes.length);
  for (const ente of entes) escreverEnte(e, ente);
  const gelos = [...frio].filter(([, { gelo }]) => gelo > 0);
  e.u16(gelos.length);
  for (const [id, { gelo }] of gelos) {
    e.u16(id % 65536);
    e.byte(gelo * DECIMOS * 5);
  }

  e.u16(eventos.length);
  for (const evento of eventos) escreverEvento(e, evento);
  return e.pronto();
}

/** Junta à parte comum o que é só de quem vai receber. */
export function enderecar(comum: Uint8Array, eu: Jogador, ultimoComando: number): Uint8Array {
  const e = new Escritor(comum.length + 1024);
  e.juntar(comum);
  e.u32(ultimoComando);
  escreverJogador(e, eu, (valor) => e.f64(valor), true);
  return e.pronto();
}

export function lerFoto(bytes: Uint8Array): Foto {
  const l = new Leitor(bytes);
  const partida = l.byte();
  const passo = l.u32();
  const abatidos = l.u32();
  const modo = MODOS[l.byte()]!;
  const quantos = l.u16();
  const onda = l.u16();
  const faltaChegar = l.u16();
  const abertos = repetir(l.byte(), () => l.u16());
  const salas = repetir(l.byte(), (): SalaNaFoto => {
    const resumo = l.byte();
    return { estado: ESTADOS_DA_SALA[resumo & 3]!, escolha: ESCOLHAS[(resumo >> 2) & 3], leva: resumo >> 4 };
  });
  const jogadores = repetir(l.byte(), () => lerJogador(l, () => l.f32(), false));
  const inimigos = repetir(l.u16(), () => lerInimigo(l));
  const projeteis = repetir(l.u16(), (): ProjetilNaFoto => {
    const id = l.u16();
    const tipo = PROJETEIS_EM_ORDEM[l.byte()]!;
    const dono = l.byte();
    const [x, z, velX, velZ] = [l.metros(), l.metros(), l.metros(), l.metros()];
    return { id, tipo, dono, x, z, xAnterior: x, zAnterior: z, velX, velZ };
  });
  const zonas = repetir(l.byte(), (): ZonaNaFoto => {
    const id = l.u16();
    const tipo = ZONAS[l.byte()]!;
    const dono = l.byte();
    const [x, z] = [l.metros(), l.metros()];
    const [dirX, dirZ] = l.direcao();
    return { id, tipo, dono, x, z, xAnterior: x, zAnterior: z, dirX, dirZ, raio: l.metros(), tempo: l.f32(), duracao: l.f32() };
  });
  const entes = repetir(l.u16(), () => lerEnte(l));
  const gelos = repetir(l.u16(), (): GeloNaFoto => ({ id: l.u16(), resta: l.byte() / (DECIMOS * 5) }));
  const eventos = repetir(l.u16(), () => lerEvento(l));
  const ultimoComando = l.u32();
  const eu = lerJogador(l, () => l.f64(), true);
  return {
    ...{ partida, passo, abatidos, modo, quantos, onda, faltaChegar, abertos, salas },
    ...{ jogadores, inimigos, projeteis, zonas, entes, gelos, eventos, eu, ultimoComando },
  };
}

function escreverEnte(e: Escritor, { id, tipo, dono, x, z, velX, velZ, tempo, duracao, fator, fase, espera, vezes, raio, area, deX, deZ, quem }: Ente): void {
  e.u16(id % 65536);
  e.byte(ENTES.indexOf(tipo));
  e.byte(dono);
  for (const valor of [x, z, velX, velZ, raio, deX, deZ]) e.metros(valor);
  for (const valor of [tempo, duracao, espera]) e.f32(valor);
  e.byte(fator * CENTESIMOS);
  e.byte(area * DECIMOS * 5);
  e.byte(fase);
  e.byte(vezes);
  // Só o fio mostra quem está amarrado; nos outros, a lista é das regras
  const amarrados = tipo === 'fio' ? [...quem.keys()] : [];
  e.byte(amarrados.length);
  for (const preso of amarrados) e.u16(preso % 65536);
}

function lerEnte(l: Leitor): EnteNaFoto {
  const id = l.u16();
  const tipo = ENTES[l.byte()]!;
  const dono = l.byte();
  const [x, z, velX, velZ, raio, deX, deZ] = [l.metros(), l.metros(), l.metros(), l.metros(), l.metros(), l.metros(), l.metros()];
  const [tempo, duracao, espera] = [l.f32(), l.f32(), l.f32()];
  return {
    id, tipo, dono, x, z, xAnterior: x, zAnterior: z, velX, velZ, raio, deX, deZ, tempo, duracao, espera,
    fator: l.byte() / CENTESIMOS, area: l.byte() / (DECIMOS * 5), fase: l.byte(), vezes: l.byte(), amarrados: repetir(l.byte(), () => l.u16()),
  };
}

function marcaOChao({ tipo, estado }: Pick<Inimigo, 'tipo' | 'estado'>): boolean {
  return (tipo === 'espantalho' || tipo === 'capitao') && estado === 'preparando';
}

/** A vida destes não cabe em um byte, e a da fenda não é a da ficha. */
function temVidaGrande({ tipo, elite }: Pick<Inimigo, 'tipo' | 'elite'>): boolean {
  return elite || tipo === 'capitao' || tipo === 'carrasco';
}

const SEM_MODIFICADORES: InimigoNaFoto['modificadores'] = [];

function lerInimigo(l: Leitor): InimigoNaFoto {
  const quem = l.byte();
  const tipo = INIMIGOS_EM_ORDEM[quem & 15]!;
  const estado = ESTADOS[quem >> 4]!;
  const resumo = l.byte();
  const ligado = (i: number) => (resumo >> i) & 1;
  const id = l.u16();
  const [x, z] = [l.metros(), l.metros()];
  const [olharX, olharZ] = l.direcao();
  const ritmo = l.byte();
  const rapidez = (ritmo & RAPIDEZ_MAXIMA) / DECIMOS;
  const daArvore = ritmo & TEM_ESTADOS ? l.byte() : 0;
  const inimigo: InimigoNaFoto = {
    id,
    tipo,
    x,
    z,
    raio: FICHAS[tipo].raio,
    xAnterior: x,
    zAnterior: z,
    // A tela só usa a rapidez, para escolher a passada
    velX: olharX * rapidez,
    velZ: olharZ * rapidez,
    olharX,
    olharZ,
    vida: 0,
    estado,
    tempo: l.byte() * DT,
    atordoado: ligado(0),
    clarao: ligado(1),
    queimando: ligado(2),
    marcado: ligado(3),
    abalado: daArvore & 1,
    preso: (daArvore >> 1) & 1,
    provocado: 0,
    alvoX: 0,
    alvoZ: 0,
    vidaMaxima: FICHAS[tipo].vida,
    elite: ligado(4) === 1,
    golpe: (resumo >> 5) & 3,
    modificadores: SEM_MODIFICADORES,
  };
  if (!temVidaGrande(inimigo)) {
    inimigo.vida = l.byte();
    inimigo.vidaMaxima = Math.max(inimigo.vida, inimigo.vidaMaxima);
  } else {
    inimigo.vida = l.u16();
    inimigo.vidaMaxima = l.u16();
  }
  if (inimigo.elite) {
    const quais = l.byte();
    inimigo.modificadores = TODOS_OS_MODIFICADORES.filter((_, i) => (quais >> i) & 1);
  }
  if (ligado(7)) inimigo.provocado = l.byte() / PROVOCADO;
  if (marcaOChao(inimigo)) {
    inimigo.alvoX = l.metros();
    inimigo.alvoZ = l.metros();
  }
  return inimigo;
}

/** Os números do jogador, na ordem em que viajam. */
const NUMEROS = [
  'x', 'z', 'raio', 'xAnterior', 'zAnterior', 'velX', 'velZ', 'olharX', 'olharZ', 'miraX', 'miraZ', 'vida', 'sopro',
  'invulneravel', 'muralha', 'instinto', 'preso', 'tempoDaBarreira', 'barreira', 'pocoes', 'recargaDaPocao',
  'recargaDaTroca', 'esperaDoAviso', 'guardados', 'oleo', 'ensopado', 'pao', 'emCombate', 'pressa',
] as const satisfies readonly (keyof Jogador)[];
/** Estes só interessam a quem joga: dos outros, a tela não mostra. No máximo trinta e dois. */
const SO_MEUS = [
  'correndo', 'parado', 'semDano', 'semAtirar', 'seguidos', 'ligeiro', 'folgaDeSopro', 'folgaDeCura', 'volta', 'voltaX', 'voltaZ',
  'principalPresa', 'reaperto', 'esperaDoProteger', 'esperaDoCorpo',
  'aposBotas', 'aposSuprema', 'esperaDoAindaNao', 'semRosto', 'folgaDeRecarga',
] as const satisfies readonly (keyof Jogador)[];
const ATRIBUTOS = Object.keys(atributosBase()) as (keyof Atributos)[];
const PEDIDOS = ['basico', 'principal', 'suprema', 'peito', 'elmo', 'quarto', 'botas'] as const satisfies readonly (keyof Jogador['pedidos'])[];

// Um campo novo no jogador que não viaje aqui não compila
type Viaja =
  | (typeof NUMEROS)[number] | (typeof SO_MEUS)[number]
  | 'id' | 'equipamento' | 'atributos' | 'conjunto' | 'consumivel' | 'usos' | 'acao' | 'impulso' | 'pedidos' | 'ladoDoGolpe' | 'proximoConjunto' | 'gatilhos' | 'poderes'
  // Estes ficam: os golpes que ainda vão sair são do servidor, e a ficha e os botões de quem joga vêm da conta dele
  | 'ecos' | 'ficha' | 'cinto';
const TUDO_VIAJA: Exclude<keyof Jogador, Viaja> extends never ? true : never = true;
void TUDO_VIAJA;

function escreverJogador(e: Escritor, jogador: Jogador, numero: (valor: number) => void, soMeus: boolean): void {
  const { acao, equipamento, impulso } = jogador;
  e.byte(jogador.id);
  for (const campo of NUMEROS) numero(jogador[campo]);
  if (soMeus) {
    // Quase todos ficam em zero sem a árvore: um bit diz quais viajam
    let quais = 0;
    SO_MEUS.forEach((campo, i) => (quais |= Number(jogador[campo] !== 0) << i));
    e.u32(quais);
    for (const campo of SO_MEUS) if (jogador[campo] !== 0) numero(jogador[campo]);
    const gatilhos = Object.entries(jogador.gatilhos);
    e.byte(gatilhos.length);
    for (const [i, { conta, vezes, espera, resta }] of gatilhos) {
      e.byte(Number(i));
      e.byte(conta);
      e.byte(vezes);
      numero(espera);
      numero(resta);
    }
  }
  for (const campo of PEDIDOS) numero(jogador.pedidos[campo]);
  for (const campo of ATRIBUTOS) numero(jogador.atributos[campo]);
  e.byte(jogador.conjunto);
  e.byte(jogador.consumivel ? 1 + CONSUMIVEIS_EM_ORDEM.indexOf(jogador.consumivel) : 0);
  e.byte(jogador.ladoDoGolpe);
  e.byte(jogador.proximoConjunto);
  e.byte(ARMAS_EM_ORDEM.indexOf(equipamento.arma));
  for (const peca of ['peito', 'elmo', 'botas'] as const) e.byte(LINHAS.indexOf(equipamento[peca]));
  for (const id of HABILIDADES_EM_ORDEM) {
    e.byte(jogador.usos[id].cargas);
    numero(jogador.usos[id].recarga);
    if (soMeus && COM_DESCANSO.has(id)) numero(jogador.usos[id].descanso);
  }
  escreverAcao(e, acao, numero);
  // Quem já foi atingido pela carga só interessa ao servidor
  e.byte(impulso ? 1 + HABILIDADES_EM_ORDEM.indexOf(impulso.id) : 0);
  if (impulso) for (const valor of [impulso.velX, impulso.velZ, impulso.resta]) numero(valor);
  escreverPoderes(e, jogador.poderes, numero, soMeus);
}

/** O último bit da etapa diz que é só o gesto de um poder. */
const POSE = 128;

function escreverAcao(e: Escritor, acao: Acao | undefined, numero: (valor: number) => void): void {
  e.byte(acao ? 1 + ACOES.indexOf(acao.id) : 0);
  if (!acao) return;
  e.byte(ARMAS_EM_ORDEM.indexOf(acao.arma));
  e.byte(acao.etapa | (acao.pose ? POSE : 0));
  for (const valor of [acao.tempo, acao.duracao, acao.passo, acao.dirX, acao.dirZ]) numero(valor);
  e.byte(acao.etapas.length);
  for (const etapa of acao.etapas) numero(etapa);
}

function lerAcao(l: Leitor, numero: () => number): Acao | undefined {
  const qual = l.byte();
  if (qual === 0) return undefined;
  const arma = ARMAS_EM_ORDEM[l.byte()]!;
  const resumo = l.byte();
  const [tempo, duracao, passo, dirX, dirZ] = [numero(), numero(), numero(), numero(), numero()];
  const etapas = repetir(l.byte(), numero);
  return { id: ACOES[qual - 1]!, arma, etapa: resumo & (POSE - 1), tempo, duracao, passo, dirX, dirZ, etapas, uso: novoUso(), ...(resumo & POSE && { pose: true }) };
}

/** O que está ligado vai em um byte: quase sempre ele é zero, e nada mais viaja. */
const LIGADO = { segurando: 1, inverno: 2, lobo: 4, bote: 8, mordeu: 16, sombra: 32, atrasada: 64, usos: 128 } as const;

function escreverPoderes(e: Escritor, { usos, presos, segurando, inverno, lobo, bote, sombra, atrasada }: PoderesDoJogador, numero: (valor: number) => void, soMeus: boolean): void {
  // Como estão as recargas, só interessa a quem joga
  const gastos = soMeus ? PODERES_EM_ORDEM.filter((id) => usos[id]) : [];
  const ligado = { segurando, inverno, lobo: lobo > 0, bote, mordeu: bote?.mordeu, sombra: sombra > 0, atrasada, usos: gastos.length > 0 };
  e.byte((Object.keys(LIGADO) as (keyof typeof LIGADO)[]).reduce((bits, qual) => bits | (ligado[qual] ? LIGADO[qual] : 0), 0));
  if (soMeus) e.byte(presos);
  if (segurando) {
    e.byte(PODERES_EM_ORDEM.indexOf(segurando.poder));
    e.byte(segurando.botao);
    numero(segurando.tempo);
    numero(segurando.proximo);
  }
  if (lobo > 0) numero(lobo);
  if (bote) for (const valor of [bote.tempo, bote.dirX, bote.dirZ]) numero(valor);
  if (sombra > 0) numero(sombra);
  if (atrasada) {
    for (const valor of [atrasada.x, atrasada.z, atrasada.dirX, atrasada.dirZ, atrasada.velX, atrasada.velZ, atrasada.forno]) e.f32(valor);
    escreverAcao(e, atrasada.acao, (valor) => e.f32(valor));
  }
  if (gastos.length === 0) return;
  e.byte(gastos.length);
  for (const id of gastos) {
    e.byte(PODERES_EM_ORDEM.indexOf(id));
    e.byte(usos[id]!.cargas);
    numero(usos[id]!.recarga);
  }
}

function lerPoderes(l: Leitor, numero: () => number, soMeus: boolean): PoderesDoJogador {
  const ligado = l.byte();
  const tem = (qual: keyof typeof LIGADO) => (ligado & LIGADO[qual]) > 0;
  const poderes = semPoderes();
  if (soMeus) poderes.presos = l.byte();
  if (tem('segurando')) poderes.segurando = { poder: PODERES_EM_ORDEM[l.byte()]!, botao: l.byte(), tempo: numero(), proximo: numero() };
  poderes.inverno = tem('inverno');
  if (tem('lobo')) poderes.lobo = numero();
  if (tem('bote')) poderes.bote = { tempo: numero(), dirX: numero(), dirZ: numero(), mordeu: tem('mordeu') };
  if (tem('sombra')) poderes.sombra = numero();
  if (tem('atrasada')) {
    const [x, z, dirX, dirZ, velX, velZ, forno] = [l.f32(), l.f32(), l.f32(), l.f32(), l.f32(), l.f32(), l.f32()];
    poderes.atrasada = { x, z, dirX, dirZ, velX, velZ, forno, acao: lerAcao(l, () => l.f32()) };
  }
  if (tem('usos')) for (let falta = l.byte(); falta > 0; falta--) poderes.usos[PODERES_EM_ORDEM[l.byte()]!] = { cargas: l.byte(), recarga: numero() };
  return poderes;
}

function lerJogador(l: Leitor, numero: () => number, soMeus: boolean): Jogador {
  const id = l.byte();
  const numeros = Object.fromEntries(NUMEROS.map((campo) => [campo, numero()])) as Pick<Jogador, (typeof NUMEROS)[number]>;
  const quais = soMeus ? l.u32() : 0;
  const meus = Object.fromEntries(SO_MEUS.map((campo, i) => [campo, (quais >> i) & 1 ? numero() : 0])) as Pick<Jogador, (typeof SO_MEUS)[number]>;
  const gatilhos: Jogador['gatilhos'] = Object.fromEntries(
    repetir(soMeus ? l.byte() : 0, () => [l.byte(), { conta: l.byte(), vezes: l.byte(), espera: numero(), resta: numero() }]),
  );
  const pedidos = Object.fromEntries(PEDIDOS.map((campo) => [campo, numero()])) as Jogador['pedidos'];
  const atributos = Object.fromEntries(ATRIBUTOS.map((campo) => [campo, numero()])) as unknown as Atributos;
  const conjunto = l.byte() as Jogador['conjunto'];
  const consumivel: IdDeConsumivel | undefined = CONSUMIVEIS_EM_ORDEM[l.byte() - 1];
  const ladoDoGolpe = l.byte() as Jogador['ladoDoGolpe'];
  const proximoConjunto = l.byte() as Jogador['proximoConjunto'];
  const equipamento: Equipamento = {
    arma: ARMAS_EM_ORDEM[l.byte()]!,
    peito: LINHAS[l.byte()]!,
    elmo: LINHAS[l.byte()]!,
    botas: LINHAS[l.byte()]!,
  };
  const usos = Object.fromEntries(
    HABILIDADES_EM_ORDEM.map((habilidade) => [habilidade, { cargas: l.byte(), recarga: numero(), descanso: soMeus && COM_DESCANSO.has(habilidade) ? numero() : 0 }]),
  ) as Jogador['usos'];

  const acao = lerAcao(l, numero);
  const qualImpulso = l.byte();
  let impulso: Jogador['impulso'];
  if (qualImpulso > 0) {
    const [velX, velZ, resta] = [numero(), numero(), numero()];
    impulso = { id: HABILIDADES_EM_ORDEM[qualImpulso - 1]!, velX, velZ, resta, atingidos: [] };
  }
  const poderes = lerPoderes(l, numero, soMeus);
  const ficha = fichaDe(SEM_BUILD, equipamento.arma);
  return { id, ...numeros, ...meus, pedidos, ladoDoGolpe, proximoConjunto, equipamento, atributos, ficha, conjunto, consumivel, usos, acao, impulso, ecos: [], gatilhos, poderes, cinto: SEM_CINTO };
}

function repetir<T>(quantos: number, ler: () => T): T[] {
  return Array.from({ length: quantos }, () => ler());
}
