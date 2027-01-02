import { nomeDoItem, pecasDoConjunto } from '@segundo-sopro/itens';
import type { ContaRemota } from '../bolsa/conta.ts';
import { no } from '../bolsa/pecas.ts';
import { desenhoDaPeca } from '../bolsa/textos.ts';
import { criarFolha, figura, tecla } from '../janelas/comum.ts';
import type { DesenhosDaInterface } from '../janelas/hud.ts';

// Quem cai quer saber três coisas: o que me derrubou, o que eu perdi e o que faço agora.

const PERDA = 10;
const GOLPES = [
  { nome: 'Espantalho oco', desenho: 'espantalho', como: 'o círculo no chão', dano: 34 },
  { nome: 'Desertor', desenho: 'arqueiro', como: 'a flecha', dano: 18 },
  { nome: 'Rato de celeiro', desenho: 'rato', como: 'a mordida', dano: 7 },
] as const;

export function criarQuedaNova(onde: HTMLElement, remota: ContaRemota, desenhos: DesenhosDaInterface, retratos: Readonly<Record<string, string>>, levantar: () => void) {
  const { raiz, cabeca, corpo } = criarFolha('queda-nova', 'Você caiu', 'Enter', levantar);
  cabeca.querySelector('.x')!.remove();
  onde.append(raiz);
  function desenhar(): void {
    const [ultimo] = GOLPES;
    const pecas = Object.values(pecasDoConjunto(remota.conta!, 1));
    corpo.replaceChildren(
      no('div', { classe: 'quem-derrubou' }, figura(retratos[ultimo.desenho], 'rosto-dela'), no('div', {}, no('small', {}, 'Quem derrubou você'), no('h2', {}, ultimo.nome), no('p', {}, `Foi ${ultimo.como}: ${ultimo.dano} de dano com 21 de Vida.`))),
      no('h3', {}, 'Os últimos golpes'),
      no('ol', { classe: 'golpes' }, ...GOLPES.map(({ nome, desenho, como, dano }) => no('li', {}, figura(retratos[desenho]), no('span', {}, nome, no('small', {}, `, ${como}`)), no('b', {}, `−${dano}`)))),
      no('h3', {}, 'O que se gastou'),
      no('ul', { classe: 'gastou' }, ...pecas.map((p) => {
        const barra = no('i');
        const depois = Math.max(0, p.durabilidade - PERDA);
        barra.style.setProperty('--antes', String(p.durabilidade / p.durabilidadeMaxima));
        barra.style.setProperty('--parte', String(depois / p.durabilidadeMaxima));
        const casa = no('li', { rotulo: nomeDoItem(p) }, no('span', { classe: 'casa-nova', dados: { raridade: p.raridade } }, figura(desenhos.icones[desenhoDaPeca(p.base)])), barra, no('small', {}, `${depois} de ${p.durabilidadeMaxima}`));
        casa.toggleAttribute('data-baixa', depois / p.durabilidadeMaxima < 0.35);
        return casa;
      })),
      no('p', { classe: 'nada-perdido' }, 'O que você carrega continua com você: prata, materiais e relíquias.'),
      no('button', { classe: 'botao-novo forte grande', chave: 'levantar', aoClicar: levantar }, 'Levantar no Farol de Halmere ', tecla('Enter')),
    );
  }
  return { raiz, desenhar };
}
