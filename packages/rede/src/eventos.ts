import { CONSUMIVEIS, HABILIDADES, PODERES_EM_ORDEM, REACOES, TIPOS_DE_INIMIGO, type Evento, type EventoDePoder, type IdDeConsumivel, type IdDeHabilidade, type TipoDeInimigo, type TipoDeProjetil } from '@segundo-sopro/sim';
import type { Escritor, Leitor } from './bytes.ts';

export const HABILIDADES_EM_ORDEM = Object.keys(HABILIDADES) as IdDeHabilidade[];
export const CONSUMIVEIS_EM_ORDEM = Object.keys(CONSUMIVEIS) as IdDeConsumivel[];
export const INIMIGOS_EM_ORDEM: readonly TipoDeInimigo[] = TIPOS_DE_INIMIGO;
export const PROJETEIS_EM_ORDEM: readonly TipoDeProjetil[] = ['flecha', 'flechaDividida', 'brasa', 'esfera', 'lagrima', 'onda'];

/** Como cada campo viaja. Direção junta os dois eixos em um ângulo. */
type Forma = 'byte' | 'decimo' | 'metros' | 'sim' | 'dir' | 'olhar' | 'habilidade' | 'inimigo' | 'projetil' | 'consumivel' | 'quantos' | 'casa' | 'estadoDaSala' | 'reacao' | 'poder' | 'que';
type Tipo = Evento['tipo'];

// Um tipo de evento novo nas regras sem linha aqui não compila
const CAMPOS: Record<Tipo, readonly (readonly [campo: string, forma: Forma])[]> = {
  golpe: [['jogador', 'byte'], ['lado', 'byte'], ['alcance', 'metros'], ['x', 'metros'], ['z', 'metros'], ['', 'dir']],
  habilidade: [
    ['jogador', 'byte'],
    ['id', 'habilidade'],
    ['x', 'metros'],
    ['z', 'metros'],
    ['', 'dir'],
    ['alvoX', 'metros'],
    ['alvoZ', 'metros'],
  ],
  semSopro: [['jogador', 'byte']],
  troca: [['jogador', 'byte'], ['conjunto', 'byte']],
  acerto: [
    ['jogador', 'byte'],
    ['dano', 'decimo'],
    ['critico', 'sim'],
    ['queimadura', 'sim'],
    ['x', 'metros'],
    ['z', 'metros'],
    ['', 'dir'],
  ],
  abate: [['jogador', 'byte'], ['inimigo', 'inimigo'], ['x', 'metros'], ['z', 'metros'], ['', 'dir'], ['', 'olhar'], ['elite', 'sim'], ['semSaque', 'sim'], ['casa', 'casa']],
  ferido: [['jogador', 'byte'], ['dano', 'decimo'], ['x', 'metros'], ['z', 'metros']],
  absorvido: [['jogador', 'byte'], ['dano', 'decimo'], ['x', 'metros'], ['z', 'metros']],
  queda: [['jogador', 'byte'], ['x', 'metros'], ['z', 'metros']],
  cura: [['jogador', 'byte'], ['quanto', 'decimo'], ['x', 'metros'], ['z', 'metros']],
  consumo: [['jogador', 'byte'], ['consumivel', 'consumivel'], ['x', 'metros'], ['z', 'metros']],
  sopro: [['jogador', 'byte'], ['quanto', 'decimo'], ['x', 'metros'], ['z', 'metros']],
  impacto: [['raio', 'metros'], ['x', 'metros'], ['z', 'metros']],
  reacao: [['qual', 'reacao'], ['raio', 'metros'], ['x', 'metros'], ['z', 'metros'], ['paraX', 'metros'], ['paraZ', 'metros']],
  explosao: [['raio', 'metros'], ['x', 'metros'], ['z', 'metros']],
  disparo: [['jogador', 'byte'], ['projetil', 'projetil'], ['x', 'metros'], ['z', 'metros'], ['', 'dir']],
  estilhaco: [['projetil', 'projetil'], ['x', 'metros'], ['z', 'metros']],
  levantou: [['x', 'metros'], ['z', 'metros']],
  trompa: [['x', 'metros'], ['z', 'metros']],
  calou: [['x', 'metros'], ['z', 'metros']],
  limpo: [['acampamento', 'byte'], ['x', 'metros'], ['z', 'metros']],
  sentenca: [['x', 'metros'], ['z', 'metros'], ['', 'dir']],
  quebrou: [['x', 'metros'], ['z', 'metros']],
  rendeu: [['jogador', 'byte'], ['x', 'metros'], ['z', 'metros']],
  sala: [['qual', 'byte'], ['estado', 'estadoDaSala']],
  poder: [['jogador', 'byte'], ['que', 'que']],
  onda: [['numero', 'quantos'], ['quantos', 'quantos']],
};
const TIPOS = Object.keys(CAMPOS) as Tipo[];

