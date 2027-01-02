# Segundo Sopro

MMO RPG isekai de navegador, em pixel art 2D isométrica. Responda sempre em português do Brasil, com linguagem simples.

- `docs/GDD.md`: o design completo do jogo, exportado do Claude Docs. Não edite à mão.
- `docs/DECISOES.md`: o que foi decidido depois do GDD. Se os dois discordarem, vale o `DECISOES.md`.

## Fase 4A, Halmere: pronta e no `main`

O Charles jogou, gostou e autorizou juntar ao `main` em 1º/1/2027, com as fases 2 e 3 incluídas. Cidade, três mapas de caça, Fenda de Caça, criação de personagem, Ato 1, coleta e contratos. O que foi decidido: `docs/DECISOES.md`, em 1º de janeiro de 2027. Sem mercado, grupo e chat. **Não avance para a fase 5 sem a aprovação do Charles.** Trabalho novo vai em um ramo próprio; o `main` só muda depois de ele jogar e gostar.

## Teia de builds: dentro do jogo e no `main`

A teia de 1.545 pontos, na Mesa de Pedra com a cor na beirada, abre na tecla T: tela, salvamento e as seis regiões das correntes valendo na luta. As três regiões das armas abriram no ramo `poderes`. O Charles autorizou juntar ao `main` em 2/1/2027, **antes de jogar esta versão**. Falta ele jogar e dizer se gostou, e se prefere "acende na hora" ou "marca, e eu confirmo". As regras: `docs/DECISOES.md`, em 2 de janeiro de 2027. O design antigo, com a árvore de 150 pontos: `docs/superpowers/specs/2026-12-31-sistema-de-builds-design.md`.

## Poderes: os 12 na luta, no ramo `poderes`

O Charles mandou levar os 12 ao combate: quatro à escolha (direito, E, R, C) e um grande (Q). A janela abre na tecla P. As habilidades da arma e da armadura viraram poderes que se acham, e **isso espera a opinião dele**: `HABILIDADES_VEM_DA_PECA`, em `packages/sim/src/poderes/cinto.ts`, desfaz. **O `main` espera ele pedir de novo.** As regras: `docs/DECISOES.md`, em 2 de janeiro de 2027. O catálogo de 72: `docs/PODERES.md`.

## Arma na mão e reserva, no ramo `arma-e-reserva`

**O jogo não tem classes: espada, arco e cajado são só conteúdo de teste.** Não amarre nada a essas três. O Charles escolheu "Uma e uma reserva": duas armas de qualquer tipo, trocadas pela tecla 1, e uma armadura só. O ramo inclui o Nanquim e a interface nova. **O `main` espera ele jogar e gostar.** As regras: `docs/DECISOES.md`, em 2 de janeiro de 2027; arma nova: `docs/ARMAS.md`. Não crie a lista de armas sem ele.

## Nanquim: os 12 poderes em tinta, no ramo `nanquim`

O Charles escolheu o Nanquim entre três estilos. Os 12 estão em tinta no jogo, com som e opção de reduzir. Cada um é uma receita em dados, tocada por um motor: `docs/RECEITAS.md`. O ramo inclui a interface nova. **O `main` espera ele jogar e gostar.** As regras: `docs/DECISOES.md`, em 2 de janeiro de 2027.

## Interface nova: no jogo, no ramo `interface-nova`

O Charles achou a interface "bem crua", viu a amostra e mandou: "Construir interface nova". Prontas: letra que cresce com a tela, janelas de pedra, opções (Esc), tela de luta, bolsa com personagem e poderes. Padrão dele: Vida em cima da barra e bolsa no centro. **O `main` espera ele jogar esta versão e gostar.** Oficina, mapa, diário, queda e criação seguem com o desenho antigo, e a amostra delas vem antes de construir. No ramo `telas-amostra` há uma amostra dessas cinco, à espera dele: `apps/client/telas.html` e `apps/client/src/telas/`, e ela não entra no jogo. O levantamento: `docs/INTERFACE-LEVANTAMENTO.md`; as regras: `docs/DECISOES.md`, em 2 de janeiro de 2027.

## Fase 3, itens: pronta e no `main`

Ele liberou em 31/12/2026, antes de jogar a fase 2. O design, as regras e as provas: `docs/superpowers/specs/2026-12-31-itens-design.md`.

