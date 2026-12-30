# Segundo Sopro: GDD

30 de dez. de 2026 · @Charles

## Resumo

Segundo Sopro é um MMO RPG de ação isekai que roda direto no navegador, em HD-2D e com câmera de cima. Você morre na Terra e acorda em Orvalen, no corpo adulto de alguém que já tinha nome, família e inimigos.

O jogador enfrenta hordas, encontra relíquias quebradas e depende de artesãos para restaurá-las. Quanto mais longe das cidades, melhor o saque e maior a chance de perder o que está vestindo.

Os detalhes ficam nas outras abas: Mundo, Itens e economia, Bestiário, NPCs e missões e Produção.

### Pilares

- **Você é o que veste.** Arma, elmo, peito e botas definem todas as habilidades. Trocar de equipamento é trocar de estilo.
- **Caçador e artesão precisam um do outro.** O monstro dropa a relíquia, e só outro jogador a transforma em item usável.
- **O risco é escolhido.** Quatro níveis de zona deixam claro, antes de entrar, o que se pode perder.
- **Um mundo sério que lembra.** Povos, facções e pessoas reagem ao dono anterior do seu corpo e ao que você faz com ele.
- **Do link ao combate, sem instalar.** Tudo no jogo respeita o limite do navegador: carga rápida, sprites leves, hordas previsíveis.

### Decisões que orientam o projeto

| Tema | Decisão |
| --- | --- |
| Plataforma | Navegador no computador, com teclado e mouse |
| Tecnologia | Three.js e TypeScript no cliente, servidor em Node.js com Colyseus |
| Mundo | Regiões fixas conectadas, mais fendas geradas proceduralmente |
| Progressão | Sem classe e sem nível de personagem: Maestria por tipo de equipamento |
| Combate | Hordas frenéticas, com mira no mouse e esquiva |
| PvP | Zonas de risco, do totalmente seguro ao saque total |
| Itens | Relíquias de monstros restauradas por artesãos |
| Visual | Pixel art HD-2D: sprites 2D em cenários 3D com luz dinâmica |
| Tom | Sério, com guerra, perda e escolhas sem resposta certa |
| Equipe | Uma pessoa, com apoio de IA |
| Monetização | A decidir; a economia já nasce sem venda de poder |

Os nomes do jogo, do mundo e dos povos são originais e provisórios.

## Loop de jogo

O jogo gira em torno de um ciclo: caçar relíquias, restaurá-las com um artesão, usá-las em lugares perigosos e perder parte delas no caminho.

*Diagram: A perda de um jogador vira trabalho para outro (Loop principal · 6 etapas e a entrada dos coletores)*

Coletar e plantar · Minério, madeira, couro, ervas · e a colheita da Clareira\
1\. Caçar · Hordas, fendas e chefes · dropam relíquias quebradas\
2\. Restaurar · O artesão junta a relíquia · e materiais do mesmo Grau\
3\. Equipar · O item define as habilidades · e o uso aumenta a Maestria\
4\. Arriscar · Zonas mais altas têm saque · melhor e PvP mais duro\
5\. Perder e gastar · Desgaste, quebra e saque · tiram itens de circulação\
6\. Repor · O mercado pede itens novos · e a caçada volta a valer

A restauração, em destaque, é o ponto em que caçador, coletor e artesão se encontram. Sem ela, o saque não vira poder.

### O que o jogador faz em cada sessão

| Tempo | Atividade | Sensação ao sair |
| --- | --- | --- |
| 5 minutos | Colher a Clareira, vender no mercado, limpar um acampamento | “Já adiantei alguma coisa” |
| 30 minutos | Uma ou duas fendas e a restauração de uma relíquia | “Meu equipamento melhorou” |
| 2 horas | Expedição à Terra sem Lei ou ao Ermo com amigos | “Voltamos com o saque, por pouco” |
| Uma semana | Maré de Fendas, chefe mundial, capítulo de história | “O mundo mudou com o que fizemos” |

## Reencarnação, morte e risco

Morrer nunca apaga o personagem, mas sempre custa algo: durabilidade, carga, equipamento ou memória. Os nativos de Orvalen morrem de verdade, e essa diferença move a política e o ressentimento do mundo.

Quem renasceu é chamado de **Retornado**. Ao cair, sua alma volta ao último Farol visitado, uma torre mantida pela Igreja do Farol.

### Memórias da Terra

Cada personagem guarda sete memórias da vida anterior. Toda morte fora do Refúgio deixa uma delas nublada. Com três nubladas, a Bênção funciona pela metade até o personagem descansar em um Farol ou na própria casa.

As memórias também contam história: recuperar uma delas mostra um trecho curto de quem você foi na Terra.

### Zonas de risco

| Zona | PvP | O que se perde ao morrer | Grau dos recursos |
| --- | --- | --- | --- |
| Refúgio | Desligado | 10% da durabilidade | I e II |
| Fronteira | Só contra quem também se declarou hostil | 10% da durabilidade e 25% dos materiais carregados | III |
| Terra sem Lei | Livre, com perda de reputação para o agressor | Todos os materiais e uma peça equipada ao acaso | IV e V |
| Ermo | Livre, sem punição | Tudo o que está na bolsa e no corpo | V e VI |

- **Aviso antes de entrar.** O portal mostra a zona, quantos ataques houve na última hora e o valor aproximado do que você carrega.
- **Perda que alimenta a economia.** No Ermo, cada peça derrubada tem 30% de chance de quebrar e virar material. O resto fica com quem venceu.
- **Proteção de novato.** Nas primeiras 10 horas, o personagem não perde equipamento, mesmo na Terra sem Lei. O Ermo fica fechado nesse período.

## Combate e hordas

O combate é de ação: o jogador se move com WASD, mira com o mouse e usa sete botões, todos definidos pelo que está vestindo. A graça está em juntar muitos inimigos, combinar estados e sair vivo.

### De onde vem cada habilidade

| Tecla | Vem de | Função |
| --- | --- | --- |
| Botão esquerdo | Arma | Ataque básico, sem custo |
| Botão direito | Arma | Habilidade principal, escolhida entre três |
| Q | Arma | Habilidade suprema da família da arma |
| E | Peito | Defesa, cura ou explosão ao redor |
| R | Elmo | Controle, marca ou recuperação |
| Espaço | Botas | Esquiva, salto ou investida |
| F | Consumível | Poção, comida ou pergaminho |

A tecla Ctrl fica fora dos atalhos padrão, porque Ctrl+W fecha a aba do navegador no meio da luta.

### Sopro e correntes

Toda habilidade gasta Sopro, a energia vital de Orvalen. Existem seis correntes, e cada uma deixa um estado no inimigo. Combinar estados é o que derruba hordas inteiras.

| Corrente | Estado | Combinação forte |
| --- | --- | --- |
| Brasa | Queimando: dano contínuo | Com Vendaval, o fogo salta para inimigos próximos |
| Maré | Encharcado: move-se mais devagar | Com Vendaval, a descarga atinge todos os encharcados |
| Vendaval | Abalado: recebe mais empurrão | Com Raiz, quem bate em parede fica atordoado |
| Raiz | Preso: não sai do lugar | Com Brasa, os presos explodem em área |
| Véu | Marcado: causa menos dano | Com Alvor, a marca estoura e cura o grupo |
| Alvor | Exposto: recebe mais crítico | Com Maré, congela por um instante |

### Hordas que cabem no navegador

O tamanho da horda depende de quantos jogadores dividem a mesma tela. As metas abaixo precisam ser provadas no primeiro protótipo.

| Lugar | Jogadores por instância | Inimigos ativos por instância | Sensação |
| --- | --- | --- | --- |
| Cidade | Até 100 | Nenhum | Encontro e comércio |
| Região aberta | Até 40 | Até 200, espalhados | Caça e encontros de risco |
| Fenda | 1 a 4 | Até 150, juntos | Horda frenética |
| Chefe mundial | Até 30 | Um chefe e até 40 lacaios | Batalha coletiva |

- **Inimigos de enxame são simples de propósito.** Seguem um mapa de direções comum ao grupo, em vez de cada um calcular o próprio caminho.
- **O servidor decide dano, morte e saque.** O cliente só antecipa o movimento do próprio jogador e a animação do golpe.
- **Habilidades têm limite de alvos.** Isso evita que 40 jogadores em área derrubem o desempenho e o equilíbrio do PvP.

### Maestria

Não há nível de personagem. Usar uma família de equipamento aumenta a Maestria dela, de 1 a 100, e libera habilidades alternativas e graus maiores. Começar uma arma nova não apaga o progresso das outras.

