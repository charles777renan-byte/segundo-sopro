import { RETRATO } from '@segundo-sopro/arte/interface';
import guia from '../arte/retrato/guia.json' with { type: 'json' };
import { descomprimir, lerCamada, type CamadaAberta, type ParteAberta } from './arquivo.ts';
import { camadasDe, type CamadasDoGuia, type Uso } from './camadasDe.ts';
import { paletaDoRetrato } from './coresDoRetrato.ts';
import { Guardados } from './guardados.ts';
import { juntar } from './juntar.ts';
import { daLista, MARCAS, OLHOS, PELAGENS, ROSTOS } from './opcoes.ts';
import type { Aparencia, PecasDoVisual } from './visual.ts';

// O retrato redondo de quem joga, montado com as peças que ele veste, vistas de perto. É pequeno: junta-se
// na hora, sem Worker.

export interface Retratista {
  /**
   * Um canvas novo de 58 por 58, com moldura. Sem peças, mostra a camisa de baixo. Para esconder o elmo,
   * mande as peças com `elmo` vazio.
   */
  desenhar(aparencia: Aparencia, pecas?: PecasDoVisual): HTMLCanvasElement;
}

const SEM_ROUPA: PecasDoVisual = { arma: '', peito: '', elmo: '', botas: '' };
const ENDERECOS = import.meta.glob<string>('../arte/retrato/*.bin', { query: '?url', import: 'default', eager: true });
const LIMITE_DA_ESPERA = 60_000;
const GUARDADOS = 200;
/** O alto da cabeça pode ir até aqui, contando do meio; quem passa disso desce na moldura. */
const ALTO = -19;
const DESCE_ATE = 5;

const PARTES: Readonly<Record<string, Readonly<Record<string, number>>>> = guia.camadas;
const CAMADAS: CamadasDoGuia = Object.fromEntries(Object.entries(PARTES).map(([nome, partes]) => [nome, { partes: Object.keys(partes) }]));

/** O que vem junto do boneco e o que só existe de perto, de dentro para fora. */
function camadasDoRetrato(aparencia: Aparencia, pecas: PecasDoVisual): Uso[] {
  const indice = (lista: readonly unknown[], i: number) => lista.indexOf(daLista(lista, i));
  const { camadas } = camadasDe({ aparencia, pecas, mostrarElmo: true }, CAMADAS);
  return [
    { nome: 'rosto', partes: ['pele'] },
    ...(aparencia.raca === 'kharu' ? [{ nome: `pelagem-${indice(PELAGENS, aparencia.pelagem)}` }] : []),
    ...camadas.filter(({ nome }) => PARTES[nome]),
    // Na mesma profundidade ganha quem vem depois: a boca e as marcas ficam por cima da barba por fazer
    { nome: 'rosto', partes: ['tracos'] },
    { nome: `olhos-${indice(OLHOS, aparencia.olhos)}` },
    { nome: `marca-${indice(MARCAS, aparencia.marca)}` },
  ];
}

const fundoDe = (arma: string): readonly number[] =>
  arma.startsWith('arco') ? guia.fundos.arco : arma.startsWith('cajado') ? guia.fundos.cajado : guia.fundos.espada;

