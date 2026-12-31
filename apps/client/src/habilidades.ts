import {
  CONJUNTOS,
  HABILIDADES,
  habilidadeDoBotao,
  type Botao,
  type Equipamento,
  type IdDeHabilidade,
  type Jogador,
  type TipoDeArma,
} from '@segundo-sopro/sim';
import type { Arte, FolhaAnimada } from './arte/carregar.ts';
import { pixelsDoQuadro, quadroDe } from './arte/folha.ts';

const GOLPES: Record<TipoDeArma, string> = { espada: 'Espadada', arco: 'Flechada', cajado: 'Brasa' };
const CASAS: readonly [botao: Botao | 'basico' | 'pocao', tecla: string][] = [
  ['basico', 'Esquerdo'],
  ['principal', 'Direito'],
  ['suprema', 'Q'],
  ['peito', 'E'],
  ['elmo', 'R'],
  ['botas', 'Espaço'],
  ['pocao', 'F'],
];

interface Casa {
  botao: (typeof CASAS)[number][0];
  elemento: HTMLElement;
  icone: HTMLElement;
  nome: HTMLElement;
  numero: HTMLElement;
  cargas: HTMLElement;
}

export interface BarraDeHabilidades {
  atualizar(jogador: Jogador): void;
}

/** As sete ações, com a tecla de cada uma, a recarga e as cargas. Muda junto com a roupa. */
export function criarBarraDeHabilidades(
  lista: HTMLElement,
  conjuntos: HTMLElement,
  { icones }: Pick<Arte, 'icones'>,
): BarraDeHabilidades {
  const imagens = recortarIcones(icones);
  const casas = CASAS.map(([botao, tecla]) => criarCasa(lista, botao, tecla));
  const atalhos = [...conjuntos.children] as HTMLElement[];
  let vestido = '';

  function vestir(equipamento: Equipamento): void {
    const { arma, peito, elmo, botas } = equipamento;
    const novo = `${arma} ${peito} ${elmo} ${botas}`;
    if (novo === vestido) return;
    vestido = novo;
    atalhos.forEach((atalho, i) => {
      const c = CONJUNTOS[i]!;
      atalho.toggleAttribute('data-vestido', novo === `${c.arma} ${c.peito} ${c.elmo} ${c.botas}`);
    });
    for (const { botao, icone, nome } of casas) {
      const id = botao === 'basico' ? arma : botao === 'pocao' ? botao : habilidadeDoBotao(equipamento, botao);
      icone.style.backgroundImage = imagens[id]!;
      nome.textContent = botao === 'basico' ? GOLPES[arma] : id === 'pocao' ? 'Poção' : HABILIDADES[id as IdDeHabilidade].nome;
    }
  }

  return {
    atualizar(jogador) {
      vestir(jogador.equipamento);
      for (const casa of casas) {
        const { botao } = casa;
        if (botao === 'basico') continue;
        if (botao === 'pocao') {
          escrever(casa.cargas, String(jogador.pocoes));
          marcar(casa.elemento, 'data-sem', jogador.pocoes === 0);
          continue;
        }
        const id = habilidadeDoBotao(jogador.equipamento, botao);
        const { cargas, recarga } = jogador.usos[id];
        const ficha = HABILIDADES[id];
        const falta = cargas > 0 ? 0 : recarga;
        const veu = (falta / ficha.recarga).toFixed(3);
        if (casa.elemento.dataset['veu'] !== veu) {
          casa.elemento.dataset['veu'] = veu;
          casa.elemento.style.setProperty('--falta', veu);
        }
        escrever(casa.numero, falta > 0 ? String(Math.ceil(falta)) : '');
        escrever(casa.cargas, ficha.cargas > 1 ? String(cargas) : '');
        marcar(casa.elemento, 'data-sem', jogador.sopro < ficha.custo);
      }
    },
  };
}

function criarCasa(lista: HTMLElement, botao: Casa['botao'], tecla: string): Casa {
  const elemento = document.createElement('li');
  const criar = (classe: string, marca = 'span') => {
    const parte = document.createElement(marca);
    parte.className = classe;
    elemento.append(parte);
    return parte;
  };
  const icone = criar('icone');
  criar('veu');
  const numero = criar('numero');
  const cargas = criar('cargas');
  criar('tecla', 'kbd').textContent = tecla;
  const nome = criar('nome');
  lista.append(elemento);
  return { botao, elemento, icone, nome, numero, cargas };
}

/** Só mexe na página quando algo muda: a barra é conferida em todo quadro. */
function escrever(elemento: HTMLElement, texto: string): void {
  if (elemento.textContent !== texto) elemento.textContent = texto;
}

function marcar(elemento: HTMLElement, atributo: string, ligado: boolean): void {
  if (elemento.hasAttribute(atributo) !== ligado) elemento.toggleAttribute(atributo, ligado);
}

/** Um endereço de imagem por ação, para o estilo da página usar. */
function recortarIcones(folha: FolhaAnimada): Record<string, string> {
  const tela = document.createElement('canvas');
  tela.width = folha.larguraDoQuadro;
  tela.height = folha.alturaDoQuadro;
  const pincel = tela.getContext('2d')!;
  const recortes = Object.keys(folha.animacoes).map((nome) => {
    pincel.putImageData(new ImageData(pixelsDoQuadro(folha, quadroDe(folha, nome)), tela.width, tela.height), 0, 0);
    return [nome, `url(${tela.toDataURL()})`];
  });
  return Object.fromEntries(recortes) as Record<string, string>;
}
