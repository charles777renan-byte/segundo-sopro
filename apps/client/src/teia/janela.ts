import './teia.css';
import { LUGARES, MEIO, PASSO, type XY } from '@segundo-sopro/arte/teia';
import {
  anguloDaFatia, armaDaRegiao, buscarNaTeia, COMECO_DA_TEIA, NOMES_DOS_TIPOS, PLANTAS, pontoAberto, PONTO_DA_TEIA, PRATA_POR_PONTO, REGIOES_ABERTAS, REGIOES_DA_TEIA, resumoDaTeia, TEIA,
  textoDaTeia, type ArvoreDaConta, type PedidoDaArvore, type PontoDaTeia, type RegiaoDaTeia,
} from '@segundo-sopro/arvore';
import type { Resposta } from '@segundo-sopro/itens';
import { LIMITES } from '@segundo-sopro/sim';
import { no } from '../bolsa/pecas.ts';
import { criarCamera } from './camera.ts';
import { criarMesa, DESENHADOS, TOQUE, type Figuras, type Mesa, type NaMesa } from './mesa.ts';
import { criarRascunho, type JeitoDeClicar } from './rascunho.ts';

// A janela da teia, na tecla T. Ocupa a tela toda. Ela mostra e pede; quem guarda e decide é o servidor.

const GUARDADO = 'teia-ao-clicar';
const IMAGENS = import.meta.glob<string>('../arte/teia/*.png', { query: '?url', import: 'default', eager: true });
const SETAS: Readonly<Record<string, XY>> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const SEM_NINGUEM: ReadonlySet<string> = new Set();
/** Só vale com a arma na mão: cada uma com o seu gênero. */
const COM_A_ARMA = { espada: 'só com ela na mão', arco: 'só com ele na mão', cajado: 'só com ele na mão' } as const;

export interface JanelaDaTeia {
  readonly aberta: boolean;
  receber(arvore: ArvoreDaConta): void;
  abrir(): void;
  fechar(): void;
}

async function carregar(): Promise<Figuras> {
  const de = async (nome: string) => {
    const imagem = new Image();
    imagem.src = IMAGENS[`../arte/teia/${nome}.png`]!;
    await imagem.decode();
    return imagem;
  };
  const [mesa, pecas, sinais] = await Promise.all([de('mesa'), de('pecas'), de('sinais')]);
  return { mesa, pecas, sinais };
}

