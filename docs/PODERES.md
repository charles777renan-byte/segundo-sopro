# Os poderes

O Charles pediu, em 1º de janeiro de 2027, muitos poderes diferentes, cada um com o seu efeito e a sua mecânica. Ele escolheu **achar e escolher**: o jogador acha os poderes pelo mundo e decide quais usar. Os três personagens da arena eram só de teste.

São 72 por enquanto. **Doze já se mexem** e estão marcados com ★. Para vê-los: `npm run dev` e http://localhost:5173/poderes.html. Ou `npm run poderes`, que junta a página inteira em um arquivo só.

Os números de dano são provisórios: aqui importa o que cada poder faz.

## O que já está decidido e o que é sugestão

- **Decidido pelo Charles:** muitos poderes, todos diferentes, para achar e escolher.
- **Decidido também:** levar os doze para a luta, com quatro à escolha e um grande. Estão no jogo, no ramo `poderes`.
- **Já no jogo, esperando a opinião dele:** as habilidades da armadura e da arma como poderes, e a armadura com um efeito sempre ligado. Como desfazer: `docs/DECISOES.md`, em 2 de janeiro de 2027.
- **Ainda não feito:** Maestria de cada poder e entalhes nos doze novos.

## Como encaixa no resto do jogo

| Parte | Antes | Com os poderes |
| --- | --- | --- |
| **Sete botões** | Ataque, principal, três da armadura, suprema e esquiva | Continuam sete: ataque, esquiva, **quatro poderes escolhidos** e um **grande**, com recarga longa |
| **Arma** | Dá ataque, principal e suprema | Dá o ataque, o jeito de bater e diz quais poderes combinam. Um cajado não gira como um machado |
| **Peito, elmo e botas** | Dão uma habilidade cada | Dão defesa, atributos e um **efeito que fica sempre ligado**. As habilidades de hoje (Égide, Investida, Barreira, Passo e as outras) viram poderes, achados como os demais |
| **Maestria** | Sobe por arma | Sobe por arma, e **cada poder também ganha a sua** ao ser usado |
| **Entalhes** | Dois na principal, um nas outras | Ficam no poder, e não na arma. Cada poder aceita até três, abertos pela Maestria dele |
| **Teia** | Pontos por corrente, arma e estado | Age pelo **tipo**: um ponto de invocação serve aos corvos, ao cardume e ao bosque. Poder novo já nasce servido pela teia |
| **Sopro** | O ataque não gasta | Igual. Poder ligado ou segurado gasta aos poucos |

Isto muda uma frase do GDD: "as habilidades vêm da arma, do peito, do elmo e das botas". "Você é o que veste" vira **"você é o que veste e o que aprendeu"**. Continua sem classe e sem nível de personagem.

### Onde se acham os que já estão no jogo

As regiões do catálogo ainda não existem. Por isso os doze ficam, por enquanto, no que já há em Halmere:

| Poder | Onde |
| --- | --- |
| Boca de Forno | Com Gorete, depois de ouvir a relíquia |
| Fio da Tormenta | Moinhos Quebrados: fazer o moinho girar |
| Lua Errante | Bosque da Divisa: acender as três velas |
| Lança da Aurora | Farol de Halmere, no fim do Ato 1 |
| Sino, Poço e Sombra | O Carrasco, nas Fendas I, II e III |
| Corvos | Uma luz nos Trigais do Rei |
| Inverno em Volta | Uma luz nos Moinhos Quebrados |
| Semente e Pele de Lobo | Duas luzes no Bosque da Divisa |
| Troca de Lugar | Inimigos elites: o quarto sempre a deixa |

### Como se acha um poder

1. Ele aparece no mundo como uma **lembrança**: um chefe a deixa, um mestre a ensina, uma missão a dá, um lugar escondido a guarda.
2. Aprender é para sempre. Nada de perder um poder aprendido.
3. Um poder repetido aumenta a Maestria do que você já tem.
4. Trocar os escolhidos é grátis em lugar seguro: cidade, Farol ou casa.
5. Cada lugar mostra no mapa que tipo de poder guarda, para dar para caçar o que se quer.

