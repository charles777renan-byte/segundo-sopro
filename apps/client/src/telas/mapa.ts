import type { MapaPronto } from '@segundo-sopro/mapas';
import { MORADORES, type Luz } from '@segundo-sopro/historia';
import { no } from '../bolsa/pecas.ts';
import { pintarMapa, type MapaPintado } from '../interface/mapa.ts';
import { criarFolha } from '../janelas/comum.ts';
import { ehMapa, MAPAS, nomeDoDestino } from '../mapas.ts';
import { paraTela } from '../projecao.ts';
import type { SobreOMapa } from '../mundo/mapaGrande.ts';

// O mapa grande: aproxima na roda, anda ao arrastar, e os nomes que se cobririam esperam você chegar perto.

const REDUCAO = 6;
const APROXIMA = { menor: 1, maior: 4 };
type Tipo = 'destino' | 'voce' | 'marca' | 'farol' | 'portal' | 'fenda' | 'acampamento' | 'morador' | 'lugar' | 'luz' | 'fechado';
/** O nome de quem vem antes ganha o lugar. */
const IMPORTA: readonly Tipo[] = ['voce', 'destino', 'marca', 'farol', 'fenda', 'portal', 'acampamento', 'lugar', 'morador', 'fechado', 'luz'];
const LEGENDA: readonly (readonly [Tipo, string])[] = [['destino', 'Para onde o diário manda'], ['farol', 'Farol'], ['portal', 'Caminho para outro mapa'], ['fenda', 'Fenda de Caça'], ['acampamento', 'Acampamento de inimigos'], ['morador', 'Gente para conversar'], ['lugar', 'Lugar'], ['luz', 'Guarda um poder']];
interface Ponto { tipo: Tipo; x: number; z: number; nome: string }

