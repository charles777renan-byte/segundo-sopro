# Decisões

O que foi decidido depois do GDD, da mais nova para a mais antiga. Se este arquivo e o `GDD.md` discordarem, vale este.

## 2 de janeiro de 2027

### Uma arma na mão e uma na reserva, no ramo `arma-e-reserva`

O Charles corrigiu o rumo: **o jogo não tem classes, e espada, arco e cajado são só conteúdo de teste.** Perguntado sobre como se carregam as armas, respondeu "Uma e uma reserva". Os três conjuntos das teclas 1, 2 e 3 acabaram. O ramo saiu do `nanquim`. **O `main` espera ele jogar e gostar.**

- **Duas armas, de qualquer tipo,** até iguais. A tecla 1 troca, na luta e com a bolsa aberta. No meio de um golpe, a troca espera ele acabar.
- **A armadura é uma só,** e vale com as duas armas. Cada arma tem os poderes dela nas teclas, e eles vão junto quando ela muda de lugar.
- **A reserva pode ficar vazia.** A última arma não sai do corpo.
- **Cair gasta a arma da mão e a armadura.** A reserva não gasta.
- **Quem começa fica com uma roupa da arca:** a que escolher ao acordar, com a arma dela. A reserva começa vazia. A conta `testes` tem uma arma de cada tipo. **Isto espera a opinião do Charles.**
- **Progresso salvo, da versão 7 para a 8:** fica no corpo o conjunto em que a pessoa parou, e a arma do primeiro dos outros vai para a reserva. O resto volta para a bolsa, com cadeado, e a bolsa pode passar de 40. A cópia do antigo fica em `dados/jogo.sqlite.versao7`. Os ramos antigos recusam o progresso novo.
- **Arma nova é um registro** em `packages/sim/src/armas.ts`. Regras, rede, itens, Maestria, teia e telas tiram dali. Como fazer: `docs/ARMAS.md`. **A lista de armas novas é escolha do Charles.**
- **O medidor e os botões de ondas** só aparecem com `?teste` no endereço, e saíram das opções.

### Os poderes em Nanquim, no ramo `nanquim`

O Charles viu os três estilos da amostra de impacto e escolheu "Nanquim". O ramo saiu do `interface-nova`, para ele jogar as duas coisas juntas. **O `main` espera ele jogar e gostar.**

- **Só mudou o que se vê e se ouve.** Dano, custo e recarga são os mesmos.
- **Cada poder tem o seu traço e a sua palavra:** CRA!, CROC!, DOOM!, FUUU!, ZUM!, AUUU!, CHUÁ!, VUUM!, ZRAK!, CREC!, SHHH! e PLOC!.
- **A tela inteira em tinta é dos momentos fortes:** Sino, Aurora cheia, Corvos, Lobo, Poço, Sombra, Troca, o terceiro salto do Fio e a sétima batida da Lua. Só o poder de quem joga faz isso, e no máximo uma vez a cada 2,5 segundos. Semente, Forno e Inverno nunca enchem a tela.
- **O perigo no chão aparece por cima da tinta**, e continua vermelho. A interface não muda de cor.
- **No golpe forte a imagem para por 0,06 segundo.** A luta não para.
- **Opções novas:** "Tinta nos golpes" (Cheia, Leve, sem a tela inteira, ou Mínima) e volume do som. Quem pede menos movimento ao computador já começa na Mínima.
- **Cada poder é uma receita em dados**, e um motor a toca. Serve para os 72 do catálogo. Um teste recusa duas quase iguais. Como criar: `docs/RECEITAS.md`. Passo do Trovão, Colheita e Andarilho já têm o efeito, só na página de testes: no jogo, ainda não.
- **Som:** feito na hora, em código, sem arquivos. Só os poderes têm som; passos, inimigos e música não.
- **As 12 habilidades da arma e da armadura** ganharam traços e som no mesmo estilo, mais leves. O corte comum, as flechas, as bolas de fogo e os escudos seguem com a arte antiga.

### A interface nova está no jogo, no ramo `interface-nova`

O Charles viu a amostra, com a Vida em cima da barra e a bolsa no centro, e respondeu "Construir interface nova". O ramo saiu do `poderes`. **O `main` espera ele jogar e gostar.** O visual dos 12 poderes não mudou: ele ainda vai escolher entre Nanquim, Espírito e Um só corte.

