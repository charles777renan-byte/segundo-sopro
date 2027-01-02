# Repaginada da interface: o que está cru e a ordem de arrumar

Feito em 2 de janeiro de 2027, com todas as telas do ramo `poderes` abertas em 1920×1080. O pedido do Charles: "tambem quero dar uma repaginada na UI, ela pegou a base do que eu queria, mas ainda falta muitos refinamentos e melhorias quality of life, para os players, ela ainda esta bem crua."

A Clássica fica. Isto é refinar e completar. A primeira amostra está no ramo `interface-amostra`; do 1 ao 11, já está no jogo, no ramo `interface-nova`.

## Do que mais pesa ao que menos pesa

"Amostra" diz o que esteve na primeira amostra.

| | O que incomoda | O que resolve | Amostra |
| --- | --- | --- | --- |
| 1 | A letra tem 13 a 15 pixels em qualquer tela. Em 2560×1440 fica miúda | A letra cresce com a tela, e a pessoa escolhe o tamanho | Sim |
| 2 | A bolsa não filtra, não ordena, não busca, não tranca, não marca o que é novo nem o que melhora. Desmancha uma por vez | Filtros, busca, ordem, cadeado, estrela de novo, seta de melhora, martelo na quebrada, desmanchar várias com soma e confirmação | Sim |
| 3 | O detalhe da peça abre longe dela, e comparar é ler texto | Cartão ao lado da peça, diferença em verde e rosa, números do personagem mudando na hora, e a faixa de cada atributo | Sim |
| 4 | Botões de teste e lista de teclas ficam na tela da luta. As três armas são texto miúdo | Menu de seis ícones com a tecla e aviso de novidade. As três armas em ícones | Sim |
| 5 | Não há opções | Janela de opções no Esc: tamanhos, lugar da Vida, tremor, pausa, medidor, teclas | Sim |
| 6 | Óleo, pão, ensopado, peça gasta e o estado do alvo não aparecem | Ícones com o tempo que falta, escudo na arma gasta, estado embaixo do alvo | Sim |
| 7 | Poderes: 20 cartões iguais, e a pista só no detalhe | Os seus primeiro; os que faltam com o lugar escrito; filtro por corrente e por arma; arrastar, clicar ou apertar a tecla | Sim |
| 8 | Só o rosto no lugar do personagem. Casas vazias com palavra dentro | O personagem inteiro, vestido, que vira ao arrastar. Silhueta da peça que falta | Sim |
| 9 | Materiais em um parágrafo | Casas com ícone, quantidade e de onde vem | Sim |
| 10 | O que cai aparece em texto, um aviso por vez | Lista com ícone e cor, que soma os repetidos | Sim |
| 11 | As janelas são lisas, e cada uma tem um topo diferente | A mesma pedra com bronze da barra em todas | Sim |
| 12 | Restaurar, Criar e Loja abrem vazias longe do morador | Só aparecem perto dele. Longe, dizem onde ele está | Não |
| 13 | Mapa: vazio ocre, nomes em cima de nomes, sem legenda, zoom nem marca da pessoa | Legenda, zoom, marca própria e nomes que não se cobrem | Não |
| 14 | A queda não diz quem derrubou nem o que se perde | O nome do inimigo, o último golpe e o que fica | Não |
| 15 | Missões e diário apertados | Barra de quanto falta na tela; no diário, a missão seguida escolhida com um clique | Só a da tela |
| 16 | Criação de personagem pequena no meio de muito vazio | O personagem grande e a letra nova | Não |

## A ordem que eu faria

1. **A base:** letra, molduras, cartão e janela de opções. Tudo o que vem depois usa.
2. **A tela de luta:** menu, armas, efeitos, estado do alvo e saque. É o que se vê o tempo todo.
3. **Bolsa e personagem.** É onde mais se perde tempo hoje. Trancar e marcar novo precisam ser guardados no servidor.
4. **Poderes.**
5. Oficina e loja, mapa, diário, queda e criação.

## A amostra das cinco que faltam, no ramo `telas-amostra`

Oficina e loja, mapa, diário, queda e criação, com a de hoje a um clique. O que o jogo ainda precisa para elas:

- **Queda:** hoje o golpe não diz quem bateu. As regras precisam contar isso para a tela mostrar.
- **Mapa:** guardar a marca da pessoa e o que ela escondeu.
- **Diário:** guardar que missões ela segue. Hoje são sempre as três primeiras.
- **Oficina:** "comprar o que falta e restaurar" são dois pedidos em seguida. No jogo vira um só, para nunca parar no meio.

## O que ainda é simples

- A seta de melhora conta quantos números sobem e quantos descem, sem pesar qual importa mais. Ela não compara armas nem armaduras de linhas diferentes.
- Desmanchar só perto da Gorete é regra do jogo. Poder desmanchar em qualquer lugar pouparia viagens, e é escolha do Charles.
