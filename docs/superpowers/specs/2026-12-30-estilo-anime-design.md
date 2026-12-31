# Estilo Anime: o visual do jogo e a primeira amostra

Situação: **documento e amostra aprovados pelo Charles em 30/12/2026.** Toda a arte do jogo foi refeita neste estilo e está no `main`.

![Referência do estilo](2026-12-30-estilo-anime-referencia.png)

## Por quê

O Charles jogou a fase 1 e disse: "a base da gameplay ficou daora, mas os personagens, sprites e assets e animações não me agradaram". Entre três estilos com o mesmo herói e o mesmo rato, ele escolheu o Anime.

**Meta:** um herói, um rato e uma arena que dê vontade de olhar, sem mudar como o jogo se joga.

**Fracasso seria:** ficar bonito parado e confuso com 150 inimigos, ou deixar o controle mais lento por causa da animação.

## O estilo, travado

| Item | Como é |
| --- | --- |
| Corpo | Ágil, quase cinco cabeças de altura, com 60 a 65 pixels |
| Rosto | Olhos grandes em azul-esverdeado, sempre visíveis; a franja não cobre |
| Movimento | Preparo curto, golpe muito rápido, pausa no fim. Cabelo, cachecol e casaco chegam atrasados |
| Contorno | De 1 pixel, na cor escura de cada peça, nunca preto puro |
| Cores | 3 a 5 tons por material, mais uma luz de borda |
| Luz | Fim de tarde, vinda do alto à esquerda; sombra para a direita, igual em tudo |
| Cenário | Trigo dourado, terra morna, verde apagado; menos contraste que os personagens |

Cores com significado, que o cenário e as roupas não usam:

- **Azul-esverdeado (`#2bbcb4`)** é o Sopro: cachecol, rastro da espada e magia do jogador.
- **Laranja-avermelhado (`#ff5a36`)** é perigo: os avisos no chão e as flechas do inimigo. Por isso o forro do casaco, vermelho no estudo, passa a vinho.

Os personagens são originais. Nenhuma obra serve de molde.

## O que entra na amostra

1. **O herói com a roupa do Guardião:** casaco azul, ombreiras, botas, espada longa e uma testeira de aço, que mostra a peça sem esconder o cabelo.
   - Parado, correndo, dois golpes alternados, Corte que avança, Dança e Carga.
   - Correndo, o quadril acompanha as pernas e o peito acompanha a mira. Hoje ele parece deslizar quando anda de lado.
2. **O rato de celeiro:** parado farejando, correndo, encolhendo, no bote e caindo. Três cores de pelo, para o bando não parecer copiado.
3. **A arena:** chão, trigo, muro, cerca e feno, mais árvore e poste com lampião só do lado de fora, onde ninguém esbarra.
4. **Rastro da espada, poeira e faíscas** no estilo novo.

## O que não entra

- Regras: vida, dano, velocidade e tempos ficam iguais. `packages/sim` não muda.
- Espantalho, arqueiro, Caçador e Arcanista: continuam com a arte antiga até a amostra ser aprovada.
- Interface, ícones, som e fase 2.
- Nada para instalar e nenhum crédito gasto.

## Caminhos considerados

| Caminho | Vantagem | Problema |
| --- | --- | --- |
| **Gerador próprio, imagens prontas antes de jogar (escolhido)** | Mesmo desenho em todas as direções; o jogo só abre as imagens | Cada peça nova é descrita em código |
| Gerar ao abrir o jogo, como hoje | Nenhum arquivo de imagem | Cada quadro leva cerca de 0,6 s: abrir o jogo levaria minutos |
| Blender, como diz o GDD | Ferramenta completa de 3D | Precisa instalar e refazer tudo. Pode entrar depois, se o gerador não bastar |
| Imagem de IA | Muito detalhe em uma imagem só | O personagem muda entre direções e quadros, e gasta créditos |

O estilo foi escolha do Charles. O caminho técnico é escolha minha.

## Como fica por dentro

- **Escala.** 1 metro passa de 16×8 para 24×12 pixels, com 29 de altura, e o zoom em 1080p vai de 3 para 2. Como 16×3 = 24×2, a área visível na tela do Charles não muda, e a arte ganha 50% mais pixels em cada lado. O zoom continua inteiro, agora com mínimo 1. Em telas de 768 de altura a câmera fica mais longe do que hoje; em 1440, um pouco mais perto.
- **Gerador.** Pacote novo `packages/arte`, em TypeScript, com o que o estudo ensinou: formas arredondadas, juntas e panos. Cada peça de roupa é uma função separada. Grava em `apps/client/src/arte/imagens/`, e as imagens vão para o Git: jogar não exige gerar. `npm run arte -- rato` refaz só o rato.
- **Quadros.** Herói: 97 por direção, em 8 direções, 776 ao todo. São mais do que os 76 previstos porque a corrida tem quadros próprios para os oito rumos em relação à mira. Rato: 19 por direção, 152 ao todo.
- **Paleta.** O estudo usou 57 cores no herói. Cada imagem guarda o número da cor, e a cor vem de uma tabela. Isso usa um quarto da memória (8 MB por roupa, em vez de 33) e serve para os pelos do rato agora e para os seis Graus depois.
- **Tempo do golpe.** O dano da espada sai em 0,1 s, dentro de um ataque de 0,35 s. O preparo cabe em 0,1 s, e o quadro do corte aparece no mesmo instante do dano. O quadro de recolher a espada só aparece se o jogador não fizer mais nada, então nunca atrasa um comando.
- **Rastro.** Desenhado à parte, com o alcance e a abertura reais do golpe (2,1 m e 130°): o que se vê é o que acerta.
- **Continua igual.** Desenho em lote, silhueta azul-esverdeada atrás de muros, vultos da Carga e clarão ao levar golpe.
- **Onde é feito.** Em um ramo do Git chamado `estilo-anime`. O jogo atual fica guardado no `main` até a amostra ser aprovada.

## Como saber se deu certo

- [x] O Charles joga e aprova o herói, o rato e a arena (30/12/2026)
- [x] 60 quadros por segundo ou mais em 1080p, com 150 e com 300 inimigos (medido: 144, o limite da tela; pior quadro de 7,7 ms)
- [x] O jogo abre com menos de 5 MB de imagens (1,3 MB)
- [x] O corte aparece no mesmo passo do dano, conferido por teste
- [ ] O herói e os avisos no chão são achados na hora, no meio de 150 inimigos
- [x] Os testes atuais passam e `packages/sim` não tem nenhuma mudança
- [x] Conferido também em uma janela de 1366×768

## Depois da amostra

A ordem, um passo de cada vez:

- [x] 1. Caçador e Arcanista: roupa, arma e movimentos, com passada de verdade ao atirar andando
- [x] 2. Espantalho e arqueiro, com três cores de roupa cada
- [x] 3. Efeitos das habilidades, flechas e fogo, mais os números de dano, os sinais e as barrinhas de vida
- [x] 4. Ícones: 19, um por ação da barra

O `main` recebeu o estilo novo em 30/12/2026, quando não sobrou arte antiga. O estudo dos três estilos saiu do projeto; está no commit `f45c0fd`, em `apps/client/estudos`.

**Fica para quando existir inventário:** montar o personagem em camadas, para misturar peças de conjuntos diferentes. O GDD aponta isso como o maior risco de arte. O gerador já nasce com as peças separadas, mas a amostra não prova essa parte.
