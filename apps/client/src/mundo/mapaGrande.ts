import type { Luz } from '@segundo-sopro/historia';
import type { MapaPronto } from '@segundo-sopro/mapas';
import { no } from '../bolsa/pecas.ts';
import { pintarMapa, type MapaPintado } from '../interface/mapa.ts';
import { ehMapa, MAPAS, nomeDoDestino } from '../mapas.ts';
import { paraTela } from '../projecao.ts';

/** Pixels do jogo por pixel do mapa. A fenda é pequena, e cabe maior. */
const REDUCAO = 9;
const REDUCAO_DA_FENDA = 5;

export interface SobreOMapa {
  /** O mapa em que a pessoa está, e onde. Nas fendas, só o lugar onde ela está. */
  aqui: string;
  mapa: MapaPronto;
  x: number;
  z: number;
  farois: readonly string[];
  /** Para onde o diário manda, em cada mapa. */
  destinos: readonly { mapa: string; x: number; z: number }[];
  /** As luzes que guardam um poder que falta aprender, em todos os mapas. */
  luzes: readonly Luz[];
}

export interface MapaGrande {
  readonly aberto: boolean;
  abrir(sobre: SobreOMapa): void;
  fechar(): void;
}

/** O mapa inteiro, com os nomes dos lugares. Dá para olhar também os outros mapas já conhecidos. */
export function criarMapaGrande(elemento: HTMLElement, cores: readonly number[]): MapaGrande {
  const pintados = new Map<string, MapaPintado>();
  let sobre: SobreOMapa | undefined;
  let olhando = '';

  const fechar = () => {
    elemento.hidden = true;
    elemento.replaceChildren();
  };
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !elemento.hidden) fechar();
  });

  function abaDaFenda(nome: string): HTMLElement {
    const aba = no('button', { desligado: true }, nome);
    aba.setAttribute('aria-pressed', 'true');
    return aba;
  }

  function desenhar(): void {
    if (!sobre) return;
    const mapa = ehMapa(olhando) ? MAPAS[olhando] : sobre.mapa;
    const daFenda = mapa.id === 'fenda';
    const reducao = daFenda ? REDUCAO_DA_FENDA : REDUCAO;
    const pintado = (!daFenda && pintados.get(mapa.id)) || pintarMapa(mapa, cores, reducao);
    if (!daFenda) pintados.set(mapa.id, pintado);
    const { desenho, centroX, centroY } = pintado;
    const onde = (x: number, z: number): string => {
      const ponto = paraTela(x, z);
      return `left: ${((ponto.x / reducao + centroX) / desenho.width) * 100}%; top: ${((ponto.y / reducao + centroY) / desenho.height) * 100}%`;
    };
    const marca = (classe: string, x: number, z: number, texto = '') => {
      const elementoDaMarca = no('span', { classe: `marca ${classe}` }, no('i'), texto);
      elementoDaMarca.style.cssText = onde(x, z);
      return elementoDaMarca;
    };
    const estou = sobre.aqui === mapa.id;
    const papel = no(
      'div', { classe: 'papel' }, desenho,
      ...mapa.acampamentos.map(({ x, z, nome }) => marca('acampamento', x, z, nome)),
      ...mapa.pontos.filter(({ tipo }) => tipo !== 'uso').map(({ x, z, nome, tipo }) => marca(tipo, x, z, nome)),
      ...mapa.portais.map(({ x, z, para, fechado }) => marca(fechado ? 'fechado' : 'portal', x, z, daFenda ? 'Saída' : nomeDoDestino(para))),
      ...sobre.luzes.filter((l) => l.mapa === mapa.id).map(({ x, z }) => marca('luz', x, z)),
      ...sobre.destinos.filter((d) => d.mapa === mapa.id).map(({ x, z }) => marca('destino', x, z)),
      ...(estou ? [marca('voce', sobre.x, sobre.z, 'Você')] : []),
    );
    papel.style.aspectRatio = `${desenho.width} / ${desenho.height}`;
    elemento.replaceChildren(
      no(
        'header', {},
        no(
          'div', { classe: 'abas' },
          ...Object.values(MAPAS).map(({ id, nome }) => {
            const aceso = sobre!.farois.includes(id);
            const aba = no('button', { desligado: !aceso && sobre!.aqui !== id, aoClicar: () => ((olhando = id), desenhar()) }, aceso || sobre!.aqui === id ? nome : 'Ainda não visitado');
            aba.setAttribute('aria-pressed', String(mapa.id === id));
            return aba;
          }),
          daFenda && abaDaFenda(mapa.nome),
        ),
        no('button', { classe: 'fechar', aoClicar: fechar }, 'Fechar ', no('kbd', {}, 'M')),
      ),
      papel,
      no('p', { classe: 'dito' }, mapa.seguro ? 'Cidade. Ninguém luta aqui.' : `Nível ${mapa.nivel}.`, !daFenda && ' O losango dourado é para onde o diário manda.', !daFenda && sobre.luzes.some((l) => l.mapa === mapa.id) && ' A estrela branca guarda um poder.'),
    );
  }

  return {
    get aberto() {
      return !elemento.hidden;
    },
    abrir(novo) {
      sobre = novo;
      olhando = novo.aqui;
      elemento.hidden = false;
      desenhar();
    },
    fechar,
  };
}
