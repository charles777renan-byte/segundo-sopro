# Fase 2 curta: o jogo com servidor no próprio computador

**Situação:** o Charles aceitou esta versão curta em 31/12/2026 ("Pode começar a curta"). Os detalhes técnicos ficaram por conta de quem constrói. Ramo `rede`; o `main` só muda depois de ele jogar.

## O que é

A mesma arena, com um jogador, mas quem decide é um servidor. Ele roda no computador do Charles. No começo só ele joga; esta é a base para outras pessoas entrarem depois sem refazer tudo.

## O que entra e o que fica para depois

| Entra agora | Fica para antes de abrir o jogo a outras pessoas |
| --- | --- |
| Servidor só em `localhost`, com o Colyseus | Partida de 30 minutos com quatro jogadores |
| Regras com mais de um jogador | Ajuste para internet lenta (120 ms) |
| Movimento do próprio jogador respondendo na hora | Voltar à mesma sala depois de cair a conexão |
| Prova rápida com um segundo jogador simulado | Conta, senha e qualquer coisa na internet |

## Como funciona

1. **O navegador manda comandos,** 60 por segundo, cada um com um número. Nunca manda posição, dano ou vida.
2. **O servidor roda `avancar`** 60 vezes por segundo, com um comando de cada jogador por passo.
3. **O servidor manda fotos do mundo,** 30 por segundo. Cada foto diz o último comando que ele já usou.
4. **O navegador adianta só o próprio jogador.** Ele usa as mesmas regras, em um mundo sem inimigos. Quando chega uma foto, parte dela e repete os comandos que o servidor ainda não tinha visto.
5. **O resto aparece um instante atrás** (uns 50 ms), deslizando entre duas fotos. É isso que deixa os inimigos lisos.

### Regras com mais de um jogador

- Cada jogador tem um `id`. Projétil, zona, fogo, marca e provocação guardam de quem são. O design das builds também vai precisar disso.
- Cada inimigo persegue o jogador vivo mais perto, e só troca se outro estiver bem mais perto. Quem está no meio de um ataque não troca. Provocado, persegue quem o provocou.
- O limite de quem ataca ao mesmo tempo vale por jogador.
- A onda só para quando todos caem. Vencer uma onda devolve uma poção a cada um que está de pé.
- **Com um só jogador, a mesma semente repete a mesma partida de antes.** `partida.test.ts` garante, com valores gravados antes da mudança.

### Servidor

- `apps/server`, em Node, sem compilar. Escuta só em `127.0.0.1:2567`, e só aceita páginas deste computador.
- Comando estranho é consertado ou jogado fora: número que não é número, direção grande demais, comandos demais.
- Faltou comando? O jogador fica parado naquele passo. Sobrou? Os mais velhos se juntam. Ninguém anda mais rápido mandando mais comandos.
- Se ninguém mandar nada por meio segundo, o mundo espera. É o que já acontecia ao trocar de aba.
- Recomeçar e os botões de 50, 150 e 300 viram pedidos ao servidor. Com mais gente na sala, só valem quando todos caíram.

### As fotos

São binárias, feitas à mão, em `packages/rede`. O Colyseus cuida das salas e da ligação. O sincronizador automático dele não é usado: com 300 inimigos mudando a cada passo, uma foto compacta gasta menos.

### Navegador

- O desenho e a interface continuam só lendo. Em vez do mundo das regras, leem uma **vista** com o mesmo formato, montada a partir das fotos.
- Golpe, habilidade, troca e falta de Sopro do próprio jogador aparecem na hora. O que depende dos inimigos, como dano e abate, vem do servidor.
- Se o servidor não responder, a página diz isso e tenta de novo sozinha.

## Passos

- [ ] 1. Regras com mais de um jogador
- [ ] 2. `packages/rede`: comandos e fotos
- [ ] 3. `apps/server`
- [ ] 4. Navegador ligado ao servidor
- [ ] 5. Provas: `npm run conferir`, segundo jogador simulado, desempenho e revisão por um agente que não escreveu o código

## Teste de saída da versão curta

- `npm run conferir` passa, com testes novos para as regras, as fotos e a previsão.
- Um segundo jogador simulado luta na mesma arena, com 150 inimigos, e o servidor mantém os 60 passos por segundo.
- O jogo continua a 60 quadros ou mais com 150 inimigos.
- O Charles joga e não sente diferença em relação a antes.
