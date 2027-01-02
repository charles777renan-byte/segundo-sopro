# Fase 4A: o primeiro jogável

**Situação:** o Charles liberou em 31/12/2026 ("Fase 4 e peças: sim"), sem ter jogado as fases 2 e 3. Os detalhes técnicos ficaram por conta de quem constrói. Ramo `halmere`, tirado de `itens`. O `main` não muda até ele jogar. O conteúdo de partida, com números que são proposta, está em `docs/conteudo/`.

## O que é

A primeira meia hora do jogo, do zero: criar o personagem, acordar no Farol de Halmere, conversar, caçar em três mapas, coletar, restaurar a primeira relíquia, escolher o que dizer a Mariel e vencer o Carrasco no fundo de uma fenda.

## O que entra e o que fica para depois

| Entra agora | Fica para depois |
| --- | --- |
| Halmere, Trigais do Rei, Moinhos Quebrados e Bosque da Divisa | Os outros quatro mapas: os portais aparecem fechados por barricada |
| Rezadeira, Lobo, Capitão, Sussurro e Choro distante; cinco modificadores de elite | Gélido, Espelhado, Faminto, Velado e Lembrado |
| Mineração e Colheita; a Gorete na cidade | As outras profissões |
| Humanos e Kharu | Aelim, Nahari, Dorrak e Thalim |
| Ato 1, com diário e a escolha de Mariel | Mercado, grupo, chat, Memórias da Terra |
| Fenda de Caça com oito salas e três níveis, e o Carrasco | As outras quatro salas e os outros tipos de fenda |
| Item vestido aparece no boneco, em camadas | Formatos novos de equipamento, que ele ainda vai aprovar |

A árvore de builds segue sem aprovação e não entra. Nada da fase 5.

## Mapas

- **Um arquivo por mapa** em `packages/mapas/plantas/`, em JSON, que dá para ler e mudar. `npm run mapas` gera o mapa pronto, confere e grava uma imagem para olhar. O servidor e o navegador leem o mesmo arquivo pronto, então nunca discordam de onde há parede.
- **Mapas ligados por portais,** e não um continente contínuo: escolha do Charles.
- O chão é uma grade de 1 metro com o tipo de terreno. Casas, árvores e muros são objetos com lugar e tamanho. O trigo alto não se atravessa: é ele que desenha os caminhos.
- **Conferência:** todo ponto, portal, acampamento e coleta se alcança a pé a partir de cada portal.
- O navegador desenha só os pedaços perto da câmera.

## Regras

- **Acampamentos.** Os inimigos vigiam o lugar deles, acordam quando alguém chega perto e desistem de quem foge para longe. Acampamento limpo volta em 4 minutos, nunca com alguém a menos de 30 metros.
- **Quem está longe de todos os jogadores não gasta conta:** só acorda quando alguém se aproxima.
- **Morte:** a alma volta ao último Farol visitado, com 10% de durabilidade a menos no que vestia. A cidade é segura.
- **Tecla G** conversa, colhe, entra em fenda e acende Farol. Portal se atravessa andando.
- **Todo ataque forte tem aviso no chão.** Os choros atravessam paredes e somem depois de 12 metros.

## Servidor

Uma sala só cuida de todos os mapas abertos. Cada mapa é um mundo à parte, que anda quando há alguém nele. Trocar de mapa não refaz a ligação. A fenda é um mundo novo, feito de uma semente, que some quando fica vazio. Mais gente no mesmo mapa já funciona: é a mesma partida da fase 2.

## História em arquivos

Falas, missões e a escolha ficam em `packages/historia/textos/`. O Charles pode mudar qualquer texto sem mexer em código. O servidor guarda onde cada um está; o navegador só mostra.

## Boneco em camadas

Corpo, cabelo, botas, peito, capa, elmo e arma são imagens separadas, cada uma com a cor e a profundidade de cada pixel. O navegador junta as que estão em uso quando a roupa muda. Só carrega o que aparece.

## Provas

- `npm run conferir` inteiro, com testes novos.
- Todo ponto e portal alcançável; mil fendas sorteadas, todas com caminho até o chefe.
- Um robô que joga o Ato 1 do começo ao fim, pelo servidor.
- Trinta minutos com um jogador e um robô passando por tudo.
- 60 quadros por segundo com 150 inimigos.
- Revisão por um agente que não escreveu o código.

## Pendências da fase 3, fechadas em 31/12/2026

- **Partida longa:** uma hora simulada, com um robô caçando e usando a oficina. Cada passo custou 0,04 ms do começo ao fim, e a memória ficou em 18 MB.
- **Desempenho depois das correções:** em 1920×1080, sem limite de quadros, 99% deles em até 1,2 ms com 150 e com 300 inimigos; o pior levou 5,6 ms.
- **Fechar o terminal no X:** com a janela de verdade. O servidor avisou o jogador, gravou tudo e fechou o arquivo inteiro.