### Como um poder novo entra no código

- A ficha dele fica em `packages/sim/src/poderes/fichas.ts`: nome, corrente, tipos, jeito de usar, custo e recarga.
- O que ele faz é uma mecânica em `mecanicas.ts`. Ela recebe de onde o golpe sai, e não quem golpeia: por isso a Sombra Atrasada repete qualquer poder, até os que ainda não existem.
- O jeito dele (Golpe, Projétil, Área, Companhia ou Constante) fica em `grupos.ts`. É por ele que a teia o serve.
- O que se vê é uma receita em dados, em `apps/client/src/poderes/motor/receitas.ts`. O passo a passo: `docs/RECEITAS.md`.
- Nenhum poder pode ser outro com a cor trocada. Se a mecânica já existe aqui, ele precisa de outra ideia.

## O catálogo

O texto vem de `docs/conteudo/poderes.json`. Mudou lá? Mude aqui também: um teste confere.

### Brasa

| Poder | Tipo e uso | O que faz | O que se vê | Armas | Onde se acha |
| --- | --- | --- | --- | --- | --- |
| **Boca de Forno** ★ | Canalizado. Segure | Um sopro de fogo sai das mãos e segue o mouse. Quanto mais tempo aceso, mais longe chega. | Rolos de fogo que incham, escurecem e viram fumaça. | Cajados, cetros e armas de uma mão | Dada pelo mestre do fogo da oficina de Halmere |
| **Forja Ambulante** | Transformação. Aperte | Você vira um vulto de ferro em brasa: anda devagar, não é empurrado, e cada passo deixa uma pegada que queima. Parar por um segundo solta um anel de calor. | O corpo racha e a luz sai pelas juntas; pegadas acesas no chão. | Martelos, machados e manoplas | Forjador de Almas, chefe de fenda |
| **Pavio** | Marca que estoura. Aperte | Acende um pavio em um inimigo. Ele corre em pânico, e o que você causar nele até o fim do pavio se guarda para o estouro. | Um pavio que encurta nas costas dele e solta faíscas cada vez mais rápido. | Qualquer arma | Relíquias quebradas dos Montes Carreg |
| **Muro que Marcha** | Área que anda. Aperte | Uma muralha de chamas anda para a frente e empurra quem encontra. Bater nela com a arma a faz avançar de salto. | Uma fileira de labaredas que balança e tomba para a frente. | Cajados e lanças | Cânions Vermelhos, acampamento dos veteranos |
| **Estopim** | Armadilha. Aperte duas vezes | O primeiro aperto marca um ponto; o segundo, outro. Um rastro de pólvora liga os dois, e qualquer fogo o acende de ponta a ponta. | Uma linha escura no chão que vira um risco de fogo correndo. | Bestas, arcos e punhais | Contrabandistas da Costa Cinzenta |
| **Cinza que Lembra** | Invocação. Aperte | Quem caiu queimando há pouco se levanta feito de cinza e luta por você. Bater de novo no mesmo alvo os manda todos para lá. | Montes de cinza que tomam a forma do inimigo que eram. | Cajados e grimórios | Ordem da Cinza, no Mar de Sal |
| **Marreta de Magma** | Carregado. Segure e solte | A arma esquenta enquanto você segura e pode andar. Ao bater no chão, abre uma poça de magma do tamanho do calor juntado. | A arma vai do vermelho-escuro ao branco; o chão borbulha. | Martelos e machados | Vale das Bigornas, prova de um mestre |
| **Brasas de Bolso** | Cargas guardadas. Aperte | Cada inimigo que cai queimando vira uma brasa que gira em você, até oito. Apertar lança todas, uma em cada alvo. | Brasas em volta da cintura, que pulsam quando estão cheias. | Qualquer arma | Campos de Halmere, colheita que pegou fogo |
| **Coração de Caldeira** | Aura. Ligue e desligue | Ligado, você esquenta a cada golpe e queima em volta cada vez mais. Passar do ponto estoura tudo e desliga sozinho. | Um anel que sai do âmbar e fica branco, tremendo perto do limite. | Armas de perto | Mestres de Skarn, reputação alta |
| **Fênix de Palha** | Última chance. Ligue e desligue | Com ela ligada, o golpe que derrubaria você a consome: você vira chama, atravessa a horda e volta com um terço da vida. | Um pássaro de palha acesa no ombro, que se abre em asas. | Qualquer arma | Rei da Colheita Morta, chefe mundial |
| **Chuva de Telhas** | Área escolhida. Segure e desenhe | Segure e arraste o mouse: por onde a linha passar caem telhas em brasa, na ordem em que foi desenhada. | Um risco claro no chão e pedaços de telhado caindo em fila. | Cajados e cetros | Floresta de Brumal, a vila que queimou |
| **Duas Mãos de Sol** | Combo. Aperte três vezes | Uma palma acende o alvo, a outra o joga longe, e a terceira junta as mãos: quem está aceso estoura para a frente, em leque. | Duas mãos de luz maiores que o corpo, uma de cada lado. | Manoplas, adagas e mãos livres | Oásis de Zhul, mestre dos jardins |

