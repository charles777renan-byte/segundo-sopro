import type { FolhaAnimada } from '../arte/carregar.ts';
import guia from '../arte/boneco/guia.json' with { type: 'json' };
import { camadasDe, chaveDaForma, chaveDe, type Montagem } from './camadasDe.ts';
import type { PedidoDeJuncao } from './carregar.ts';
import { paletaDe } from './cores.ts';
import { Guardados } from './guardados.ts';
import type { FolhaJunta } from './juntar.ts';
import type { PerguntaAoTrabalhador, RespostaDoTrabalhador } from './trabalhador.ts';
import type { Visual } from './visual.ts';

export { desenharBoneco } from './desenharBoneco.ts';
export { APARENCIA_PADRAO, type Aparencia, type PecasDoVisual, type Visual } from './visual.ts';

/** Monta personagens com as camadas do que vestem. Um só para o jogo todo. */
export interface Bonecos {
  /** Começa a montar, para estar pronto quando for usado. */
  preparar(visual: Visual): void;
  /** A folha, se já estiver pronta. Se não estiver, começa a montar. */
  pedir(visual: Visual): FolhaAnimada | undefined;
  esperar(visual: Visual): Promise<FolhaAnimada>;
}

export type Juntador = (pedido: PedidoDeJuncao) => Promise<FolhaJunta>;

/** Bytes de folhas montadas que ficam guardadas: umas oito folhas. */
const MAXIMO_GUARDADO = 200_000_000;
/** As duas armas de quem joga, e o que ele está experimentando, com folga. */
const MINIMO_GUARDADO = 4;
/** Milissegundos até tentar de novo o que não carregou. */
const ESPERA_DEPOIS_DE_FALHAR = 5000;

const ENDERECOS = import.meta.glob<string>('../arte/boneco/*/*.bin', { query: '?url', import: 'default', eager: true });

/** O Worker não sabe em que página está: o endereço vai inteiro. */
function completo(endereco: string | undefined, nome: string): string {
  if (!endereco) throw new Error(`Falta a imagem "${nome}"`);
  return new URL(endereco, globalThis.location?.href ?? 'http://localhost').href;
}

export function criarBonecos(juntar: Juntador = criarTrabalhador(), enderecos: Readonly<Record<string, string>> = ENDERECOS): Bonecos {
  // A mesma roupa em outra cor de pele usa os mesmos pixels, com outra tabela de cores
  const formas = new Guardados<FolhaJunta>(({ indices }) => indices.length, MAXIMO_GUARDADO, MINIMO_GUARDADO);
  const prontos = new Guardados<FolhaAnimada>(({ indices }) => indices.length, MAXIMO_GUARDADO, MINIMO_GUARDADO);
  const montando = new Map<string, Promise<FolhaJunta>>();
  const falhas = new Map<string, number>();

  function montar({ arma, camadas }: Montagem, chave: string): Promise<FolhaJunta> {
    const emAndamento = montando.get(chave);
    if (emAndamento) return emAndamento;
    const pedir = async () =>
      juntar({
        camadas: camadas.map(({ nome, partes }) => ({ nome, partes, endereco: completo(enderecos[`../arte/boneco/${arma}/${nome}.bin`], nome) })),
      });
    const promessa = pedir()
      .then((folha) => {
        formas.por(chave, folha);
        falhas.delete(chave);
        return folha;
      })
      .catch((causa: unknown) => {
        falhas.set(chave, performance.now());
        throw new Error('O personagem não carregou. Confira a conexão e recarregue a página.', { cause: causa });
      })
      .finally(() => montando.delete(chave));
    montando.set(chave, promessa);
    return promessa;
  }

  function colorir(visual: Visual, { arma }: Montagem, forma: FolhaJunta): FolhaAnimada {
    const folha: FolhaAnimada = { ...forma, ...guia.movimentos[arma], paletas: [paletaDe(guia.paleta, visual.aparencia)] };
    prontos.por(chaveDe(visual, guia.camadas), folha);
    return folha;
  }

  function pedir(visual: Visual): FolhaAnimada | undefined {
    const pronto = prontos.pegar(chaveDe(visual, guia.camadas));
    if (pronto) return pronto;
    const montagem = camadasDe(visual, guia.camadas);
    const chave = chaveDaForma(montagem);
    const forma = formas.pegar(chave);
    if (forma) return colorir(visual, montagem, forma);
    const falhou = falhas.get(chave);
    if (falhou !== undefined && performance.now() - falhou < ESPERA_DEPOIS_DE_FALHAR) return undefined;
    montar(montagem, chave).catch((erro: unknown) => console.warn(erro));
    return undefined;
  }

  return {
    pedir,
    preparar: (visual) => void pedir(visual),
    async esperar(visual) {
      const pronto = prontos.pegar(chaveDe(visual, guia.camadas));
      if (pronto) return pronto;
      const montagem = camadasDe(visual, guia.camadas);
      const chave = chaveDaForma(montagem);
      return colorir(visual, montagem, formas.pegar(chave) ?? (await montar(montagem, chave)));
    },
  };
}

let doJogo: Bonecos | undefined;
/** O mesmo para todos: o herói, os outros e a janela da bolsa dividem o que já foi montado. */
/** Uma amostra em um arquivo só junta as camadas sem Worker. */
export const usarBonecos = (bonecos: Bonecos): void => void (doJogo = bonecos);
export const bonecosDoJogo = (): Bonecos => (doJogo ??= criarBonecos());

/** A junção em outro processador: a página não para enquanto ela roda. */
function criarTrabalhador(): Juntador {
  let trabalhador: Worker | undefined;
  let ultimo = 0;
  const esperando = new Map<number, { resolver(folha: FolhaJunta): void; recusar(erro: Error): void }>();

  function ligar(): Worker {
    const novo = new Worker(new URL('./trabalhador.ts', import.meta.url), { type: 'module' });
    novo.onmessage = ({ data }: MessageEvent<RespostaDoTrabalhador>) => {
      const quem = esperando.get(data.id);
      esperando.delete(data.id);
      if ('erro' in data) quem?.recusar(new Error(data.erro));
      else quem?.resolver(data.folha);
    };
    // Ele mesmo não abriu: ninguém vai responder. Na próxima vez, começa outro
    novo.onerror = () => {
      trabalhador = undefined;
      for (const { recusar } of esperando.values()) recusar(new Error('O Worker dos personagens não abriu'));
      esperando.clear();
    };
    return novo;
  }

  return (pedido) =>
    new Promise((resolver, recusar) => {
      trabalhador ??= ligar();
      const id = ++ultimo;
      esperando.set(id, { resolver, recusar });
      trabalhador.postMessage({ id, ...pedido } satisfies PerguntaAoTrabalhador);
    });
}
