# Interface de luta: a Clássica

**Situação:** o Charles escolheu a Clássica em 31/12/2026, entre três opções jogáveis inspiradas no WoW. Este documento espera a aprovação dele. Nada entrou no jogo ainda. Ele substitui o dos Lampiões.

![A Clássica na amostra](2026-12-31-interface-classica-referencia.jpg)

Amostra para jogar: http://localhost:5173/estudos/interface/index.html#1, no ramo `interface`.

## Para quê

Trocar a barra provisória por uma interface com a cara dos MMOs clássicos, que deixe claro, no meio da horda, como você está, em quem está batendo e o que dá para usar agora. A lógica e o clima vêm do WoW. O desenho é nosso: corujas de pedra, retratos dos nossos personagens e nossos ícones. Nada de grifos, brasões ou letras de outro jogo.

## O que aparece

| Parte | Como é |
| --- | --- |
| Você, no alto à esquerda | Retrato redondo com aro de bronze, que muda com a roupa. Nome em dourado, Vida e Sopro em barras com números. O que se perdeu fica claro por um instante |
| Vida | Verde. Abaixo de 35% fica carmim, e a borda da tela pulsa em vinho |
| Barreira | Uma faixa clara em cima da Vida, com o valor somado ao número, como `70/100+40` |
| Alvo, ao lado | Retrato com aro de ferro, nome e vida do inimigo mais perto da mira. Sem ninguém perto, some depois de 1,5 s. Em janela estreita, desce para baixo do seu |
| Mapa, no alto à direita | Redondo, com o chão, os muros, os inimigos em vermelho e uma seta para onde você olha. Embaixo, o nome da região |
| Barra, embaixo no centro | Placa de pedra com filete de bronze e uma coruja entalhada em cada ponta |
| Sete botões | Quadrados e juntos, com a tecla no canto. As duas primeiras são um mouse com o botão certo pintado. A suprema tem moldura de bronze |
| Recarga | Uma sombra gira como relógio, com os segundos em dourado. Quando volta, o botão brilha. Sem Sopro suficiente, o ícone fica apagado |
| Explicação | Mouse parado sobre um botão: nome, custo e recarga em um painel escuro. O clique continua valendo como ataque |
| Queda | O aviso "Você caiu" passa a usar o mesmo painel escuro com bronze |

**Cores:** azul-esverdeado só para o Sopro e o jogador. Laranja-avermelhado só nos avisos de perigo no chão. O vermelho do alvo e do mapa é carmim, para não se confundir com o aviso.

**Zoom:** sempre inteiro e separado do zoom do jogo: altura ÷ 540, arredondado, nunca menos de 2, a não ser que a janela tenha menos de 800 pixels de largura.

## O que fica fora

- **Mapa grande, com zoom e missões:** fase 4. O mapa redondo entra agora porque foi aprovado junto com a amostra.
- **Chefe:** usará o quadro do alvo em tamanho maior, quando existir o primeiro.
- **Nome do personagem:** por enquanto aparece o do conjunto. O nome escolhido pelo jogador vem com a criação de personagem.
- **Escolher alvo com clique ou tecla:** não existe. O alvo só informa; o combate continua sendo pela mira.
- Bolsa, personagem, grupo e chat: nas fases deles.

Os botões de teste, o painel de desempenho e a lista de conjuntos 1, 2 e 3 são ferramentas da arena e ficam juntos no canto de baixo, à esquerda.

## Caminhos para construir

| Caminho | A favor | Contra |
| --- | --- | --- |
| Uma folha só, redesenhada inteira a cada quadro, como na amostra | Já existe | Redesenha a tela toda sem precisar; leitor de tela não enxerga nada |
| **Página com imagens geradas (escolha)** | Só muda o que mudou; explicação e leitor de tela funcionam; a arte sai do mesmo gerador do resto | É preciso levar os desenhos da amostra para `packages/arte` |
| Dentro do Three.js | Um lugar só para desenhar | Mais código para textos e explicações, sem ganho visível |

## Como fica o código

- `packages/arte/src/interface/`: retratos, coruja, placa, molduras, aro do mapa, algarismos e teclas. Viram imagens na lista de `folhas.ts`. As medidas que o jogo também usa ficam em um arquivo só.
- `apps/client/src/interface/`: contas puras, com teste (zoom e arranjo, rastro das barras, escolha do alvo, situação de cada botão, brilho de quando volta), e as partes que mexem na página (quadros, botões, mapa e explicação).
- `mostrador.ts` perde as barras e guarda a onda e a queda.
- `packages/sim` não muda: a interface só lê o estado.
- `apps/client/estudos` sai no fim. A amostra continua no histórico do Git.

Decisões minhas, que podem ser trocadas:

- Números em pixels, como na amostra. Nomes e frases são texto comum da página, na fonte Palatino, que já vem no Windows; em outros sistemas aparece uma parecida.
- O mapa é redesenhado dez vezes por segundo, e não a cada quadro: ninguém nota, e sobra computador para a horda.
- Quem pediu menos movimento ao sistema vê a borda vermelha parada e o botão sem brilho.

## Como saber que deu certo

- Testes automáticos das contas acima, com estes casos: recomeçar ou trocar de roupa no meio de uma recarga não acende botão; vida 0,3 mostra 1, porque zero é só para quem caiu; o alvo não fica pulando entre dois inimigos colados.
- No navegador: 144 quadros por segundo com 300 inimigos em 1920×1080, e nada cortado ou sobreposto em 1280×720, 1024×600 e 800×950.
- O Charles joga e confirma que gosta, antes de juntar ao `main`.