export function criarMapaNovo(onde: HTMLElement, cores: readonly number[], sobre: SobreOMapa, missoes: () => { nome: string; lugares: { mapa: string; x: number; z: number }[] }[], fechar: () => void) {
  const { raiz, cabeca, corpo } = criarFolha('mapa-novo', 'Mapa', 'M', fechar);
  onde.append(raiz);
  const pintados = new Map<string, MapaPintado>();
  const escondidos = new Set<Tipo>();
  const marcas = new Map<string, { x: number; z: number }>();
  let olhando = sobre.aqui;
  let zoom = 1;
  let centro = { x: 0, y: 0 };
  const abas = no('div', { classe: 'abas-do-mapa' });
  cabeca.querySelector('h1')!.after(abas);
  const papel = no('div', { classe: 'papel-novo' });
  const pontosNaTela = no('div', { classe: 'pontos' });
  const lado = no('aside', { classe: 'lado-do-mapa' });
  corpo.append(papel, lado);

  const pintado = (): MapaPintado => {
    const pronto = pintados.get(olhando) ?? pintarMapa(MAPAS[olhando as keyof typeof MAPAS], cores, REDUCAO);
    pintados.set(olhando, pronto);
    return pronto;
  };
  const naImagem = (x: number, z: number) => {
    const p = paraTela(x, z);
    const { centroX, centroY } = pintado();
    return { x: p.x / REDUCAO + centroX, y: p.y / REDUCAO + centroY };
  };
  /** Pontos da página por pixel do mapa: no menor zoom, ele cabe inteiro. */
  const escala = () => {
    const { desenho } = pintado();
    return Math.min(papel.clientWidth / desenho.width, papel.clientHeight / desenho.height) * zoom;
  };
  function pontos(): Ponto[] {
    const mapa: MapaPronto = MAPAS[olhando as keyof typeof MAPAS];
    const marca = marcas.get(olhando);
    return [
      ...(sobre.aqui === olhando ? [{ tipo: 'voce' as const, x: sobre.x, z: sobre.z, nome: 'Você' }] : []),
      ...sobre.destinos.filter((d) => d.mapa === olhando).map(({ x, z }) => ({ tipo: 'destino' as const, x, z, nome: '' })),
      ...(marca ? [{ tipo: 'marca' as const, ...marca, nome: 'Sua marca' }] : []),
      ...mapa.pontos.filter(({ tipo }) => tipo !== 'uso').map(({ x, z, nome, tipo }) => ({ tipo: (tipo === 'farol' || tipo === 'fenda' ? tipo : 'lugar') as Tipo, x, z, nome })),
      ...mapa.portais.map(({ x, z, para, fechado }) => ({ tipo: (fechado ? 'fechado' : 'portal') as Tipo, x, z, nome: nomeDoDestino(para) })),
      ...mapa.acampamentos.map(({ x, z, nome }) => ({ tipo: 'acampamento' as const, x, z, nome })),
      ...mapa.moradores.map(({ x, z, id }) => ({ tipo: 'morador' as const, x, z, nome: MORADORES.find((m) => m.id === id)?.nome ?? '' })),
      ...sobre.luzes.filter((l: Luz) => l.mapa === olhando).map(({ x, z }) => ({ tipo: 'luz' as const, x, z, nome: '' })),
    ].filter((p) => !escondidos.has(p.tipo)).sort((a, b) => IMPORTA.indexOf(a.tipo) - IMPORTA.indexOf(b.tipo));
  }

  function colocar(): void {
    const { desenho } = pintado();
    const e = escala();
    const [meiaL, meiaA] = [papel.clientWidth / 2, papel.clientHeight / 2];
    const limite = (v: number, tamanho: number, meia: number) => (tamanho * e <= meia * 2 ? tamanho / 2 : Math.min(tamanho - meia / e, Math.max(meia / e, v)));
    centro = { x: limite(centro.x, desenho.width, meiaL), y: limite(centro.y, desenho.height, meiaA) };
    desenho.style.transform = `translate(${meiaL - centro.x * e}px, ${meiaA - centro.y * e}px) scale(${e})`;
    const ocupado: { a: number; b: number; c: number; d: number }[] = [];
    pontosNaTela.replaceChildren(...pontos().map(({ tipo, x, z, nome }) => {
      const p = naImagem(x, z);
      const [px, py] = [meiaL + (p.x - centro.x) * e, meiaA + (p.y - centro.y) * e];
      const el = no('span', { classe: `ponto ${tipo}`, rotulo: nome }, no('i'));
      el.style.translate = `${px}px ${py}px`;
      const [larga, alta] = [nome.length * 8 + 6, 20];
      const caixa = { a: px - larga / 2, b: py + 6, c: px + larga / 2, d: py + 6 + alta };
      // O nome só entra se não cobrir outro. Aproximar abre espaço para os que ficaram de fora
      if (nome && !ocupado.some((o) => caixa.a < o.c && caixa.c > o.a && caixa.b < o.d && caixa.d > o.b)) {
        ocupado.push(caixa);
        el.append(no('b', {}, nome));
      } else if (nome) el.title = nome;
      ocupado.push({ a: px - 7, b: py - 7, c: px + 7, d: py + 7 });
      return el;
    }));
  }
  function irAte(x: number, z: number, perto = 2.4): void {
    zoom = perto;
    centro = naImagem(x, z);
    colocar();
  }

  papel.addEventListener('wheel', (e) => {
    e.preventDefault();
    const q = papel.getBoundingClientRect();
    const [dx, dy] = [e.clientX - q.left - papel.clientWidth / 2, e.clientY - q.top - papel.clientHeight / 2];
    const antes = escala();
    zoom = Math.min(APROXIMA.maior, Math.max(APROXIMA.menor, zoom * (e.deltaY < 0 ? 1.25 : 0.8)));
    // O que está embaixo do mouse continua embaixo dele
    centro = { x: centro.x + dx / antes - dx / escala(), y: centro.y + dy / antes - dy / escala() };
    colocar();
  }, { passive: false });
  papel.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    let [x, y] = [e.clientX, e.clientY];
    const mover = (m: PointerEvent): void => {
      centro = { x: centro.x - (m.clientX - x) / escala(), y: centro.y - (m.clientY - y) / escala() };
      [x, y] = [m.clientX, m.clientY];
      colocar();
    };
    addEventListener('pointermove', mover);
    addEventListener('pointerup', () => removeEventListener('pointermove', mover), { once: true });
  });
  papel.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const q = papel.getBoundingClientRect();
    const { centroX, centroY } = pintado();
    const [px, py] = [centro.x + (e.clientX - q.left - papel.clientWidth / 2) / escala() - centroX, centro.y + (e.clientY - q.top - papel.clientHeight / 2) / escala() - centroY];
    // A volta de paraTela: 24 pixels por metro para os lados e 12 para baixo, na diagonal
    const um = paraTela(1, 0);
    const dois = paraTela(0, 1);
    const det = um.x * dois.y - dois.x * um.y;
    const [sx, sy] = [px * REDUCAO, py * REDUCAO];
    const nova = { x: (sx * dois.y - dois.x * sy) / det, z: (um.x * sy - um.y * sx) / det };
    const antes = marcas.get(olhando);
    if (antes && Math.hypot(antes.x - nova.x, antes.z - nova.z) < 8) marcas.delete(olhando);
    else marcas.set(olhando, nova);
    colocar();
  });
  new ResizeObserver(() => colocar()).observe(papel);

  function desenhar(): void {
    abas.replaceChildren(...Object.values(MAPAS).map(({ id, nome, nivel, seguro }) => {
      const visto = sobre.farois.includes(id);
      const b = no('button', { desligado: !visto, aoClicar: () => ((olhando = id), (zoom = 1), desenhar()) }, visto ? nome : 'Ainda não visitado', visto && no('small', {}, seguro ? 'Cidade' : `Nível ${nivel}`));
      b.setAttribute('aria-pressed', String(id === olhando));
      return b;
    }));
    papel.replaceChildren(pintado().desenho, pontosNaTela,
      no('div', { classe: 'zooms' },
        no('button', { rotulo: 'Aproximar', aoClicar: () => ((zoom = Math.min(APROXIMA.maior, zoom * 1.5)), colocar()) }, '+'),
        no('button', { rotulo: 'Afastar', aoClicar: () => ((zoom = Math.max(APROXIMA.menor, zoom / 1.5)), colocar()) }, '−'),
        sobre.aqui === olhando && no('button', { classe: 'largo', aoClicar: () => irAte(sobre.x, sobre.z) }, 'Onde estou')));
    lado.replaceChildren(
      no('h2', {}, 'Missões'),
      no('ul', { classe: 'missoes-do-mapa' }, ...missoes().map(({ nome, lugares }) => {
        const l = lugares.find((d) => d.mapa === olhando) ?? lugares[0];
        return no('li', {}, no('button', { desligado: !l, aoClicar() {
          if (!l || !ehMapa(l.mapa)) return;
          olhando = l.mapa;
          desenhar();
          irAte(l.x, l.z);
        } }, no('span', {}, nome), no('small', {}, l ? MAPAS[l.mapa as keyof typeof MAPAS].nome : 'Em qualquer lugar')));
      })),
      no('h2', {}, 'Mostrar'),
      no('ul', { classe: 'legenda' }, ...LEGENDA.map(([tipo, nome]) => {
        const b = no('button', { aoClicar: () => (escondidos.delete(tipo) || escondidos.add(tipo), desenhar()) }, no('span', { classe: `ponto ${tipo}` }, no('i')), nome);
        b.setAttribute('aria-pressed', String(!escondidos.has(tipo)));
        return no('li', {}, b);
      })),
      no('p', { classe: 'dito' }, 'Roda do mouse aproxima. Arrastar anda. Botão direito põe e tira a sua marca.'),
    );
    if (zoom === 1) centro = { x: pintado().desenho.width / 2, y: pintado().desenho.height / 2 };
    colocar();
  }
  return { raiz, desenhar, verMorador(quem: string) {
    const m = MAPAS.halmere.moradores.find(({ id }) => id === quem)!;
    olhando = 'halmere';
    desenhar();
    irAte(m.x, m.z, 3);
  } };
}