## Fase 2 curta, o jogo com servidor no próprio computador: pronta e no `main`

Ele pediu esta versão curta em 31/12/2026: no começo só ele joga. O que entra, o que fica para depois e o teste de saída: `docs/superpowers/specs/2026-12-31-rede-curta-design.md`.

## Fase 1, horda no navegador: pronta

Uma arena jogável, para um jogador. **O jogo não é de ondas:** elas existem só nesta arena de teste. No jogo vale o GDD: regiões, acampamentos e fendas. **A fase passou no teste de saída em 30/12/2026.** Depois dela veio a interface de luta: a Clássica (`docs/superpowers/specs/2026-12-31-interface-classica-design.md`) está pronta e no `main`: o Charles jogou e aprovou em 31/12/2026.

Teste de saída:

- [x] 60 quadros por segundo, com 150 inimigos, no computador do Charles (30/12/2026: 144, o limite da tela, com 150 e com 300 em 1920×1080, usando as habilidades)
- [x] Os três conjuntos parecem diferentes de jogar (o Charles confirmou em 30/12/2026)
- [x] Dá para morrer, reiniciar e jogar de novo sem recarregar a página
- [x] Testes automáticos cobrem as regras de `packages/sim`
- [x] Quem testa pede para jogar de novo (o Charles confirmou em 30/12/2026)

Passos:

