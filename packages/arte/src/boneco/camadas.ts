import type { TipoDeArma } from '@segundo-sopro/sim';
import { botasDoArcanista, chapeuDoArcanista, tunicaDeBaixo, tunicaDeCima } from '../heroi/arcanista.ts';
import { capuzDeAprendiz, sapatosDeAprendiz, tunicaDeAprendiz } from '../heroi/arcanistaDeGrau.ts';
import { espadaLonga } from '../heroi/armas.ts';
import {
  arcoDaTorre,
  arcoDePastor,
  cajadoDeLareira,
  cajadoDoIncendiario,
  espadaDeGuarda,
  laminaDaRonda,
} from '../heroi/armasDeGrau.ts';
import { BARBAS } from '../heroi/barbas.ts';
import { aljava, botasDoCacador, capuzDoCacador, gibaoDeBaixo, gibaoDeCima } from '../heroi/cacador.ts';
import { botasDeTrilha, coleteDeTrilha, gorroDeTrilha } from '../heroi/cacadorDeGrau.ts';
import { CABELOS } from '../heroi/cabelos.ts';
import { cachecolSobreACapa, capaDeCouro, capaDeLa, capaDeLinho, capaDePele } from '../heroi/capas.ts';
import { cachecol, calca, orelhasHumanas, rosto } from '../heroi/corpo.ts';
import { CORPO } from '../heroi/esqueleto.ts';
import { botasDoGuardiao, casacoDoGuardiao, testeiraDoGuardiao } from '../heroi/guardiao.ts';
import { couracaDaMuralha, elmoDaMuralha, grevasDaMuralha, peitoralDeMilicia } from '../heroi/guardiaoDeGrau.ts';
import { CAUDAS, ORELHAS } from '../heroi/kharu.ts';
import { CABELO, CASACO, PELE } from '../heroi/materiais.ts';
import { camisa, descalco } from '../heroi/nu.ts';
import type { Vestir } from '../heroi/peca.ts';
import { em, mover } from '../vetores.ts';
import { alargar } from './corpoLargo.ts';

/** O ponto do corpo que a parte acompanha. No chão, ela não se repete de um lugar para outro. */
export type Ancora = 'chao' | 'peito' | 'cabeca';

export interface Parte {
  ancora: Ancora;
  desenhar: Vestir;
  /** O que faz sombra nela sem aparecer. */
  sombras?: Vestir;
}

/** Uma imagem que o jogo baixa inteira, feita de partes que ele pode usar ou não. */
export interface Camada {
  /** Só existe nos movimentos desta arma. Sem isso, existe nos três. */
  arma?: TipoDeArma;
  partes: Record<string, Parte>;
}

const r = CORPO.cabeca;

// ---------- Quem faz sombra em quem
const cranio: Vestir = (m, c, pose) => rosto(m, c, pose);
/** O pescoço vai com a cabeça: o cachecol esconde onde ele encontra o peito. */
const rostoComPescoco: Vestir = (m, c, pose) => {
  m.grupo(0).cone(PELE, em(c.cabeca, [0, -r * 0.3, -r * 0.05]), em(c.cabeca, [0, -r * 1.25, -r * 0.15]), 0.05, 0.05);
  rosto(m, c, pose);
};
const cabeloDeSombra: Vestir = (m, { cabeca: c }) => m.grupo(0).ovo(CABELO, mover(c, [0, r * 0.36, -r * 0.16]), [r * 0.98, r * 0.84, r * 0.98]);
const tronco: Vestir = (m, { peito }) => m.grupo(0).ovo(CASACO, mover(peito, [0, 0.04, 0]), [0.15, 0.18, 0.1]);
const bacia: Vestir = (m, { quadril }) => m.grupo(0).ovo(CASACO, mover(quadril, [0, 0.05, 0]), [0.13, 0.12, 0.1]);
const juntos =
  (...pecas: readonly Vestir[]): Vestir =>
  (m, c, pose) => {
    for (const peca of pecas) peca(m, c, pose);
  };

// ---------- Moldes
const naCabeca = (desenhar: Vestir, sombras: Vestir = cranio): Camada => ({ partes: { tudo: { ancora: 'cabeca', desenhar, sombras } } });
const nosPes = (desenhar: Vestir): Camada => ({ partes: { tudo: { ancora: 'chao', desenhar } } });
const naMao = (arma: TipoDeArma, desenhar: Vestir): Camada => ({ arma, partes: { tudo: { ancora: 'peito', desenhar } } });
const capa = (desenhar: Vestir): Camada => ({ partes: { tudo: { ancora: 'peito', desenhar, sombras: juntos(cranio, tronco) } } });

function peito({ cima, baixo }: Record<'cima' | 'baixo', Vestir>, aMais: Camada['partes'] = {}): Camada {
  return {
    partes: {
      baixo: { ancora: 'chao', desenhar: baixo, sombras: juntos(tronco, calca) },
      cima: { ancora: 'peito', desenhar: cima, sombras: cranio },
      ...aMais,
    },
  };
}

