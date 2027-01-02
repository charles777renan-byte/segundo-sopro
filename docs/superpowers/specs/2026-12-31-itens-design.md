# Fase 3: o ciclo de itens

**Situação:** o Charles liberou em 31/12/2026 ("Pode seguir com o que falta"), sem esperar jogar a fase 2. Os detalhes técnicos ficaram por conta de quem constrói. Ramo `itens`, tirado de `rede`. O `main` não muda.

## O que é

Caçar, achar uma relíquia quebrada, restaurar na oficina, vestir e voltar mais forte. Tudo continua salvo depois de fechar o jogo.

## O que entra e o que fica para depois

| Entra agora | Fica para depois |
| --- | --- |
| Graus I e II, do Comum ao Raro | Épico, Lendário e Núcleos |
| Arma, peito, elmo, botas, capa, amuleto e anel | Arte final de cada peça: o Charles ainda vai escolher a amostra |
| Prata, materiais, bolsa e oficina da Gorete | Mercado e troca entre jogadores, senha de conta |
| Maestria de 1 a 100 | Árvore de builds e habilidades alternativas |
| Seis consumíveis | Os que dependem de coleta, Farol e almas expulsas |

## As partes

| Onde | O que faz |
| --- | --- |
| `packages/itens` | O catálogo, em JSON conferido ao abrir, e as contas: força, sorteio, custo, Maestria. Não guarda nada e não sabe de rede |
| `packages/sim` | Ganha `atributos` no jogador e os consumíveis. Continua sem importar nada |
| `apps/server/src/conta` | O único lugar que cria, move e destrói item, material e prata |
| `apps/client/src/bolsa` | A tela de personagem, bolsa e oficina |

## Regras

### Peças

- Arma, peito, elmo e botas nunca ficam vazios, porque deles vêm os sete botões. Capa, amuleto e anel podem ficar.
- As teclas 1, 2 e 3 viram **três conjuntos guardados**. Quem começa ganha as doze peças comuns de Grau I, então os três estilos continuam à mão. Vestir uma peça muda só o conjunto escolhido na janela, que abre no que está em uso.
- Um conjunto comum de Grau I vale exatamente os números que o jogo já tinha.

### Força, em um lugar só

`forcaDoConjunto(peças)`, em `packages/itens`, responde os atributos que as regras usam. Ninguém mais multiplica nada.

- Dano = Grau da arma × qualidade × (1 + atributos de dano). Grau II vale 1,12.
- Vida máxima = 100 × (peito 50%, elmo 25%, botas 25%, cada um pelo Grau e pela qualidade) × (1 + atributos de vida).
- Atributo do mesmo tipo soma. Redução de recarga para em 40% e resistência em 50%.
- Peça com durabilidade zero vale metade, e os atributos dela não contam.
- Só se sorteia atributo que já faz alguma coisa. Os de elites, coleta e peso esperam essas partes existirem.

### Achar

- Inimigo que cai dá prata e material, na hora. Relíquia cai no chão, brilha com a cor da raridade e é pega ao passar perto. Só o dono vê a dele.
- Bolsa cheia (40 lugares): a relíquia fica no chão. Se a partida recomeçar ou a pessoa sair, ela vai para a bolsa mesmo assim.
- Nos botões 50, 150 e 300 ninguém morre, então não há saque nem Maestria.

### Oficina da Gorete

- **Restaurar** gasta material da peça, material de monstro e prata. A Maestria da oficina soma até 10% de qualidade.
- **Consertar** gasta prata e tira um pouco da durabilidade máxima. Cair custa 10% da durabilidade do que se veste.
- **Criar** faz peça Comum ou Incomum só de material. **Desmanchar** devolve parte do material. A loja vende material e consumível.

### Maestria

Sobe com o uso, por família: cada arma, cada linha de armadura e a oficina. Grau II pede Maestria 10 na família.

### Consumíveis, na tecla F

As três poções do Farol continuam de graça a cada partida. Na bolsa, dá para escolher outro consumível para a tecla F; quando ele acaba, F volta à poção do Farol.

## Nada se duplica

- Banco SQLite do próprio Node, no arquivo `dados/jogo.sqlite`, fora do Git. Nada novo para instalar.
- Toda mudança passa por `executar(chave, ...)`: uma transação só, com o pedido gravado junto. Repetir a mesma chave devolve a resposta de antes, sem fazer de novo.
- O item nasce no banco quando é pego, com a chave da partida e do achado.
- Toda prata criada ou gasta fica em um livro. A soma do livro é sempre o que as contas têm.

## Conta, sem senha

Só o Charles joga, neste computador. Abrir o jogo usa a conta `principal`. Abrir de novo em outra aba leva a conta para lá, e a aba antiga avisa. Para testar com duas pessoas: `http://localhost:5173/?conta=ana`.

## Provas

- `npm run conferir` inteiro, com testes novos.
- Um robô que caça, restaura, veste e volta mais forte, pelo servidor de verdade.
- O servidor morto no meio de operações, muitas vezes: nenhum item duplicado, nenhuma prata sem dono.
- Mil pedidos repetidos com queda de ligação.
- Revisão por um agente que não escreveu o código.

**Resultado, em 31/12/2026:** tudo acima passou. O robô no navegador, contra o servidor de verdade, achou, restaurou e vestiu a primeira peça em 53 segundos. Com 150 inimigos, em 1920×1080 e sem limite de quadros, 99% dos quadros em até 1,2 ms, e o pior em 16 ms. A revisão não achou duplicação; achou uma relíquia que se perdia com a bolsa cheia, prata que não aparecia com o jogo pausado e uma janela que travava se o arquivo não gravasse. Os três foram corrigidos, com teste. **Falta o Charles jogar.**