### Maré

| Poder | Tipo e uso | O que faz | O que se vê | Armas | Onde se acha |
| --- | --- | --- | --- | --- | --- |
| **Poço da Maré** ★ | Puxão. Aperte | A água abre um poço, arrasta a horda em espiral e estoura para cima. Cada inimigo preso deixa o estouro mais forte. | Um redemoinho deitado no chão e uma coroa de jatos no fim. | Cajados, cetros e arcos | Dama do Poço, chefe de fenda |
| **Inverno em Volta** ★ | Aura. Ligue e desligue | O frio anda com você. Quem fica perto demora a andar e vira gelo; bater em quem congelou estilhaça e fere em volta. | Um floco desenhado no chão, neve rodando e cristais que sobem. | Qualquer arma | Glaciar Mudo, a expedição congelada |
| **Onda que Volta** | Projétil que volta. Aperte | Uma onda sai, chega ao fim e volta puxando tudo para você. Se você mudar de lugar, ela volta para onde você está. | Uma crista baixa com espuma, que se vira no fim do caminho. | Cetros, lanças e escudos | Costa Cinzenta, farol abandonado |
| **Ponte de Gelo** | Terreno. Segure | O chão congela por onde você anda: você desliza e corre mais, e quem pisa escorrega para onde estava indo. | Uma trilha lisa com reflexo, que racha antes de sumir. | Qualquer arma | Fiordes de Skarn |
| **Bolha** | Prisão. Aperte | Prende um inimigo em uma bolha que flutua. Empurrada, ela rola por cima dos outros; furada, molha todos em volta. | Uma bolha com o inimigo dentro, girando de cabeça para baixo. | Cetros, grimórios e bestas | Recifes Negros |
| **Espelho d'Água** | Contra-ataque. Aperte na hora certa | Por um instante você fica imóvel e de água. O golpe que vier passa por você e sai do outro lado, contra quem está lá. | O corpo vira reflexo e ondula quando é atravessado. | Qualquer arma | Planície de Vidro, diante do próprio reflexo |
| **Âncora** | Puxão de um só. Aperte duas vezes | Lança uma âncora com corrente. O segundo aperto escolhe: puxa o alvo leve até você ou leva você até o alvo pesado. | Corrente esticada, respingos e o tranco no fim. | Armas de uma mão e manoplas | Capitã sem Maré, chefe de fenda |
| **Maré de Sangue** | Troca de vida. Segure | Gasta a sua vida em vez de Sopro para erguer água vermelha em volta, que devolve mais do que gastou se acertar muita gente. | Fios de água que sobem do chão e se fecham em espiral. | Foices, adagas e grimórios | Ilhas dos Náufragos |
| **Chuva Guardada** | Totem. Aperte | Uma nuvem pequena fica parada onde você a pôs. Quem passa embaixo sai encharcado, e qualquer raio seu cai nela e se divide. | Uma nuvem baixa com chuva fina e sombra própria. | Cajados, cetros e arcos | Selva de Umbara |
| **Cardume** | Invocação. Aperte | Peixes de água nadam no ar em fila atrás do mouse. Eles não atacam sozinhos: você os conduz por cima da horda. | Um cardume que vira junto, com rastro de gotas. | Cajados e grimórios | Porto Nacre, mercado flutuante |
| **Granizo Paciente** | Carregado parado. Fique parado | Enquanto você não anda, pedras de gelo se juntam no alto. No primeiro passo, todas caem onde está o mouse. | Pedras girando acima da cabeça, uma a mais a cada instante. | Arcos, bestas e cajados | Montes Carreg, no inverno |
| **Fundo do Mar** | Zona. Aperte | Um círculo afunda no escuro: tudo ali anda e cai devagar, flechas inimigas inclusive, menos você. | Luz azul ondulando, bolhas e bichos que passam no fundo. | Qualquer arma | Ondara Desperta, chefe mundial |