const PEITOS: Readonly<Record<string, Camada>> = {
  camisa: { partes: { cima: { ancora: 'peito', desenhar: camisa, sombras: cranio } } },
  guardiaoPeito1: peito(peitoralDeMilicia),
  guardiaoPeito2: peito(couracaDaMuralha),
  cacadorPeito1: peito(coleteDeTrilha),
  cacadorPeito2: peito(
    { cima: gibaoDeCima, baixo: gibaoDeBaixo },
    {
      aljava: { ancora: 'peito', desenhar: (m, c) => aljava(m, c), sombras: cranio },
      aljavaComCapa: { ancora: 'peito', desenhar: (m, c) => aljava(m, c, 0.07), sombras: cranio },
    },
  ),
  arcanistaPeito1: peito(tunicaDeAprendiz),
  arcanistaPeito2: peito({ cima: tunicaDeCima, baixo: tunicaDeBaixo }),
};

const comPrefixo = (prefixo: string, camadas: Record<string, Camada>): [string, Camada][] =>
  Object.entries(camadas).map(([nome, camada]) => [`${prefixo}${nome}`, camada]);
const mapear = <T>(lista: Readonly<Record<string, T>>, criar: (peca: T) => Camada): Record<string, Camada> =>
  Object.fromEntries(Object.entries(lista).map(([nome, peca]) => [nome, criar(peca)]));

/** Tudo o que o jogo pode pôr em um personagem. O nome de uma peça do catálogo é o id dela. */
export const CAMADAS: Readonly<Record<string, Camada>> = Object.fromEntries([
  [
    'corpo',
    {
      partes: {
        pernas: { ancora: 'chao', desenhar: calca, sombras: bacia },
        rosto: { ancora: 'cabeca', desenhar: rostoComPescoco, sombras: cabeloDeSombra },
      },
    },
  ],
  ['orelhasHumanas', naCabeca(orelhasHumanas, cabeloDeSombra)],
  [
    'cachecol',
    {
      partes: {
        solto: { ancora: 'peito', desenhar: cachecol, sombras: juntos(cranio, tronco) },
        sobreACapa: { ancora: 'peito', desenhar: cachecolSobreACapa, sombras: juntos(cranio, tronco) },
      },
    },
  ],
  ['descalco', nosPes(descalco)],
  ...comPrefixo(
    'cabelo-',
    mapear(CABELOS, ({ raiz, topo, atras }) => ({
      partes: Object.fromEntries(
        Object.entries({ raiz, topo, atras }).flatMap(([nome, desenhar]): [string, Parte][] =>
          desenhar ? [[nome, { ancora: 'cabeca', desenhar, sombras: cranio }]] : [],
        ),
      ),
    })),
  ),
  ...comPrefixo('barba-', mapear(BARBAS, (b) => naCabeca(b))),
  ...comPrefixo('kharu-orelhas-', mapear(ORELHAS, (o) => naCabeca(o, cabeloDeSombra))),
  ...comPrefixo('kharu-cauda-', mapear(CAUDAS, nosPes)),
  ...Object.entries(PEITOS),
  // O corpo B muda só tronco e braços: por isso só os peitos têm a versão larga
  ...Object.entries(PEITOS).map(([nome, camada]): [string, Camada] => [`${nome}-largo`, alargar(camada)]),
  ['guardiaoElmo1', naCabeca(testeiraDoGuardiao, cabeloDeSombra)],
  ['guardiaoElmo2', naCabeca(elmoDaMuralha)],
  ['cacadorElmo1', naCabeca(gorroDeTrilha)],
  ['cacadorElmo2', naCabeca(capuzDoCacador)],
  ['arcanistaElmo1', { partes: { tudo: { ancora: 'cabeca', desenhar: capuzDeAprendiz, sombras: cranio } } }],
  ['arcanistaElmo2', naCabeca(chapeuDoArcanista)],
  ['guardiaoBotas1', nosPes(botasDoGuardiao)],
  ['guardiaoBotas2', nosPes(grevasDaMuralha)],
  ['cacadorBotas1', nosPes(botasDeTrilha)],
  ['cacadorBotas2', nosPes(botasDoCacador)],
  ['arcanistaBotas1', nosPes(sapatosDeAprendiz)],
  ['arcanistaBotas2', nosPes(botasDoArcanista)],
  ['capaDeViagem1', capa(capaDeLinho)],
  ['capaDeViagem2', capa(capaDeLa)],
  ['capaDeRonda1', capa(capaDePele)],
  ['capaDeRonda2', capa(capaDeCouro)],
  ['espadaLonga1', naMao('espada', espadaDeGuarda)],
  ['espadaLonga2', naMao('espada', laminaDaRonda)],
  ['arco1', naMao('arco', arcoDePastor)],
  ['arco2', naMao('arco', arcoDaTorre)],
  ['cajadoDeBrasa1', naMao('cajado', cajadoDeLareira)],
  ['cajadoDeBrasa2', naMao('cajado', cajadoDoIncendiario)],
] satisfies [string, Camada][]);

/** O herói de antes das camadas. Não vão para o jogo: servem para comparar a montagem com a folha antiga. */
export const PARA_COMPARAR: Readonly<Record<string, Camada>> = {
  casacoDeAntes: { partes: { tudo: { ancora: 'chao', desenhar: casacoDoGuardiao, sombras: cranio } } },
  espadaDeAntes: naMao('espada', (m, c) => espadaLonga(m, c.arma)),
};
