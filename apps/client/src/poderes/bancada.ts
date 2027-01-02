import { COR_DA_TINTA, TINTAS } from '@segundo-sopro/arte/tintas';
import { enderecar, fotografar, lerFoto } from '@segundo-sopro/rede';
import { ARENA_DE_HALMERE, criarMundo, entrar, surgir } from '@segundo-sopro/sim';
import { criarCenario } from '../cenario.ts';
import { criarInimigos } from '../inimigos.ts';
import { criarMarcas } from '../marcas.ts';
import { paraTela } from '../projecao.ts';
import { animarHeroi, ROUPA_DA_ARMA } from '../quadros.ts';
import { criarVista } from '../rede/vista.ts';
import { criarSom } from '../som/index.ts';
import { LoteDeSprites } from '../sprites.ts';
import { criarTela } from '../tela.ts';
import { carregarArteDaPagina } from './arteDaPagina.ts';
import { criarFiguras } from './figuras.ts';
import { ALVO, cenaDe, DE_QUEM_JOGA, type Cena } from './motor/cenas.ts';
import { Motor } from './motor/motor.ts';
import { PECAS, type NomeDePeca, type Peca } from './motor/pecas.ts';
import { conferirReceita, type PecaDaReceita, type Receita } from './motor/receita.ts';
import { RECEITAS, RECEITAS_DAS_HABILIDADES } from './motor/receitas.ts';
import { RECEITAS_DE_PROVA } from './motor/receitasDeProva.ts';
import { GEMEAS, semelhanca } from './motor/semelhanca.ts';
import { Palco } from './palco.ts';
import type { Intensidade } from './ritmo.ts';
import { carregarTintas } from './tintas.ts';

// A bancada: escolhe uma receita, mexe nela e vê o efeito na hora. Nada aqui grava no jogo: a receita boa se
// copia e se cola em `motor/receitas.ts`.

const GRUPOS: readonly (readonly [string, Readonly<Record<string, Receita>>])[] = [
  ['Ainda fora do jogo', RECEITAS_DE_PROVA], ['No jogo', RECEITAS], ['Da arma e da armadura', RECEITAS_DAS_HABILIDADES],
];
const TODAS: Readonly<Record<string, Receita>> = Object.assign({}, ...GRUPOS.map(([, r]) => r));
/** Os nomes que se leem na tela. O que não está aqui aparece como no código. */
const NOMES: Readonly<Record<string, string>> = {
  grande: 'Grande', dura: 'Duração (s)', quantos: 'Quantos', quantas: 'Quantas', forca: 'Força', sobe: 'Sobe', cai: 'Cai', freio: 'Freia', lado: 'Tamanho', espalha: 'Espalha', abre: 'Abertura', aoRumo: 'Segue o golpe', noChao: 'Para no chão',
  tons: 'Cores', naBeirada: 'Na beirada (m)', solta: 'Espalha (m)', escuro: 'Fundo de tinta', oco: 'Vão do meio', cunhas: 'Cunhas', para: 'Parada (s)', raio: 'Tamanho (m)', vezes: 'Parte do golpe', treme: 'Treme', vulto: 'Silhueta', tempoDoVulto: 'Silhueta (s)', empurra: 'Empurra',
  qual: 'Qual', grosso: 'Grossura', giro: 'Giro', fecha: 'Quanto fecha', papel: 'Papel no meio', emPe: 'Em pé', deitada: 'Deitada', cauda: 'Cauda', quebra: 'Quebra', trocas: 'Trocas por s', arco: 'Curva', afina: 'Afina', comprimento: 'Comprimento', largura: 'Largura', de: 'Começa em', anda: 'Anda',
  pares: 'Pares', comprido: 'Comprimento', afasta: 'Afasta', alto: 'Altura', largo: 'Largura', voltas: 'Voltas', torto: 'Torto', pe: 'Pé', dentes: 'Dentes', ponta: 'Ponta', tom: 'Cor', bracos: 'Braços', aperta: 'Aperta', gira: 'Gira', pontas: 'Pontas', fundo: 'Fundo', torce: 'Torce', tamanho: 'Tamanho', fino: 'Finura',
  buraco: 'Buraco', pulsa: 'Pulsa', longe: 'Longe', animacao: 'Movimento', porSegundo: 'Quadros por s', emRoda: 'Repete', quando: 'Espera (s)', altura: 'Altura (m)', frente: 'À frente (m)', dx: 'Para o lado', dy: 'Para baixo', vira: 'Vira',
};
const COMUNS = ['quando', 'dura', 'altura', 'frente', 'dx', 'dy', 'vira', 'vezes'] as const;
type Mexivel = Record<string, number | number[] | string | boolean>;
const achar = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const novo = <K extends keyof HTMLElementTagNameMap>(nome: K, texto = ''): HTMLElementTagNameMap[K] => Object.assign(document.createElement(nome), { textContent: texto });
const cssDe = (r: Receita) => `#${COR_DA_TINTA[r.cor].toString(16).padStart(6, '0')}`;