export function criarJanelaDaTeia(elemento: HTMLElement, botao: HTMLElement, { pedir, porQueNao, bloqueada, aoAbrir }: {
  pedir(pedido: PedidoDaArvore): Promise<Resposta>;
  /** Por que não dá para mexer aqui e agora. Olhar dá sempre. */
  porQueNao(): string | undefined;
  bloqueada(): boolean;
  aoAbrir(): void;
}): JanelaDaTeia {
  const achar = <T extends HTMLElement = HTMLElement>(seletor: string) => elemento.querySelector<T>(seletor)!;
  const tela = achar<HTMLCanvasElement>('canvas');
  const [dica, recado, busca, lugar] = [achar('.dica'), achar('.recado'), achar<HTMLInputElement>('.busca'), achar('.lugar')];
  const [confirmar, cancelar, desfazer, limpar] = ['.confirmar', '.cancelar', '.desfazer', '.limpar'].map((s) => achar<HTMLButtonElement>(s)) as [HTMLButtonElement, HTMLButtonElement, HTMLButtonElement, HTMLButtonElement];
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const camera = criarCamera(tela, parado);
  const naMesa: NaMesa = { sobre: undefined, previsto: SEM_NINGUEM, achados: SEM_NINGUEM };
  const rascunho = criarRascunho(pedir, {
    mudou(novos) {
      if (novos.length > 0) mesa?.acender(novos);
      if (!elemento.hidden) mostrar();
      contarNoBotao();
    },
    recusou: avisar,
  });
  let mesa: Mesa | undefined;
  let arvore: ArvoreDaConta | undefined;
  let jaAbriu = false;
  let quadro = 0;

  // --- O que se lê em volta da mesa ---------------------------------------------------------------------

  let fimDoAviso = 0;
  function avisar(texto: string): void {
    recado.textContent = texto;
    recado.hidden = false;
    clearTimeout(fimDoAviso);
    fimDoAviso = window.setTimeout(() => (recado.hidden = true), 4200);
  }
  const plural = (n: number) => `${n} ${n === 1 ? 'ponto' : 'pontos'}`;
  const itens = (textos: readonly string[]) => textos.map((texto) => no('li', {}, texto));

  function contarNoBotao(): void {
    const sobra = rascunho.restam;
    botao.querySelector('span')!.textContent = sobra > 0 ? `teia (${plural(sobra)})` : 'teia';
    botao.toggleAttribute('data-sobra', sobra > 0);
  }

  function mostrar(): void {
    const { meus, marcados, devolvendo, restam } = rascunho;
    apontar(naMesa.sobre, true);
    achar('.restam').textContent = String(restam);
    achar('.saldo').textContent = `de ${arvore?.saldo ?? 0}`;
    desfazer.disabled = !rascunho.podeDesfazer;
    limpar.disabled = meus.size === 0;
    const pedindo = devolvendo ? `Devolver ${plural(devolvendo.quantos)} por ${devolvendo.custo} de prata` : marcados.size > 0 ? `Confirmar ${plural(marcados.size)}` : '';
    achar('.marcacao').hidden = !pedindo;
    confirmar.textContent = pedindo;
    for (const b of elemento.querySelectorAll<HTMLButtonElement>('.clique button')) b.setAttribute('aria-pressed', String(b.value === rascunho.jeito));
    for (const b of elemento.querySelectorAll<HTMLButtonElement>('.plantas button')) b.setAttribute('aria-pressed', String(Number(b.value) === arvore?.planta));
    const porRegiao = new Map<string, number>();
    for (const id of meus) porRegiao.set(PONTO_DA_TEIA.get(id)!.regiao, (porRegiao.get(PONTO_DA_TEIA.get(id)!.regiao) ?? 0) + 1);
    for (const b of elemento.querySelectorAll<HTMLButtonElement>('.regioes button')) b.querySelector('span')!.textContent = String(porRegiao.get(b.dataset['regiao']!) ?? '');
    const { numeros, especiais } = resumoDaTeia(meus);
    achar('.build').replaceChildren(...(meus.size === 0 ? [no('p', {}, 'Nada ainda. Clique em um ponto perto do centro.')] : [
      ...(especiais.length > 0 ? [no('h3', {}, 'O que muda o seu jeito de lutar'), no('ul', {}, ...especiais.map((p) => no('li', { classe: p.tipo }, no('b', {}, `${p.nome}:`), ` ${p.efeitos.map(textoDaTeia).join('. ')}.`)))] : []),
      no('h3', {}, 'Os números, somados'),
      no('ul', {}, ...itens(numeros)),
      no('p', { classe: 'limites' }, `Nenhuma recarga cai abaixo de ${LIMITES.recarga * 100}% do normal, a velocidade para em ${LIMITES.velocidade * 100}% a mais, e a defesa, em ${LIMITES.defesa * 100}%.`),
    ]));
  }

  let dicaDe = '';
  function mostrarDica(): void {
    const p = naMesa.sobre ? PONTO_DA_TEIA.get(naMesa.sobre) : undefined;
    dica.hidden = !p;
    if (!p) return void (dicaDe = '');
    const chave = [p.id, rascunho.meus.size, rascunho.marcados.size, rascunho.restam, rascunho.jeito].join('|');
    if (chave !== dicaDe) {
      dicaDe = chave;
      escreverDica(p);
    }
    const [px, py] = camera.naTela(...LUGARES.get(p.id)!);
    const afasta = ((TOQUE[p.tipo] + 10) * camera.agora.zoom) / camera.densidade();
    const { offsetWidth: l, offsetHeight: h } = dica;
    const x = px + afasta + l > innerWidth - 8 ? px - afasta - l : px + afasta;
    dica.style.transform = `translate(${Math.round(Math.max(8, Math.min(innerWidth - l - 8, x)))}px, ${Math.round(Math.max(8, Math.min(innerHeight - h - 84, py - h / 2)))}px)`;
  }
  function escreverDica(p: PontoDaTeia): void {
    const arma = armaDaRegiao(p.regiao);
    dica.querySelector('h2')!.textContent = p.nome;
    dica.querySelector('.tipo')!.textContent = `${NOMES_DOS_TIPOS[p.tipo]} · ${TEIA[p.regiao].nome}${arma ? `, ${COM_A_ARMA[arma]}` : ''}`;
    dica.querySelector('ul')!.replaceChildren(...itens(p.efeitos.map((e) => `${textoDaTeia(e)}.`)));
    const custo = dica.querySelector<HTMLElement>('.custo')!;
    const caminho = [...naMesa.previsto];
    const verbo = rascunho.jeito === 'marcar' ? 'marcar' : 'acender';
    const [texto, classe] = !pontoAberto(p.id) ? ['Fechada por enquanto: esta região vai mudar junto com os poderes novos.', 'nao']
      : rascunho.meus.has(p.id) ? [`É seu. O botão direito devolve${arvore?.gratis === false ? `, por ${PRATA_POR_PONTO} de prata cada ponto` : ''}.`, 'seu']
      : rascunho.marcados.has(p.id) ? ['Marcado. Clique de novo para tirar.', '']
      : rascunho.problema(caminho) !== undefined ? [rascunho.problema(caminho)!, 'nao']
      : [caminho.length === 1 ? `Clique para ${verbo}: 1 ponto.` : `Clique para ${verbo} o caminho: ${caminho.length} pontos.`, ''];
    custo.textContent = texto!;
    custo.className = `custo ${classe}`;
  }
  function apontar(id: string | undefined, deNovo = false): void {
    if (id === naMesa.sobre && !deNovo) return;
    naMesa.sobre = id;
    naMesa.previsto = id ? new Set(rascunho.caminhoAte(id)) : SEM_NINGUEM;
  }

  function irARegiao(regiao: RegiaoDaTeia): void {
    const a = anguloDaFatia(regiao);
    camera.irA([MEIO + Math.cos(a) * 25 * PASSO, MEIO + Math.sin(a) * 25 * PASSO], camera.deRegiao());
  }
  achar('.regioes').append(...REGIOES_DA_TEIA.map((regiao) => {
    const b = no('button', { aoClicar: () => irARegiao(regiao), dados: { regiao } }, TEIA[regiao].nome, no('span'));
    b.title = TEIA[regiao].jeito + (REGIOES_ABERTAS.has(regiao) ? '' : '. Fechada por enquanto');
    b.toggleAttribute('data-fechada', !REGIOES_ABERTAS.has(regiao));
    return b;
  }));
  achar('.plantas').append(...PLANTAS.map((planta) => {
    const b = no('button', { rotulo: `Build ${planta + 1}`, aoClicar: () => void trocar(planta) }, String(planta + 1));
    b.value = String(planta);
    return b;
  }));
  async function trocar(planta: (typeof PLANTAS)[number]): Promise<void> {
    if (planta === arvore?.planta) return;
    const resposta = await pedir({ tipo: 'trocarPlanta', planta });
    if (!resposta.ok) avisar(resposta.porque);
  }

  // --- Mouse, toque e teclado ---------------------------------------------------------------------------

  /** Antes de mudar qualquer coisa: o servidor recusaria, e o clique acenderia e apagaria. */
  const podeMexer = (): boolean => {
    const porque = porQueNao();
    if (porque) avisar(porque);
    return !porque;
  };
  const clicar = (id: string) => (rascunho.meus.has(id) || podeMexer()) && rascunho.clicar(id);
  function devolver(id: string): void {
    if (!rascunho.meus.has(id) && !rascunho.marcados.has(id)) return;
    if (!podeMexer()) return;
    const antes = rascunho.meus.size;
    rascunho.devolver(id);
    const levou = antes - rascunho.meus.size;
    if (levou > 1) avisar(`${levou} pontos voltaram: os que só se ligavam por este foram juntos.`);
  }

  function pontoPerto(px: number, py: number): string | undefined {
    const [x, y] = camera.naMesa(px, py);
    let [melhor, menor] = [undefined as string | undefined, 1];
    for (const { p, lugar: [a, b] } of DESENHADOS) {
      const d = Math.hypot(a - x, b - y) / Math.max(TOQUE[p.tipo], (9 * camera.densidade()) / camera.agora.zoom);
      if (d < menor) [melhor, menor] = [p.id, d];
    }
    return melhor;
  }
  const dedos = new Map<number, XY>();
  const teclas = new Set<string>();
  let arrastou = 0;
  let pinca = 0;
  let moveuEm = 0;
  tela.addEventListener('pointerdown', (e) => {
    tela.setPointerCapture(e.pointerId);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    arrastou = pinca = 0;
    camera.soltar();
    moveuEm = e.timeStamp;
  });
  tela.addEventListener('pointermove', (e) => {
    const antes = dedos.get(e.pointerId);
    if (!antes) {
      apontar(pontoPerto(e.clientX, e.clientY));
      tela.style.cursor = naMesa.sobre ? 'pointer' : 'grab';
      return;
    }
    const [dx, dy] = [e.clientX - antes[0], e.clientY - antes[1]];
    arrastou += Math.hypot(dx, dy);
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 2) {
      const [[ax, ay], [bx, by]] = [...dedos.values()] as [XY, XY];
      const abertos = Math.hypot(ax - bx, ay - by);
      if (pinca) camera.multiplicar(abertos / pinca, ((ax + bx) / 2) * camera.densidade(), ((ay + by) / 2) * camera.densidade());
      pinca = abertos;
    } else if (arrastou >= 5) {
      tela.style.cursor = 'grabbing';
      camera.arrastar(dx, dy, Math.max(1, e.timeStamp - moveuEm) / 1000);
      moveuEm = e.timeStamp;
    }
  });
  tela.addEventListener('pointerup', (e) => {
    dedos.delete(e.pointerId);
    // Parou a mão antes de soltar: fica onde está
    if (parado || e.timeStamp - moveuEm > 70) camera.soltar();
    if (arrastou >= 5) return;
    camera.soltar();
    const id = pontoPerto(e.clientX, e.clientY);
    const jaEra = naMesa.sobre === id;
    apontar(id);
    // No toque não há mouse por cima: o primeiro mostra, o segundo pega
    if (!id || (e.pointerType === 'touch' && !jaEra)) return;
    if (e.button === 2 || (e.pointerType === 'touch' && rascunho.meus.has(id))) devolver(id);
    else clicar(id);
  });
  tela.addEventListener('pointercancel', (e) => dedos.delete(e.pointerId));
  tela.addEventListener('pointerleave', () => apontar(undefined));
  tela.addEventListener('wheel', (e) => {
    e.preventDefault();
    // Um clique de roda vale 100; um touchpad manda muitos passos pequenos, e cada um conta pelo tamanho
    const quanto = Math.max(-150, Math.min(150, e.deltaY * (e.deltaMode === 1 ? 33 : 1)));
    camera.multiplicar(Math.exp(-quanto * 0.0026), e.clientX * camera.densidade(), e.clientY * camera.densidade());
  }, { passive: false });

  function aoApertar(e: KeyboardEvent): void {
    const { sobre } = naMesa;
    const noBotao = e.target instanceof HTMLButtonElement;
    const rumo = SETAS[e.code];
    if (e.code === 'Escape' || e.code === 'KeyT') return fechar();
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) return void teclas.add(e.code);
    if (rumo) {
      e.preventDefault();
      const [x, y] = LUGARES.get(sobre ?? COMECO_DA_TEIA)!;
      let [melhor, menor] = [sobre, Infinity];
      for (const { p, lugar: [a, b] } of DESENHADOS) {
        const frente = (a - x) * rumo[0] + (b - y) * rumo[1];
        const lado = Math.abs((a - x) * rumo[1]) + Math.abs((b - y) * rumo[0]);
        if (p.id === sobre || frente <= 2 || frente < lado * 0.5 || frente + lado * 1.8 >= menor) continue;
        [melhor, menor] = [p.id, frente + lado * 1.8];
      }
      apontar(melhor);
      if (melhor) camera.irA(LUGARES.get(melhor)!, Math.max(camera.alvo.zoom, camera.dePerto()));
    } else if (e.code === 'Enter' && sobre && !noBotao) clicar(sobre);
    else if ((e.code === 'Backspace' || e.code === 'Delete') && sobre) devolver(sobre);
    else if (e.key === '+' || e.key === '=') camera.aproximar(1);
    else if (e.key === '-') camera.aproximar(-1);
  }
  // Na captura, antes do resto do jogo: com a teia aberta, W não anda e 1 não troca de arma
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (elemento.hidden) {
      if (e.code !== 'KeyT' || e.repeat || e.target instanceof HTMLInputElement || document.querySelector('dialog[open]') || bloqueada()) return;
      e.preventDefault();
      return abrir();
    }
    // Com o aviso de queda por cima, as teclas são dele
    if (document.querySelector('dialog[open]')) return;
    e.stopPropagation();
    if (!(e.target instanceof HTMLInputElement)) return aoApertar(e);
    if (e.code === 'Escape') busca.blur();
  }, true);
  addEventListener('keyup', (e) => teclas.delete(e.code));
  addEventListener('blur', () => teclas.clear());
  addEventListener('resize', () => void (!elemento.hidden && camera.ajustar()));

  for (const b of elemento.querySelectorAll<HTMLButtonElement>('.clique button')) b.addEventListener('click', () => {
    rascunho.jeito = b.value as JeitoDeClicar;
    localStorage.setItem(GUARDADO, b.value);
  });
  if (localStorage.getItem(GUARDADO) === 'marcar') rascunho.jeito = 'marcar';
  confirmar.addEventListener('click', () => void (podeMexer() && rascunho.confirmar()));
  cancelar.addEventListener('click', () => rascunho.cancelar());
  desfazer.addEventListener('click', () => void ((rascunho.marcados.size > 0 || podeMexer()) && rascunho.desfazer()));
  limpar.addEventListener('click', () => void (podeMexer() && rascunho.apagarTudo()));
  achar('.tudo').addEventListener('click', () => camera.verTudo());
  achar('.centro').addEventListener('click', () => camera.irA([MEIO, MEIO], camera.dePerto()));
  achar('.fechar').addEventListener('click', () => fechar());
  busca.addEventListener('input', () => {
    const { achados } = Object.assign(naMesa, { achados: buscarNaTeia(busca.value) });
    achar('.achados').textContent = !busca.value.trim() ? '' : achados.size > 0 ? plural(achados.size) : 'Nada com isso';
  });
  botao.addEventListener('click', () => {
    botao.blur();
    if (!bloqueada()) abrir();
  });

  // --- Abrir e fechar -----------------------------------------------------------------------------------

  let ultimo = 0;
  function pintar(agora: number): void {
    quadro = requestAnimationFrame(pintar);
    const dt = Math.min(0.05, Math.max(0, agora - ultimo) / 1000);
    ultimo = agora;
    camera.andar(dt, [Number(teclas.has('KeyD')) - Number(teclas.has('KeyA')), Number(teclas.has('KeyS')) - Number(teclas.has('KeyW'))], dedos.size > 0);
    mesa!.pintar(agora);
    mostrarDica();
    const porque = porQueNao() ?? '';
    if (lugar.textContent !== porque) lugar.textContent = porque;
    lugar.hidden = !porque;
  }
  function comecar(): void {
    cancelAnimationFrame(quadro);
    camera.ajustar();
    if (!jaAbriu) {
      // Quem já tem pontos vê a mesa toda; quem não tem começa no centro, onde há o que pegar
      if (rascunho.meus.size > 0 && innerWidth >= 700) camera.verTudo(true);
      else camera.irA([MEIO, MEIO], camera.dePerto(), true);
      jaAbriu = true;
    }
    mostrar();
    quadro = requestAnimationFrame(pintar);
  }
  let carregando: Promise<void> | undefined;
  function abrir(): void {
    if (!elemento.hidden) return;
    aoAbrir();
    elemento.hidden = false;
    if (mesa) return comecar();
    achar('.abrindo').hidden = false;
    carregando ??= carregar().then((figuras) => {
      mesa = criarMesa(tela, figuras, camera, rascunho, naMesa, parado);
    });
    carregando.then(() => {
      achar('.abrindo').hidden = true;
      if (!elemento.hidden) comecar();
    }, (erro: unknown) => {
      console.error(erro);
      carregando = undefined;
      fechar();
    });
  }
  function fechar(): void {
    if (elemento.hidden) return;
    elemento.hidden = true;
    cancelAnimationFrame(quadro);
    teclas.clear();
    dedos.clear();
    apontar(undefined);
    rascunho.cancelar();
    recado.hidden = true;
    // Sem isto, o Espaço da luta apertaria um botão escondido
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  return {
    get aberta() {
      return !elemento.hidden;
    },
    receber(nova) {
      arvore = nova;
      rascunho.receber(nova);
    },
    abrir,
    fechar,
  };
}