## Raças, Origens e Bênçãos

O personagem nasce de três escolhas: a raça do corpo, a vida que o antigo dono levava e o dom que a alma trouxe. Nenhuma delas aumenta dano, então ninguém fica preso a uma escolha “certa”.

### Raças jogáveis

| Raça | Aparência | Diferencial leve | Como o mundo a trata |
| --- | --- | --- | --- |
| Humanos | Variados, sem traço único | +5% de ganho de Maestria | Maioria em Valdória, vistos como colonizadores no sul |
| Aelim, os elfos | Altos, pele com veios claros, vida longa | +5% de regeneração de Sopro | Respeitados e distantes; lembram de guerras que outros só leram |
| Dorrak, os anões | Baixos, largos, cabelo trançado com metal | Equipamento desgasta 10% mais devagar | Donos das melhores forjas, desconfiam de quem não paga dívida |
| Kharu, os ferais | Orelhas, cauda e pelagem de fera | +5% de velocidade fora de combate | Clãs orgulhosos, alvo de tráfico na fronteira |
| Nahari, os de chifre | Chifres, olhos sem branco, pele em tons de cinza | Efeitos negativos duram 5% menos | Culpados pela guerra que quebrou o mundo; barrados em algumas cidades |
| Thalim, o povo do mar | Guelras, pele lisa, marcas que brilham | +10% de carga e de pesca | Mercadores e navegadores, neutros por interesse |

A regra de equilíbrio é simples: bônus de raça que age em combate nunca passa de 5%. Mudanças maiores, como um despertar racial, ficam para depois do lançamento.

### Origens: quem era o dono do corpo

A Origem define a cidade inicial, um item de lembrança, quem reconhece você na rua e uma linha de missões própria.

| Origem | Quem reconhece você | Conflito que volta |
| --- | --- | --- |
| Desertor da Coroa | Soldados do antigo batalhão | Você é condenado por uma fuga que não cometeu |
| Herdeiro endividado | Uma família que quer você de volta | A dívida passou para o corpo |
| Noviço do Farol | Os sacerdotes que fizeram o ritual | O corpo foi oferecido por vontade própria ou não? |
| Caçador de aldeia | Uma filha adulta, que enterrou o pai | Ela quer saber se resta algo dele |
| Ladrão procurado | O antigo parceiro de crime | Metade do roubo sumiu, e só o morto sabia onde está |
| Refugiado da guerra | Sobreviventes da mesma caravana | Alguém entre eles entregou a caravana ao inimigo |

### Bênçãos

Ao nascer, o jogador vê três Bênçãos sorteadas entre as doze e escolhe uma. Dá para trocá-la uma vez por temporada, em uma missão no Farol, o que evita recriar o personagem várias vezes em busca da melhor.

| Bênção | Efeito | Serve a quem |
| --- | --- | --- |
| Olho do Avaliador | Mostra o valor máximo possível de cada atributo de uma relíquia | Comerciante |
| Mão Quente | 3% de chance de não gastar o material raro ao criar | Artesão |
| Contrato Justo | Taxa de mercado 1 ponto percentual menor | Comerciante |
| Semente Antiga | 5% de chance de colher uma variedade mutante | Fazendeiro |
| Memória do Mapa | Mostra recursos vistos nos últimos 10 minutos | Coletor |
| Sangue de Andarilho | Montarias carregam 10% mais | Transportador |
| Língua das Feras | Animais só atacam se provocados; domar é 10% mais fácil | Domador |
| Voz de Comando | Pets executam ordens com 15% menos recarga | Domador |
| Faro de Fenda | Revela os modificadores da fenda antes de entrar | Explorador |
| Passo sem Eco | Inimigos percebem você a uma distância 15% menor | Explorador |
| Fome do Abismo | Matar um inimigo de elite dá 5% de velocidade por 10 segundos | Caçador |
| Segundo Fôlego | Sobrevive com 1 de vida a um golpe fatal, a cada 10 minutos; não vale no PvP | Caçador |

## Fendas, criaturas e casa

Esses três sistemas dão ao jogador algo para fazer em qualquer humor: lutar, cuidar ou construir. Todos alimentam a mesma economia.

### Fendas

Fendas são masmorras geradas a cada entrada, para 1 a 4 jogadores, com partidas de 10 a 15 minutos. Salas feitas à mão são sorteadas e ligadas por regras, então o resultado varia sem parecer aleatório.

| Tipo | O que acontece | Recompensa principal |
| --- | --- | --- |
| Fenda de Caça | Ondas de inimigos até o chefe | Relíquias e Selos de Fenda |
| Fenda de Cofre | Armadilhas, chaves e tempo contado | Prata, receitas e mapas |
| Fenda de Eco | Você revive a memória de alguém que morreu ali | História, Memórias da Terra e relíquias únicas |
| Fenda Partilhada | Dois grupos entram, só um sai com o Núcleo | Núcleo de chefe |

- **Níveis.** Vencer uma fenda dá um Selo que abre a próxima, mais difícil. O jogo começa com 10 níveis e cresce por temporada.
- **Modificadores.** Cada fenda acima do nível 3 recebe de um a três, como “inimigos explodem ao morrer” ou “a luz some fora do grupo”.
- **Maré de Fendas.** Uma vez por semana, uma região inteira se abre. Se os jogadores não fecharem fendas suficientes, a Corrupção dela sobe.

### Montarias e pets

Criaturas são domadas no mundo, criadas em casa e vendidas no mercado. Montarias levam você e a carga; pets ajudam em uma função só.

| Criatura | Onde se encontra | Tipo | Ponto forte |
| --- | --- | --- | --- |
| Cervo de Halmere | Valdória | Montaria | Equilibrada, a primeira do jogo |
| Boi-de-pedra | Ysgran | Montaria | Maior carga, muito lenta |
| Lagarto do sal | Nahar | Montaria | Corre sem gastar fôlego em deserto |
| Pantera Kharu | Kharuma | Montaria | A mais rápida, carga mínima |
| Arraia de maré | Ilhas Thalim | Montaria | Atravessa água rasa |
| Mariposa lunar | Aelindra | Montaria | Plana sobre penhascos curtos |
| Raposa de brasa | Valdória | Pet | Recolhe prata e materiais do chão |
| Coruja de cobre | Ysgran | Pet | Avisa quando há jogador hostil por perto |
| Tatu couraçado | Kharuma | Pet | Absorve um golpe a cada 60 segundos |
| Lontra coletora | Ilhas Thalim | Pet | Aumenta em 5% a pesca e a coleta |

Cada criatura tem três estágios de crescimento e uma característica herdada dos pais. Se a montaria cai em zona de risco, ela fica ferida; só no Ermo pode morrer.

### Casa e fazenda

Cada personagem pode comprar uma Clareira, um terreno próprio e instanciado, ligado a uma cidade. Ela produz enquanto o jogador está fora, com limite diário para não virar obrigação.

- **Plantar.** Ervas para poções e alimento para comidas e animais. O clima do continente favorece culturas diferentes.
- **Criar.** Currais para montarias e pets, com cruzamento e venda.
- **Produzir.** Oficinas próprias, mais lentas que as da cidade e sem taxa.
- **Descansar.** Dormir em casa limpa as Memórias nubladas e dá um bônus leve de descanso.
- **Decorar.** Móveis feitos por artesãos, troféus de chefes e visitas de amigos.

## Riscos e decisões em aberto

O maior risco é o tamanho: um MMO completo é trabalho demais para uma pessoa. Por isso o projeto começa com uma região e só cresce quando o ciclo principal divertir.

| Risco | Resposta |
| --- | --- |
| Escopo grande demais | Fases com teste de saída; continentes viram expansões |
| Hordas travarem o navegador ou o servidor | Provar 150 inimigos na fase 1, antes de qualquer arte final |
| Arte de equipamento multiplicar o trabalho | Sprites gerados por script a partir de modelos 3D simples |
| Mundo vazio com poucos jogadores | Juntar instâncias, manter fendas jogáveis sozinho e abrir poucas regiões |
| Novato perder tudo e desistir | Proteção nas primeiras 10 horas e aviso claro nos portais |
| Trapaça e duplicação de itens | Servidor decide tudo; um único serviço cria e move itens |
| História parecida demais com obras conhecidas | Nomes, povos e regras próprios; pesquisar o registro do nome antes de divulgar |

### Monetização

A escolha pode esperar a fase 6, desde que três regras valham desde o início:

- Nada pago aumenta dano, defesa, atributos ou chance de saque.
- Aparência fica separada do equipamento, para poder ser vendida sem mexer na economia.
- Nenhuma caixa paga com conteúdo sorteado. O ECA Digital, em vigor desde março de 2026, [proíbe caixas de recompensa em jogos eletrônicos](https://www12.senado.leg.br/noticias/materias/2026/03/17/eca-digital-para-protecao-on-line-de-criancas-e-adolescentes-entra-em-vigor). Consulte um advogado antes de vender qualquer item.

### Decisões que faltam

- [ ] Nome definitivo do jogo e do mundo
- [ ] Celular: nunca, depois do lançamento ou só para mercado e casa
- [ ] Guildas: só social no início ou já com disputa de território
- [ ] Classificação indicativa pretendida, que define até onde a história vai
- [ ] Orçamento mensal para servidores e ferramentas de IA
- [ ] Idiomas do lançamento

# Mundo de Orvalen

Orvalen tem seis continentes em volta de um centro destruído, o Ermo. Quem transporta mercadoria escolhe entre dar a volta e atravessar o lugar mais perigoso do mundo.

*Diagram: O caminho mais curto entre continentes passa pelo Ermo (Mapa esquemático de Orvalen · 6 continentes e o Ermo)*

Valdória · Capital: Halmere · Humanos · início do jogo\
Ysgran · Capital: Forja Funda · Dorrak · gelo e forjas\
Aelindra · Capital: Ithirel · Aelim · floresta suspensa\
Ermo · Antiga capital dos povos · Saque total · Graus V e VI\
Nahar · Capital: Zhul · Nahari · deserto de vidro\
Kharuma · Capital: Três Rios · Kharu · savana e selva\
Ilhas Thalim · Capital: Porto Nacre · Thalim · mar e comércio\
rota sob bloqueio\
volta pela borda: longa e mais segura · atalho pelo Ermo: curto, com saque total

Essa geografia cria comércio e PvP sem precisar de missões: o mesmo carregamento vale mais para quem aceita o atalho.

## História

Orvalen está ficando sem almas. Há quatro séculos nascem cada vez mais crianças sem Sopro, e o mundo passou a buscar vidas em outro lugar: na Terra.

| Era | O que aconteceu | O que restou |
| --- | --- | --- |
| Primeiro Sopro | Os Primevos deram fôlego aos seis povos e se calaram | Torres antigas, hoje usadas como Faróis |
| Seis Coroas | Cada povo ergueu um reino; todos dividiam uma capital no centro do mundo | Estradas, uma língua comum e relíquias |
| Guerra da Cinza, há 400 anos | Sete magos tentaram tomar a fonte do Sopro e partiram o centro do mundo | O Ermo, e a culpa jogada sobre os Nahari |
| O Silêncio | Crianças começaram a nascer sem Sopro | Vilas vazias, tronos sem herdeiro |
| Guerra do Bloqueio, há 20 anos | Valdória invadiu Nahar em busca de culpados e cercou o que não conseguiu tomar | Refugiados, desertores e uma cidade sitiada |
| Era dos Retornados, há 12 anos | A Igreja do Farol trouxe a primeira alma da Terra | Os jogadores, e a pergunta sobre os corpos |

### O segredo, em quatro camadas

A verdade aparece aos poucos ao longo da campanha. Cada camada muda o sentido do que o jogador já vinha fazendo.

1. **O que dizem a você.** Os Faróis salvam almas perdidas da Terra e lhes dão corpos que já estavam vazios.
2. **O que você descobre.** Muitos corpos não estavam vazios. Quando uma alma entra, outra é empurrada para fora.
3. **O que ninguém quer ouvir.** As almas expulsas vão para o Ermo, enlouquecem e tentam voltar pelas fendas. Parte das hordas que você caça é feita delas.
4. **O que sobra decidir.** As relíquias guardam atributos porque são lembranças presas em objetos. Restaurar uma delas é dar poder a alguém e apagar outro.

Esse segredo explica as próprias regras do jogo: por que monstros dropam relíquias, por que você sempre volta da morte e por que os nativos têm motivo para odiar você.

## Continentes e regiões

A visão completa tem 28 regiões: quatro em cada um dos seis continentes e quatro no Ermo. Com cerca de oito mapas por região, são perto de 224 mapas conectados, lançados um continente por vez.

Todo continente tem uma cidade segura, uma área intermediária e áreas de alto risco. Assim, ninguém precisa abandonar a própria terra para evoluir.

### Valdória, os reinos humanos

Campos, florestas e castelos que já foram ricos. É o continente inicial e o centro do poder da Igreja do Farol.

| Região | Paisagem | Conflito | Zona |
| --- | --- | --- | --- |
| Campos de Halmere | Trigo, moinhos e a capital Halmere | As colheitas falham, e a Coroa culpa os Retornados | Refúgio |
| Floresta de Brumal | Mata fechada com névoa constante | Vilas inteiras somem, e as portas ficam trancadas por dentro | Fronteira |
| Costa Cinzenta | Penhascos, portos pesqueiros e naufrágios | Contrabandistas vendem Retornados recém-chegados | Fronteira |
| Montes Carreg | Minas velhas e fortes abandonados | Desertores controlam as passagens e cobram em sangue | Terra sem Lei |

### Ysgran, o norte gelado

Montanhas ocas, forjas acesas há mil anos e clãs Dorrak presos a dívidas que atravessam gerações.

| Região | Paisagem | Conflito | Zona |
| --- | --- | --- | --- |
| Vale das Bigornas | Fontes quentes e a cidade de Forja Funda | Aprendizes param de nascer, e os segredos do ofício morrem com os mestres | Refúgio |
| Fiordes de Skarn | Mar escuro entre paredes de gelo | Dois clãs disputam o pedágio da única rota | Fronteira |
| Glaciar Mudo | Gelo onde nenhum som se propaga | Uma expedição inteira ainda caminha, congelada | Terra sem Lei |
| Raiz do Mundo | Minas mais fundas que o mar | Mineiros ouvem lá embaixo a voz de parentes mortos | Terra sem Lei |

### Nahar, a terra da cinza

Deserto de sal e vidro, lar dos Nahari. Vive sob bloqueio há 20 anos, punido por uma guerra antiga que dizem ter sido culpa deles.

| Região | Paisagem | Conflito | Zona |
| --- | --- | --- | --- |
| Oásis de Zhul | Jardins cobertos e a cidade de Zhul | Falta água, e aceitar ajuda da Igreja tem preço | Refúgio |
| Mar de Sal | Planície branca cruzada por caravanas | Mercadores e saqueadores usam a mesma bandeira | Fronteira |
| Cânions Vermelhos | Campos de batalha com armas ainda cravadas | Veteranos dos dois lados guardam provas do que houve | Terra sem Lei |
| Planície de Vidro | Areia derretida pelo ritual dos sete magos | O reflexo no chão mostra quem morava no seu corpo | Terra sem Lei |

### Kharuma, as terras vivas

Savana, selva e rios enormes, divididos entre sete clãs Kharu que decidem tudo em assembleia.

| Região | Paisagem | Conflito | Zona |
| --- | --- | --- | --- |
| Três Rios | Savana alagada e a cidade de palafitas | Um clã quer expulsar todos os Retornados; outro quer adotá-los | Refúgio |
| Selva de Umbara | Árvores que tapam o céu | Traficantes capturam Kharu para as minas do norte | Fronteira |
| Pântano dos Sinos | Templos afundados com sinos que tocam sozinhos | Cada badalada anuncia uma morte na vila mais próxima | Terra sem Lei |
| Planalto das Feras | Mesas de pedra com animais gigantes | Caçadores de montaria estão acabando com as manadas | Terra sem Lei |

### Ilhas Thalim, o mar aberto

Centenas de ilhas, um banco em cada porto e um povo que lucra com todos os lados da guerra.

| Região | Paisagem | Conflito | Zona |
| --- | --- | --- | --- |
| Porto Nacre | Mercado flutuante, o maior do mundo | O Consórcio controla o preço da comida de três continentes | Refúgio |
| Recifes Negros | Coral escuro e água rasa | O coral cresce sobre cascos, e sobre gente | Fronteira |
| Ilhas dos Náufragos | Navios encalhados que viraram cidade | Piratas Retornados fundaram uma república | Terra sem Lei |
| Fossa de Ondara | Cidade submersa com bolsões de ar | Os antigos moradores pedem para não serem acordados | Terra sem Lei |

### Aelindra, a floresta suspensa

Pontes, copas e rochas que flutuam. Os Aelim vivem séculos e lembram do que os outros povos preferem esquecer.

| Região | Paisagem | Conflito | Zona |
| --- | --- | --- | --- |
| Copas de Ithirel | Cidade nas árvores mais altas | O conselho sabe a verdade sobre os corpos e votou pelo silêncio | Refúgio |
| Bosque Prateado | Árvores que guardam a memória dos mortos | Alguém está queimando as árvores certas | Fronteira |
| Jardins Suspensos | Ilhas de rocha ligadas por raízes | As ilhas estão caindo, uma por estação | Terra sem Lei |
| Vale sem Estações | O tempo parou em um dia de outono | Quem mora ali não sabe que a guerra acabou | Terra sem Lei |

### Ermo, o centro partido

O buraco deixado pela Guerra da Cinza. O saque é total, os recursos são os melhores do jogo e ninguém governa o lugar.

| Região | Paisagem | Conflito | Zona |
| --- | --- | --- | --- |
| Borda Partida | Pedaços dos seis continentes, soltos no ar | Expedições rivais disputam os poucos pontos de entrada | Ermo |
| Cidade Invertida | A antiga capital dos seis povos, de cabeça para baixo | Os arquivos provam quem causou a guerra | Ermo |
| Campos de Ninguém | Planície cinza cheia de vultos parados | As almas expulsas reconhecem quem usa seus corpos | Ermo |
| Vazio Central | Luz sem origem e silêncio | É daqui que os Faróis tiram a força que revive você | Ermo |

## Facções

Sete facções disputam o que fazer com os Retornados. O jogador ganha ou perde reputação com cada uma, e subir com uma costuma custar pontos com outra.

| Facção | O que quer | O que oferece | O que esconde |
| --- | --- | --- | --- |
| Igreja do Farol | Encher o mundo de almas de novo | Cura, retorno mais barato, perdão | Sabe que os corpos tinham dono |
| Coroa de Valdória | Usar Retornados como soldados que não morrem | Terras, títulos, contratos de guerra | Planeja invadir Nahar de novo |
| Guilda dos Andarilhos | Manter as fendas sob controle | Contratos, mapas, treino | Cada vez mais fendas abrem onde ela tem sede |
| Consórcio das Marés | Lucro, com qualquer bandeira | Crédito, transporte, leilões | Financia os dois lados do bloqueio a Nahar |
| Mestres de Skarn | Salvar o ofício Dorrak da extinção | Receitas raras, reparo barato | Forjam com almas presas no metal |
| Ordem da Cinza | Provar a inocência dos Nahari | Técnicas de Véu, passagem pelo deserto | Um dos sete magos era um deles |
| Os Devolvidos | Tirar as almas da Terra dos corpos roubados | A verdade, armas contra Retornados | Foram fundados por um Retornado |

## Como o mundo reage

Cada região tem um único número, a Corrupção, de 0 a 100. Fechar fendas e cumprir contratos a reduz; ignorar a região a aumenta. É um sistema barato de manter e dá aos jogadores um efeito visível no mundo.

| Corrupção | Estado | Efeito na região |
| --- | --- | --- |
| 0 a 25 | Calma | Preços normais, mais NPCs na rua, colheita melhor |
| 26 a 50 | Inquieta | Patrulhas, inimigos de elite aparecem com mais frequência |
| 51 a 75 | Tomada | Comércio reduzido, preços sobem, relíquias melhores |
| 76 a 100 | Perdida | Um chefe ocupa a região até ser derrotado; NPCs podem morrer de verdade |

A cidade segura de cada continente nunca passa de Inquieta, para que novatos sempre tenham onde jogar.

NPCs com nome que morrem durante uma região Perdida não voltam naquela temporada. Outro personagem assume a função, com outras falas e outra opinião sobre os jogadores.

# Itens e economia

Os melhores itens nascem de duas pessoas: quem encontrou a relíquia e quem a restaurou. A visão completa tem 1.410 itens-base: 20 famílias de arma e 27 peças de armadura, em 6 Graus e 5 raridades. Os atributos sorteados em cada relíquia multiplicam essa conta.

## Como um item nasce

1. **Achar.** O monstro dropa uma relíquia quebrada. Ela já mostra o tipo de peça, a raridade e os atributos, então a emoção do saque acontece na hora.
2. **Decidir.** O caçador vende a relíquia como está ou leva a um artesão.
3. **Restaurar.** O artesão gasta materiais do mesmo Grau. A Maestria dele define a qualidade final, que soma até 10% aos valores.
4. **Gravar.** Relíquias Épicas e Lendárias aceitam um Núcleo de chefe, que muda o funcionamento de uma habilidade.
5. **Usar, vender ou perder.** Todo equipamento é negociável, inclusive o usado.

Artesãos também criam itens Comuns e Incomuns só com materiais. São baratos e servem de equipamento descartável para zonas de risco.

### Graus

O Grau mede a força do material. Cada um exige mais Maestria e vem de lugares mais perigosos.

| Grau | Metal | Madeira | Couro | Tecido | Onde aparece |
| --- | --- | --- | --- | --- | --- |
| I | Cobre | Pinho | Pele crua | Linho | Refúgio |
| II | Ferro | Carvalho | Couro curtido | Lã | Refúgio |
| III | Aço de Skarn | Teixo | Couro de fera | Seda | Fronteira |
| IV | Prata negra | Madeira-de-ferro | Couro escamado | Seda lunar | Terra sem Lei |
| V | Vidro de Nahar | Raiz viva | Couro abissal | Trama de Véu | Terra sem Lei e Ermo |
| VI | Metal primevo | Galho do Primeiro Sopro | Pele de Primevo | Fio de alma | Ermo |

### Raridades

| Raridade | Atributos sorteados | Aceita Núcleo | Origem comum |
| --- | --- | --- | --- |
| Comum | 0 | Não | Criação |
| Incomum | 1 | Não | Criação e inimigos comuns |
| Rara | 2 | Não | Elites e fendas |
| Épica | 3 | Sim | Chefes e fendas altas |
| Lendária | 4 | Sim | Chefes mundiais e Ermo |

Uma peça de Grau menor com bons atributos pode valer mais que uma de Grau maior mal sorteada. A diferença de poder entre dois Graus vizinhos fica em torno de 12%.

## Armas

São 15 famílias de arma e 5 de mão secundária. Cada arma tem três habilidades principais à escolha e uma suprema; a tabela mostra uma principal de exemplo.

| Família | Mãos | Papel | Habilidade principal | Suprema |
| --- | --- | --- | --- | --- |
| Espada longa | 1 | Equilíbrio | Corte em arco que avança | Dança de sete golpes |
| Machado | 2 | Dano em área | Giro que acelera a cada acerto | Lâmina presa ao chão, que puxa inimigos |
| Martelo | 1 | Controle | Impacto que abre rachaduras | Terremoto em três ondas |
| Lança | 2 | Alcance | Estocada que atravessa a fila | Chuva de lanças |
| Adagas gêmeas | 2 | Dano em alvo único | Passo para trás do inimigo | Marca que repete todo o dano causado |
| Foice | 2 | Dano com cura | Colheita: cura por inimigo atingido | Arrasto que junta a horda |
| Manoplas | 2 | Combos | Sequência que carrega um soco final | Punho que atravessa paredes |
| Arco | 2 | Distância | Flecha que se divide em cinco | Temporal de flechas na área |
| Besta leve | 1 | Armadilhas | Virote explosivo | Torreta por 10 segundos |
| Cajado de Brasa | 2 | Explosão | Esfera de fogo | Muralha de chamas móvel |
| Cetro de Maré | 1 | Controle | Onda que empurra e encharca | Redemoinho |
| Cajado de Vendaval | 2 | Dano em cadeia | Raio que salta entre alvos | Olho da tempestade |
| Cajado de Raiz | 2 | Defesa de área | Raízes que prendem | Bosque que cura e bloqueia |
| Cetro de Alvor | 1 | Cura | Feixe que cura e expõe | Ressurgir: levanta aliados caídos |
| Grimório de Véu | 1 | Invocação | Sombra que luta ao lado | Legião de vultos |

Armas de uma mão combinam com um item secundário.

| Mão secundária | O que acrescenta |
| --- | --- |
| Escudo | Bloqueio e resistência a controle |
| Punhal de aparo | Devolve parte do dano ao esquivar na hora certa |
| Orbe | Mais Sopro máximo |
| Tocha | Luz em fendas escuras e dano de Brasa |
| Estandarte | Bônus leve para o grupo ao redor |

## Armaduras

Três pesos com três estilos cada formam nove linhas. As peças podem ser misturadas à vontade: é assim que nascem as builds.

| Peso | Linha | Peito (E) | Elmo (R) | Botas (Espaço) |
| --- | --- | --- | --- | --- |
| Tecido | Arcanista | Barreira de Sopro | Recupera Sopro | Teleporte curto |
| Tecido | Curandeiro | Círculo de cura | Remove efeitos negativos | Rastro que cura aliados |
| Tecido | Ocultista | Espinhos contra quem ataca | Silencia o alvo | Some por 1 segundo |
| Couro | Caçador | Aumenta o crítico | Marca a presa | Rolamento com duas cargas |
| Couro | Assassino | Contra-ataque | Cega ao redor | Investida que atravessa inimigos |
| Couro | Batedor | Corrida prolongada | Revela escondidos | Salto longo |
| Placa | Guardião | Muralha que protege o grupo | Provoca a horda | Carga com o corpo |
| Placa | Algoz | Fúria: mais dano, menos defesa | Grito que enfraquece | Salto esmagador |
| Placa | Cavaleiro | Recebe o dano no lugar de um aliado | Ignora controle por 3 segundos | Marcha que acelera o grupo |

Capas, amuletos e anéis só dão atributos, sem habilidade nova. Isso mantém a tela com sete botões, fácil de ler.

### Exemplos de build

- **Ceifador de horda.** Foice, peito de Algoz, elmo de Guardião e botas de Assassino. Provoca, junta e se cura no meio da multidão.
- **Tempestade.** Cajado de Vendaval, peito de Arcanista, elmo de Arcanista e botas de Caçador. Precisa de alguém que encharque os inimigos.
- **Transportador.** Besta leve com escudo, peito e botas de Batedor, elmo de Cavaleiro. Feito para fugir com a carga inteira.
- **Invocador.** Grimório de Véu com estandarte, peito de Curandeiro, elmo de Ocultista. Quem luta são as sombras.

## Atributos e Núcleos

Atributos são sorteados dentro de uma faixa e deixam o item melhor; Núcleos mudam o jeito de jogar. As faixas abaixo valem para o Grau VI e são um ponto de partida para o balanceamento.

| Atributo | Faixa no Grau VI | Pode aparecer em |
| --- | --- | --- |
| Dano da arma | 4% a 12% | Armas |
| Dano de uma corrente | 6% a 16% | Armas, amuletos |
| Chance de crítico | 2% a 6% | Armas, anéis, elmos |
| Dano crítico | 8% a 24% | Armas, anéis |
| Dano contra elites e chefes | 5% a 14% | Armas, amuletos |
| Área das habilidades | 4% a 10% | Armas, mão secundária |
| Redução de recarga | 3% a 8% | Elmos, amuletos |
| Sopro máximo | 5% a 15% | Peitos, orbes |
| Sopro por inimigo morto | 1 a 4 | Anéis, armas |
| Vida máxima | 4% a 12% | Peitos, elmos |
| Resistência a uma corrente | 6% a 18% | Armaduras, capas |
| Cura recebida | 4% a 12% | Peitos, amuletos |
| Velocidade fora de combate | 3% a 8% | Botas, capas |
| Duração de estados aplicados | 6% a 18% | Armas, mão secundária |
| Rendimento de coleta | 4% a 12% | Botas, capas |
| Peso máximo | 6% a 20% | Peitos, capas |

### Núcleos de chefe

Cada personagem usa no máximo um Núcleo por peça e dois no total. No PvP, os efeitos valem pela metade.

| Núcleo | Chefe | Efeito |
| --- | --- | --- |
| Espiga Negra | Rei da Colheita Morta | A cada 10 mortes, a próxima habilidade principal não gasta Sopro |
| Coração de Geleira | Hroda, a Geleira que Anda | A esquiva deixa gelo que prende por 1 segundo |
| Caco de Espelho | Azhar, o Reflexo | Um reflexo repete a habilidade principal com 30% do dano |
| Presa da Avó | Avó Presa-Longa | Golpes em alvos com menos de 20% de vida curam 2% |
| Pérola de Ondara | Ondara Desperta | Encharcado passa para outro inimigo quando o alvo morre |
| Semente em Brasa | O Carvalho que Arde | Queimando dura o dobro, e você também queima de leve |
| Nome Esquecido | O Primeiro Retornado | A suprema pode ser usada duas vezes; a segunda nubla uma Memória |
| Sino Rachado | Sineiro Afogado | A cada 8 segundos, o próximo golpe atordoa ao redor |
| Ferrão Cego | Rainha do Enxame Cego | A esquiva solta três insetos que perseguem alvos |
| Bigorna Viva | Forjador de Almas | O equipamento não desgasta dentro de fendas |
| Máscara Roubada | Colecionador de Rostos | Matar um elite copia um modificador dele por 15 segundos |
| Balança de Cinza | Juiz de Cinza | Até 20% mais dano conforme a vida cai; a cura para em 50% |

## Profissões e consumíveis

Qualquer personagem pode aprender todas as profissões, mas a Maestria sobe devagar o bastante para que comprar de um especialista valha a pena.

| Profissão | Tipo | Produz | Depende de |
| --- | --- | --- | --- |
| Mineração | Coleta | Minério e pedras | Montanhas e minas |
| Extração de madeira | Coleta | Troncos e resinas | Florestas |
| Esfola | Coleta | Couro, ossos e presas | Caçar animais |
| Colheita | Coleta | Fibras e ervas | Campos e a Clareira |
| Pesca | Coleta | Peixes, pérolas e óleo | Rios e costa |
| Ferreiro | Criação | Armas de metal e armaduras de placa | Mineração |
| Coureiro | Criação | Armaduras de couro e selas | Esfola |
| Alfaiate | Criação | Armaduras de tecido e capas | Colheita |
| Carpinteiro | Criação | Arcos, lanças e móveis | Extração de madeira |
| Arcanista | Criação | Cajados, cetros, grimórios e orbes | Madeira e pedras |
| Joalheiro | Criação | Anéis, amuletos e encaixe de Núcleos | Pedras e pérolas |
| Alquimista | Criação | Poções, óleos e bombas | Ervas e presas |
| Cozinheiro | Criação | Comidas com bônus longo | Pesca, colheita e fazenda |

| Consumível | Efeito | Duração |
| --- | --- | --- |
| Poção vermelha | Recupera vida | Imediata, recarga de 20 segundos |
| Poção de Sopro | Recupera Sopro | Imediata, recarga de 20 segundos |
| Óleo de Brasa | Ataques básicos aplicam Queimando | 5 minutos |
| Óleo de Alvor | Mais dano contra almas expulsas | 5 minutos |
| Bomba de resina | Prende inimigos na área | 3 segundos |
| Pergaminho de volta | Leva ao Farol após 15 segundos parado | Uso único |
| Ensopado de Halmere | Mais vida máxima | 30 minutos |
| Peixe na folha | Mais velocidade de coleta | 30 minutos |
| Pão de sal | Menos gasto de Sopro | 30 minutos |
| Chá de Ithirel | Limpa uma Memória nublada | Uso único |

## Mercado

Cada capital tem o próprio mercado, sem ligação com as outras. O que sobra em Kharuma falta em Ysgran, e levar a carga de um lugar ao outro vira profissão.

| Entra dinheiro e item | Sai dinheiro e item |
| --- | --- |
| Prata de monstros e contratos | Taxa de mercado de 4% por venda |
| Relíquias de fendas e chefes | 30% de quebra das peças perdidas no Ermo |
| Materiais de coleta | Reparo, que reduz a durabilidade máxima aos poucos |
| Colheita e criação na Clareira | Aluguel de oficina, viagem rápida e troca de Bênção |

- **Venda direta e leilão.** O jogador põe preço fixo ou aceita ofertas de compra já abertas.
- **Preço sugerido.** Mostra a média dos últimos sete dias, para o novato não ser enganado.
- **Controle de inflação.** Toda semana, comparar a prata criada com a prata destruída. Se a diferença passar de 5%, ajustar recompensas ou taxas.
- **Contra robôs.** Limite de coleta por região, registro de toda troca no servidor e atraso de 24 horas em vendas muito altas de contas novas.

# Bestiário

A visão completa tem 48 inimigos e 15 chefes. Papéis e modificadores combinados fazem cada encontro parecer diferente sem exigir centenas de sprites.

## Como a variedade é gerada

Todo inimigo tem um papel, e uma boa horda mistura pelo menos três deles.

| Papel | O que faz | Como se responde |
| --- | --- | --- |
| Enxame | Vem em dezenas, com pouca vida | Dano em área |
| Bruto | Lento, forte, protege os outros | Esquiva e controle |
| Atirador | Ataca de longe e recua | Avançar ou puxar |
| Conjurador | Fortalece ou revive a horda | Matar primeiro |
| Emboscador | Aparece ao lado ou por baixo | Atenção ao aviso no chão |
| Líder | Elite com um ou dois modificadores | Luta à parte dentro da horda |

### Modificadores de elite

| Modificador | Efeito |
| --- | --- |
| Vingativo | Explode 2 segundos depois de morrer |
| Partido | Ao morrer, divide-se em dois menores |
| Vampírico | Cura-se com o dano que causa |
| Blindado | Só recebe dano cheio pelas costas |
| Comandante | Aliados próximos ficam mais rápidos |
| Gélido | Deixa um rastro que atrasa |
| Espelhado | Devolve o primeiro projétil |
| Faminto | Cresce ao devorar inimigos caídos |
| Velado | Fica invisível entre os ataques |
| Lembrado | Usa uma habilidade da arma que o jogador carrega |

## Inimigos por continente

Cada continente tem seis inimigos próprios, um por papel. As almas expulsas aparecem em todas as fendas.

### Valdória

| Inimigo | Papel | Comportamento | Material |
| --- | --- | --- | --- |
| Rato de celeiro | Enxame | Foge da luz e volta em maior número | Presa pequena |
| Espantalho oco | Bruto | Fica imóvel até alguém dar as costas | Palha negra |
| Desertor arqueiro | Atirador | Recua para perto de barricadas | Couro curtido |
| Rezadeira de Brumal | Conjurador | Levanta mortos enquanto canta | Conta de oração |
| Lobo da névoa | Emboscador | Ataca em trio, de lados diferentes | Pele crua |
| Capitão sem bandeira | Líder | Chama reforços com uma trompa | Insígnia partida |

### Ysgran

| Inimigo | Papel | Comportamento | Material |
| --- | --- | --- | --- |
| Ácaro de gelo | Enxame | Gruda no jogador e reduz a velocidade | Quitina fria |
| Golem de escória | Bruto | Racha e solta calor quando apanha | Núcleo de escória |
| Balista errante | Atirador | Máquina antiga que ainda cumpre ordens | Engrenagem Dorrak |
| Cantora do Glaciar | Conjurador | Silencia habilidades em uma área | Corda de gelo |
| Verme de mina | Emboscador | Segue vibração; andar devagar o engana | Dente de verme |
| Mestre endividado | Líder | Forja armas para os aliados durante a luta | Marca de dívida |

### Nahar

| Inimigo | Papel | Comportamento | Material |
| --- | --- | --- | --- |
| Escaravelho de sal | Enxame | Explode em pó que resseca o Sopro | Carapaça salina |
| Colosso de vidro | Bruto | Reflete feixes de luz e raios | Vidro de Nahar |
| Saqueador de caravana | Atirador | Rouba prata do chão e foge | Turbante marcado |
| Leitor de cinzas | Conjurador | Prevê e anula a próxima habilidade | Cinza escrita |
| Escorpião enterrado | Emboscador | Só a cauda aparece na areia | Ferrão seco |
| Veterano sem lado | Líder | Troca de arma conforme a distância | Lâmina de guerra |

### Kharuma

| Inimigo | Papel | Comportamento | Material |
| --- | --- | --- | --- |
| Formiga-lança | Enxame | Marcha em linha e contorna obstáculos | Mandíbula |
| Hipopótamo de lodo | Bruto | Investe em linha reta e derruba árvores | Couro escamado |
| Macaco atirador | Atirador | Joga de volta as bombas do jogador | Pelo trançado |
| Sapo-xamã | Conjurador | Faz chover e encharca todos | Glândula |
| Planta-cova | Emboscador | Engole um jogador até o grupo libertá-lo | Raiz viva |
| Traficante de feras | Líder | Solta animais presos em jaulas | Chave de jaula |

### Ilhas Thalim

| Inimigo | Papel | Comportamento | Material |
| --- | --- | --- | --- |
| Caranguejo de casco | Enxame | Só recebe dano pela frente ao atacar | Casco |
| Âncora viva | Bruto | Puxa jogadores com a corrente | Ferro salgado |
| Corsário retornado | Atirador | Usa habilidades de besta, como um jogador | Pólvora úmida |
| Oráculo de coral | Conjurador | Cria barreiras que mudam o caminho | Coral negro |
| Enguia de maré | Emboscador | Salta das poças de água | Óleo elétrico |
| Contramestre afogado | Líder | Inunda metade da arena | Apito de bordo |

### Aelindra

| Inimigo | Papel | Comportamento | Material |
| --- | --- | --- | --- |
| Mariposa de cinza | Enxame | Voa para quem usa Brasa | Pó de asa |
| Tronco em luto | Bruto | Cura-se perto de outras árvores | Madeira-de-ferro |
| Sentinela de galho | Atirador | Flechas que fazem curva | Pena prateada |
| Guardião do outono | Conjurador | Volta no tempo e desfaz 3 segundos de dano | Folha parada |
| Cipó caçador | Emboscador | Desce do alto e ergue o alvo | Fibra viva |
| Incendiário Aelim | Líder | Queima o próprio cenário para limitar espaço | Máscara queimada |

### Ermo

| Inimigo | Papel | Comportamento | Material |
| --- | --- | --- | --- |
| Mãos da borda | Enxame | Saem do chão e seguram os pés | Unha cinza |
| Estátua dos seis povos | Bruto | Muda de resistência a cada golpe | Metal primevo |
| Olho sem dono | Atirador | Feixe que persegue o último a atacar | Lente turva |
| Escriba invertido | Conjurador | Escreve no chão regras que todos obedecem | Fio de alma |
| Vulto do seu tamanho | Emboscador | Assume a aparência de um aliado | Trama de Véu |
| Mago menor da Cinza | Líder | Troca de corrente a cada 10 segundos | Anel da Cinza |

### Almas expulsas, em qualquer fenda

| Inimigo | Papel | Comportamento | Material |
| --- | --- | --- | --- |
| Sussurro | Enxame | Repete frases da vida que teve | Eco fraco |
| Corpo emprestado | Bruto | Usa a armadura de quem o derrotou antes | Placa rachada |
| Choro distante | Atirador | Projéteis lentos que atravessam paredes | Lágrima sólida |
| Mãe do vazio | Conjurador | Chama Sussurros pelo nome | Berço partido |
| Visita | Emboscador | Bate à porta antes de atacar | Maçaneta |
| O que ainda lembra | Líder | Para de lutar se você usa um item da sua Origem | Eco forte |

## Chefes

Cada chefe ensina uma regra e depois a quebra. Todo ataque forte tem aviso visível no chão, porque a tela costuma estar cheia.

### Chefes de fenda

| Chefe | Ideia da luta | O que ele era |
| --- | --- | --- |
| Dama do Poço | A arena escurece; só há segurança perto da água | Uma noiva dada como oferenda |
| Carrasco de Halmere | Marca um jogador, que precisa se esconder atrás dos outros | Executor que se recusou a continuar |
| Sineiro Afogado | O sino muda o ritmo da luta a cada badalada | Guardião de um templo inundado |
| Rainha do Enxame Cego | Reage ao som: habilidades demais atraem a horda | Criatura criada para limpar minas |
| Forjador de Almas | Conserta a própria armadura, a menos que a forja seja destruída | O melhor aprendiz de Skarn |
| Colecionador de Rostos | Copia a arma de um jogador por vez | Ator de uma corte extinta |
| Capitã sem Maré | O navio inclina e muda o chão da arena | Primeira pirata Retornada |
| Juiz de Cinza | Divide o grupo e obriga cada metade a lutar com menos teclas | Um dos magos que assinaram o ritual |

### Chefes mundiais

Um por continente e um no Ermo, para até 30 jogadores. Aparecem quando a Corrupção da região chega a 76 ou em horário anunciado.

| Chefe | Onde | Ideia da luta |
| --- | --- | --- |
| Rei da Colheita Morta | Valdória | O campo cresce durante a luta, e o grupo precisa abrir caminho |
| Hroda, a Geleira que Anda | Ysgran | Quebrar as pernas dela antes que alcance a cidade |
| Azhar, o Reflexo | Nahar | Cada jogador enfrenta também a própria imagem |
| Avó Presa-Longa | Kharuma | Pode ser acalmada em vez de morta, com recompensa diferente |
| Ondara Desperta | Ilhas Thalim | A água sobe em fases e muda quais habilidades funcionam |
| O Carvalho que Arde | Aelindra | Apagar o fogo salva a memória dos mortos; deixar queimar enfraquece o chefe |
| O Primeiro Retornado | Ermo | Usa equipamentos perdidos por jogadores naquela semana |

# NPCs e missões

Todo personagem importante quer algo e esconde algo. São 18 personagens principais e cerca de 40 NPCs por capital, perto de 240 no total.

## Personagens principais

| Nome | Quem é | O que quer | O que esconde |
| --- | --- | --- | --- |
| O Antigo | A alma que vivia no seu corpo; fala por relíquias | Ser lembrado pelo nome | Ainda não decidiu se quer voltar |
| Irmã Odália | Sacerdotisa do Farol de Halmere, seu primeiro rosto no mundo | O seu perdão | Conduziu o ritual que expulsou o Antigo |
| Lia Moreno | Retornada que chegou no mesmo dia que você | Voltar para a Terra, onde deixou um filho | Está esquecendo o rosto dele |
| Patriarca Severn | Líder da Igreja do Farol | Que nenhuma criança nasça vazia de novo | A filha dele nasceu sem Sopro, e o primeiro ritual foi por ela |
| Rainha Isaure | Governa Valdória sozinha | Um herdeiro reconhecido | O príncipe voltou da morte com a alma de um estranho |
| Mestra Corva | Chefe da Guilda dos Andarilhos | Que seus aventureiros voltem vivos | Sabe por que as fendas abrem perto das sedes |
| Bento Moinho | Fazendeiro de Halmere, ensina a cuidar da Clareira | Salvar a colheita | Enterra ferramentas para afastar os mortos, e funciona |
| Vesna | Compradora de contrabando na Costa Cinzenta | Juntar dinheiro e sumir | Vende Retornados e também os liberta |
| Dorna Quebra-Dívida | A maior ferreira de Ysgran | Um aprendiz | Suas melhores armas gritam quando esfriam |
| Ulmar de Skarn | Chefe de clã nos fiordes | O pedágio da rota | Está falido e luta para ninguém saber |
| Nayra de Zhul | Governa a cidade sitiada de Zhul | Água e o fim do bloqueio | Descende de um dos sete magos |
| Kesh Chifre-Cortado | Veterano Nahari da Guerra do Bloqueio, treina quem o respeita | Morrer com a história contada direito | Entregou o próprio batalhão para acabar a guerra |
| Taru | Voz dos sete clãs em Três Rios | Paz entre Kharu e Retornados | O irmão lidera quem quer expulsar vocês |
| Mirelle Nacre | Banqueira do Consórcio das Marés | Que a guerra nunca termine nem piore | Vende seguro contra ataques que ela mesma paga |
| Júlio Prado | Retornado brasileiro, capitão da república pirata | Um lugar onde Retornados mandem em si mesmos | Descobriu que não existe volta para a Terra |
| Eluin | Conselheira Aelim com 600 anos | Que a verdade apareça sem uma nova guerra | Votou pelo silêncio |
| Ivo Lume | Líder dos Devolvidos | Devolver todos os corpos roubados | Também é um Retornado |
| Arkell | Cartógrafo do Ermo | Terminar o mapa | Cada linha nova apaga uma lembrança dele |

## Vida nas cidades

Cada capital reúne 12 NPCs de serviço, 8 com pequenas histórias e cerca de 20 de ambiente, que mudam de lugar entre dia e noite.

| Serviço | Função |
| --- | --- |
| Guardião do Farol | Define o ponto de retorno e limpa Memórias |
| Leiloeiro | Mercado local |
| Banqueiro | Guarda itens; cada cidade tem o próprio cofre |
| Mestre de ofício | Ensina profissões e aluga oficinas |
| Reparador | Conserta equipamento |
| Mestre de contratos | Missões da Guilda dos Andarilhos |
| Treinador de armas | Troca habilidades e oferece boneco de treino |
| Tratador | Montarias, pets e cruzamento |
| Corretor de Clareiras | Compra e melhoria do terreno |
| Barqueiro ou guia | Viagem entre regiões seguras |
| Alfaiate de aparência | Visual, tinturas e títulos |
| Arauto | Notícias do servidor: Corrupção, chefes, preços |

- **Reação à raça e à Origem.** Um Nahari paga mais caro em Halmere; o Desertor ouve comentários de guardas. São falas e preços, nunca um bloqueio total.
- **Reação ao mundo.** Com a região Tomada, parte das lojas fecha e os NPCs falam do que está acontecendo.
- **Diálogos escritos antes.** A IA ajuda a criar variações, e você revisa. Nada é gerado durante o jogo, o que evita custo por jogador e falas fora do tom.

## Campanha principal

A campanha tem seis atos e pode ser jogada sozinho. Cada um revela parte do segredo do mundo e pede uma escolha sem resposta certa.

| Ato | Lugar | O que acontece | Escolha |
| --- | --- | --- | --- |
| 1. O corpo emprestado | Valdória | Você acorda, é reconhecido na rua e ouve o Antigo pela primeira vez | Contar a verdade à família dele ou fingir ser ele |
| 2. A dívida do metal | Ysgran | As armas de Dorna salvam cidades e prendem almas | Destruir a forja ou usá-la contra a Corrupção |
| 3. Quem partiu o mundo | Nahar | As provas da Guerra da Cinza estão enterradas nos Cânions | Publicar as provas e arriscar a guerra, ou negociar em segredo |
| 4. O preço de tudo | Kharuma e Ilhas Thalim | O Consórcio lucra com o tráfico de Kharu e de Retornados | Quebrar o Consórcio, e a economia com ele, ou assumir o controle |
| 5. O conselho do silêncio | Aelindra | Eluin conta de onde vêm as hordas | Salvar as árvores da memória ou os vivos que moram embaixo |
| 6. Ninguém | Ermo | Você encontra o Antigo frente a frente | Devolver o corpo, ficar com ele ou buscar uma forma de coexistir |

Quem devolve o corpo continua jogando em outro, forjado em Skarn, com a mesma progressão e outro visual. Assim a escolha tem peso e ninguém perde o personagem.

Ao fim de cada temporada, a soma das escolhas de todos define o rumo da próxima: qual facção cresce, qual região muda, quem vira inimigo.

## Missões regionais e contratos

Histórias escritas à mão dão alma às regiões; contratos gerados dão volume. O jogador sempre sabe qual é qual.

### Exemplos de missões regionais

| Missão | Região | Resumo |
| --- | --- | --- |
| Portas trancadas por dentro | Floresta de Brumal | Descobrir por que os moradores pediram para ser esquecidos |
| O velório do vivo | Campos de Halmere | Uma família enterra alguém que voltou como Retornado, e ele assiste |
| Trinta e duas pegadas | Glaciar Mudo | Seguir uma expedição congelada que ainda anda |
| Água por silêncio | Oásis de Zhul | Escoltar uma caravana cuja carga ninguém quer declarar |
| O sino da minha casa | Pântano dos Sinos | Impedir uma morte já anunciada |
| A última manada | Planalto das Feras | Escolher entre caçadores famintos e animais em extinção |
| Eleitores da república | Ilhas dos Náufragos | Organizar uma eleição entre piratas |
| Árvore número nove | Bosque Prateado | Descobrir de quem é a memória que queriam queimar |

### Gerador de contratos

Cada contrato junta quatro partes. Com as listas abaixo já são 1.296 combinações, antes de variar inimigos e regiões.

| Ação | Alvo | Lugar | Complicação |
| --- | --- | --- | --- |
| Caçar | Um elite com nome | Acampamento | Outro jogador recebeu o mesmo contrato |
| Escoltar | Uma caravana | Estrada entre regiões | A carga atrai uma horda |
| Recuperar | Uma relíquia de família | Ruína | O item fala com você |
| Investigar | Um desaparecimento | Vila | O cliente mentiu |
| Defender | Um Farol menor | Ponte | A noite chega mais cedo |
| Entregar | Remédios | Fenda instável | O tempo é contado |

# Produção

A recomendação é construir o jogo com Three.js e TypeScript no navegador e um servidor em Node.js com Colyseus. O primeiro objetivo é uma única região divertida, com todos os sistemas em versão pequena.

## Tecnologia

Uma linguagem só, TypeScript, atende cliente, servidor e ferramentas. Isso reduz o que você precisa manter sozinho e combina bem com IA, que trabalha melhor com código em texto do que com cenas de editor.

*Diagram: Todo item passa por um único serviço antes de ir ao banco (Arquitetura do jogo · cliente, servidores e dados)*

Navegador do jogador · Three.js e TypeScript · Desenha, toca som e antecipa · o próprio movimento\
Arquivos do jogo · Sprites, mapas e áudio · baixados por região · e guardados em cache\
Salas de jogo · Node.js com Colyseus · Cidade, região e fenda · Decidem dano e saque\
Contas, itens e mercado · Serviço em Node.js · Cria, move e destrói itens · Registra cada troca\
Redis · Lista de salas abertas e · recados entre processos\
PostgreSQL · Personagens, itens, preços · e histórico de trocas\
download\
login e mercado\
WebSocket\
saque

As salas de jogo nunca gravam itens direto no banco. Elas pedem ao serviço em destaque, o que impede a duplicação de itens, a falha que mais destrói economias de MMO.

### Por que essa escolha

| Opção | A favor | Contra, neste projeto |
| --- | --- | --- |
| Three.js com Colyseus (recomendada) | Feita para a web, abre rápido, sprites em cenário 3D com luz | Não tem editor pronto; as ferramentas de mapa precisam ser feitas |
| Godot | Editor gratuito e excelente em 2D | Exporta para a web, mas envia o motor inteiro antes da primeira tela; o servidor de MMO fica à parte |
| Unity | Muitos assets prontos e boa base para HD-2D | Mesmo peso inicial na web e duas linguagens no projeto |
| Unreal | Melhor luz e efeitos | Perdeu a exportação oficial para navegador na versão 4.24 e é pesada para uma pessoa |

### O que as fontes dizem sobre os limites

- **Jogadores por servidor.** O [FAQ do Colyseus](https://docs.colyseus.io/faq) estima de 1.000 a 2.000 conexões em um servidor de 1 vCPU e 1 GB para jogos simples, e menos para jogos com muito estado. Hordas estão no segundo caso, então o número real precisa sair de teste.
- **Gráficos.** O [manual do Three.js](https://threejs.org/manual/pages/webgpurenderer) informa que o renderizador WebGPU recorre ao WebGL 2 quando o navegador não tem suporte. Comece em WebGL 2 e compare os dois com 150 inimigos na tela.
- **Rede.** Comece com WebSocket. O WebTransport funciona nas versões atuais dos navegadores desde março de 2026, segundo a [MDN](https://developer.mozilla.org/docs/Web/API/WebTransport), e pode entrar depois para reduzir atraso.

### Metas técnicas

| Medida | Meta |
| --- | --- |
| Primeira tela jogável | Até 15 MB baixados |
| Quadros por segundo | 60 em notebook comum, com 150 inimigos na fenda |
| Atualizações do servidor | 15 por segundo, com movimento suavizado no cliente |
| Atraso aceitável | Confortável até 120 ms |
| Dados por jogador | Até 30 KB por segundo em combate |
| Queda de conexão | Voltar à mesma sala em até 60 segundos |

## Arte HD-2D feita por uma pessoa

O maior risco de arte é a soma de “você é o que veste” com pixel art: cada armadura precisa aparecer em toda animação e direção. A solução é modelar em 3D simples e gerar os sprites por script.

1. Criar um corpo-base 3D com um único esqueleto para todas as raças. Orelhas, chifres e caudas são peças extras.
2. Modelar cada arma e armadura como peça encaixada nesse esqueleto.
3. Renderizar no Blender em cinco direções e espelhar três, com paleta limitada e sem suavização de borda.
4. Juntar os quadros em folhas de sprites por camada: corpo, botas, peito, elmo, arma e capa.
5. Montar o personagem no jogo empilhando as camadas.

Com 12 animações de 8 quadros em 5 direções, cada peça gera 480 quadros. Feito à mão é inviável; por script, o trabalho passa a ser modelar a peça uma vez.

### Para a variedade caber no orçamento

- **Um modelo, seis Graus.** O Grau muda paleta, brilho e um detalhe, sem modelo novo.
- **Inimigos por molde.** Quadrúpede, humanoide, inseto, flutuante e gigante: cinco esqueletos cobrem quase todo o bestiário.
- **Cenário em blocos.** Cada região usa um conjunto de cerca de 40 peças 3D com textura de pixel, reaproveitadas em fendas.
- **Efeitos em flipbook.** As seis correntes têm uma cor e uma forma cada, para o jogador ler a tela cheia.

### Onde a IA ajuda e onde não decide

| Etapa | IA faz | Você decide |
| --- | --- | --- |
| Arte conceitual | Variações de personagem, criatura e cenário | Estilo final e paleta |
| Modelos e sprites | Scripts de Blender, texturas, montagem das folhas | Silhueta e leitura em tamanho real |
| Código | Sistemas, testes, ferramentas internas | Arquitetura, segurança e o que entra no jogo |
| Texto | Falas de ambiente e variações de contrato | Campanha, tom e nomes |
| Som | Efeitos em lote e esboços de trilha | Seleção, volume e licença de uso |
| Balanceamento | Simulações de combate e de economia | Metas e mudanças |

## Primeiro jogável

O primeiro jogável cobre só os Campos de Halmere e prova o ciclo completo: caçar, restaurar, equipar e voltar mais forte. Todo o resto do GDD espera esse ciclo funcionar.

| Área | Entra | Fica para depois |
| --- | --- | --- |
| Mapa | Halmere e três mapas de caça | As outras 27 regiões |
| Personagem | Humanos e Kharu, três Bênçãos, uma Origem | Quatro raças, cinco Origens |
| Armas | Espada longa, Arco, Cajado de Brasa | 12 famílias e mão secundária |
| Armaduras | Arcanista, Caçador e Guardião | Seis linhas |
| Itens | Graus I e II, até a raridade Rara | Núcleos e itens Lendários |
| Inimigos | Os seis de Valdória e dois tipos de alma expulsa | 40 inimigos |
| Fendas | Fenda de Caça, três níveis, o Carrasco de Halmere | Outros tipos e modificadores |
| Economia | Duas coletas, uma oficina, mercado de Halmere | Outras profissões e transporte |
| História | Ato 1 e 15 NPCs | Atos 2 a 6 |
| PvP, casa e montarias | Nada | Entram na fase 5 |

## Fases do projeto

Cada fase termina com um teste, sem data marcada. Se o teste falha, a fase seguinte não começa.

| Fase | O que se constrói | Só avança quando |
| --- | --- | --- |
| 1. Horda no navegador | Uma arena com formas simples, três armas e 150 inimigos, para um jogador | Roda a 60 quadros por segundo em notebook comum, e quem testa pede para jogar de novo |
| 2. Rede | A mesma arena com quatro jogadores e servidor decidindo tudo | Uma partida de 30 minutos com 120 ms de atraso, sem saltos visíveis |
| 3. Ciclo de itens | Relíquias, restauração, equipamento, conta e mercado simples | Dez pessoas completam o ciclo sem ajuda; nenhum item duplica em 1.000 trocas com queda de conexão |
| 4. Primeiro jogável | Halmere com arte final, história e fendas | 50 jogadores ao mesmo tempo por duas horas; 30% voltam no dia seguinte |
| 5. Risco e casa | Fronteira, PvP, Clareira, montarias e Corrupção | A diferença entre prata criada e destruída fica abaixo de 5% por quatro semanas |
| 6. Valdória completa | Quatro regiões, Terra sem Lei, chefe mundial, beta aberto | 300 jogadores simultâneos, custo por jogador conhecido, monetização decidida |
| 7. Um mundo maior | Um continente por expansão; o Ermo abre junto com o segundo | Cada expansão repete os testes da fase 6 |

### Próximos passos

- [ ] Revisar este GDD e marcar o que mudar
- [ ] Escolher três imagens de referência para travar o estilo visual
- [ ] Criar o repositório do projeto
- [ ] Construir a arena da fase 1 com formas simples

## Fontes

Páginas consultadas em 30 de dezembro de 2026.

- [FAQ do Colyseus](https://docs.colyseus.io/faq): estimativa de conexões por servidor
- [Manual do Three.js, WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer): recurso ao WebGL 2
- [MDN, WebTransport](https://developer.mozilla.org/docs/Web/API/WebTransport): suporte nos navegadores
- [Fórum da Epic, HTML5 na Unreal](https://forums.unrealengine.com/t/html5-support/1172997): saída do suporte oficial na versão 4.24
- [Agência Senado, ECA Digital](https://www12.senado.leg.br/noticias/materias/2026/03/17/eca-digital-para-protecao-on-line-de-criancas-e-adolescentes-entra-em-vigor): proibição de caixas de recompensa em jogos

As demais metas e números deste GDD são propostas de design, a validar em teste.