iniciar().catch((erro: unknown) => {
  console.error(erro);
  achar('carregando').textContent = 'A bancada não conseguiu abrir. Ela precisa de WebGL 2: atualize o navegador e ligue a aceleração de vídeo.';
});

async function iniciar(): Promise<void> {
  const [arte, tintas] = await Promise.all([carregarArteDaPagina(), carregarTintas()]);
  const tela = criarTela(achar<HTMLCanvasElement>('jogo'), 400);
  const [marcas, inimigos, cenario, som] = [criarMarcas(), criarInimigos(arte), criarCenario(ARENA_DE_HALMERE, arte), criarSom()];
  const palco = new Palco(tintas, tela, inimigos);
  palco.som = som;
  criarFiguras(palco, arte);
  const motor = new Motor(palco);
  tela.depoisDeDesenhar((renderizador) => palco.revelar(renderizador));

  // Um bando parado: quem apanha treme e vira tinta, e ninguém morre
  const mundo = criarMundo(ARENA_DE_HALMERE, 7);
  const jogador = entrar(mundo, { conjunto: 1, x: 0, z: 0, cintos: [{}, {}, {}] });
  for (let i = 0; i < 16; i++) {
    const [a, longe] = [i * 2.4, 0.7 + Math.sqrt(i) * 0.75];
    surgir(mundo, i % 6 === 5 ? 'lobo' : 'rato', ALVO.x + Math.cos(a) * longe, ALVO.z + Math.sin(a) * longe);
  }
  const vista = criarVista(mundo.arena, lerFoto(enderecar(fotografar(mundo, 1, []), jogador, 0)));
  Object.assign(jogador, { olharX: DE_QUEM_JOGA.dirX, olharZ: DE_QUEM_JOGA.dirZ });
  const corpo = new LoteDeSprites(arte[ROUPA_DA_ARMA[jogador.equipamento.arma]], 1);
  const animar = animarHeroi(arte);
  tela.cena.add(marcas.grupo, cenario.grupo, inimigos.grupo, palco.grupo, corpo.malha);
  const meio = paraTela(ALVO.x * 0.55, ALVO.z * 0.55);
  tela.irPara(meio.x, meio.y - 20);

  let id = 'passoDoTrovao';
  /** As receitas mexidas ficam até a página fechar. */
  const mexidas = new Map<string, Receita>();
  let receita = TODAS[id]!;
  let cena: Cena = cenaDe(id, receita);
  let tempo = 0;
  let momento = '';
  const abertas = new Set<string>();

  // --- Editor ----------------------------------------------------------------------------------------

  for (const [titulo, receitas] of GRUPOS) {
    achar('lista').append(novo('h2', titulo));
    for (const [nome, r] of Object.entries(receitas)) {
      const botao = novo('button', r.nome);
      botao.type = 'button';
      botao.dataset['id'] = nome;
      botao.style.setProperty('--tom', cssDe(r));
      botao.addEventListener('click', () => escolher(nome));
      achar('lista').append(botao);
    }
  }
  const encher = (id: string, opcoes: readonly (readonly [string, string])[]) => achar<HTMLSelectElement>(id).append(...opcoes.map(([valor, texto]) => new Option(texto, valor)));
  encher('cor', TINTAS.map((t) => [t, t]));
  encher('palavra', [['', 'nenhuma'], ...Object.keys(tintas.palavras.animacoes).map((p) => [p, p] as const)]);
  encher('qualPeca', Object.keys(PECAS).sort().map((p) => [p, p]));

  function escolher(nome: string): void {
    id = nome;
    receita = mexidas.get(nome) ?? TODAS[nome]!;
    momento = Object.keys(receita.momentos)[0] ?? '';
    abertas.clear();
    // Dentro de outra página o endereço pode ser proibido: aí ele só não muda
    try {
      history.replaceState(null, '', `?efeito=${nome}`);
    } catch {}
    palco.limpar();
    recomecar();
    mostrar();
  }
  function recomecar(): void {
    cena = cenaDe(id, receita);
    tempo = 0;
  }
  /** Troca a receita inteira por uma cópia mexida: as originais nunca mudam. */
  function mudar(mexer: (r: { -readonly [K in keyof Receita]: Receita[K] }) => void): void {
    const copia = structuredClone(receita);
    mexer(copia);
    receita = copia;
    mexidas.set(id, receita);
    cena = cenaDe(id, receita);
    contar();
  }
  const listaDe = (r: Receita, onde: string) => (r.momentos[onde] ?? r.fases?.[onde] ?? []) as PecaDaReceita[];

  /** O que muda a cada mexida, sem refazer os controles que a mão está segurando. */
  function contar(): void {
    achar('nome').textContent = receita.nome;
    achar('traco').textContent = receita.traco.texto;
    document.body.style.setProperty('--tom', cssDe(receita));
    const [perto] = Object.entries(TODAS).filter(([nome]) => nome !== id).map(([, r]) => ({ nome: r.nome, nota: semelhanca(receita, r) })).sort((a, b) => b.nota - a.nota);
    const gemeas = perto!.nota >= GEMEAS;
    achar('parecida').textContent = gemeas ? `Quase igual a ${perto!.nome} (${Math.round(perto!.nota * 100)}%). O teste não deixa passar.` : `A mais parecida: ${perto!.nome} (${Math.round(perto!.nota * 100)}%)`;
    achar('parecida').toggleAttribute('data-gemeas', gemeas);
    const texto = achar<HTMLTextAreaElement>('texto');
    if (document.activeElement !== texto) texto.value = emTexto(receita);
    achar('voltar').toggleAttribute('disabled', !mexidas.has(id));
  }
  function mostrar(): void {
    for (const b of achar('lista').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset['id'] === id));
    achar<HTMLSelectElement>('cor').value = receita.cor;
    achar<HTMLSelectElement>('palavra').value = receita.palavra ?? '';
    achar('erros').replaceChildren();
    const nomes = [...Object.keys(receita.momentos), ...Object.keys(receita.fases ?? {})];
    if (!nomes.includes(momento)) momento = nomes[0] ?? '';
    achar('momentos').replaceChildren(...nomes.map((nome) => {
      const botao = novo('button', nome);
      botao.type = 'button';
      botao.setAttribute('aria-pressed', String(nome === momento));
      botao.addEventListener('click', () => {
        momento = nome;
        abertas.clear();
        mostrar();
      });
      return botao;
    }));
    achar('pecas').replaceChildren(...listaDe(receita, momento).map(controlesDe));
    contar();
  }

  function controlesDe(peca: PecaDaReceita, i: number): HTMLElement {
    const { padrao, opcoes, jeito } = PECAS[peca.peca] as Peca;
    const caixa = novo('details');
    caixa.className = 'peca';
    caixa.open = abertas.has(`${momento}${i}`);
    caixa.addEventListener('toggle', () => abertas[caixa.open ? 'add' : 'delete'](`${momento}${i}`));
    const titulo = novo('summary');
    const tirar = novo('button', 'Tirar');
    tirar.type = 'button';
    tirar.setAttribute('aria-label', `Tirar ${peca.peca}`);
    tirar.addEventListener('click', (e) => {
      e.preventDefault();
      mudar((r) => void listaDe(r, momento).splice(i, 1));
      mostrar();
    });
    const qual = 'qual' in peca && typeof peca.qual === 'string' ? `: ${peca.qual}` : '';
    titulo.append(novo('strong', peca.peca + qual), tirar);
    caixa.append(titulo);
    const dela = peca as unknown as Mexivel;
    const por = (campo: string, valor: Mexivel[string]) => mudar((r) => void ((listaDe(r, momento)[i] as unknown as Mexivel)[campo] = valor));
    const campos = [...Object.keys(padrao), ...COMUNS.filter((c) => !(c in padrao) && (dela[c] !== undefined || (c === 'dura' && jeito === 'desenhar')))]
      // O que não vale aqui não aparece: o tamanho fixo de quem segue o golpe, e a duração em uma fase
      .filter((c) => !(c === 'raio' && dela['vezes'] !== undefined) && !(c === 'dura' && receita.fases?.[momento] && jeito === 'desenhar'));
    for (const campo of campos) {
      const normal = padrao[campo] ?? (campo === 'dura' ? 0.35 : 0);
      const valor = dela[campo] ?? normal;
      const nome = NOMES[campo] ?? campo;
      if (typeof normal === 'boolean') {
        const marca = Object.assign(novo('input'), { type: 'checkbox', checked: valor === true });
        marca.addEventListener('change', () => por(campo, marca.checked));
        caixa.append(linha(nome, marca));
      } else if (typeof normal === 'string') {
        const lista = opcoes?.[campo];
        if (!lista) continue;
        const escolha = novo('select');
        escolha.append(...lista.map((o) => new Option(o, o, false, o === valor)));
        escolha.addEventListener('change', () => por(campo, escolha.value));
        caixa.append(linha(nome, escolha));
      } else if (Array.isArray(valor)) {
        const mexer = (n: 0 | 1) => (v: number) => {
          const atual = [...((listaDe(receita, momento)[i] as unknown as Mexivel)[campo] as number[])];
          atual[n] = v;
          por(campo, atual);
        };
        caixa.append(...regua(`${nome}, começo`, valor[0]!, normal, mexer(0)), ...regua(`${nome}, fim`, valor[1]!, normal, mexer(1)));
      } else caixa.append(...regua(nome, valor as number, normal as number, (v) => por(campo, v)));
    }
    return caixa;
  }
  function linha(nome: string, ...resto: HTMLElement[]): HTMLElement {
    const fila = novo('label');
    fila.className = 'linha';
    fila.append(novo('span', nome), ...resto);
    return fila;
  }
  function regua(nome: string, valor: number, normal: number, mudou: (v: number) => void): HTMLElement[] {
    const teto = Math.max(1, Math.abs(valor) * 2.5, Math.abs(normal) * 2.5);
    const passo = teto > 40 ? 1 : teto > 8 ? 0.1 : 0.01;
    const regua = Object.assign(novo('input'), { type: 'range', min: String(valor < 0 || normal < 0 || ['Para o lado', 'Para baixo', 'Vira'].includes(nome) ? -teto : 0), max: String(teto), step: String(passo), value: String(valor) });
    const numero = novo('output', String(valor));
    regua.addEventListener('input', () => {
      numero.textContent = regua.value;
      mudou(Number(regua.value));
    });
    return [linha(nome, regua, numero)];
  }

  achar('cor').addEventListener('change', (e) => {
    mudar((r) => void (r.cor = (e.target as HTMLSelectElement).value as Receita['cor']));
  });
  achar('palavra').addEventListener('change', (e) => mudar((r) => {
    const qual = (e.target as HTMLSelectElement).value;
    if (qual) r.palavra = qual;
    else delete r.palavra;
  }));
  achar('novaPeca').addEventListener('submit', (e) => {
    e.preventDefault();
    const peca = achar<HTMLSelectElement>('qualPeca').value as NomeDePeca;
    mudar((r) => void listaDe(r, momento).push({ peca } as PecaDaReceita));
    abertas.add(`${momento}${listaDe(receita, momento).length - 1}`);
    mostrar();
  });
  achar('texto').addEventListener('input', () => {
    let lida: unknown;
    let erros: string[];
    try {
      lida = JSON.parse(achar<HTMLTextAreaElement>('texto').value);
      erros = conferirReceita(lida);
    } catch {
      erros = ['O texto não fecha: falta uma vírgula, uma aspa ou uma chave'];
    }
    if (!erros.length) {
      receita = lida as Receita;
      mexidas.set(id, receita);
      cena = cenaDe(id, receita);
      mostrar();
    }
    achar('erros').replaceChildren(...erros.slice(0, 5).map((erro) => novo('li', erro)));
  });
  achar('voltar').addEventListener('click', () => {
    mexidas.delete(id);
    escolher(id);
  });
  achar('copiar').addEventListener('click', async () => {
    const botao = achar('copiar');
    const deu = await navigator.clipboard.writeText(emTexto(receita)).then(() => true, () => false);
    botao.textContent = deu ? 'Receita copiada' : 'Copie pelo texto acima';
    if (!deu) achar<HTMLDetailsElement>('emTexto').open = true;
    setTimeout(() => (botao.textContent = 'Copiar receita'), 1600);
  });
  achar('denovo').addEventListener('click', recomecar);
  achar('tinta').addEventListener('change', (e) => void (palco.ritmo.intensidade = (e.target as HTMLSelectElement).value as Intensidade));
  som.volume(0);
  achar('som').addEventListener('change', (e) => som.volume((e.target as HTMLInputElement).checked ? 0.6 : 0));

  // --- Quadro ----------------------------------------------------------------------------------------

  let anterior = performance.now();
  function quadro(agora: number): void {
    requestAnimationFrame(quadro);
    const segundos = Math.min((agora - anterior) / 1000, 0.1) * (achar<HTMLInputElement>('devagar').checked ? 0.25 : 1);
    anterior = agora;
    if (palco.congelado(segundos)) return;
    marcas.limpar();
    palco.comecar(segundos);
    motor.marcas = marcas;
    const antes = tempo;
    tempo += segundos;
    for (const { em, ate, toca, onde = DE_QUEM_JOGA } of cena.passos) {
      if (ate === undefined) {
        // O primeiro instante da cena também conta
        if ((antes < em || (antes === 0 && em === 0)) && tempo >= em) motor.tocar(receita, toca, typeof onde === 'function' ? onde(0, 0) : onde);
      } else if (tempo >= em && tempo < ate) {
        const passou = tempo - em;
        motor.manter(receita, toca, { ...(typeof onde === 'function' ? onde(passou, passou / (ate - em)) : onde), tempo: passou, duracao: ate - em }, segundos);
      }
    }
    if (tempo >= cena.dura) tempo = 0;
    palco.acabar(segundos);
    marcas.avisosPorCima(palco.avisos);
    inimigos.atualizar(vista, 1, segundos, marcas);
    marcas.enviar();
    corpo.limpar();
    corpo.por(0, 0, animar(jogador, segundos), 0);
    corpo.enviar();
    cenario.atualizar(segundos);
    tela.desenhar();
    achar('carregando').hidden = true;
  }

  const pedida = new URLSearchParams(location.search).get('efeito');
  escolher(pedida && pedida in TODAS ? pedida : id);
  requestAnimationFrame(quadro);
  Object.assign(window, { bancada: { palco, escolher, get tempo() { return tempo; }, get receita() { return receita; } } });
}

/** Uma peça por linha: é assim que ela se lê e se cola. */
function emTexto(r: Receita): string {
  const pecas = (grupo: Readonly<Record<string, readonly PecaDaReceita[]>>) => Object.entries(grupo).map(([nome, lista]) => `    ${JSON.stringify(nome)}: [\n${lista.map((p) => `      ${JSON.stringify(p)}`).join(',\n')}\n    ]`).join(',\n');
  const { momentos, fases, ...cabeca } = r;
  return `{\n${Object.entries(cabeca).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join('')}  "momentos": {\n${pecas(momentos)}\n  }${fases ? `,\n  "fases": {\n${pecas(fases)}\n  }` : ''}\n}`;
}
