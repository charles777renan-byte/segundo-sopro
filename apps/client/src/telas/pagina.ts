import { emAndamento, LUZES } from '@segundo-sopro/historia';
import { pecasDoConjunto } from '@segundo-sopro/itens';
import { carregarImagem, type Arte } from '../arte/carregar.ts';
import guia from '../arte/imagens/guia.json' with { type: 'json' };
import { criarJanela } from '../bolsa/janela.ts';
import { no } from '../bolsa/pecas.ts';
import { carregarEJuntar } from '../boneco/carregar.ts';
import { criarBonecos, usarBonecos, type Visual } from '../boneco/index.ts';
import { carregarRetratos } from '../boneco/retrato.ts';
import { recortar } from '../interface/pecas.ts';
import { coresDosTerrenos } from '../interface/mapa.ts';
import { bytesDe, carregarPecas, vestirPagina } from '../janelas/arte.ts';
import { escolha, esconderCartao } from '../janelas/comum.ts';
import { criarMenu } from '../janelas/hud.ts';
import { escolherTamanhos } from '../janelas/tamanhos.ts';
import { lugaresDoPasso } from '../mundo/alvos.ts';
import { criarCriacao } from '../mundo/criacao.ts';
import { desenharDiario } from '../mundo/diario.ts';
import { criarMapaGrande, type SobreOMapa } from '../mundo/mapaGrande.ts';
import { criarQuadro } from '../mundo/quadro.ts';
import { MAPAS } from '../mapas.ts';
import { criarCriacaoNova } from './criacao.ts';
import { criarConta, criarSituacao } from './dados.ts';
import { criarDiarioNovo } from './diario.ts';
import campo from './fundo/campo.jpg?inline';
import cidade from './fundo/cidade.jpg?inline';
import { criarMapaNovo } from './mapa.ts';
import { criarOficina } from './oficina.ts';
import { criarQuedaNova } from './queda.ts';

// A amostra das cinco telas que ainda têm o desenho antigo. As antigas são as do jogo, com os mesmos dados de
// exemplo; o fundo é uma foto do jogo. Nada aqui entra no jogo.

type Tela = 'oficina' | 'mapa' | 'diario' | 'queda' | 'criacao';
const TELAS: readonly (readonly [Tela, string])[] = [['oficina', 'Oficina e loja'], ['mapa', 'Mapa'], ['diario', 'Diário'], ['queda', 'Queda'], ['criacao', 'Criação']];
const IMAGENS = import.meta.glob<string>('../arte/imagens/{icones,iconesDePoderes,terrenos,retratos,retratosDeMoradores,placa,corujas,molduras,quadros,aro,algarismos,teclas}.png', { query: '?inline', import: 'default', eager: true });

// Em um arquivo só, as imagens já estão dentro da página: buscar é só abrir
const buscar = globalThis.fetch.bind(globalThis);
globalThis.fetch = (o, ...resto) => (typeof o === 'string' && o.startsWith('data:') ? Promise.resolve(new Response(bytesDe(o))) : buscar(o, ...resto));
usarBonecos(criarBonecos(carregarEJuntar));

const achar = (id: string) => document.querySelector<HTMLElement>(`#${id}`)!;
iniciar().catch((erro: unknown) => {
  console.error(erro);
  achar('carregando').textContent = 'A amostra não conseguiu abrir. Atualize o navegador e tente de novo.';
});

