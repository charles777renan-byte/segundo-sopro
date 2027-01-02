import type { Onde } from './motor.ts';
import type { Receita } from './receita.ts';

// Como a página de efeitos mostra cada receita: uma cena curta que se repete. Não vale no jogo, onde quem diz a
// hora são as regras. Sem cena aqui, os momentos tocam em fila.

/** Quem joga fica em (0, 0), e o bando em volta do alvo. */
export const ALVO = { x: 4.4, z: -1.2 };
const LONGE = Math.hypot(ALVO.x, ALVO.z);
const MIRA = { dirX: ALVO.x / LONGE, dirZ: ALVO.z / LONGE };
export const DE_QUEM_JOGA: Onde = { x: 0, z: 0, ...MIRA, paraX: ALVO.x, paraZ: ALVO.z, raio: 3, nivel: 0, vez: 1 };
const NO_ALVO: Onde = { ...ALVO, ...MIRA, raio: 3 };
/** Sem o outro lado, o golpe aponta para onde se olha. */
const GOLPE: Onde = { x: 0, z: 0, ...MIRA };

export interface Passo {
  /** Um momento, no segundo `em`; ou uma fase, de `em` até `ate`. */
  em: number;
  ate?: number;
  toca: string;
  onde?: Onde | ((tempo: number, t: number) => Onde);
}
export interface Cena { dura: number; passos: readonly Passo[] }

const roda = (k: number, tempo: number, raio = 1.9): Onde => {
  const a = tempo * 2.6 + (k / 6) * Math.PI * 2;
  return { x: Math.cos(a) * raio, z: Math.sin(a) * raio, dirX: -Math.sin(a), dirZ: Math.cos(a), altura: 2, id: k };
};
/** Seis voam em roda, e de tempos em tempos um mergulha e volta. */
function corvo(k: number): Passo[] {
  const em = 0.9 + k * 0.5;
  const mergulho = (t: number): Onde => {
    const de = roda(k, em);
    return { x: de.x + (ALVO.x - de.x) * t, z: de.z + (ALVO.z - de.z) * t, dirX: ALVO.x - de.x, dirZ: ALVO.z - de.z, altura: 2 - t * 1.05, id: k };
  };
  return [
    { em: 0.1, ate: em, toca: 'voa', onde: (tempo) => roda(k, tempo + 0.1) },
    { em, ate: em + 0.3, toca: 'mergulha', onde: (_, t) => mergulho(t) },
    { em: em + 0.3, toca: 'bicou', onde: { ...NO_ALVO, dirX: ALVO.x, dirZ: ALVO.z } },
    { em: em + 0.3, ate: em + 0.9, toca: 'voa', onde: (_, t) => ({ ...mergulho(1 - t), dirX: -ALVO.x, dirZ: -ALVO.z }) },
    { em: em + 0.9, ate: 4.6, toca: 'voa', onde: (tempo) => roda(k, em + tempo) },
  ];
}
const PULOS = [[0, 0], [4, -1.4], [5.6, 0.6], [3.4, 1.4], [4.4, -2.8], [6.2, -1.4], [2.6, -0.4], [4.8, 0.4]] as const;
const lugar = (k: number) => ({ x: PULOS[k % PULOS.length]![0], z: PULOS[k % PULOS.length]![1] });
const entre = (k: number, extra: Onde = { x: 0, z: 0 }): Onde => {
  const [de, para] = [lugar(k), lugar(k + 1)];
  return { ...extra, ...de, dirX: para.x - de.x, dirZ: para.z - de.z, paraX: para.x, paraZ: para.z, vez: k + 1 };
};
const sete = <T>(faz: (k: number) => T): T[] => Array.from({ length: 7 }, (_, k) => faz(k));