- **Letra:** 17 pontos em uma tela de 1080 e 23 em uma de 1440, nunca menos que 15. A pessoa aumenta ou diminui nas opções.
- **Opções, no Esc:** tamanho da interface e da letra, lugar da Vida e da bolsa, tremor, medidor de quadros, missão na tela, e se a luta para com uma janela aberta. Ficam guardadas no navegador, não no personagem.
- **Tela baixa:** em 1280×720 a janela pode cobrir a barra, e assim cabe sem rolagem.
- **Cadeado e novidade** ficam no servidor. O progresso passa da versão 6 para a 7 ao abrir, com uma cópia do antigo ao lado. Peça trancada o servidor recusa desmanchar. Depois de abrir este ramo, os ramos antigos recusam o progresso novo: para voltar a eles, feche o jogo e ponha a cópia `dados/jogo.sqlite.versao6` (ou `.versao5`, para quem vinha do `main`) no lugar do `jogo.sqlite`.
- **Desmanchar várias** faz todas ou nenhuma. Continua sendo só perto da Gorete, como já era.
- **O que caiu** aparece em uma lista que soma, no lugar dos avisos em texto.
- **Oficina, mapa, diário, queda e criação** funcionam como antes, com a letra que cresce. O desenho novo delas espera uma amostra.

### Os 12 poderes no combate, no ramo `poderes`

O Charles respondeu "Levar os 12 poderes" à pergunta "Levo os 12 para a luta, com quatro à sua escolha e um grande?". Está no ramo `poderes`, criado do `main`. **O `main` espera ele pedir de novo.** A corrida nova continua de fora.

Decidido por ele:

- Os poderes se acham pelo mundo e se escolhem. A arma só diz quais combinam com ela.
- Quatro à escolha (botão direito, E, R e C) e um grande (Q).
- Qualidade antes de balanceamento: os números são provisórios.

Como ficou, tudo fácil de mudar:

- **Tecla P** abre a janela dos poderes. Os que faltam aparecem apagados, com a dica de onde procurar. A conta `testes` tem todos.
- **Onde se acham:** missões do Ato 1, o Carrasco no fundo das Fendas I, II e III, elites, e quatro luzes nos mapas de caça, com estrela branca no mapa. Os textos ficam em `packages/historia/textos/poderes.json`. Um poder novo entra sozinho na primeira tecla livre.
- **Sugestão, esperando ele: as habilidades da arma, do peito e do elmo viraram poderes que se acham.** Quem já jogava começa com as 12 e com as teclas como estavam. As botas continuam sendo a esquiva. Elmo e peito passaram a dar defesa e um efeito sempre ligado.
  - **Para desfazer:** `HABILIDADES_VEM_DA_PECA = true`, em `packages/sim/src/poderes/cinto.ts`, devolve as habilidades às peças e desliga os efeitos da armadura.
- **As três regiões das armas na teia estão abertas.** Agem pelo jeito do poder: Golpe, Projétil, Área, Companhia ou Constante (`packages/sim/src/poderes/grupos.ts`). Continuam pedindo a arma na mão. A Lua Errante conta como Projétil, por exemplo, e a janela dos poderes diz o de cada um.
- **Os juramentos que eram só texto agora valem:** Uma flecha só, Aljava de Sopro, Vela única, Cera derretida, Fogo manso e Último baile. Alguns mudaram para servir a qualquer poder.
- **A teia mudou de versão:** a primeira vez dá 14 dias para refazer de graça.

### A teia entrou no `main`

O Charles confirmou: "Juntar arvore ao main". **Ele autorizou antes de jogar esta versão**, e a fluidez da teia ainda não foi medida no computador dele. O progresso salvo passa para o formato novo ao abrir o jogo, com cópia do antigo.

- A arena dos 12 poderes (`poderes.html`) veio junto, separada do combate. Levar os poderes à luta continua esperando a aprovação dele.
- A corrida nova ficou de fora.

### A árvore vira uma teia gigante, na Mesa de Pedra

O Charles escolheu a Mesa de Pedra e pediu: "só que eu achei poucas skills, quero algo parecido mesmo com a do POE2, muitas e muitas". Do PoE2 vem só a ideia da estrutura; nomes, efeitos e desenho são nossos.

