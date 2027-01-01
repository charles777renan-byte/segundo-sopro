import { CAMADAS, type Parte } from '../boneco/camadas.ts';
import { CORPO } from '../heroi/esqueleto.ts';
import { BARBAS } from '../heroi/barbas.ts';
import { CABELO, PELE } from '../heroi/materiais.ts';
import type { Vestir } from '../heroi/peca.ts';
import type { Material } from '../material.ts';
import { em, mover } from '../vetores.ts';
import { BARBA_POR_FAZER, MARCAS, OLHOS, PELAGENS, TRACOS, type Pintura } from './pinturas.ts';
import { cascaDoQueixo, encurtar, FEICOES, noQueixo, QUANTOS_ROSTOS, rostoDe, type Feicao } from './rostos.ts';

/** O que se desenha de uma vez. Uma pintura só aparece onde há rosto embaixo dela. */
export interface ParteDoRetrato {
  desenhar?: Vestir;
  sombras?: Vestir;
  pintura?: Pintura;
  /** Passos de profundidade à frente do rosto: os olhos aparecem por cima da franja fina. */
  aFrente?: number;
}
/** Uma parte que muda com o rosto tem uma versão para cada feição, na ordem de `FEICOES`. */
export type CamadaDoRetrato = Record<string, readonly ParteDoRetrato[]>;

const OLHOS_A_FRENTE = 6;
const r = CORPO.cabeca;
const sombraDoCabelo: Vestir = (m, { cabeca: c }) => m.grupo(0).ovo(CABELO, mover(c, [0, r * 0.36, -r * 0.16]), [r * 0.98, r * 0.84, r * 0.98]);
const cranio: Vestir = (m, { cabeca: c }) =>
  m.grupo(0.05).ovo(PELE, mover(c, [0, r * 0.08, 0]), [r * 0.86, r * 0.92, r * 0.9]).cone(PELE, em(c, [0, -0.28 * r, 0.22 * r]), em(c, [0, -0.72 * r, 0.46 * r]), r * 0.6, r * 0.2);

/** As barbas fechadas: o material e a grossura, em raios da cabeça. */
const CASCAS: Readonly<Record<string, readonly [Material, number]>> = { cheia: [CABELO, 0.1], longa: [CABELO, 0.1] };
function comCasca(nome: string, barba: Vestir, feicao: Feicao): Vestir {
  const casca = CASCAS[nome];
  if (!casca) return barba;
  const fechada = cascaDoQueixo(...casca, feicao);
  return (m, c, pose) => {
    fechada(m, c, pose);
    barba(m, c, pose);
  };
}

/** A mesma pintura em cima de cada rosto. */
const emCadaRosto = (pintura: Pintura, aFrente = 0): CamadaDoRetrato => ({ tudo: FEICOES.map(() => ({ pintura, aFrente })) });
const comNumero = (prefixo: string, camadas: readonly CamadaDoRetrato[]): [string, CamadaDoRetrato][] =>
  camadas.map((camada, i) => [`${prefixo}${i}`, camada]);

/** Do boneco vêm as mesmas peças, desenhadas de perto. O que não chega à altura dos ombros fica de fora. */
const FORA = /^(corpo|descalco|barba-.*|kharu-cauda-.*|espadaLonga.*|arco\d|cajado.*|.*Botas\d)$/;
const doBoneco = Object.entries(CAMADAS)
  .filter(([nome]) => !FORA.test(nome))
  .map(([nome, { partes }]): [string, CamadaDoRetrato] => [
    nome,
    Object.fromEntries(
      Object.entries(partes).map(([parte, { desenhar, sombras }]: [string, Parte]) => [
        parte,
        [{ desenhar: nome === 'kharu-orelhas-lebre' ? encurtar(desenhar, 0.6) : desenhar, ...(sombras && { sombras }) }],
      ]),
    ),
  ]);

export const CAMADAS_DO_RETRATO: Readonly<Record<string, CamadaDoRetrato>> = Object.fromEntries([
  [
    'rosto',
    {
      pele: FEICOES.map((f) => ({ desenhar: rostoDe(f), sombras: sombraDoCabelo })),
      tracos: FEICOES.map((_, i) => ({ pintura: TRACOS[i % QUANTOS_ROSTOS]! })),
    },
  ],
  ...comNumero('pelagem-', PELAGENS.map((p) => emCadaRosto(p))),
  ...comNumero('olhos-', OLHOS.map((p) => emCadaRosto(p, OLHOS_A_FRENTE))),
  ...comNumero('marca-', [{}, ...MARCAS.map(({ pintura, noOlho }) => emCadaRosto(pintura, noOlho ? OLHOS_A_FRENTE : 0))]),
  ...Object.entries(BARBAS).map(([nome, barba]): [string, CamadaDoRetrato] => [
    `barba-${nome}`,
    { tudo: FEICOES.map((f) => ({ desenhar: comCasca(nome, noQueixo(barba, f), f), sombras: cranio })) },
  ]),
  // De perto, a barba por fazer é uma sombra na pele, e não uma casca em volta dela
  ['barba-porFazer', emCadaRosto(BARBA_POR_FAZER)],
  ...doBoneco,
]);
