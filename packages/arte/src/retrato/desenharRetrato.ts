import { type ImagemDaParte, type ParteDesenhada } from '../boneco/arquivo.ts';
import { PASSO } from '../boneco/encaixe.ts';
import { numeradorDe } from '../boneco/paleta.ts';
import { desenhar } from '../desenhar.ts';
import { COM_ESPADA } from '../heroi/comEspada.ts';
import { montar } from '../heroi/esqueleto.ts';
import type { Vestir } from '../heroi/peca.ts';
import { ampliar, molduraEm } from '../interface/fichas.ts';
import { MIOLO_DO_RETRATO, RETRATO } from '../interface/medidas.ts';
import { Modelo } from '../modelo.ts';
import { som, vez, type V3 } from '../vetores.ts';
import type { ParteDoRetrato } from './camadas.ts';
import { NUMERO_DA_LETRA, NUMEROS_DO_ARO, NUMEROS_DO_FUNDO, PALETA_DO_RETRATO, type Letra } from './cores.ts';
import { FEICOES, rostoDe } from './rostos.ts';

const AMPLIACAO = 2;
/** Três quartos, um pouco mais de frente que os outros retratos: os dois olhos precisam aparecer. */
const GIRO = 0.5;
/** Pixels a mais em cima: o jogo desce o retrato de quem tem chapéu ou orelhas compridas. */
export const SOBRA_EM_CIMA = 12;

const BEIRA = MIOLO_DO_RETRATO + 2;
const AREA = { largura: BEIRA * 2, altura: BEIRA * 2 + SOBRA_EM_CIMA, ancoraX: BEIRA, ancoraY: BEIRA + SOBRA_EM_CIMA };
/** Metros a mais de pescoço: de perto, o cachecol não pode cobrir a boca e o queixo. */
const PESCOCO = 0.055;
const pose = COM_ESPADA.parado.pose(0);
const corpo = (() => {
  const c = montar(pose);
  const subir = (p: V3) => som(p, vez(c.peito.y, PESCOCO));
  return { ...c, pescoco: subir(c.pescoco), cabeca: { ...c.cabeca, o: subir(c.cabeca.o) } };
})();
const numerar = numeradorDe(PALETA_DO_RETRATO);

interface Camada {
  cores: Int32Array;
  perto: Float32Array;
}

function desenharDePerto(vestir: Vestir, sombras?: Vestir): Camada {
  const vestido = (v: Vestir) => {
    const m = new Modelo();
    v(m, corpo, pose);
    m.carimbos.length = 0;
    return ampliar(m, corpo.cabeca.o, AMPLIACAO);
  };
  return desenhar(numerar(vestido(vestir)), GIRO, AREA, { contorno: false, ...(sombras && { sombreadores: vestido(sombras) }) });
}

/** Cada rosto é desenhado uma vez só: as pinturas em cima dele o usam de novo. */
const rostos = new Map<number, Camada>();
function rostoEm(feicao: number): Camada {
  const pronto = rostos.get(feicao) ?? desenharDePerto(rostoDe(FEICOES[feicao]!));
  rostos.set(feicao, pronto);
  return pronto;
}

/** As letras viram números da tabela, só onde há rosto, e ficam na profundidade dele. */
function pintar({ pintura = [], aFrente = 0 }: ParteDoRetrato, feicao: number): Camada {
  const rosto = rostoEm(feicao);
  const cores = new Int32Array(rosto.cores.length).fill(-1);
  const perto = rosto.perto.map((p) => p + aFrente * PASSO);
  for (const [x, y, linhas] of pintura) {
    linhas.split(' ').forEach((linha, b) =>
      [...linha].forEach((letra, a) => {
        const [i, j] = [AREA.ancoraX + x + a, AREA.ancoraY + y + b];
        const o = j * AREA.largura + i;
        if (letra === '.' || i < 0 || j < 0 || i >= AREA.largura || j >= AREA.altura || rosto.cores[o]! < 0) return;
        const numero = NUMERO_DA_LETRA[letra as Letra];
        if (numero === undefined) throw new Error(`Não conheço a letra "${letra}" do retrato`);
        cores[o] = numero;
      }),
    );
  }
  return { cores, perto };
}

/** Só o que pode aparecer pelo buraco da moldura, com a sobra de cima. */
function peloBuraco(x: number, y: number): boolean {
  const [u, v] = [x + 0.5 - AREA.ancoraX, y + 0.5 - AREA.ancoraY];
  return Math.hypot(u, v) <= BEIRA || Math.hypot(u, v + SOBRA_EM_CIMA) <= BEIRA || (Math.abs(u) <= BEIRA && v < 0 && v > -SOBRA_EM_CIMA);
}

function recortar({ cores, perto }: Camada): ImagemDaParte | undefined {
  const cheios = Array.from(cores.keys()).filter((o) => cores[o]! >= 0 && peloBuraco(o % AREA.largura, Math.floor(o / AREA.largura)));
  if (!cheios.length) return undefined;
  const [xs, ys] = [cheios.map((o) => o % AREA.largura), cheios.map((o) => Math.floor(o / AREA.largura))];
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const [largura, altura] = [Math.max(...xs) - x0 + 1, Math.max(...ys) - y0 + 1];
  const imagem = {
    largura,
    altura,
    x: x0 - AREA.ancoraX,
    y: y0 - AREA.ancoraY,
    cores: new Uint8Array(largura * altura),
    profundidades: new Int8Array(largura * altura),
  };
  cheios.forEach((o, i) => {
    const para = (ys[i]! - y0) * largura + xs[i]! - x0;
    imagem.cores[para] = cores[o]!;
    imagem.profundidades[para] = Math.max(-127, Math.min(127, Math.round(perto[o]! / PASSO)));
  });
  return imagem;
}

/** Um quadro por feição. O que não muda com o rosto é uma imagem só. */
export function desenharParteDoRetrato(versoes: readonly ParteDoRetrato[]): ParteDesenhada {
  const imagens: ImagemDaParte[] = [];
  const numeros = versoes.map((versao, feicao) => {
    const imagem = recortar(versao.desenhar ? desenharDePerto(versao.desenhar, versao.sombras) : pintar(versao, feicao));
    return imagem && imagens.push(imagem) - 1;
  });
  return { imagens, quadros: FEICOES.map((_, i) => ({ imagem: numeros[i % numeros.length], x: 0, y: 0, z: 0 })) };
}

/** O aro e o fundo, do tamanho do retrato. Não entra na conta da profundidade: vai embaixo e em volta. */
export function desenharMoldura(): ParteDesenhada {
  const cores = Uint8Array.from({ length: RETRATO * RETRATO }, (_, i) =>
    Math.max(0, molduraEm(i % RETRATO, Math.floor(i / RETRATO), NUMEROS_DO_ARO, ...NUMEROS_DO_FUNDO)),
  );
  const imagem = { largura: RETRATO, altura: RETRATO, x: 0, y: 0, cores, profundidades: new Int8Array(cores.length) };
  return { imagens: [imagem], quadros: FEICOES.map(() => ({ imagem: 0, x: 0, y: 0, z: 0 })) };
}
