# Decisões

O que foi decidido depois do GDD, da mais nova para a mais antiga. Se este arquivo e o `GDD.md` discordarem, vale este.

## 30 de dezembro de 2026

### Visual em pixel art 2D isométrica

Pedido do Charles. Substitui o HD-2D (sprites 2D em cenário 3D com câmera de cima) descrito no GDD.

- Cada metro quadrado do chão vira um losango de 32 por 16 pixels, e um metro de altura sobe 20 pixels.
- W, A, S e D seguem a tela: W anda para cima na tela, na diagonal do mapa. A velocidade é igual em todas as direções do chão, então andar para cima parece mais lento que andar para o lado, como em todo jogo isométrico.
- A mira passa na altura do peito, para o personagem olhar exatamente para o cursor.
- O zoom é sempre um número inteiro, para os pixels nunca ficarem tortos.
- As regras do jogo não mudaram: elas trabalham em metros, sem saber como o mundo é desenhado.

### Three.js continua, só para desenhar sprites

A tecnologia não mudou. O Three.js agora mostra apenas imagens 2D, desenhadas em lote pela placa de vídeo. A profundidade resolve quem fica na frente, sem ordenar os sprites a cada quadro.

### Sprites gerados por código

O arquivo `apps/client/src/arte/assador.ts` transforma formas simples em pixel art, com três tons e contorno, em oito direções. É a ideia do GDD de gerar sprites por script, mas sem depender do Blender nesta fase. Esta arte é provisória.

### Primeiro inimigo: rato de celeiro

- Corre a 5 metros por segundo, contra 7 do jogador: dá para fugir, mas não para ignorar.
- Encolhe-se por 0,35 segundo antes de morder. A direção trava no fim do aviso, então andar para o lado escapa.
- Cai com dois golpes da espada longa, e levar um golpe interrompe a mordida.
- Os números são provisórios e ficam em `FICHAS` e `ESPADA_LONGA`, dentro de `packages/sim`.

### Quem cai não deixa corpo

O Sopro sobe e a alma volta ao Farol, como no GDD. Na fase 1, isso só recomeça a partida.

### Simulação a 60 passos por segundo

Passo fixo de 1/60 de segundo, com a posição suavizada entre dois passos no desenho. O GDD fala em 15 atualizações por segundo no servidor: isso é a frequência de envio pela rede, assunto da fase 2.

### Código em português

Nomes e comentários em português, como no projeto Torre dos Seis.