/** As cores dos 58 por 58 pixels; menos um é vazio. */
export function pintarRetrato({ partes }: CamadaAberta, aparencia: Aparencia, pecas: PecasDoVisual = SEM_ROUPA): Int32Array {
  const rosto = ROSTOS.indexOf(daLista(ROSTOS, aparencia.rosto)) + (aparencia.corpo === 1 ? guia.rostos : 0);
  const usadas = camadasDoRetrato(aparencia, pecas).flatMap(({ nome, partes: quais }) =>
    Object.entries(PARTES[nome]!).flatMap(([parte, i]) => (!quais || quais.includes(parte) ? [soOQuadro(partes[i]!, rosto)] : [])),
  );
  const pessoa = juntar(usadas, 1, { linhas: guia.paleta.linhas, rosto: guia.paleta.rosto as [number, number] });
  const cores = paletaDoRetrato(guia.paleta, guia.letras, aparencia);
  [cores[guia.fundo[0]!], cores[guia.fundo[1]!]] = fundoDe(pecas.arma) as [number, number];

  const moldura = partes[0]!.cores;
  const meio = RETRATO / 2;
  const desce = Math.max(0, Math.min(DESCE_ATE, ALTO - altoDa(pessoa.indices, pessoa.largura, meio) + pessoa.ancoraY));
  return Int32Array.from(moldura, (daMoldura, o) => {
    if (daMoldura === 0) return -1;
    if (!guia.fundo.includes(daMoldura)) return cores[daMoldura]!;
    const x = (o % RETRATO) - meio + pessoa.ancoraX;
    const y = Math.floor(o / RETRATO) - meio + pessoa.ancoraY - desce;
    const dentro = x >= 0 && y >= 0 && x < pessoa.largura && y < pessoa.altura;
    return cores[(dentro && pessoa.indices[y * pessoa.largura + x]) || daMoldura]!;
  });
}

const soOQuadro = (p: ParteAberta, q: number): ParteAberta => ({
  ...p,
  imagem: p.imagem.subarray(q, q + 1),
  x: p.x.subarray(q, q + 1),
  y: p.y.subarray(q, q + 1),
  z: p.z.subarray(q, q + 1),
});

/** A primeira linha com um pedaço de verdade da cabeça: uma pena ou a ponta de uma arma não contam. */
function altoDa(indices: Uint8Array, largura: number, minimo: number): number {
  const quantos = Math.ceil(minimo / 5);
  for (let y = 0; y * largura < indices.length; y++) {
    if (indices.subarray(y * largura, (y + 1) * largura).filter((cor) => cor > 0).length >= quantos) return y;
  }
  return 0;
}

/** As peças que mudam o retrato entram na chave; botas não. */
const chaveDe = (aparencia: Aparencia, { arma, peito, elmo, capa = '' }: PecasDoVisual): string =>
  [...Object.entries(aparencia).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, v]) => v), arma, peito, elmo, capa].join('|');

export function criarRetratista(camadas: CamadaAberta): Retratista {
  const prontos = new Guardados<ImageData>(() => 1, GUARDADOS, 1);
  return {
    desenhar(aparencia, pecas = SEM_ROUPA) {
      const chave = chaveDe(aparencia, pecas);
      let pixels = prontos.pegar(chave);
      if (!pixels) {
        pixels = new ImageData(RETRATO, RETRATO);
        const { data } = pixels;
        pintarRetrato(camadas, aparencia, pecas).forEach((cor, o) => {
          if (cor >= 0) data.set([cor >> 16, (cor >> 8) & 255, cor & 255, 255], o * 4);
        });
        prontos.por(chave, pixels);
      }
      const canvas = document.createElement('canvas');
      [canvas.width, canvas.height] = [RETRATO, RETRATO];
      canvas.getContext('2d')!.putImageData(pixels, 0, 0);
      return canvas;
    },
  };
}

let carregando: Promise<Retratista> | undefined;
/** Baixa uma vez só. Se falhar, a próxima chamada tenta de novo. */
export function carregarRetratos(): Promise<Retratista> {
  carregando ??= baixar().catch((causa: unknown) => {
    carregando = undefined;
    throw new Error('Os retratos do jogo não carregaram. Confira a conexão e recarregue a página.', { cause: causa });
  });
  return carregando;
}

async function baixar(): Promise<Retratista> {
  const resposta = await fetch(ENDERECOS['../arte/retrato/camadas.bin']!, { signal: AbortSignal.timeout(LIMITE_DA_ESPERA) });
  if (!resposta.ok) throw new Error(`O servidor respondeu ${resposta.status}`);
  return criarRetratista(lerCamada(await descomprimir(new Uint8Array(await resposta.arrayBuffer()))));
}