### Vendaval

| Poder | Tipo e uso | O que faz | O que se vê | Armas | Onde se acha |
| --- | --- | --- | --- | --- | --- |
| **Fio da Tormenta** ★ | Corrente. Aperte | O raio salta por até nove inimigos e deixa todos amarrados. Ferir um amarrado fere os outros. | Raios quebrados e fios finos que tremem entre os alvos. | Cajados, cetros e arcos | Borda Partida |
| **Troca de Lugar** ★ | Troca. Aperte | Você e um inimigo trocam de lugar. Onde você estava, o ar se fecha e estoura em cima dele. | Dois fios de luz que se cruzam e um vazio que encolhe. | Qualquer arma | Sussurros dos Campos de Ninguém |
| **Andarilho** | Área que anda. Aperte | Solta um tornado que anda sozinho e levanta os leves. Golpes seus o empurram, e dois tornados que se encostam viram um maior. | Um funil torto com palha, folhas e gente dentro. | Cajados, lanças e armas de duas mãos | Moinhos quebrados de Halmere |
| **Passo do Trovão** | Movimento. Aperte | Você vira raio e reaparece no mouse; o trovão chega meio segundo depois, no lugar de saída e no de chegada. | Um risco reto, silêncio, e dois clarões no chão. | Qualquer arma | Planalto das Feras, no alto da mesa de pedra |
| **Pipa** | Invocação presa. Segure | Uma pipa de papel sobe presa por uma linha. Segurando, você corre com ela; cada puxada na linha solta um raio embaixo dela. | Uma pipa com cauda de fitas e a linha até a sua mão. | Arcos, adagas e mãos livres | Uma criança de Halmere, em uma missão |
| **Lâmina do Vento** | Ataque que muda. Ligue e desligue | Ligado, seus ataques comuns também cortam ao longe, mas você recua um passo a cada um. | Meias-luas de ar que levantam poeira no caminho. | Espadas, machados e foices | Copas de Ithirel |
| **Para-raios** | Totem. Aperte | Finca uma haste. Todo dano elétrico perto dela fica guardado, e bater na haste solta tudo no alvo mais perto dela. | Uma haste torta com arcos subindo, mais brilhante quanto mais cheia. | Martelos, lanças e cajados | Vale das Bigornas |
| **Salto de Falcão** | Salto. Segure e solte | Você sobe e fica no alto, fora de alcance, escolhendo onde cair. Quanto mais longa a queda, maior a batida. | A sombra no chão mostra onde você vai cair; penas de ar na descida. | Lanças, espadas e martelos | Jardins Suspensos |
| **Corda Tensa** | Tiro entre pontos. Aperte duas vezes | Cada tiro finca uma estaca de ar. Duas estacas se ligam por uma corda que corta quem passa no meio. | Uma corda fina que vibra e brilha quando corta alguém. | Arcos e bestas | Bosque Prateado |
| **Redoma de Estática** | Defesa. Aperte | Uma redoma que os tiros atravessam devagar. Ao acabar, tudo o que ficou preso nela volta para quem atirou. | Flechas paradas no ar, tremendo, com fagulhas. | Escudos, cetros e cajados | Juiz de Cinza, chefe de fenda |
| **Pressa Emprestada** | Tempo. Aperte | Por quatro segundos você faz tudo mais rápido. Nos quatro seguintes, mais devagar. Derrubar inimigos encurta a parte lenta. | Linhas de vento em volta, e depois o ar pesado. | Qualquer arma | Vale sem Estações |
| **Assobio** | Controle. Segure | Um assobio que só quem está de costas ouve: eles se viram, largam o que estavam fazendo e andam até o som. | Ondas finas que saem do ponto escolhido, e cabeças se virando. | Qualquer arma | Batedores da Guilda dos Andarilhos |

