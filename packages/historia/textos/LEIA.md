# Os textos do jogo

Pode mudar qualquer frase destes arquivos sem mexer em código. Salve e recarregue a página.

- `moradores.json`: quem mora em Halmere e o que diz. `falas` é o que a pessoa fala em um dia comum, uma por conversa. `depois` troca essas falas quando uma missão acaba ou uma escolha é feita; vale a última da lista que servir.
- `missoes.json`: as missões, na ordem. Cada passo tem o `texto` que aparece no diário e, quando é uma conversa, as `falas`. Uma fala que começa com `nome:` é dita por outra pessoa (`antigo:`, `voce:`).
- `mundo.json`: a abertura, as frases dos Sussurros, os nomes dos elites e os contratos.
- `poderes.json`: o que se lê sobre cada poder: o tipo, o que faz, o truque e a pista de onde se acha. Mudar a pista não muda o lugar: ele fica em `src/achar.ts`.

Não mude os campos `id`, `com`, `alvo`, `depoisDe` e `mapa`: são eles que ligam o texto ao jogo. Se algum sair do lugar, o teste `npm test` diz qual.
