import type { Corrente, IdDePoder, Jeito } from '@segundo-sopro/sim';

// O que se lê sobre cada poder. O Charles pode reescrever tudo aqui.

export const DA_CORRENTE: Record<Corrente, string> = { brasa: 'Brasa', mare: 'Maré', vendaval: 'Vendaval', raiz: 'Raiz', veu: 'Véu', alvor: 'Alvor' };
export const DO_JEITO: Record<Jeito, string> = { toque: 'Aperte', segurar: 'Segure o botão', carregar: 'Segure e solte', ligar: 'Aperte para ligar e desligar' };

export const TEXTOS: Record<IdDePoder, { tipo: string; faz: string; truque: string }> = {
  corvos: { tipo: 'Invocação', faz: 'Seis corvos voam em volta de você. Cada um escolhe um inimigo, mergulha, bica e volta.', truque: 'Eles caçam sozinhos: suas mãos ficam livres para outro poder.' },
  semente: { tipo: 'Armadilha', faz: 'Jogue sementes no chão. Quem pisa faz os espinhos brotarem e fica preso neles.', truque: 'Uma semente que brota acorda as vizinhas. Faça uma trilha e veja tudo subir em fila.' },
  sino: { tipo: 'Totem', faz: 'Um sino sobe da terra e toca sozinho. O som empurra, deixa tonto e cura você.', truque: 'Bata nele com a sua arma: ele toca na hora.' },
  forno: { tipo: 'Canalizado', faz: 'Enquanto você segura, um sopro de fogo sai das suas mãos e segue o mouse.', truque: 'Quanto mais tempo aceso, mais longe ele chega.' },
  aurora: { tipo: 'Carregado', faz: 'Junte luz e solte uma lança que atravessa a horda inteira. São três forças.', truque: 'Cheia, ela rasga o chão, e o rasgo estoura logo depois.' },
  pele: { tipo: 'Transformação', faz: 'Você vira um lobo de Sopro. Corre mais, e o ataque comum vira um bote com mordida.', truque: 'Cada queda estica o tempo. Aperte de novo para voltar com um uivo que empurra todos.' },
  poco: { tipo: 'Puxão', faz: 'A água abre um poço, arrasta a horda em espiral para o meio e estoura para cima.', truque: 'Cada inimigo preso deixa o estouro mais forte.' },
  lua: { tipo: 'Ricochete', faz: 'Uma lua crescente bate em um inimigo, procura outro e bate de novo. Também quica nas paredes.', truque: 'Ela acelera a cada batida e volta para você. Pegue-a para usar de novo mais cedo.' },
  fio: { tipo: 'Corrente', faz: 'O raio salta por até nove inimigos e deixa todos amarrados por fios.', truque: 'Ferir um amarrado fere todos os outros.' },
  inverno: { tipo: 'Aura', faz: 'Ligado, o frio anda com você. Quem fica perto demora a andar e acaba virando gelo.', truque: 'Bata em quem congelou: o gelo estilhaça e fere quem está em volta.' },
  sombra: { tipo: 'Eco', faz: 'Sua sombra anda um segundo atrás de você e repete cada golpe e cada poder, do lugar onde você estava.', truque: 'Use junto com outro poder: ele sai duas vezes, de dois lugares.' },
  troca: { tipo: 'Troca', faz: 'Você e um inimigo trocam de lugar. Onde você estava, o ar se fecha e estoura em cima dele.', truque: 'Serve para fugir de um cerco e, ao mesmo tempo, jogar alguém no meio dele.' },
};