- **Uma teia só, com 1.545 pontos,** no lugar do tronco de 60 e dos três galhos de 30: nove regiões (as seis correntes do Sopro, todas abertas, e uma para cada arma), 126 Frutos e 27 Juramentos, todos diferentes. Está em `packages/arvore/src/teia`.
- **Os pontos das regiões de arma só valem com ela na mão.** O caminho automático evita gastar neles sem precisar.
- **Cada efeito é feito de peças** ("quando", "ao fazer", "acontece"), e o texto sai delas. A luta vai ler as mesmas peças.

### A teia: cor na beirada, e dentro do jogo

Entre três versões de cor, o Charles escolheu a **Cor na beirada**: a pedra é escura no centro e ganha a cor de cada região perto da borda. Com a escolha, a teia entrou no jogo. As amostras ficam no histórico do Git, no commit `9fcef55`.

- **Tecla T.** Dá para olhar em qualquer lugar; para mexer, só na cidade ou perto de um Farol, fora de luta. Sozinho na partida, a janela aberta pausa o jogo.
- **As seis regiões das correntes valem na luta.** As três das armas de teste (espada, arco e cajado) apareciam na mesa fechadas, à espera dos poderes. **Abriram no ramo `poderes`**, acima.
- **Dois jeitos de acender:** "acende na hora" é o de fábrica, e "marca, e eu confirmo" fica ao lado. **Falta ele dizer qual prefere.**
- **A conta `testes` tem sempre os 100 pontos** e refaz de graça, para experimentar: http://localhost:5173/?conta=testes

Sugestões minhas, fáceis de mudar e **por confirmar com ele**:

- Até 100 pontos para gastar, em um saldo só, e até três Juramentos.
- Cada um dos 17 feitos rende 3 pontos, e cada 4 níveis de Maestria, de qualquer arma, rendem mais 1.
- Limites: defesa até 75%, velocidade até 50% a mais, nenhuma recarga abaixo da metade.

### Árvore de builds: as regras e o salvamento, no ramo `arvore`

Feito pela sessão da nuvem. A tela é a da teia, acima. Quem não tem build luta exatamente como antes.

- **Quem já joga recebe os pontos do que já fez**, e o progresso antigo passa sozinho para o formato novo, com cópia guardada.
- **Mexer na árvore pede a cidade ou um Farol, fora de luta.** Restaurar e moer entalhe é com a Gorete.
- **Devolver pontos é grátis nas primeiras 10 horas** e por 14 dias depois que a teia mudar. Depois custa 40 de prata por ponto.
- **Restaurar um entalhe custa 60 de prata e 4 Ecos fracos.** O repetido vira 2 de pó, que paga os Ecos do próximo.
- **Entalhe partido vai direto para a bolsa** e só cai depois do primeiro Fruto. Os que faltam saem mais. A janela de entalhes ainda não existe.
- **Três builds salvas.** Cada uma tem os próprios pontos e os próprios entalhes.
- **Limites para a luta não sair do controle:** crítico até 60%, recarga nunca abaixo da metade, e uma reação não gera outra.

## 1º de janeiro de 2027

### Poderes: achar e escolher

O Charles pediu "vários e vários e diversos poderes diferentes, e cada um com seu efeito e mecânica diferente", e disse que os três personagens da arena eram só de teste. Entre achar e escolher os poderes ou deixar cada um preso ao equipamento, ele escolheu **"Achar e escolher"**.

- O jogador acha poderes pelo mundo e decide quais usar. A arma só diz quais combinam.
- O catálogo está em `docs/PODERES.md`: 72 poderes, nenhum igual a outro com a cor trocada. **Doze já se mexem**, em http://localhost:5173/poderes.html.
- **Ainda é sugestão:** quatro poderes escolhidos e um grande, habilidades da armadura virando poderes, entalhes no poder e a teia agindo pelo tipo. O combate do jogo só muda depois de ele ver e aprovar.

### Árvore de builds aprovada

O Charles escolheu a árvore como a próxima parte, aprovou o plano e disse: "não se preocupe com o balanceamento das skills e etc, apenas quero que fique muito bom". Quem constrói é a sessão da nuvem, a partir do ramo `builds`.

