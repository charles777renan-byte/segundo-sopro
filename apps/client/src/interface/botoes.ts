import { DESCRICOES, LOJA_DE_CONSUMIVEIS } from '@segundo-sopro/itens';
import { DO_JEITO, TEXTOS_DOS_PODERES } from '@segundo-sopro/historia';
import { CONSUMIVEIS, consumivelDaVez, ehPoder, fichaDoPoder, noBotao, nomeDaEscolha, type Jogador, type TipoDeArma } from '@segundo-sopro/sim';
import type { Arte } from '../arte/carregar.ts';
import type { Explicado } from './dica.ts';
import { criarNumeros, marcar, recortar } from './pecas.ts';
import { chaveDosBotoes, criarVoltas, fraseDaSituacao, precoEEspera, situacaoDoBotao, type BotaoDaBarra } from './situacao.ts';

const GOLPES: Record<TipoDeArma, string> = { espada: 'Espadada', arco: 'Flechada', cajado: 'Brasa' };
/** O desenho da tecla e o nome dela para leitores de tela. */
const BOTOES: readonly [botao: BotaoDaBarra, tecla: string, nome: string][] = [
  ['basico', 'esquerdo', 'Botão esquerdo'],
  ['principal', 'direito', 'Botão direito'],
  ['suprema', 'Q', 'Q'],
  ['peito', 'E', 'E'],
  ['elmo', 'R', 'R'],
  ['quarto', 'C', 'C'],
  ['botas', 'espaco', 'Espaço'],
  ['pocao', 'F', 'F'],
];
const LADO_DO_ICONE = 30;
/** Passos em que a sombra da recarga gira. Mais que isso não muda nenhum pixel. */
const PASSOS_DA_SOMBRA = 180;
const SOMBRA = [10, 8, 16, 175];
const PONTEIRO = [246, 216, 138, 230];
const DURACAO_DO_BRILHO = 600;

/** As oito ações, com a tecla de cada uma, a recarga e as cargas. Muda junto com a roupa. */
export function criarBotoes(lista: HTMLElement, arte: Pick<Arte, 'icones' | 'iconesDePoderes' | 'teclas' | 'algarismos'>) {
  const [icones, teclas] = [{ ...recortar(arte.icones), ...recortar(arte.iconesDePoderes) }, recortar(arte.teclas)];
  const escreverCargas = criarNumeros(arte.algarismos, 'claro');
  const escreverSegundos = criarNumeros(arte.algarismos, 'dourado');
  const voltas = criarVoltas();
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  let vestido = '';

  const botoes = BOTOES.map(([botao, tecla, nomeDaTecla]) => {
    const elemento = document.createElement('li');
    elemento.dataset['botao'] = botao;
    const criar = <Marca extends 'div' | 'canvas'>(marca: Marca, classe: string) => {
      const parte = document.createElement(marca);
      parte.className = classe;
      elemento.append(parte);
      return parte;
    };
    const icone = criar('div', 'icone');
    const sombra = criar('canvas', 'sombra');
    sombra.width = sombra.height = LADO_DO_ICONE;
    const segundos = criar('canvas', 'numeros segundos');
    criar('div', 'moldura');
    const brilho = criar('div', 'brilho');
    criar('div', 'tecla').style.backgroundImage = teclas[tecla]!;
    const cargas = criar('canvas', 'numeros cargas');
    lista.append(elemento);
    const explicado: Explicado = { elemento, nome: '', detalhe: '' };
    return { botao, elemento, icone, sombra, segundos, brilho, cargas, nomeDaTecla, explicado, passo: 0, dito: '' };
  });

  /** A árvore muda o custo e a recarga que os botões dizem. */
  let ficha: Jogador['ficha'] | undefined;
  function vestir(jogador: Jogador): void {
    const agora = `${chaveDosBotoes(jogador)} ${jogador.atributos.recarga} ${consumivelDaVez(jogador)} ${jogador.pao > 0}`;
    if (agora === vestido && jogador.ficha === ficha) return;
    vestido = agora;
    ficha = jogador.ficha;
    for (const { botao, icone, explicado } of botoes) {
      const { desenho, nome, detalhe } = descrever(botao, jogador);
      icone.style.backgroundImage = icones[desenho] ?? '';
      Object.assign(explicado, { nome, detalhe });
    }
  }

  /** O que está desenhado também vai em palavras, só quando muda. */
  function dizer(b: (typeof botoes)[number], estado: string): void {
    const { nome, detalhe } = b.explicado;
    const dito = `${b.nomeDaTecla}: ${nome}. ${detalhe.replace('\n', ', ')}. Agora: ${estado}`;
    if (dito === b.dito) return;
    b.dito = dito;
    b.elemento.setAttribute('aria-label', dito);
  }

  return {
    explicados: botoes.map((b) => b.explicado) as readonly Explicado[],
    atualizar(jogador: Jogador) {
      vestir(jogador);
      const voltaram = voltas.atualizar(jogador);
      for (const b of botoes) {
        const situacao = situacaoDoBotao(jogador, b.botao);
        const { falta, segundos, cargas, apagado } = situacao;
        dizer(b, fraseDaSituacao(situacao, b.botao));
        marcar(b.elemento, 'data-apagado', apagado);
        marcar(b.elemento, 'data-ligado', situacao.ligado === true);
        const passo = Math.ceil(falta * PASSOS_DA_SOMBRA);
        if (passo !== b.passo) {
          b.passo = passo;
          pintarSombra(b.sombra, passo / PASSOS_DA_SOMBRA);
        }
        escreverSegundos(b.segundos, segundos > 0 ? String(segundos) : '');
        escreverCargas(b.cargas, cargas === undefined ? '' : String(cargas));
        if (voltaram.some((volta) => volta === b.botao) && !semMovimento.matches) {
          b.brilho.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DURACAO_DO_BRILHO, easing: 'ease-out' });
        }
      }
    },
    limpar: () => voltas.limpar(),
  };
}