async function iniciar(): Promise<void> {
  const deDentro = async (endereco: string) => new Response(bytesDe(endereco));
  const nomes = (Object.keys(guia) as (keyof typeof guia)[]).filter((n) => IMAGENS[`../arte/imagens/${n}.png`]);
  const [imagens, pecas, retratista] = await Promise.all([Promise.all(nomes.map(async (n) => [n, await carregarImagem(n, IMAGENS[`../arte/imagens/${n}.png`]!, deDentro)] as const)), carregarPecas(), carregarRetratos()]);
  const arte = Object.fromEntries(imagens) as Arte;
  vestirPagina(pecas);
  const raiz = document.documentElement;
  for (const folha of ['placa', 'corujas', 'molduras', 'quadros', 'aro'] as const) for (const [nome, imagem] of Object.entries(recortar(arte[folha]))) raiz.style.setProperty(`--${folha}-${nome}`, imagem);
  const desenhos = { icones: { ...recortar(arte.icones), ...recortar(arte.iconesDePoderes) }, materiais: recortar(pecas.materiais), sinais: recortar(pecas.sinais), silhuetas: recortar(pecas.silhuetas), menu: recortar(pecas.menu) };
  const conta = criarConta();
  const situacao = criarSituacao();
  const moradores = recortar(arte.retratosDeMoradores);
  const cores = coresDosTerrenos(arte.terrenos);
  const onde = achar('telas');
  const menu = criarMenu(onde, desenhos);
  const fala = no('p', { classe: 'aviso-novo' });
  fala.hidden = true;
  onde.append(fala);
  let sumir = 0;
  const aviso = (texto: string): void => {
    fala.textContent = texto;
    fala.hidden = false;
    clearTimeout(sumir);
    sumir = window.setTimeout(() => (fala.hidden = true), 3200);
  };

  const missoes = () => emAndamento(situacao.jornada).map(({ missao, passo, andamento }) => ({ id: missao.id, nome: missao.nome, lugares: lugaresDoPasso(passo, andamento.alvos) }));
  const zita = MAPAS.halmere.moradores.find(({ id }) => id === 'anselmo')!;
  const sobre: SobreOMapa = { aqui: 'halmere', mapa: MAPAS.halmere, x: zita.x + 4, z: zita.z + 6, farois: situacao.farois, destinos: missoes().flatMap(({ lugares }) => lugares), luzes: LUZES };

  // --- As novas --------------------------------------------------------------------------------------

  const fechada = (): void => aviso('No jogo, a janela fecharia aqui.');
  const mapa = criarMapaNovo(onde, cores, sobre, missoes, fechada);
  const novas = {
    oficina: criarOficina(onde, conta, desenhos, moradores, { aviso, fechar: fechada, verNoMapa: (quem) => (mostrar('mapa'), mapa.verMorador(quem)) }),
    mapa,
    diario: criarDiarioNovo(onde, situacao, desenhos, { aviso, fechar: fechada, verNoMapa(id) {
      mostrar('mapa');
      const qual = missoes().findIndex((m) => m.id === id);
      mapa.raiz.querySelectorAll<HTMLElement>('.missoes-do-mapa button')[qual]?.click();
    } }),
    queda: criarQuedaNova(onde, conta, desenhos, recortar(arte.retratos), () => aviso('No jogo, você acordaria no Farol.')),
    criacao: criarCriacaoNova(onde, retratista, desenhos, { aviso }),
  };

  // --- As de hoje ------------------------------------------------------------------------------------

  const oficinaVelha = criarJanela(achar('janela'), conta, arte, () => ({ oficina: true, loja: true }), () => true, () => undefined);
  const quadro = criarQuadro(achar('quadro'));
  const mapaVelho = criarMapaGrande(achar('mapa-grande'), cores);
  const criacaoVelha = criarCriacao(achar('criacao'), async () => ({ ok: false, porque: 'Na amostra, ninguém acorda.' }), (aparencia, p) => retratista.desenhar(aparencia as Visual['aparencia'], { ...p, elmo: '' }));
  const quedaVelha = document.querySelector<HTMLDialogElement>('#queda')!;
  achar('queda-resumo').textContent = 'O Farol de Halmere chamou a sua alma de volta. O que você veste se gastou um pouco.';
  const velhas: Record<Tela, () => void> = {
    oficina: () => oficinaVelha.abrir('restaurar'),
    mapa: () => mapaVelho.abrir(sobre),
    diario: () => quadro.abrir('Diário', ...desenharDiario(situacao, () => undefined)),
    queda: () => quedaVelha.show(),
    criacao() {
      const { arma, peito, botas } = pecasDoConjunto(conta.conta!, 1);
      criacaoVelha.abrir(Array.from({ length: 3 }, () => ({ arma: arma!.base, peito: peito!.base, elmo: '', botas: botas!.base })));
      achar('criacao').querySelector<HTMLElement>('[data-chave="abrir-os-olhos"]')?.click();
    },
  };

  // --- Trocar ----------------------------------------------------------------------------------------

  let tela: Tela = 'oficina';
  let nova = true;
  const pedida = new URLSearchParams(location.search).get('tela');
  const amostra = achar('amostra');
  function mostrar(qual: Tela, versao = nova): void {
    [tela, nova] = [qual, versao];
    esconderCartao();
    fala.hidden = true;
    for (const { raiz: r } of Object.values(novas)) r.hidden = true;
    for (const velha of [oficinaVelha, quadro, mapaVelho, criacaoVelha]) velha.fechar();
    quedaVelha.close();
    raiz.dataset['tela'] = tela;
    raiz.toggleAttribute('data-nova', nova);
    achar('fundo').style.backgroundImage = `url(${tela === 'queda' ? campo : cidade})`;
    amostra.replaceChildren(escolha('Tela', TELAS, tela, (v) => mostrar(v)), escolha('Versão', [['antes', 'Antes'], ['depois', 'Depois']], nova ? 'depois' : 'antes', (v) => mostrar(tela, v === 'depois')));
    if (!nova) return velhas[tela]();
    novas[tela].raiz.hidden = false;
    novas[tela].desenhar();
    if (tela === 'queda') novas.queda.raiz.querySelector<HTMLElement>('[data-chave="levantar"]')?.focus({ preventScroll: true });
  }
  for (const id of ['diario', 'mapa', 'oficina'] as const) menu.botao(id).addEventListener('click', () => mostrar(id));
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey || !nova) return;
    const qual = ({ KeyO: 'oficina', KeyM: 'mapa', KeyJ: 'diario' } as const)[e.code as 'KeyO'];
    if (qual) mostrar(qual);
  });

  function ajustar(): void {
    const [l, a] = [Math.round(innerWidth * devicePixelRatio), Math.round(innerHeight * devicePixelRatio)];
    const { zoom, letra, baixa, muitoBaixa, apertada } = escolherTamanhos(l, a, devicePixelRatio, { interface: 0, letra: 1 });
    const px = (n: number) => `${n / devicePixelRatio}px`;
    for (const [nome, valor] of [['--p', px(zoom)], ['--p-grande', px(zoom + Math.max(1, Math.floor(zoom / 2)))], ['--p-menor', px(apertada ? Math.max(1, zoom - 1) : zoom)], ['--t', `${letra}px`], ['--z', String(letra / 15)]] as const) raiz.style.setProperty(nome, valor);
    for (const [nome, sim] of [['data-baixa', baixa], ['data-muito-baixa', muitoBaixa], ['data-apertada', apertada]] as const) raiz.toggleAttribute(nome, sim);
  }
  addEventListener('resize', ajustar);
  ajustar();
  mostrar(TELAS.some(([id]) => id === pedida) ? (pedida as Tela) : 'oficina');
  achar('carregando').remove();
  requestAnimationFrame(function quadroDaVez(agora) {
    requestAnimationFrame(quadroDaVez);
    if (nova && tela === 'criacao') novas.criacao.atualizar(agora);
  });
  Object.assign(window, { amostra: { mostrar } });
}