- **Sem trabalho de equilíbrio.** Os números do design ficam simples. O capricho vai para as habilidades, os efeitos e a tela.
- **As teclas 1, 2 e 3 continuam trocando a arma e as peças,** também na luta. A tecla X, que o design previa, saiu.
- **O entalhe gravado é do jogador para sempre.**
- **Dá para chegar ao máximo sem PvP livre.**
- **O visual sai de amostras,** que ele escolhe antes de a tela ser construída.

### O jogo continua sem engine, com luz, clima e movimento novos

O Charles perguntou o que uma engine própria para jogos traria. A resposta foi ficar como está: o que ele quer (visual) dá para fazer aqui, e o jogo continua abrindo por um link. Ele pediu: "quero luz e clima melhores, e também quero que arrume as animações de movimento dos personagens". Ele jogou, gostou e autorizou juntar ao `main` no mesmo dia.

**Luz e clima** (`apps/client/src/luz`)

- **Um dia do jogo dura 30 minutos**, pelo relógio do computador. Só o desenho sabe a hora: nenhuma regra muda.
- **A tarde que ele aprovou é o dia claro.** Manhã, fim de tarde e noite são tons em volta dela.
- **O clima também sai do relógio,** com costumes de cada mapa. A Fenda tem o próprio, sem hora. A arena de testes fica como era.
- **Aviso de perigo nunca perde cor.** Ganhou um fio escuro por dentro da borda, porque o fim de tarde nos Trigais chegava perto do laranja do perigo.
- **Na névoa, bicho, planta de coleta e pedra aparecem mais que o chão.**
- **Sem clarões de trovão,** por causa de quem é sensível a luz piscando. Com "menos movimento" ligado no sistema, há menos chuva e as chamas não tremem.
- **Pequenas lanternas** nas bancas, poços e placas, só desenho: sem elas a feira sumia à noite.

**Movimento**

- **Corrida com 12 quadros e 3,2 metros por passada** (eram 8 e 2,3), com salto, arranque e freada. A espada vai firme, atrás do corpo.
- **Golpe de espada andando tem desenho próprio:** antes as pernas paravam e o corpo deslizava.
- **O corpo vira passando pelas direções vizinhas,** 35 milésimos de segundo em cada. Ataque e impulso viram na hora.
- **A passada dos inimigos segue a distância,** e não o relógio: o pé não escorrega.
- **Peso:** um Arcanista completo passa a baixar perto de 1,9 MB (eram 1,3), e até uns 2,3 MB com cabelo longo e cauda.

### Fase 4A: Halmere, antes de o Charles jogar as fases 2 e 3

Ele liberou: "Fase 4 e peças: sim". Jogou no mesmo dia, gostou e autorizou juntar ao `main`, com as fases 2 e 3 incluídas. Ficam de fora: a árvore de builds, mercado, grupo e chat. O conteúdo vem de `docs/conteudo`; o que está abaixo foi decidido na construção, e ele pode mudar.

**Mundo**

- **Um arquivo por mapa**, gerado por `npm run mapas` a partir de uma receita, e conferido: todo ponto, portal e acampamento tem de ser alcançável a pé. Cada mapa é uma partida à parte no servidor, e só anda quando há alguém nele.
- **Passar a menos de 12 metros de um Farol já o acende** e muda o ponto de volta. Descansar (vida, Sopro e poções) pede chegar perto e apertar G, fora de luta.
- **Na cidade a vida volta sozinha,** 5% por segundo. Nos campos, só com poção, Farol ou fonte.
- **O portal da Ribeira dos Faróis fica em x = 146** no Bosque, e está fechado, como os da Pedreira e do Velório: são as próximas regiões.
- **Oficina só perto da Gorete, e loja só perto dela ou da Zita.** A tecla O longe delas diz onde ir.
- **As copas e os telhados abrem uma janela em volta de quem joga.** O que é baixo fica inteiro.

**Personagem**