/** O que aconteceu com um poder viaja dentro do acontecimento dele. */
type Campos = readonly (readonly [campo: string, forma: Forma])[];
const ONDE: Campos = [['x', 'metros'], ['z', 'metros']];
const SIMPLES: Campos = [...ONDE, ['raio', 'metros'], ['', 'dir']];
const DOS_PODERES: Record<EventoDePoder['tipo'], Campos> = {
  usou: [['poder', 'poder'], ...ONDE, ['', 'dir'], ['nivel', 'decimo'], ['daSombra', 'sim']],
  salto: [...ONDE, ['paraX', 'metros'], ['paraZ', 'metros']],
  feixe: [...ONDE, ['', 'dir'], ['comprimento', 'metros'], ['largura', 'metros'], ['nivel', 'byte']],
  naoDeu: ONDE,
  bicada: SIMPLES, plantou: SIMPLES, brotou: SIMPLES, tocou: SIMPLES, sumiu: SIMPLES, jorro: SIMPLES, batida: SIMPLES, pegou: SIMPLES, vacuo: SIMPLES,
  quebrou: SIMPLES, congelou: SIMPLES, rachou: SIMPLES, virouLobo: SIMPLES, virouGente: SIMPLES, mordida: SIMPLES, bote: SIMPLES,
};
const DE_PODER = Object.keys(DOS_PODERES) as EventoDePoder['tipo'][];

export function escreverEvento(escritor: Escritor, evento: Evento): void {
  escritor.byte(TIPOS.indexOf(evento.tipo));
  escreverCampos(escritor, CAMPOS[evento.tipo], evento);
}

function escreverCampos(escritor: Escritor, campos: Campos, evento: object): void {
  const valores = evento as Record<string, number>;
  for (const [campo, forma] of campos) {
    const valor = valores[campo]!;
    if (forma === 'byte' || forma === 'sim') escritor.byte(Number(valor));
    // Sem acampamento é -1, que não cabe em um byte
    else if (forma === 'casa') escritor.byte(valor + 1);
    else if (forma === 'decimo') escritor.u16(Math.min(65535, Math.round(valor * 10)));
    else if (forma === 'quantos') escritor.u16(valor);
    else if (forma === 'metros') escritor.metros(valor);
    else if (forma === 'dir') escritor.direcao(valores['dirX']!, valores['dirZ']!);
    else if (forma === 'olhar') escritor.direcao(valores['olharX']!, valores['olharZ']!);
    else if (forma === 'que') {
      const que = valor as unknown as EventoDePoder;
      escritor.byte(DE_PODER.indexOf(que.tipo));
      escreverCampos(escritor, DOS_PODERES[que.tipo], que);
    } else escritor.byte((LISTAS[forma] as readonly unknown[]).indexOf(valor));
  }
}

const LISTAS = { habilidade: HABILIDADES_EM_ORDEM, inimigo: INIMIGOS_EM_ORDEM, projetil: PROJETEIS_EM_ORDEM, consumivel: CONSUMIVEIS_EM_ORDEM, estadoDaSala: ['lutando', 'limpa'], reacao: REACOES, poder: PODERES_EM_ORDEM };

export function lerEvento(leitor: Leitor): Evento {
  const tipo = TIPOS[leitor.byte()]!;
  return lerCampos(leitor, CAMPOS[tipo], { tipo }) as unknown as Evento;
}

function lerCampos(leitor: Leitor, campos: Campos, evento: Record<string, unknown>): Record<string, unknown> {
  for (const [campo, forma] of campos) {
    if (forma === 'byte') evento[campo] = leitor.byte();
    else if (forma === 'sim') evento[campo] = leitor.byte() === 1;
    else if (forma === 'casa') evento[campo] = leitor.byte() - 1;
    else if (forma === 'decimo') evento[campo] = leitor.u16() / 10;
    else if (forma === 'quantos') evento[campo] = leitor.u16();
    else if (forma === 'metros') evento[campo] = leitor.metros();
    else if (forma === 'dir') [evento['dirX'], evento['dirZ']] = leitor.direcao();
    else if (forma === 'olhar') [evento['olharX'], evento['olharZ']] = leitor.direcao();
    else if (forma === 'que') {
      const tipo = DE_PODER[leitor.byte()]!;
      evento[campo] = lerCampos(leitor, DOS_PODERES[tipo], { tipo });
    } else evento[campo] = LISTAS[forma][leitor.byte()];
  }
  return evento;
}