function descrever(botao: BotaoDaBarra, jogador: Jogador): { desenho: string; nome: string; detalhe: string } {
  const { equipamento } = jogador;
  if (botao === 'basico') return { desenho: equipamento.arma, nome: GOLPES[equipamento.arma], detalhe: 'Sem custo' };
  if (botao === 'pocao') {
    const daBolsa = consumivelDaVez(jogador);
    if (!daBolsa) return { desenho: 'pocao', nome: 'Poção do Farol', detalhe: 'Recupera Vida' };
    return { desenho: daBolsa, nome: CONSUMIVEIS[daBolsa].nome, detalhe: LOJA_DE_CONSUMIVEIS[daBolsa].efeito };
  }
  const id = noBotao(jogador, botao);
  if (!id) return { desenho: '', nome: 'Livre', detalhe: 'Escolha um poder na tecla P' };
  const efeito = ehPoder(id) ? `${DO_JEITO[fichaDoPoder(id).jeito]}. ${TEXTOS_DOS_PODERES[id]!.faz}` : DESCRICOES[id].efeito;
  return { desenho: id, nome: nomeDaEscolha(id), detalhe: [efeito, ...precoEEspera(jogador, id)].join('\n') };
}

/** A sombra gira como o ponteiro de um relógio e descobre o ícone. */
function pintarSombra(tela: HTMLCanvasElement, falta: number): void {
  const lado = LADO_DO_ICONE;
  const imagem = new ImageData(lado, lado);
  const volta = Math.PI * 2;
  const limite = (1 - falta) * volta;
  for (let i = 0; falta > 0 && i < lado * lado; i++) {
    const [u, v] = [(i % lado) + 0.5 - lado / 2, Math.floor(i / lado) + 0.5 - lado / 2];
    const angulo = (Math.atan2(u, -v) + volta) % volta;
    if (angulo < limite) continue;
    imagem.data.set((angulo - limite) * Math.hypot(u, v) < 1 ? PONTEIRO : SOMBRA, i * 4);
  }
  tela.getContext('2d')!.putImageData(imagem, 0, 0);
}