- **Humanos ganham 5% mais Maestria; Kharu andam 5% mais rápido fora de luta.** Uma só origem por enquanto, o Caçador de aldeia, e três bênçãos.
- **O item vestido aparece no boneco.** Só existe desenho para as peças que já existem. Peso: de 1,3 a 1,5 MB no Arcanista completo, acima da meta; cada pessoa baixa só o que aparece.
- **As doze peças iniciais continuam.** A escolha com Irmã Odália só decide o conjunto vestido ao acordar.
- **Limites conhecidos:** a cor dos olhos só aparece no retrato, as orelhas somem sob elmo fechado e o ruivo claro sai bem laranja.

**História**

- **Os textos ficam em `packages/historia/textos`,** em JSON, para o Charles mudar sem mexer em código. Campo errado é recusado ao abrir, dizendo onde.
- **Relíquia de missão vem da linha de quem joga.** A famosa é sempre Grau I e já inteira.
- **Quem restaurou ou vestiu a relíquia antes de o diário pedir** não precisa achar outra.
- **Contratos só depois de assinar com Corva,** três por vez, trocados a cada seis horas.
- **Conversa interrompida não conta como ouvida.**

**Fenda de Caça e números**

- **O Carrasco tem 1.900 de vida no nível base.** Ele se rende com 1 de vida, em vez de morrer. Cada nível muda vida, dano, salas e quantos inimigos há.
- **Arco 10 (era 13) e Cajado 11 (era 8).** O robô media 39 s contra o chefe com o arco, 61 com a espada e 98 com o cajado; agora são 50, 61 e 73. Fenda III: vida 1,6 (era 1,9) e dano 1,2 (era 1,35), porque quase metade das idas com a espada falhava.
- **O robô não é uma pessoa:** ele compara armas e acha travas. Quantas vezes alguém cai de verdade, só jogando.
- **Deixado como está:** na sala de escolha quem vira elite é o último da lista, que pode ser um rato; e com uma poção da bolsa escolhida, a tecla F não usa as do Farol enquanto ela recarrega.

**Segurança do progresso**

- **Antes de mudar o formato do progresso antigo, o servidor faz uma cópia ao lado dele.**
- **O que o banco recusar espera e é tentado de novo,** com a mesma chave: nunca se perde e nunca vem duas vezes.
- **A foto do mundo leva só quem está a até 52 metros,** para mapas grandes não pesarem na rede.

**Consertado aqui, e ainda presente nas fases 2 e 3 (ramos `rede` e `itens`):** andar com duas teclas ao longo de um eixo do mapa (por exemplo S e D) podia levar para o lado contrário.

## 31 de dezembro de 2026

### Fase 3, itens, antes de o Charles jogar a fase 2

Ele liberou porque agora não consegue jogar e testar: "Pode seguir com o que falta". Documento: `docs/superpowers/specs/2026-12-31-itens-design.md`. Os números vêm da proposta de conteúdo dele; os detalhes abaixo foram decididos na construção e ele pode mudar.

- **As teclas 1, 2 e 3 viram três conjuntos guardados.** A conta nova ganha as doze peças comuns de Grau I, que valem exatamente os números de antes.
- **O último inimigo de cada onda faz o papel do inimigo de elite,** que ainda não existe: 35% das vezes traz relíquia. A primeira da conta é garantida.
- **A Gorete vende o material de peça,** enquanto não há coleta. O que só cairia de inimigos que ainda não existem vem do último de cada onda.
- **Resistência vale contra todo dano.** Nenhum inimigo usa correntes ainda. Dano de corrente é só de Brasa, a única que existe.
- **Atributo que não faria nada não é sorteado:** dano contra elites, coleta e peso esperam essas partes.
- **Acessórios existem desde já** e nunca são Comuns: sem atributo, não fariam nada.
- **As três poções do Farol continuam de graça a cada partida.** As da bolsa curam mais e têm 20 s de recarga.
- **Teste de saída trocado:** no lugar de dez pessoas completando o ciclo, um robô completa. As mil trocas com queda viram mil pedidos à oficina com o servidor caindo no meio. O teste com pessoas volta antes de abrir o jogo.
- **A bolsa aberta pausa o jogo quando se está sozinho.** Com mais alguém na partida, ele continua.
- **A oficina abre pela tecla O em qualquer lugar,** porque ainda não há aldeia com a Gorete para visitar.
- **Arte provisória:** os ícones da bolsa são simples, e o corpo do personagem segue a arma, mesmo com peças misturadas. Os desenhos de verdade esperam a escolha da amostra.
- **Quem mistura linhas de armadura aparece como Andarilho** no retrato.
- **Recomeçar ou sair com a bolsa cheia não perde a relíquia do chão:** ela entra acima dos 40 lugares. Enquanto passar do limite, dá para trocar peças, mas não para guardar outras.
- **Óleo, ensopado e pão não são gastos enquanto o anterior faz efeito.**
- **Deixado como está:** o Temporal e as Chamas usam a arma vestida em cada pulso, e não a de quando foram lançados. Trocar de conjunto no meio muda um pouco o dano.