const CENAS: Readonly<Record<string, Cena>> = {
  corvos: { dura: 5, passos: [{ em: 0, toca: 'usou', onde: GOLPE }, ...Array.from({ length: 6 }, (_, k) => corvo(k)).flat()] },
  semente: { dura: 4.4, passos: [
    { em: 0.1, toca: 'usou', onde: GOLPE },
    { em: 0.1, ate: 0.55, toca: 'voa', onde: (_, t) => ({ x: ALVO.x * t, z: ALVO.z * t, altura: 1 - t + Math.sin(t * Math.PI) * 1.9 }) },
    { em: 0.55, toca: 'plantou', onde: NO_ALVO }, { em: 0.55, ate: 1.2, toca: 'dorme', onde: NO_ALVO }, { em: 1.2, ate: 1.5, toca: 'acorda', onde: NO_ALVO }, { em: 1.5, toca: 'brotou', onde: { ...NO_ALVO, raio: 2.5 } },
  ] },
  sino: { dura: 4.6, passos: [
    { em: 0.1, toca: 'chegou', onde: NO_ALVO }, { em: 0.1, ate: 0.4, toca: 'chega', onde: NO_ALVO }, { em: 0.4, ate: 1.5, toca: 'espera', onde: NO_ALVO },
    ...[1.5, 3].flatMap((em): Passo[] => [
      { em, toca: 'tocou', onde: { ...NO_ALVO, raio: 6.5 } }, { em, ate: em + 0.9, toca: 'balanca', onde: NO_ALVO },
      { em, ate: em + 0.5, toca: 'onda', onde: (_, t) => ({ ...NO_ALVO, raio: 6.5 * t, id: em }) }, { em: em + 0.9, ate: em + 1.5, toca: 'espera', onde: NO_ALVO },
    ]),
  ] },
  forno: { dura: 3.4, passos: [{ em: 0.2, ate: 2.6, toca: 'sopra', onde: (tempo) => ({ ...GOLPE, raio: 3.2 + Math.min(1, tempo / 1.1) * 3.6 }) }, { em: 0.8, toca: 'cresceu', onde: GOLPE }] },
  aurora: { dura: 4.2, passos: [
    ...[0, 0.55, 1.25].map((em, nivel): Passo => ({ em: em + 0.1, ate: [0.65, 1.35, 1.9][nivel]!, toca: 'carrega', onde: { ...GOLPE, nivel, raio: [11, 14, 18][nivel]!, largura: [0.45, 0.7, 1.15][nivel]! } })),
    { em: 0.65, toca: 'subiu', onde: { ...GOLPE, nivel: 1 } }, { em: 1.35, toca: 'subiu', onde: { ...GOLPE, nivel: 2 } },
    { em: 1.9, toca: 'soltou', onde: { ...GOLPE, nivel: 2, raio: 18, largura: 1.15 } },
    { em: 1.9, ate: 2.45, toca: 'racha', onde: { ...GOLPE, x: MIRA.dirX, z: MIRA.dirZ, paraX: MIRA.dirX * 17, paraZ: MIRA.dirZ * 17 } }, { em: 2.45, toca: 'rachou', onde: { ...GOLPE, raio: 18 } },
  ] },
  pele: { dura: 4, passos: [
    { em: 0.1, toca: 'virou', onde: GOLPE }, { em: 0.1, ate: 2.9, toca: 'corre', onde: (_, t) => ({ x: ALVO.x * Math.min(1, t * 1.6), z: ALVO.z * Math.min(1, t * 1.6) }) },
    ...[1, 1.5, 2].flatMap((em): Passo[] => [{ em: em - 0.2, toca: 'bote', onde: { ...NO_ALVO, x: ALVO.x - 1 } }, { em, toca: 'mordeu', onde: { ...NO_ALVO, raio: 1.7 } }]), { em: 2.9, toca: 'voltou', onde: { ...NO_ALVO, raio: 5.5 } },
  ] },
  poco: { dura: 4.4, passos: [{ em: 0, toca: 'usou', onde: NO_ALVO }, { em: 0.1, ate: 2.4, toca: 'gira', onde: (tempo) => ({ ...NO_ALVO, raio: 4.6 * Math.min(1, 0.15 + tempo * 3.4) * Math.min(1, 0.35 + (2.3 - tempo) * 3) }) }, { em: 2.4, toca: 'jorrou', onde: { ...NO_ALVO, raio: 3.4 } }] },
  lua: { dura: 4, passos: [
    { em: 0.1, toca: 'usou', onde: GOLPE },
    ...sete((k): Passo[] => [
      { em: 0.1 + k * 0.38, ate: 0.48 + k * 0.38, toca: 'voa', onde: (_, t) => { const o = entre(k); return { x: o.x + o.dirX! * t, z: o.z + o.dirZ! * t }; } },
      { em: 0.48 + k * 0.38, toca: 'bateu', onde: { x: entre(k).paraX!, z: entre(k).paraZ!, dirX: entre(k).dirX!, dirZ: entre(k).dirZ!, vez: k + 1 } },
    ]).flat(),
  ] },
  fio: { dura: 3.6, passos: [
    { em: 0.1, toca: 'usou', onde: GOLPE }, ...sete((k): Passo => ({ em: 0.2 + k * 0.06, toca: 'saltou', onde: entre(k) })),
    ...sete((k): Passo => ({ em: 0.7, ate: 2.8, toca: 'preso', onde: lugar(k + 1) })), ...sete((k): Passo => ({ em: 0.7, ate: 2.8, toca: 'laco', onde: entre(k + 1, { x: 0, z: 0, id: k }) })).slice(0, 6),
  ] },
  inverno: { dura: 4.2, passos: [
    { em: 0, toca: 'usou', onde: { ...NO_ALVO, raio: 4.4 } }, { em: 0.1, ate: 3.4, toca: 'frio', onde: { ...NO_ALVO, raio: 4.4 } },
    ...sete((k): Passo[] => [{ em: 1 + k * 0.08, toca: 'congelou', onde: lugar(k + 1) }, { em: 1 + k * 0.08, ate: 2.4, toca: 'gelo', onde: { ...lugar(k + 1), id: k } }, { em: 2.4, ate: 2.8, toca: 'racha', onde: { ...lugar(k + 1), id: k } }]).slice(0, 5).flat(),
    { em: 2.8, toca: 'quebrou', onde: { ...NO_ALVO, raio: 2.3 } },
  ] },
  sombra: { dura: 3.4, passos: [{ em: 0.1, toca: 'usou', onde: GOLPE }, { em: 0.3, ate: 2.8, toca: 'escorre', onde: GOLPE }] },
  troca: { dura: 3.4, passos: [{ em: 0.2, toca: 'usou', onde: DE_QUEM_JOGA }, { em: 0.3, ate: 0.95, toca: 'puxa', onde: NO_ALVO }, { em: 0.95, toca: 'fechou', onde: NO_ALVO }] },
  passoDoTrovao: { dura: 3.6, passos: [{ em: 0.3, toca: 'usou', onde: DE_QUEM_JOGA }] },
  colheita: { dura: 3.4, passos: [{ em: 0.3, toca: 'usou', onde: { ...GOLPE, x: ALVO.x - 1.9, z: ALVO.z + 0.5 } }, ...[1, 2, 3, 4].map((k): Passo => ({ em: 0.7 + k * 0.12, toca: 'colheu', onde: lugar(k) }))] },
  andarilho: { dura: 5, passos: [
    { em: 0.1, toca: 'usou', onde: GOLPE }, { em: 0.1, ate: 4.4, toca: 'anda', onde: (_, t) => ({ x: ALVO.x * t * 1.3, z: ALVO.z * t * 1.3 + Math.sin(t * 9) * 0.5, id: 1 }) },
    { em: 1.9, toca: 'levantou', onde: NO_ALVO }, { em: 2.5, toca: 'levantou', onde: lugar(3) }, { em: 3.1, toca: 'juntou', onde: NO_ALVO },
  ] },
};

/** Um poder que ainda não tem cena: cada momento por vez, e as fases depois. */
export function cenaDe(id: string, receita: Receita): Cena {
  const pronta = CENAS[id];
  // Uma receita que alguém reescreveu pode ter perdido ou ganhado momentos
  const sabidos = new Set([...Object.keys(receita.momentos), ...Object.keys(receita.fases ?? {})]);
  const [passos, citados] = [pronta ? pronta.passos.filter((p) => sabidos.has(p.toca)) : [], new Set(pronta?.passos.map((p) => p.toca))];
  let em = pronta?.dura ?? 0.2;
  const soltos = [...sabidos].filter((m) => !citados.has(m)).map((toca): Passo => {
    const fase = receita.fases?.[toca] !== undefined;
    const passo: Passo = { em, toca, onde: fase ? NO_ALVO : DE_QUEM_JOGA, ...(fase && { ate: em + 1.6 }) };
    em += fase ? 1.8 : 1;
    return passo;
  });
  return { dura: pronta && !soltos.length ? pronta.dura : Math.max(2.8, em + 0.6), passos: [...passos, ...soltos] };
}
