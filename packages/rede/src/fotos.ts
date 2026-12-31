import {
  atributosBase,
  DT,
  FICHAS,
  type Acao,
  type Atributos,
  type Chegada,
  type Equipamento,
  type EstadoDeInimigo,
  type Evento,
  type IdDeConsumivel,
  type IdDeHabilidade,
  type Inimigo,
  type Jogador,
  type Linha,
  type Mundo,
  type Projetil,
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
>;
export type ProjetilNaFoto = Pick<Projetil, 'id' | 'tipo' | 'dono' | 'x' | 'z' | 'xAnterior' | 'zAnterior' | 'velX' | 'velZ'>;
export type ZonaNaFoto = Omit<Zona, 'proximoPulso'>;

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
  jogadores: Jogador[];
  inimigos: InimigoNaFoto[];
  projeteis: ProjetilNaFoto[];
  zonas: ZonaNaFoto[];
  /** O que aconteceu desde a foto anterior. */
  eventos: Evento[];
  /** Quem recebe a foto, com todos os números exatos: é daqui que o navegador adianta. */
  eu: Jogador;
  /** O último comando de quem recebe que já entrou nesta foto. */
  ultimoComando: number;
}

const MODOS: readonly Chegada['modo'][] = ['nenhuma', 'ondas', 'constante'];
const ESTADOS: readonly EstadoDeInimigo[] = ['perseguindo', 'preparando', 'atacando', 'recuperando'];
const ARMAS_EM_ORDEM: readonly TipoDeArma[] = ['espada', 'arco', 'cajado'];
const LINHAS: readonly Linha[] = ['guardiao', 'cacador', 'arcanista'];
const ACOES: readonly Acao['id'][] = ['basico', ...HABILIDADES_EM_ORDEM];
/** Efeitos ligados cabem em um bit cada: a tela só precisa saber se estão ligados. */
const LIGADOS = ['atordoado', 'clarao', 'queimando', 'marcado'] as const;
const DECIMOS = 10;
const PROVOCADO = 50;

/** A parte igual para todos. Feita uma vez por foto, e não uma vez por jogador. */
export function fotografar(mundo: Mundo, partida: number, eventos: readonly Evento[]): Uint8Array {
  const { chegada, inimigos, jogadores, projeteis, zonas } = mundo;
  const e = new Escritor(256 + inimigos.length * 17 + eventos.length * 16);
  e.byte(partida % 256);
  e.u32(mundo.passo);
  e.u32(mundo.abatidos);
  e.byte(MODOS.indexOf(chegada.modo));
  e.u16(chegada.quantos);
  e.u16(chegada.onda);
  e.u16(chegada.fila.length);

  e.byte(jogadores.length);
  for (const jogador of jogadores) escreverJogador(e, jogador, (valor) => e.f32(valor));

  e.u16(inimigos.length);
  for (const inimigo of inimigos) {
    const estado = ESTADOS.indexOf(inimigo.estado);
    let resumo = INIMIGOS_EM_ORDEM.indexOf(inimigo.tipo) | (estado << 2);
    LIGADOS.forEach((campo, i) => (resumo |= Number(inimigo[campo] > 0) << (4 + i)));
    e.byte(resumo);
    e.u16(inimigo.id % 65536);
    e.metros(inimigo.x);
    e.metros(inimigo.z);
    e.direcao(inimigo.olharX, inimigo.olharZ);
    e.byte(Math.hypot(inimigo.velX, inimigo.velZ) * DECIMOS);
    e.byte(inimigo.tempo / DT);
    e.byte(Math.ceil(inimigo.vida));
    e.byte(inimigo.provocado * PROVOCADO);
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
  for (const { id, tipo, dono, x, z, dirX, dirZ, tempo, duracao } of zonas) {
    e.u16(id % 65536);
    e.byte(tipo === 'temporal' ? 0 : 1);
    e.byte(dono);
    e.metros(x);
    e.metros(z);
    e.direcao(dirX, dirZ);
    e.f32(tempo);
    e.f32(duracao);
  }

  e.u16(eventos.length);
  for (const evento of eventos) escreverEvento(e, evento);
  return e.pronto();
}

/** Junta à parte comum o que é só de quem vai receber. */
export function enderecar(comum: Uint8Array, eu: Jogador, ultimoComando: number): Uint8Array {
  const e = new Escritor(comum.length + 768);
  e.juntar(comum);
  e.u32(ultimoComando);
  escreverJogador(e, eu, (valor) => e.f64(valor));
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
  const jogadores = repetir(l.byte(), () => lerJogador(l, () => l.f32()));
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
    const tipo = l.byte() === 0 ? 'temporal' : 'chamas';
    const dono = l.byte();
    const [x, z] = [l.metros(), l.metros()];
    const [dirX, dirZ] = l.direcao();
    return { id, tipo, dono, x, z, xAnterior: x, zAnterior: z, dirX, dirZ, tempo: l.f32(), duracao: l.f32() };
  });
  const eventos = repetir(l.u16(), () => lerEvento(l));
  const ultimoComando = l.u32();
  const eu = lerJogador(l, () => l.f64());
  return {
    ...{ partida, passo, abatidos, modo, quantos, onda, faltaChegar },
    ...{ jogadores, inimigos, projeteis, zonas, eventos, eu, ultimoComando },
  };
}

