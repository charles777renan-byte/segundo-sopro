# Interface de luta: os Lampiões

**Situação:** abandonado. O Charles escolheu os Lampiões e aprovou este documento, mas em 31/12/2026 voltou atrás no visual e pediu algo mais inspirado no WoW. As novas opções estão na amostra, no ramo `interface`. Este texto fica só como registro.

![Os Lampiões na amostra](2026-12-30-interface-referencia.jpg)

Amostra para jogar: http://localhost:5173/estudos/interface/index.html, no ramo `interface`.

## Para quê

A tela de luta é a única parte provisória do jogo. Ela precisa ter a cara do Segundo Sopro e deixar claro, no meio da horda, quanto você tem de Vida e de Sopro e o que dá para usar agora. A lógica vem do Diablo: tudo em um bloco só, embaixo e no centro.

## O que aparece

| Parte | Como é |
| --- | --- |
| Vida e Sopro | Dois lampiões de latão, com o número no vidro. A luz desce conforme o valor. O que se perdeu fica claro por um instante. A Vida balança quando você apanha e falha abaixo de 30% |
| Barreira | Um anel claro em volta do lampião da Vida, com o valor somado ao número, como `70+40` |
| Sete ações | Tábua de madeira com pontas de aço. Moldura de latão só na suprema; a poção fica um pouco separada |
| Teclas | Etiquetas de papel. As duas primeiras são um mouse com o botão certo pintado |
| Recarga | O ícone apaga e a cor volta de baixo para cima, com os segundos no meio. Sem Sopro suficiente, fica todo apagado |
| Explicação | Mouse parado sobre um ícone: nome, custo e recarga em um papel. O clique continua valendo como ataque |
| Habilidade pronta | O ícone de Q, E ou R aparece por 0,9 s sobre a cabeça quando a recarga acaba. As outras voltam rápido demais e virariam ruído. Trocar de roupa não conta |
| Vida baixa | Abaixo de 35%, a borda da tela pulsa em vinho |
| Queda | O aviso "Você caiu" passa a usar o mesmo papel e a mesma madeira |

**Cores:** azul-esverdeado só para o Sopro e o jogador. Vida em carmim. Laranja-avermelhado continua só nos avisos de perigo no chão.

## Tamanhos de janela

O zoom da interface é sempre inteiro e separado do zoom do jogo: em janela baixa o jogo encolhe, mas a interface continua legível.

- Zoom desejado: altura ÷ 540, arredondado, e nunca menos de 2.
- Sem largura para os lampiões ao lado, eles sobem e ficam de pé nas pontas da tábua.
- Se nem assim couber, o zoom diminui. O 1 é o último recurso.

Visto na amostra em 1920×1080, 1280×720, 1024×600 e 800×950.

## O que fica fora

- **Barra do chefe.** O estilo está na amostra (nome no alto, barra roxa e marcas onde a luta muda de fase), mas ainda não existe chefe no jogo. Ela entra junto com o primeiro.
- Bolsa, personagem, mapa e grupo: entram nas fases deles, como em `docs/ANALISE-INTERFACE.md`.
- Mover as peças da tela: fase 4.

Os botões de teste (ondas, 50, 150, 300), o painel de desempenho e a lista de conjuntos 1, 2 e 3 são ferramentas da arena. Ficam juntos no canto esquerdo, sem fingir que são parte do jogo.

## Caminhos para construir

| Caminho | A favor | Contra |
| --- | --- | --- |
| Uma folha só, desenhada inteira a cada quadro, como na amostra | Já existe | Redesenha a tela toda sem precisar; leitor de tela não enxerga nada |
| **Página com imagens geradas (escolha)** | Só muda o que mudou; explicação, foco e leitor de tela funcionam; a arte sai do mesmo gerador do resto | É preciso levar os desenhos da amostra para `packages/arte` |
| Dentro do Three.js | Um lugar só para desenhar | Mais código para textos e explicações, sem ganho visível |

## Como fica o código

- `packages/arte/src/interface/`: lampião, tábua, molduras, etiquetas e números. Viram imagens na lista de `folhas.ts`, como tudo o mais.
- `apps/client/src/interface/`:
  - `medidas.ts`: escolhe o zoom e o arranjo. Conta pura.
  - `lampioes.ts`: os dois vidros, cada um em uma tela pequena de 44×54 pixels ampliada pela página.
  - `habilidades.ts`: a barra, no lugar da provisória.
  - `prontas.ts`: decide o que aparece sobre a cabeça. Conta pura.
- `mostrador.ts` perde as barras de Vida e Sopro e guarda a onda e a queda.
- `packages/sim` não muda: a interface só lê o estado.
- `apps/client/estudos` sai no fim. A amostra continua no histórico do Git.

Decisões minhas, que podem ser trocadas:

- Os números sobre os ícones e lampiões são em pixels, como na amostra. Frases são texto comum da página, na fonte Sitka, que já vem no Windows; em outros sistemas aparece uma parecida.
- Quem pediu menos movimento ao sistema não vê o balanço, a falha da luz nem a borda pulsando: a borda fica parada.

## Como saber que deu certo

- Testes automáticos: zoom e arranjo em cada tamanho; aviso só para Q, E e R, sem repetir e sem disparar na troca de roupa; recarga, cargas e falta de Sopro na barra; conteúdo de Vida, Sopro e barreira para leitor de tela.
- No navegador: 144 quadros por segundo com 300 inimigos em 1920×1080, como hoje, e as quatro janelas acima sem nada cortado.
- O Charles joga e confirma que entende Vida, Sopro e recargas sem parar para ler.