### Fase 2 em versão curta

O Charles aceitou uma fase 2 menor, porque no começo só ele vai jogar. **O teste de saída da fase 2 mudou:** no lugar dos 30 minutos com quatro jogadores e 120 ms de atraso, basta o jogo rodar com um servidor no computador dele e uma prova rápida com um segundo jogador simulado. A partida longa e o ajuste para internet lenta voltam **antes de abrir o jogo a outras pessoas**. Documento: `docs/superpowers/specs/2026-12-31-rede-curta-design.md`.

### Interface Clássica, inspirada no WoW

Escolha do Charles, entre três opções jogáveis, depois de desistir dos Lampiões pelo visual. Documento: `docs/superpowers/specs/2026-12-31-interface-classica-design.md`. Ele jogou a versão pronta, gostou e autorizou juntar ao `main` em 31/12/2026.

- **Do WoW vêm a lógica e o clima:** retrato redondo, alvo ao lado, mapa redondo e barra de pedra. O desenho é nosso: corujas entalhadas e os rostos dos nossos personagens.
- **A Vida é verde e fica carmim abaixo de 35%.** Laranja-avermelhado continua só nos avisos de perigo no chão.
- **O alvo só informa:** é o inimigo mais perto da mira. O combate não muda.
- **O mapa redondo entrou antes da fase 4,** porque veio junto na versão escolhida. O mapa grande continua lá.
- **O mapa mostra um pouco mais do que a tela** em 1920×1080. Na amostra ele mostrava menos nas laterais.
- **A poção mostra a recarga dela,** que já existia nas regras e não aparecia.
- Medido em 31 de dezembro de 2026, no computador do Charles, com 300 inimigos em 1920×1080, em um navegador sem janela e sem limite de quadros: mais de 2.000 por segundo com a interface, e 99% dos quadros em até 1,3 ms. Falta confirmar os 144 na tela de verdade, com a janela à vista.
- As amostras saíram do projeto; ficam no histórico do Git, em `apps/client/estudos/interface`: os Lampiões no commit `a83129e` e as três do WoW no `2c61792`.

### Sistema de builds: Tronco e galhos

O Charles pediu um sistema de builds e habilidades parecido com o de Path of Exile 1 e 2, com uma árvore imensa, e quis o design completo antes da fase 2. Entre três caminhos, escolheu **Tronco e galhos**: uma árvore só, em que o tronco vale sempre e os galhos mudam com a arma. Os pontos do tronco vêm de feitos no mundo; os dos galhos, da Maestria da arma. Nomes, desenho e pontos são nossos.

O design está em `docs/superpowers/specs/2026-12-31-sistema-de-builds-design.md`. **Ele aprovou em 1º de janeiro de 2027** (ver acima).

## 30 de dezembro de 2026

### Estilo Anime

Escolha do Charles, entre três estilos com o mesmo herói e o mesmo rato. Ele gostou da base do combate, mas não dos personagens, dos sprites, do cenário e das animações da arte provisória.

- Corpo ágil, olhos grandes, cabelo e panos ao vento, golpes exagerados, luz de fim de tarde.
- Primeiro só uma amostra no jogo: um herói, um rato e a arena. O Charles jogou e aprovou em 30 de dezembro de 2026.
- O documento, aprovado, está em `docs/superpowers/specs/2026-12-30-estilo-anime-design.md`. As três amostras do estudo saíram do projeto; ficam no histórico do Git, em `apps/client/estudos` do commit `f45c0fd`.
- O estilo novo está no ramo `estilo-anime`. O `main` guarda o jogo com a arte antiga até não sobrar nada dela.
- Nenhuma regra mudou: vida, dano, velocidade e tempos são os mesmos.
- O segundo golpe volta na horizontal, em vez de descer de cima, porque as regras acertam um arco de 130 graus, de lado a lado.
- Medido em 30 de dezembro de 2026, no computador do Charles, com o Guardião usando as habilidades: 144 quadros por segundo, o limite da tela, com 150 e com 300 inimigos, em 1920×1080 e em 1366×768. O pior quadro levou 7,7 ms. As imagens somam 1,3 MB. Com o Caçador e o Arcanista, no mesmo dia: 144 com 300 inimigos em 1920×1080, pior quadro de 7,6 ms, e 3,2 MB de imagens.