function marcaOChao({ tipo, estado }: Pick<Inimigo, 'tipo' | 'estado'>): boolean {
  return tipo === 'espantalho' && estado === 'preparando';
}

function lerInimigo(l: Leitor): InimigoNaFoto {
  const resumo = l.byte();
  const tipo = INIMIGOS_EM_ORDEM[resumo & 3]!;
  const estado = ESTADOS[(resumo >> 2) & 3]!;
  const ligado = (i: number) => (resumo >> (4 + i)) & 1;
  const id = l.u16();
  const [x, z] = [l.metros(), l.metros()];
  const [olharX, olharZ] = l.direcao();
  const rapidez = l.byte() / DECIMOS;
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
    provocado: 0,
    alvoX: 0,
    alvoZ: 0,
  };
  inimigo.vida = l.byte();
  inimigo.provocado = l.byte() / PROVOCADO;
  if (marcaOChao(inimigo)) {
    inimigo.alvoX = l.metros();
    inimigo.alvoZ = l.metros();
  }
  return inimigo;
}

/** Os números do jogador, na ordem em que viajam. */
const NUMEROS = [
  'x', 'z', 'raio', 'xAnterior', 'zAnterior', 'velX', 'velZ', 'olharX', 'olharZ', 'miraX', 'miraZ', 'vida', 'sopro',
  'invulneravel', 'muralha', 'instinto', 'tempoDaBarreira', 'barreira', 'pocoes', 'recargaDaPocao',
  'recargaDaTroca', 'esperaDoAviso', 'guardados', 'oleo', 'ensopado', 'pao', 'emCombate',
] as const satisfies readonly (keyof Jogador)[];
const ATRIBUTOS = Object.keys(atributosBase()) as (keyof Atributos)[];
const PEDIDOS = ['basico', 'principal', 'suprema', 'peito', 'elmo', 'botas'] as const satisfies readonly (keyof Jogador['pedidos'])[];

// Um campo novo no jogador que não viaje aqui não compila
type Viaja =
  | (typeof NUMEROS)[number]
  | 'id' | 'equipamento' | 'atributos' | 'conjunto' | 'consumivel' | 'usos' | 'acao' | 'impulso' | 'pedidos' | 'ladoDoGolpe' | 'proximoConjunto';
const TUDO_VIAJA: Exclude<keyof Jogador, Viaja> extends never ? true : never = true;
void TUDO_VIAJA;

function escreverJogador(e: Escritor, jogador: Jogador, numero: (valor: number) => void): void {
  const { acao, equipamento, impulso } = jogador;
  e.byte(jogador.id);
  for (const campo of NUMEROS) numero(jogador[campo]);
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
  }
  e.byte(acao ? 1 + ACOES.indexOf(acao.id) : 0);
  if (acao) {
    e.byte(ARMAS_EM_ORDEM.indexOf(acao.arma));
    e.byte(acao.etapa);
    for (const valor of [acao.tempo, acao.duracao, acao.passo, acao.dirX, acao.dirZ]) numero(valor);
    e.byte(acao.etapas.length);
    for (const etapa of acao.etapas) numero(etapa);
  }
  // Quem já foi atingido pela carga só interessa ao servidor
  e.byte(impulso ? 1 + HABILIDADES_EM_ORDEM.indexOf(impulso.id) : 0);
  if (impulso) for (const valor of [impulso.velX, impulso.velZ, impulso.resta]) numero(valor);
}

function lerJogador(l: Leitor, numero: () => number): Jogador {
  const id = l.byte();
  const numeros = Object.fromEntries(NUMEROS.map((campo) => [campo, numero()])) as Pick<Jogador, (typeof NUMEROS)[number]>;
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
    HABILIDADES_EM_ORDEM.map((habilidade) => [habilidade, { cargas: l.byte(), recarga: numero() }]),
  ) as Record<IdDeHabilidade, { cargas: number; recarga: number }>;

  const qualAcao = l.byte();
  let acao: Acao | undefined;
  if (qualAcao > 0) {
    const arma = ARMAS_EM_ORDEM[l.byte()]!;
    const etapa = l.byte();
    const [tempo, duracao, passo, dirX, dirZ] = [numero(), numero(), numero(), numero(), numero()];
    const etapas = repetir(l.byte(), numero);
    acao = { id: ACOES[qualAcao - 1]!, arma, etapa, tempo, duracao, passo, dirX, dirZ, etapas };
  }
  const qualImpulso = l.byte();
  let impulso: Jogador['impulso'];
  if (qualImpulso > 0) {
    const [velX, velZ, resta] = [numero(), numero(), numero()];
    impulso = { id: HABILIDADES_EM_ORDEM[qualImpulso - 1]!, velX, velZ, resta, atingidos: [] };
  }
  return { id, ...numeros, pedidos, ladoDoGolpe, proximoConjunto, equipamento, atributos, conjunto, consumivel, usos, acao, impulso };
}

function repetir<T>(quantos: number, ler: () => T): T[] {
  return Array.from({ length: quantos }, () => ler());
}