### Raiz

| Poder | Tipo e uso | O que faz | O que se vê | Armas | Onde se acha |
| --- | --- | --- | --- | --- | --- |
| **Semente Faminta** ★ | Armadilha. Aperte | Sementes que brotam em espinhos quando alguém pisa e prendem quem está perto. Uma que brota acorda as vizinhas. | Bocas de casca no chão e garras verdes que rasgam a terra. | Arcos, bestas e cajados | Floresta de Brumal |
| **Pele de Lobo** ★ | Transformação. Aperte | Você vira um lobo de Sopro: corre mais e ataca com botes. Cada queda estica o tempo; voltar solta um uivo que empurra. | Um lobo de luz com rastro e uma mordida que se fecha. | Qualquer arma; some enquanto dura | Bosque dos lobos, depois do líder |
| **Bosque Andante** | Invocação. Aperte | Três árvores novas andam devagar com você e recebem golpes no seu lugar. Paradas, criam raiz e curam. | Arvorezinhas de pernas tortas que balançam ao andar. | Cajados, cetros e escudos | Bosque Prateado |
| **Cipó** | Puxão para você. Segure | Prende até quatro inimigos por cipós. Andar arrasta todos com você, e bater um no outro fere os dois. | Cipós esticados que saem da sua mão, com folhas. | Armas de uma mão e manoplas | Selva de Umbara |
| **Casca** | Defesa. Aperte | Uma casca cobre você e guarda o dano que levou. Ao quebrar, devolve em farpas para todo lado. | Placas de madeira que racham mais a cada golpe. | Escudos, martelos e machados | Carvalhos velhos de Brumal |
| **Jardim Doente** | Zona que cresce. Aperte | Cogumelos brotam onde um inimigo cai, e cada um solta esporos. Quem cai nos esporos vira outro cogumelo. | Um tapete de cogumelos que se espalha com a luta. | Grimórios, cajados e foices | Minas da Raiz do Mundo |
| **Terremoto em Três** | Combo no chão. Aperte três vezes | Três batidas: a primeira abre uma fenda, a segunda levanta pedras, a terceira atira todas as pedras levantadas. | Rachaduras, blocos flutuando e o chão que afunda. | Martelos, machados e manoplas | Hroda, chefe mundial |
| **Abelheira** | Ente que muda de dono. Aperte | Joga uma colmeia. As abelhas ferem o alvo mais perto e, quando ele cai, passam para o próximo, em maior número. | Um enxame que engrossa e muda de forma. | Bestas, arcos e cetros | Trigais, no apiário perdido |
| **Raízes Fundas** | Plantar-se. Ligue e desligue | Ligado, você não sai do lugar, mas seus golpes saem também de raízes espalhadas em volta. | Você enraizado e brotos que copiam o movimento. | Cajados, arcos e armas de duas mãos | Três Rios, rito dos Kharu |
| **Cavalo de Barro** | Montaria de luta. Segure | Ergue um cavalo de barro que corre em linha reta, com você em cima. Soltar faz você pular, e ele segue e se parte. | Um cavalo que se forma do chão e esfarela na parede. | Lanças, espadas e machados | Planalto das Feras |
| **Colheita** | Golpe que gasta. Aperte | Um corte largo que só fere muito quem já está preso, marcado ou congelado, e devolve Sopro por cada um deles. | Uma foice de luz verde rente ao chão, e espigas caindo. | Foices, espadas e machados | Campos de Halmere, fim do Ato 1 |
| **Ninho** | Aposta. Aperte | Um ovo no chão. Proteja-o por dez segundos e nasce uma fera ao seu lado até a próxima cidade. Se quebrarem, ela nasce brava. | Um ovo que balança e racha aos poucos. | Qualquer arma | Avó Presa-Longa, chefe mundial, se for acalmada |

