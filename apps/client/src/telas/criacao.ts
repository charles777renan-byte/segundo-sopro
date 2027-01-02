import { BENCAOS, ehNomeDePersonagem, OPCOES, ORIGENS, type Aparencia, type IdDeBencao } from '@segundo-sopro/historia';
import dadosDaAparencia from '../../../../docs/conteudo/aparencia.json' with { type: 'json' };
import type { FolhaAnimada } from '../arte/carregar.ts';
import { no } from '../bolsa/pecas.ts';
import { APARENCIA_PADRAO, bonecosDoJogo, desenharBoneco, type PecasDoVisual, type Visual } from '../boneco/index.ts';
import { CORES_DO_CABELO, PELES } from '../boneco/opcoes.ts';
import type { Retratista } from '../boneco/retrato.ts';
import { criarFolha, escolha, figura, tecla } from '../janelas/comum.ts';
import type { DesenhosDaInterface } from '../janelas/hud.ts';

// A criação: o personagem grande no meio do palco, e cada escolha mostrada no próprio rosto dele.

type Opcao = keyof typeof OPCOES;
type Etapa = 'corpo' | 'rosto' | 'vida';
const escrita = (cor: number) => `#${cor.toString(16).padStart(6, '0')}`;
const kharu = dadosDaAparencia.racas.find(({ id }) => id === 'kharu')!;
const nomesDe = (id: string): readonly string[] => ([...dadosDaAparencia.comum, ...kharu.proprio] as { id: string; opcoes: string[] }[]).find((o) => o.id === id)!.opcoes;
const CORES: Partial<Record<Opcao, readonly string[]>> = { pele: PELES.map(escrita), corDoCabelo: CORES_DO_CABELO.map(escrita), corDosOlhos: nomesDe('corDosOlhos') };
const POVOS = [{ id: 'humano', nome: 'Humanos', texto: 'Aprendem depressa: +5% de Maestria.' }, { id: 'kharu', nome: 'Kharu', texto: 'Orelhas e cauda de bicho, pés leves: +5% de velocidade fora de luta.' }] as const;
const PECAS: PecasDoVisual = { arma: 'espadaLonga1', peito: 'guardiaoPeito1', elmo: '', botas: 'guardiaoBotas1' };
const RITMO = 4;