### Caçador e Arcanista no estilo Anime

- **Caçador:** capuz e capa curta claros, túnica verde, aljava nas costas. Deixou o azul-petróleo de antes, que se confundia com a cor do Sopro.
- **Arcanista:** chapéu de aba larga com a ponta caída e túnica roxa comprida. O fogo do cajado é âmbar, porque laranja-avermelhado é só para perigo.
- **O cachecol do Sopro aparece nas três roupas:** é a alma, e não a peça.
- **Atirar andando tem passada própria.** O arco e o cajado são usados em movimento, e com as pernas paradas o personagem patinava. São 192 quadros a mais por direção.
- **Uma mistura de peças aparece com a roupa da arma.** Hoje só existem os três conjuntos completos. Misturar de verdade pede o personagem em camadas, junto com o inventário.
- As imagens dos heróis passam de 4096 pixels de lado, e o limite agora é 8192. Se a placa de vídeo não aceitar, o jogo avisa ao abrir.

### Ícones no estilo Anime

- **Quadrado cheio, com a cor do conjunto no fundo:** azul do Guardião, verde do Caçador, roxo do Arcanista, marrom da poção. Serve para quando as peças se misturarem.
- **30×30 pixels, mostrados em dobro,** o mesmo tamanho de pixel do jogo em 1080p. A interface definitiva pode mudar isso.
- Com eles, não sobra arte antiga no jogo.

### Efeitos no estilo Anime

- **O fogo do jogador é todo âmbar,** da brasa à Muralha de chamas. Antes ele dividia a cor com os avisos de perigo.
- **A flecha do inimigo tem a cor do perigo;** as do jogador têm a do Sopro.
- **Provocar** passa a rosa, na onda e na exclamação, porque o tom antigo parecia aviso.
- **A explosão** tem o tamanho real do golpe. O herói e os avisos no chão aparecem através dela.
- **A Barreira de Sopro** pinta só a casca, para o herói continuar à vista.
- **Área de habilidade do jogador** tem borda em riscos que giram e quase nenhum fundo; aviso de inimigo tem fundo que enche.
- Medido em 30 de dezembro de 2026, no computador do Charles: 144 quadros por segundo com 300 inimigos em 1920×1080, com o Arcanista e com o Caçador; pior quadro de 7,3 ms.

### Espantalho e arqueiro no estilo Anime

- **Espantalho oco:** poste que pula, peito aberto com uma luz amarela e garras de galho. Os braços ficam em cruz, sobem durante o aviso e batem no chão no passo do dano.
- **Desertor arqueiro:** farda rasgada, chapéu de ferro e pano no rosto. Usa o mesmo esqueleto e o mesmo tiro do Caçador; o chapéu de ferro evita confundir os dois.
- **Três cores de pano para cada um,** como os pelos do rato, e um cambaleio quando ficam atordoados.
- Medido em 30 de dezembro de 2026, no computador do Charles: 144 quadros por segundo com 300 inimigos em 1920×1080, pior quadro de 7,2 ms.

### Visual em pixel art 2D isométrica

Pedido do Charles. Substitui o HD-2D (sprites 2D em cenário 3D com câmera de cima) descrito no GDD.

- Cada metro quadrado do chão vira um losango de 48 por 24 pixels, e um metro de altura sobe 29 pixels. Antes do estilo Anime eram 32, 16 e 20; em 1080p a área visível é a mesma.
- W, A, S e D seguem a tela: W anda para cima na tela, na diagonal do mapa. A velocidade é igual em todas as direções do chão, então andar para cima parece mais lento que andar para o lado, como em todo jogo isométrico.
- A mira passa na altura do peito, para o personagem olhar exatamente para o cursor.
- O zoom é sempre um número inteiro, para os pixels nunca ficarem tortos.
- As regras do jogo não mudaram: elas trabalham em metros, sem saber como o mundo é desenhado.

