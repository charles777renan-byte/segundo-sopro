import { CORES_DO_CABELO, daLista, PELAGENS, PELES } from './opcoes.ts';
import type { Aparencia } from './visual.ts';

// O gerador desenha todo mundo com a mesma pele e o mesmo cabelo. Aqui, a cor que o jogador escolheu vira
// a escala inteira de tons, com a mesma distância entre claro e escuro que a arte original tem: sombras
// puxadas para o roxo, luzes para o amarelo. As contas são em OKLab, em que claridade é o que o olho vê.

interface Cor {
  /** De 0, preto, a 1, branco. */
  claridade: number;
  a: number;
  b: number;
}

/** Cores da tabela do gerador. */
export interface PaletaDoBoneco {
  cores: readonly number[];
  materiais: Readonly<Record<string, readonly number[]>>;
}

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const daTela = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

export function paraOklab(cor: number): Cor {
  const [r, g, b] = [cor >> 16, (cor >> 8) & 255, cor & 255].map((v) => linear(v / 255)) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    claridade: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

export function deOklab({ claridade, a, b }: Cor): number {
  const l = (claridade + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (claridade - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (claridade - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const canais = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.round(Math.max(0, Math.min(1, daTela(Math.max(0, v)))) * 255));
  return (canais[0]! << 16) | (canais[1]! << 8) | canais[2]!;
}

/** Quanto as luzes de um cabelo escuro clareiam como as de um claro: o resto acompanha a cor. */
const BRILHO = 0.38;
const TETO = 0.99;

/** A escala do molde, refeita em volta de outra cor. A cor escolhida fica no lugar da de referência. */
export function tonsEmVolta(cor: number, molde: readonly number[], referencia: number): number[] {
  const alvo = paraOklab(cor);
  const centro = paraOklab(molde[referencia]!);
  const croma = Math.hypot(alvo.a, alvo.b);
  const matiz = Math.atan2(alvo.b, alvo.a);
  return molde.map((tom, i) => {
    if (i === referencia) return cor;
    const t = paraOklab(tom);
    const vezes = alvo.claridade * (t.claridade / centro.claridade);
    const somando = alvo.claridade + ((1 - alvo.claridade) * (t.claridade - centro.claridade)) / (1 - centro.claridade);
    // Perto do branco não há para onde clarear: os tons se apertam, mas não se igualam
    const espaco = TETO - alvo.claridade;
    const clareia = vezes + (somando - vezes) * BRILHO - alvo.claridade;
    const claridade = t.claridade < centro.claridade ? vezes : alvo.claridade + espaco * (1 - Math.exp(-clareia / espaco));
    // Cinza continua cinza: a saturação acompanha a da cor escolhida
    const c = Math.min(0.2, croma * Math.min(1.6, Math.hypot(t.a, t.b) / Math.hypot(centro.a, centro.b)));
    const giro = virarPara(matiz, t.claridade > centro.claridade ? AMARELO : ROXO, Math.abs(t.claridade - centro.claridade));
    return deOklab({ claridade, a: c * Math.cos(giro), b: c * Math.sin(giro) });
  });
}

const AMARELO = 1.45;
const ROXO = -0.6;
/** Gira a cor para o lado da luz ou da sombra, sem passar dele nem ir tão longe que vire outra cor. */
function virarPara(matiz: number, destino: number, quanto: number): number {
  const falta = Math.atan2(Math.sin(destino - matiz), Math.cos(destino - matiz));
  return matiz + Math.sign(falta) * Math.min(Math.abs(falta), quanto * 1.1);
}

export function misturar(x: number, y: number, t: number): number {
  const [p, q] = [paraOklab(x), paraOklab(y)];
  const entre = (v: number, w: number) => v + (w - v) * t;
  return deOklab({ claridade: entre(p.claridade, q.claridade), a: entre(p.a, q.a), b: entre(p.b, q.b) });
}

/** O tom do molde que recebe a cor escolhida, contando a linha: o que cobre a maior parte da peça. */
const TOM_DA_PELE = 3;
const TOM_DO_CABELO = 3;

/** O escuro e o claro de um pelo. Em pelo escuro, o que seria mais escuro fica mais claro, ou sumiria. */
export function contrastesDe(pelo: number): { escuro: number; claro: number } {
  const { claridade, a, b } = paraOklab(pelo);
  return {
    escuro: claridade < 0.38 ? deOklab({ claridade: claridade + 0.24, a, b }) : deOklab({ claridade: claridade * 0.52, a: a * 0.8, b: b * 0.6 }),
    claro: claridade > 0.8 ? deOklab({ claridade: 0.62, a, b }) : deOklab({ claridade: claridade + (0.95 - claridade) * 0.7, a: a * 0.35, b: b * 0.45 }),
  };
}

/** As cores de cada parte da pelagem. */
function pelagemDe(tipo: (typeof PELAGENS)[number], pelo: number): Record<'PELO_ANEL' | 'PELO_PINTA' | 'PELO_PONTA', number> {
  const { escuro, claro } = contrastesDe(pelo);
  const [anel, pinta, ponta] = {
    lisa: [pelo, pelo, pelo],
    pintada: [pelo, escuro, pelo],
    listrada: [escuro, pelo, escuro],
    pontaEscura: [pelo, pelo, escuro],
    mesclada: [misturar(pelo, claro, 0.45), misturar(pelo, escuro, 0.5), misturar(pelo, claro, 0.3)],
    claraNoRosto: [pelo, pelo, claro],
  }[tipo] as [number, number, number];
  return { PELO_ANEL: anel, PELO_PINTA: pinta, PELO_PONTA: ponta };
}

/** A tabela de cores do gerador com a pele, o cabelo e a pelagem deste personagem. */
export function paletaDe({ cores, materiais }: PaletaDoBoneco, { pele, corDoCabelo, pelagem }: Aparencia): number[] {
  const nova = [...cores];
  const molde = (nome: string) => cores.slice(materiais[nome]![0], materiais[nome]![0]! + materiais[nome]![1]!);
  const pintar = (nome: string, tons: readonly number[]) => tons.forEach((cor, i) => (nova[materiais[nome]![0]! + i] = cor));

  const daPele = tonsEmVolta(daLista(PELES, pele), molde('PELE'), TOM_DA_PELE);
  const corDoPelo = daLista(CORES_DO_CABELO, corDoCabelo);
  const doCabelo = tonsEmVolta(corDoPelo, molde('CABELO'), TOM_DO_CABELO);
  pintar('PELE', daPele);
  pintar('CABELO', doCabelo);
  pintar('PELO', doCabelo);
  pintar('BARBA_RALA', daPele.map((cor, i) => misturar(cor, doCabelo[Math.min(i, 3)]!, 0.3)));
  for (const [nome, cor] of Object.entries(pelagemDe(daLista(PELAGENS, pelagem), corDoPelo))) {
    pintar(nome, tonsEmVolta(cor, molde(nome), TOM_DO_CABELO));
  }
  return nova;
}