export function criarCriacaoNova(onde: HTMLElement, retratista: Retratista, desenhos: DesenhosDaInterface, { aviso }: { aviso(texto: string): void }) {
  const palco = no('div', { classe: 'palco-novo' });
  const { raiz: painel, corpo } = criarFolha('criacao-nova', 'De quem é este corpo?', 'Esc', () => undefined);
  painel.querySelector('.x')!.remove();
  const raiz = no('div', { classe: 'tela-da-criacao' }, palco, painel);
  onde.append(raiz);
  const boneco = no('canvas', { classe: 'figurao', rotulo: 'O seu personagem. Arraste para virar.' });
  [boneco.width, boneco.height] = [110, 116];
  let aparencia: Aparencia = { ...APARENCIA_PADRAO };
  const historico: Aparencia[] = [];
  let etapa: Etapa = 'corpo';
  let bencao: IdDeBencao = BENCAOS[0]!.id;
  let nome = '';
  let direcao = 1;
  let folha: FolhaAnimada | undefined;
  let daVez = 0;

  async function montar(): Promise<void> {
    const vez = ++daVez;
    const nova = await bonecosDoJogo().esperar({ aparencia: aparencia as Visual['aparencia'], pecas: PECAS, mostrarElmo: false });
    // Quem clica depressa vê só o último
    if (vez === daVez) folha = nova;
  }
  function mudar(nova: Partial<Aparencia>): void {
    historico.push(aparencia);
    aparencia = { ...aparencia, ...nova };
    void montar();
    desenhar();
  }
  boneco.addEventListener('pointerdown', (e) => {
    const [x0, d0] = [e.clientX, direcao];
    const mover = (m: PointerEvent): void => void (direcao = (((d0 + Math.round((m.clientX - x0) / 50)) % 8) + 8) % 8);
    addEventListener('pointermove', mover);
    addEventListener('pointerup', () => removeEventListener('pointermove', mover), { once: true });
  });

  const rosto = (com: Aparencia): HTMLCanvasElement | undefined => retratista.desenhar(com as Visual['aparencia'], PECAS);
  /** Cada opção aparece no seu próprio rosto: escolher é olhar, e não adivinhar pelo nome. */
  const noRosto = (opcao: Opcao, titulo: string) => no('section', {}, no('h2', {}, titulo, no('small', {}, ` ${nomesDe(opcao)[aparencia[opcao]] ?? ''}`)),
    no('div', { classe: opcao === 'cabelo' || opcao === 'orelhas' ? 'rostos' : 'rostos de-perto' }, ...Array.from({ length: OPCOES[opcao] }, (_, i) => {
      const b = no('button', { rotulo: nomesDe(opcao)[i] ?? `${titulo} ${i + 1}`, chave: `${opcao}-${i}`, aoClicar: () => mudar({ [opcao]: i }) }, ...[rosto({ ...aparencia, [opcao]: i })].filter((c) => c !== undefined));
      b.title = nomesDe(opcao)[i] ?? '';
      b.setAttribute('aria-pressed', String(aparencia[opcao] === i));
      return b;
    })));
  const emCor = (opcao: Opcao, titulo: string) => no('section', {}, no('h2', {}, titulo), no('div', { classe: 'cores-novas' }, ...CORES[opcao]!.map((cor, i) => {
    const b = no('button', { rotulo: `${titulo} ${i + 1}`, chave: `${opcao}-${i}`, aoClicar: () => mudar({ [opcao]: i }) });
    b.style.background = cor;
    b.setAttribute('aria-pressed', String(aparencia[opcao] === i));
    return b;
  })));
  const emPalavra = (opcao: Opcao, titulo: string) => no('section', { classe: 'em-palavra' }, no('h2', {}, titulo), escolha(titulo, nomesDe(opcao).map((n, i) => [String(i), n] as const), String(aparencia[opcao]), (v) => mudar({ [opcao]: Number(v) })));
  const cartao = (chave: string, aceso: boolean, titulo: string, texto: string, aoClicar: () => void, desenho?: HTMLElement) => {
    const b = no('button', { classe: 'cartao-de-escolha', chave, aoClicar }, desenho, no('div', {}, no('strong', {}, titulo), no('span', {}, texto)));
    b.setAttribute('aria-pressed', String(aceso));
    return b;
  };

  function campoDoNome(): HTMLElement {
    const campo = no('input', { rotulo: 'O seu nome', chave: 'nome' });
    Object.assign(campo, { maxLength: 16, value: nome, autocomplete: 'off', spellcheck: false, placeholder: 'De 3 a 16 letras' });
    const dito = no('small', {});
    const conferir = () => {
      const pronto = nome.trim();
      dito.textContent = !pronto ? 'Vale acento, e espaço ou hífen no meio.' : ehNomeDePersonagem(pronto.normalize('NFC')) ? 'Esse nome serve.' : 'Ainda não: de 3 a 16 letras, sem números.';
      dito.dataset['bom'] = String(!!pronto && ehNomeDePersonagem(pronto.normalize('NFC')));
    };
    campo.addEventListener('input', () => ((nome = campo.value), conferir()));
    conferir();
    return no('label', { classe: 'nome-novo' }, campo, dito);
  }

  const ETAPAS: readonly (readonly [Etapa, string, string])[] = [['corpo', 'Corpo', 'De quem é este corpo?'], ['rosto', 'Rosto', 'De quem é este rosto?'], ['vida', 'Vida', 'Quem está chegando?']];
  function desenhar(): void {
    const comFoco = document.activeElement instanceof HTMLElement ? document.activeElement.dataset['chave'] : undefined;
    const rolagem = corpo.querySelector('.escolhas-novas')?.scrollTop ?? 0;
    painel.querySelector('h1')!.textContent = ETAPAS.find(([id]) => id === etapa)![2];
    const ehKharu = aparencia.raca === 'kharu';
    const grande = rosto(aparencia);
    palco.replaceChildren(no('div', { classe: 'luz-do-palco' }), boneco, no('div', { classe: 'moldura-do-rosto' }, grande), no('p', { classe: 'dito' }, 'Arraste para virar'),
      no('div', { classe: 'linha-nova' }, no('button', { classe: 'botao-novo', aoClicar: () => mudar(Object.fromEntries((Object.keys(OPCOES) as Opcao[]).map((o) => [o, Math.floor(Math.random() * OPCOES[o])]))) }, 'Sortear'),
        no('button', { classe: 'botao-novo', desligado: historico.length === 0, aoClicar() {
          aparencia = historico.pop()!;
          void montar();
          desenhar();
        } }, 'Desfazer')));
    const telas: Record<Etapa, () => HTMLElement[]> = {
      corpo: () => [
        no('section', {}, no('h2', {}, 'Povo'), no('div', { classe: 'cartoes' }, ...POVOS.map(({ id, nome: povo, texto }) => cartao(`povo-${id}`, aparencia.raca === id, povo, texto, () => mudar({ raca: id }))))),
        emPalavra('corpo', 'Corpo'), emCor('pele', 'Pele'), ...(ehKharu ? [noRosto('orelhas', 'Orelhas'), emPalavra('cauda', 'Cauda'), emPalavra('pelagem', 'Pelagem')] : []), noRosto('cabelo', 'Cabelo'), emCor('corDoCabelo', 'Cor do cabelo'),
      ],
      rosto: () => [noRosto('rosto', 'Rosto'), noRosto('olhos', 'Olhos'), emCor('corDosOlhos', 'Cor dos olhos'), noRosto('barba', 'Barba'), noRosto('marca', 'Marca')],
      vida: () => [
        no('section', {}, no('h2', {}, 'Quem ele era'), no('p', {}, no('strong', {}, `${ORIGENS[0]!.nome}. `), ORIGENS[0]!.texto)),
        no('section', {}, no('h2', {}, 'O que você trouxe'), no('div', { classe: 'cartoes em-pe' }, ...BENCAOS.map(({ id, nome: dela, texto }) => cartao(`bencao-${id}`, id === bencao, dela, texto, () => ((bencao = id), desenhar()))))),
        no('section', {}, no('h2', {}, 'Com o que você começa'), no('div', { classe: 'tres-armas' }, ...(['espada', 'arco', 'cajado'] as const).map((a, i) => no('span', { classe: 'casa-nova', dados: { raridade: 'comum' } }, figura(desenhos.icones[a]), tecla(String(i + 1))))), no('p', { classe: 'dito' }, 'As três armas são suas. Troca-se nas teclas 1, 2 e 3.')),
        no('section', {}, no('h2', {}, 'O seu nome'), campoDoNome()),
      ],
    };
    const i = ETAPAS.findIndex(([id]) => id === etapa);
    const ir = (para: Etapa) => () => ((etapa = para), desenhar(), void (corpo.querySelector('.escolhas-novas')!.scrollTop = 0));
    corpo.replaceChildren(
      no('div', { classe: 'abas-novas' }, ...ETAPAS.map(([id, n], k) => {
        const b = no('button', { classe: 'aba-nova', chave: `etapa-${id}`, aoClicar: ir(id) }, tecla(String(k + 1)), n);
        b.setAttribute('aria-pressed', String(id === etapa));
        return b;
      })),
      no('div', { classe: 'escolhas-novas' }, ...telas[etapa]()),
      no('footer', { classe: 'linha-nova' }, i > 0 && no('button', { classe: 'botao-novo', aoClicar: ir(ETAPAS[i - 1]![0]) }, 'Voltar'),
        no('button', { classe: 'botao-novo forte grande', chave: 'seguir', aoClicar: i < 2 ? ir(ETAPAS[i + 1]![0]) : () => aviso(ehNomeDePersonagem(nome.trim().normalize('NFC')) ? `${nome.trim()} acordaria no Farol agora.` : 'Falta um nome, de 3 a 16 letras.') }, i < 2 ? 'Continuar' : 'Acordar no Farol')));
    corpo.querySelector('.escolhas-novas')!.scrollTop = rolagem;
    if (comFoco) corpo.querySelector<HTMLElement>(`[data-chave="${comFoco}"]`)?.focus({ preventScroll: true });
  }
  void montar();
  return { raiz, desenhar, atualizar(agora: number) {
    if (folha) desenharBoneco(boneco, folha, { direcao, quadro: (agora / 1000) * RITMO, zoom: 1 });
  } };
}