### Three.js continua, só para desenhar sprites

A tecnologia não mudou. O Three.js agora mostra apenas imagens 2D, desenhadas em lote pela placa de vídeo. A profundidade resolve quem fica na frente, sem ordenar os sprites a cada quadro.

### Sprites gerados por código

O arquivo `apps/client/src/arte/assador.ts` transforma formas simples em pixel art, com três tons e contorno, em oito direções. É a ideia do GDD de gerar sprites por script, mas sem depender do Blender nesta fase. Esta arte é provisória. No estilo Anime, a mesma ideia virou o pacote `packages/arte`, que desenha tudo antes de o jogo abrir.

### O jogo não é de ondas

Lembrete do Charles. As ondas e os botões de 50, 150 e 300 existem só na arena da fase 1, para encher a tela e medir. No jogo vale o GDD: regiões com caça e acampamentos, e fendas geradas a cada entrada. Entre as fendas, só a Fenda de Caça usa ondas, até o chefe. Tudo o que é de ondas fica em `packages/sim/src/chegada.ts`, para sair sem mexer no resto.

### Os três conjuntos

- **A habilidade é da peça, não do conjunto.** A arma dá o ataque básico, a principal e a suprema; peito, elmo e botas dão uma cada. As regras e o desenho já aceitam peças misturadas. As teclas 1, 2 e 3 são atalhos da arena de teste.
- **Guardião:** encara o bando de perto e aguenta. **Caçador:** é o que mais mata e o mais frágil; vive de distância e crítico. **Arcanista:** fogo em área, com a Barreira e o teleporte para escapar.
- **Sopro:** 100 no máximo e 10 por segundo de volta. O ataque básico não gasta. Derrubar a presa marcada devolve 30.
- **Recarga continua com outra roupa.** Trocar de conjunto não zera nada. A troca pedida no meio de um golpe acontece quando ele acaba.
- **Queimando:** 3 de dano a cada meio segundo, por 3 segundos. Acertar de novo renova o tempo, sem somar.
- **Nada de pisca-pisca.** Golpes repetidos em área não fazem os inimigos piscarem em branco: cansa e faz mal a quem é sensível à luz.
- **Teste de equilíbrio com piloto automático** (8 partidas de até 4 minutos por conjunto): Guardião 105, Caçador 139 e Arcanista 117 inimigos por minuto. O piloto é simples; quem decide é quem joga.

### A horda

- **Vez de atacar.** Só 4 ratos, 3 espantalhos e 4 arqueiros atacam ao mesmo tempo; os outros cercam e esperam. Sem isso, 100 ratos matariam o jogador em um segundo.
- **Espantalho oco (bruto).** Marca um círculo no chão por 0,95 segundo e bate. A espada não o interrompe. Anda duas vezes mais rápido atrás de quem lhe dá as costas, uma versão jogável do que o GDD descreve.
- **Desertor arqueiro (atirador).** Mantém distância, marca uma linha no chão e atira. A mira trava 0,3 segundo antes do disparo. Muro e feno param a flecha; cerca não.
- **Ondas.** A primeira tem 15 ratos; espantalhos entram na segunda e arqueiros na terceira. A onda 9 chega a 155 inimigos, com no máximo 150 vivos por vez. Vencer uma onda devolve uma poção.
- **Botões 50, 150 e 300.** Servem para medir desempenho, então neles o jogador não morre.
- **O jogador nunca fica preso.** São os inimigos que abrem espaço, e o herói aparece através do bando.

### Desempenho medido

Em 30 de dezembro de 2026, no computador do Charles (RTX 3050 de notebook), a 1920×1080, lutando e andando: 144 quadros por segundo, o limite da tela, com 150 e com 300 inimigos, com os três conjuntos usando todas as habilidades. O pior quadro levou 13,9 ms. As regras custam cerca de 0,2 ms por passo com 150 inimigos e 0,35 ms com 300. Falta medir em um notebook sem placa de vídeo dedicada.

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