### Véu

| Poder | Tipo e uso | O que faz | O que se vê | Armas | Onde se acha |
| --- | --- | --- | --- | --- | --- |
| **Bando de Corvos** ★ | Invocação. Aperte | Seis corvos voam em volta de você. Cada um escolhe um alvo, mergulha, bica e volta. | Corvos roxos com rastro na descida e penas no fim. | Qualquer arma | Campos de Ninguém |
| **Lua Errante** ★ | Ricochete. Aperte | Uma lua crescente pula de inimigo em inimigo e nas paredes, cada vez mais rápida, e volta para você. | Uma lâmina roxa girando, com rastro curvo. | Qualquer arma | Colecionador de Rostos, chefe de fenda |
| **Sombra Atrasada** ★ | Eco. Aperte | Sua sombra anda um segundo atrás e repete cada golpe e cada poder, do lugar onde você estava. | Um vulto escuro de borda clara, com fumaça roxa. | Qualquer arma | Azhar, o Reflexo, chefe mundial |
| **Nome Riscado** | Marca. Aperte | Risca o nome de um inimigo: os outros deixam de conhecê-lo e o atacam. Se ele cair assim, o risco passa para quem o derrubou. | Um nome escrito no ar sobre ele, com um traço por cima. | Grimórios, adagas e cetros | Biblioteca da Cidade Invertida |
| **Porta Trancada** | Portais. Aperte duas vezes | Põe duas portas. Tudo atravessa: você, suas flechas e os inimigos, que saem tontos. | Duas portas velhas em pé, com a mesma luz por dentro. | Qualquer arma | Visitas, na Floresta de Brumal |
| **Teatro de Fios** | Marionete. Segure | Você controla um inimigo por alguns segundos: o mouse o move, e o clique usa o ataque dele. Seu corpo fica parado. | Fios que descem do alto e mãos grandes de sombra. | Grimórios, cetros e cajados | Ator sem rosto, em Porto Nacre |
| **Passo Vazio** | Esquiva que guarda. Aperte | Você some por um instante. Todo golpe que passaria por você vira um punhal parado no ar, e reaparecer lança todos. | Um recorte vazio no seu formato e punhais em volta. | Adagas, espadas e arcos | Sussurros de uma fenda profunda |
| **Cemitério Portátil** | Zona. Aperte | Um pedaço de chão frio. Quem cai dentro dele deixa uma mão que segura o próximo que passar. | Lápides baixas, névoa e mãos que saem do chão. | Grimórios, foices e cajados | Mãe do Vazio |
| **Máscaras** | Postura. Aperte para trocar | Três máscaras, uma de cada vez: a que ri deixa você rápido, a que chora cura a cada golpe, a que grita empurra. Trocar solta o efeito da que saiu. | Uma máscara grande que gira atrás da cabeça. | Qualquer arma | Colecionador de Rostos, sem levar dano dele |
| **Poço de Vozes** | Silêncio. Aperte | Um círculo sem som: ninguém chama reforço, canta ou grita ali. As vozes presas se juntam e saem num grito só. | O chão fica cinza, e bocas brancas se abrem no ar. | Cetros, grimórios e cajados | Glaciar Mudo |
| **Dívida** | Dano adiado. Ligue e desligue | Por cinco segundos nada fere você. Depois a conta chega, menos o que você derrubou no caminho. | Moedas escuras que se empilham ao seu lado e caem. | Qualquer arma | Consórcio das Marés, contrato assinado |
| **Costura** | Ligação de dois. Aperte duas vezes | Costura dois inimigos: um leva o que o outro leva, e eles não conseguem se afastar. Costurar um inimigo ao chão também vale. | Um ponto de linha grossa entre os dois, que repuxa. | Adagas, bestas e grimórios | Pipa, a costureira de Halmere |