- [x] 1. Personagem andando e mirando
- [x] 2. Um inimigo: rato de celeiro, ataque básico da espada, vida, queda e recomeço
- [x] 3. A horda: ondas, três papéis, poção, controle de 50, 150 e 300 inimigos
- [x] 4. Os três conjuntos de equipamento, com 15 habilidades, Sopro e troca nas teclas 1, 2 e 3

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm install` | Instala as dependências |
| `npm run dev` | Liga o servidor do jogo e a página, juntos: http://localhost:5173 |
| http://localhost:5173/?conta=ana | Joga com outra conta, para testar. Sem isso, é a `principal` |
| http://localhost:5173/?conta=testes | A conta com todos os 100 pontos da teia, que refaz de graça |
| http://localhost:5173/?mapa=arena&teste | A arena de testes, com as ondas, o medidor de quadros e os botões de 50, 150 e 300 |
| http://localhost:5173/?hora=22&clima=chuva | Uma hora parada (0 a 24) e um clima: `limpo`, `nublado`, `chuva` ou `nevoa` |
| http://localhost:5173/?teste | O jogo com o medidor de quadros. Sem `teste`, quem joga não vê ferramenta nenhuma |
| http://localhost:5173/poderes.html | A arena dos poderes. `?poder=sino` abre em um deles |
| http://localhost:5173/efeitos.html | A bancada: mexe na receita de um efeito e vê na hora. `?efeito=sino` abre em um deles |
| `npm run efeitos` | Junta a bancada em um arquivo só, em `apps/client/dist-efeitos` |
| `npm run poderes` | Junta a arena dos poderes em um arquivo só, em `apps/client/dist-poderes` |
| `npm run mapas` | Gera e confere os mapas. Rode depois de mudar uma receita |
| `npm run boneco` | Desenha de novo as camadas do personagem, em uns 11 minutos. `npm run boneco -- retrato` faz só os rostos |
| `npm run carga` | Mede o servidor com dois jogadores simulados e 150 inimigos, em uns 40 segundos |
| `npm test` | Roda os testes uma vez |
| `npm run arte` | Desenha de novo as imagens do estilo Anime. `npm run arte -- rato` faz só o rato. Tudo leva uns 5 minutos |
| http://localhost:5173/telas.html | A amostra das cinco telas que faltam |
| `npm run telas` | Junta essa amostra em um arquivo só, em `apps/client/dist-telas` |
| `npm run arte:janelas` | Desenha de novo a pedra das janelas, o menu, os materiais e os sinais da bolsa, em um segundo |
| `npm run arte:nanquim` | Desenha de novo a tinta dos poderes, em 2 segundos |
| `npm run teia` | Desenha de novo a mesa da teia. Rode depois de mudar o lugar de um ponto |
| `npm run tipos` | Confere os tipos do TypeScript |
| `npm run conferir` | Tipos, testes e versão final. Rode antes de cada commit |

## Estrutura

- `packages/sim`: as regras do jogo. Não importa nada de fora, nem Three.js nem o navegador, porque roda no servidor e no navegador. Um teste garante isso. Passo fixo de 1/60 de segundo; `avancar(mundo, comandos)`, com os comandos de cada jogador pelo id, é a única forma de o mundo mudar.
  - `mapa.ts`: o mapa de direções que todos os inimigos consultam.
  - `inimigos.ts`: fichas e o que é comum a todos. `rato.ts`, `espantalho.ts` e `arqueiro.ts`: o comportamento de cada um.
  - `bando.ts`: afasta quem está sobreposto. `chegada.ts`: as ondas da arena de teste.
  - `equipamento.ts`: peças, conjuntos e a ficha de cada habilidade (custo, recarga, cargas). `acoes.ts`: o que cada uma faz.
  - `armas.ts`: o registro das armas. Nenhuma regra pergunta o nome de uma: pergunta o jeito (`corte`, `flecha`, `brasa`) ou os traços.
  - `atributos.ts`: o que a roupa muda em quem veste. `vestir(mundo, id, maos)` troca as peças: a mesma armadura com a arma da mão e com a da reserva. `consumiveis.ts`: os da tecla F.
  - `build.ts` e `ficha.ts`: o que a árvore muda em quem luta. Toda regra pergunta à ficha (`ficha.tem`, `ficha.somas`), e nenhuma conhece a teia. `condicoes.ts`: o que só vale em certa hora (vida baixa, alvo perto). `gatilhos.ts`: "ao fazer isto, acontece aquilo". `Forca` é a foto de quem golpeou: flechas, áreas e ecos a levam com eles.
  - `poderes/`: os poderes de achar e escolher. `fichas.ts` são os dados; `mecanicas.ts`, o que cada um faz, a partir de onde o golpe sai; `cinto.ts`, o que está em cada botão; `grupos.ts`, o jeito de cada um, que é por onde a teia age. Poder novo precisa dos dois primeiros e do grupo.
  - `armadura.ts`: o efeito sempre ligado do peito e do elmo.
  - `estados.ts`: Queimando, Abalado, Preso e o que acontece quando se juntam.
  - `dano.ts`: quem fere quem, crítico e Queimando. `projeteis.ts`: flechas e fogo. `zonas.ts`: áreas que ficam no chão.
  - `mundo.eventos`: o que aconteceu no último passo. O cliente usa para efeitos; as regras não dependem disso.
  - Sorteio só com `sortear(mundo)`, nunca `Math.random()`: a mesma semente repete a mesma partida.
- `packages/itens`: o catálogo e as contas dos itens. Não guarda nada e não sabe de rede.
  - `catalogo/*.json`: peças, atributos, materiais, consumíveis e o texto das habilidades. `catalogo.ts` confere tudo ao abrir e recusa id repetido ou campo errado, dizendo onde.
  - `forca.ts`: **o único lugar** que transforma peças em números. `item.ts`: o que é um item e o sorteio de relíquias. `saque.ts`: o que cada inimigo deixa. `oficina.ts`: custos. `maestria.ts`: níveis de 1 a 100.
- `packages/arvore`: a teia de builds em dados. Não guarda nada e não sabe de rede.
  - `teia/`: `conteudo.ts` é o que há em cada região e quais estão abertas, `efeitos.ts` são as peças dos efeitos e o texto delas, `teia.ts` põe tudo no lugar e acha caminhos.
  - `textos.ts`: o que o Charles pode reescrever. `escolhas.ts`: o que dá para pegar e devolver. `entalhes.ts`: os entalhes. `feitos.ts`: o que rende pontos. `conta.ts`: o que se guarda, os pedidos e os custos.
  - Mudou ou tirou um ponto? Aumente `VERSAO_DA_ARVORE`: o que sumiu volta para a pessoa gastar.
- `packages/mapas`: as receitas dos mapas, o gerador e quem confere se dá para chegar a tudo. `prontos/*.json` é o resultado; não edite à mão. `fenda.ts` monta a Fenda de Caça a partir de uma semente: o servidor manda só a semente, e o navegador monta a mesma.
- `packages/historia`: diário, conversas, contratos e criação de personagem. `textos/*.json` são os textos que o Charles pode mudar. `achar.ts`: onde se acha cada poder. `poderes.ts`: os achados e as teclas. `jornada.ts` são contas puras: recebe um fato e responde o diário novo.
- `packages/rede`: o que viaja entre o navegador e o servidor, em bytes. `comandos.ts` não confia em nada do que lê. `fotos.ts`: o mundo em um passo. Campo novo no jogador ou evento novo sem lugar aqui não compila.
- `apps/server`: o servidor. Só atende este computador. `partida.ts`: quando o mundo anda e o que cada um recebe, sem saber do Colyseus. `sala.ts` e `servidor.ts`: a ligação. `jogar.ts`: o `npm run dev`.
  - `conta/contas.ts`: **o único lugar** que cria, move ou destrói item, material e prata. Tudo passa por `executar(conta, chave, …)`, em uma transação: a mesma chave nunca faz duas vezes. `conta/banco.ts`: as tabelas.
  - `aventuras.ts`: leva o que acontece na luta (abate, queda, consumível) para a conta, e a roupa da conta para a luta.
  - `mundoAberto.ts`: todos os mapas abertos e quem anda neles: portais, Faróis, coleta, diário, prêmios e fendas. O que o banco recusar passa por `garantir`, que tenta de novo.
  - `testes/aventureiro.ts`: um robô que joga o Ato 1 inteiro. Se `ato1.test.ts` falhar, alguém não consegue terminar a história.
  - O progresso fica em `dados/jogo.sqlite`, fora do Git. Para testar sem mexer nele, ligue com a variável `PROGRESSO` apontando para outro arquivo.
- `packages/arte`: gera as imagens do estilo Anime fora do jogo, a partir de modelos em código. O resultado vai para o Git.
  - `folhas.ts`: a lista de tudo o que é gerado. `modelo.ts` e `desenhar.ts`: formas e pixels.
  - `heroi/`: `esqueleto.ts` e `poses.ts` valem para todos; `comEspada.ts`, `comArco.ts` e `comCajado.ts` são os movimentos de cada arma; `guardiao.ts`, `cacador.ts` e `arcanista.ts` são as peças de cada linha; `roupa.ts` junta tudo. `rato.ts`, `espantalho.ts` e `desertor.ts`: os inimigos; o desertor usa o esqueleto do herói. `efeitos/`: flechas, fogo, escudos e Barreira. `icones.ts`: os da barra de habilidades. `iconesDeItens.ts`: os da bolsa, provisórios até o Charles escolher a arte dos equipamentos. `interface/`: retratos, corujas, pedra, molduras e números. `cenario/`: chão, muros, cercas e plantas. `nanquim/`: a tinta dos poderes, que `gerarNanquim.ts` desenha à parte. `teia/`: a mesa, as peças e os sinais da teia, e as medidas que o cliente usa. `janelas/`: a pedra das janelas, o menu, os materiais e os sinais, que `gerarJanelas.ts` desenha à parte.
  - O chão e as sombras são os da arena das regras. Se ela mudar, um teste falha e diz o que rodar.
- `apps/client`: só desenha e lê os controles. Nunca decide regra.
  - `rede/`: `previsao.ts` adianta o próprio jogador com as mesmas regras; `vista.ts` é o mundo que o desenho e a interface leem, montado com as fotos; `partida.ts` junta os dois; `ligacao.ts` fala com o servidor.
  - `janelas/`: a interface nova. `arte.ts` carrega a pedra, `comum.ts` é o que as janelas dividem (moldura, cartão que segue o mouse, arrastar), `hud.ts` é o que fica em volta da luta, `bolsa.ts`, `poderes.ts` e `opcoes.ts` são as janelas. `contas.ts`, `tamanhos.ts` e `guardadas.ts` são contas puras, com teste. Elas só pedem: quem decide é o servidor. Só uma abre por vez, e quem cuida disso é `main.ts`. Sozinho na partida, a janela aberta pausa o jogo, a não ser que a opção diga que não.
  - `bolsa/`: a oficina e a loja. `conta.ts` guarda o que o servidor contou e repete pedidos sem resposta; `textos.ts` são contas puras, com teste; `janela.ts` abre, fecha e desenha. `achados.ts`: as relíquias no chão.
  - `mundo/`: o que se faz fora da luta. `alvos.ts` decide o que a tecla G faz e para onde o diário aponta; `dialogo.ts`, `diario.ts`, `mapaGrande.ts` e `criacao.ts` são as janelas.
  - `teia/`: a janela da teia. `rascunho.ts` são contas puras: acende na hora, pede ao servidor e volta atrás se ele recusar. `mesa.ts` desenha, `camera.ts` anda e aproxima, `janela.ts` junta tudo.
  - `luz/`: a hora do dia, as luzes e o clima. `hora.ts` e `clima.ts` são contas puras; `fontes.ts` acha os lampiões de cada mapa; `sombreado.ts` é o pedaço de sombreador que tudo usa para receber luz. Cada lote de sprites diz como recebe (`luz`); o que fica por cima de tudo usa `propria`.
  - `poderes/`: o desenho dos poderes e a arena deles, sem servidor. `motor/receitas.ts` diz como cada um aparece, em dados; `motor/pecas.ts` são as peças, `motor/motor.ts` as toca e `motor/semelhanca.ts` acha duas iguais. `desenho.ts` só liga o que as regras contam às receitas. `palco.ts` são as ferramentas, `figuras.ts` os desenhos prontos, `bancada.ts` a página de testes. `ritmo.ts` decide quando a tela inteira pode virar tinta, e tem teste. `lente.ts` é a tela de papel; `tintas.ts` carrega a arte. `roteiro.ts` são as cenas que tocam sozinhas, `pincel.ts` pinta pixels na hora.
  - `som/`: os sons dos poderes, feitos em código. Não há arquivo de áudio.
  - `passadas.ts`: quanto cada inimigo já andou e para onde está virado, só para o desenho.
  - `boneco/`: junta as camadas do que cada um veste, fora da página, em um Web Worker.
  - `projecao.ts`: conversão entre o chão (metros) e a tela (pixels de arte).
  - `arte/imagens/`: as imagens geradas e o `guia.json`, que diz onde está cada quadro. Não edite à mão.
  - `quadros.ts`: escolhe o quadro do herói e dos inimigos pelo que as regras dizem. O corte aparece no passo do dano.
  - `arte/`: carrega as imagens. `efeitos.ts`, `barra.ts` e `sombra.ts` desenham na hora o rastro, a poeira, os números, as barrinhas e as sombras.
  - `sprites.ts`: desenha muitos sprites de uma vez, por instâncias. `marcas.ts`: avisos e áreas no chão.
  - `interface/`: retrato, alvo, mapa e barra. Só lê a vista. `zoom.ts`, `medidor.ts`, `alvo.ts` e `situacao.ts` são contas puras, com teste; o resto mexe na página, e só quando um valor muda. O mouse passa por tudo. As medidas das peças vêm de `packages/arte/src/interface/medidas.ts`.

## Decisões fixas

- Navegador no computador, com teclado e mouse. Celular é decisão futura.
- TypeScript em tudo; Three.js no cliente (`WebGLRenderer`); Node.js com Colyseus no servidor; PostgreSQL e Redis quando houver servidor.
- Visual em pixel art 2D isométrica, no estilo Anime (`docs/superpowers/specs/2026-12-30-estilo-anime-design.md`): 1 metro = 24×12 pixels no chão e 29 de altura, com zoom inteiro.
- Azul-esverdeado `#2bbcb4` é o Sopro e o jogador; `#ff5a36` é perigo, e nada do jogador usa. Cenário e roupas não usam essas cores.
- "Você é o que veste e o que aprendeu": sem classe e sem nível de personagem. Os poderes se acham e se escolhem; a arma diz quais combinam, e as botas dão a esquiva.
- Combate de ação com hordas. O servidor decide dano, morte e saque a partir da fase 2.
- Monstros dropam relíquias quebradas, e artesãos as restauram.
- Uma pessoa faz o jogo, com IA. O escopo só cresce quando a fase atual passa no teste.
- Nomes, povos e regras são originais. Não copie nomes, arte ou personagens de outras obras.

## Regras do código

- Nomes e comentários em português, sem acento nos nomes.
- Nunca use Ctrl em atalhos: Ctrl+W fecha a aba.
- Inimigos sempre por instâncias, sem um objeto separado para cada um. O enxame segue um mapa de direções compartilhado.
- Todo ataque forte de inimigo tem aviso visível no chão.
- Regra nova em `packages/sim` começa pelo teste.
- Teste no navegador antes de dizer que algo está pronto, e diga o que não deu para verificar.
- Um commit local ao fim de cada passo. Não publique no GitHub sem o Charles pedir.