### Alvor

| Poder | Tipo e uso | O que faz | O que se vê | Armas | Onde se acha |
| --- | --- | --- | --- | --- | --- |
| **Sino de Vigília** ★ | Totem. Aperte | Um sino sobe da terra e toca sozinho: empurra, deixa tonto e cura. Bater nele o faz tocar na hora. | Um sino dourado entre pilares e anéis de som no chão. | Qualquer arma | Sineiro Afogado, chefe de fenda |
| **Lança da Aurora** ★ | Carregado. Segure e solte | Junte luz e solte uma lança que atravessa a horda. Cheia, rasga o chão, e o rasgo estoura depois. | Luz que corre para a mão, um feixe branco e colunas no rasgo. | Arcos, lanças e cajados | Farol de Halmere, no fim do Ato 1 |
| **Espadas de Vigia** | Órbita. Aperte | Cinco espadas de luz giram em você e aparam golpes. Cada golpe aparado manda uma delas em quem bateu. | Espadas de pé em roda, que se viram antes de sair. | Espadas, escudos e cetros | Cavaleiros do Farol |
| **Balança** | Equilíbrio. Aperte | Todos na área ficam com a mesma parte de vida, tirando dos mais inteiros. Você conta como um deles. | Dois pratos de luz que sobem e descem até parar. | Cetros, grimórios e martelos | Juiz de Cinza, chefe de fenda |
| **Prisma** | Divisor. Aperte | Finca um cristal. Qualquer tiro ou feixe seu que passa por ele sai dividido em três, com as cores de outras correntes. | Um cristal girando e fachos coloridos no chão. | Arcos, bestas e cajados | Planície de Vidro |
| **Vela para os Mortos** | Conta regressiva. Aperte | Acende uma vela. Enquanto ela queima, quem você derruba vira uma chama na fila. Ao apagar, todas as chamas sobem e caem na horda. | Uma vela alta, a cera descendo e uma procissão de chamas. | Cetros, cajados e foices | Irmã Odália |
| **Escada** | Terreno. Segure | Degraus de luz se formam sob seus pés e levam você por cima da horda. Cada degrau cai em cima de quem está embaixo. | Degraus brancos que acendem ao pisar e despencam. | Qualquer arma | Copas de Ithirel |
| **Juramento de Dois** | Aliado. Aperte | Liga você a um aliado, ou ao seu invocado mais forte. Ficar perto cura os dois, e um escudo cobre quem estiver pior. | Uma fita dourada entre os dois, mais grossa quando estão perto. | Cetros, escudos e lanças | Lia Moreno, em uma missão |
| **Meio-Dia** | Hora do mundo. Aperte | Por alguns segundos é meio-dia: as sombras somem, os escondidos aparecem e todos os seus golpes acertam crítico pelas costas. | A luz da cena muda e as sombras encolhem até os pés. | Qualquer arma | Vale sem Estações |
| **Mão do Antigo** | Golpe do alto. Segure e solte | Uma mão enorme acompanha o mouse. Soltar faz a mão bater; arrastar antes de soltar varre a horda para o lado. | Uma mão de luz com anéis antigos e a marca da palma no chão. | Manoplas, cetros e cajados | O Antigo, conversa do Ato 2 |
| **Coro** | Canalizado que soma. Segure no ritmo | Cada toque no ritmo soma uma voz. Com quatro vozes, o canto vira uma parede de luz que anda com você. | Figuras claras aparecem atrás de você, uma por voz. | Cetros, sinos e grimórios | Capela de Halmere |
| **Segundo Sopro** | Volta no tempo. Aperte | Você volta para onde estava há quatro segundos, com a vida que tinha. O que você deixou no caminho estoura de trás para a frente. | Vultos seus andando ao contrário até o ponto de volta. | Qualquer arma | O Primeiro Retornado, chefe mundial |
