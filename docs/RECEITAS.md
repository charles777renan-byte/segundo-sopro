# Como criar o efeito de um poder

Cada poder é uma **receita**: uma lista curta, em dados, que junta peças prontas. O motor toca a receita. Código novo só quando falta uma peça, e ela fica para os próximos.

Isto é só o que se vê e se ouve. O que o poder **faz** (dano, recarga, mecânica) fica nas regras: `docs/PODERES.md`.

## Passo a passo

1. Abra a bancada: `npm run dev` e http://localhost:5173/efeitos.html. Escolha um efeito parecido com a ideia e mexa nele.
2. Copie a receita e cole em `apps/client/src/poderes/motor/receitasDeProva.ts`, com outro nome.
3. Diga o `traco`: a peça que é a cara dele, e uma frase. Se não dá para dizer em que ele é diferente, falta ideia, e não número.
4. Quer uma palavra? Ponha em `PALAVRAS`, em `packages/arte/src/nanquim/tinta.ts`, e rode `npm run arte:nanquim`. Uma letra que ainda não existe se desenha em `LETRAS`, ali perto.
5. Se ele precisar de uma cena própria na bancada, ela fica em `motor/cenas.ts`. Sem isso, os momentos tocam em fila.
6. Rode `npm test`. Ele acusa peça ou campo que não existe, receita quase igual a outra e traço repetido.
7. Quando o poder entrar no jogo, a receita vai para `motor/receitas.ts`, e `desenho.ts` diz em que acontecimento cada momento toca.

## Uma receita

```ts
colheita: receita({
  nome: 'Colheita', cor: 'raiz', palavra: 'colheita',
  traco: { peca: 'foice', texto: 'Um corte largo rente ao chão, e espigas caindo' },
  momentos: {
    usou: [
      { peca: 'foice', altura: 0.35, dura: 0.42 },
      { peca: 'corpos', raio: 2, frente: 1.7, para: 0.09, quando: 0.06 },
      { peca: 'som', qual: 'rasgo' },
    ],
  },
})
```

- **`momentos`** acontecem uma vez: usou, bateu, estourou. **`fases`** se repetem a cada quadro enquanto duram: voa, gira, espera. Os nomes são livres.
- **Um número** pode ser parado (`grosso: 8`) ou ir de um valor a outro enquanto a peça vive (`grosso: [13, 1]`). Com `'freia'` no fim, ele chega depressa e pousa.
- **Cores:** vendaval, veu, alvor, brasa, raiz, mare e sopro. O vermelho de perigo não existe aqui de propósito.

## As peças

| Para | Peças |
| --- | --- |
| O golpe | `estouro`, `risco`, `pingos`, `mancha`, `carimbo` (espinhos ou onda), `baforada` |
| O peso dele | `quadrinho` (a tela inteira), `tranco` (câmera), `corpos` (quem apanha para, treme e voa), `palavra`, `som` |
| Pinceladas | `circulo`, `foice`, `raio`, `fita`, `rastro`, `cauda`, `feixe`, `arcos`, `grito`, `descola`, `fiapos`, `chuva`, `funil` |
| No chão | `rachas`, `fenda`, `serra`, `anel`, `espiral`, `floco`, `hachura`, `farpas`, `cerco`, `trilhos` |
| No ar | `dentes`, `estrela`, `cacos`, `rasgo`, `bola`, `juntam`, `figura`, `sombra` |

O que cada uma aceita são os valores de `padrao`, em `motor/pecas.ts`. Além deles, toda peça aceita:

| Campo | O que faz |
| --- | --- |
| `em` | `aqui`, ou `la`: o outro lado de um salto, o fim de um feixe |
| `altura`, `frente`, `dx`, `dy` | Metros acima do chão e à frente; pixels para o lado e para baixo |
| `quando`, `dura` | Segundos de espera e de vida |
| `vira`, `alterna` | Gira em relação ao golpe; troca de lado a cada vez |
| `vezes` | O tamanho é esta parte do raio que as regras dizem. Use sempre que o golpe tiver raio: assim o desenho mostra a área certa |
| `porNivel`, `porVez` | Soma a cada nível de carga, ou a cada repetição |
| `se`, `chance` | Só a partir de um nível, só na 3ª vez, a cada 7, só se o raio for grande, ou por sorte |
| `repete` | A mesma peça de novo: quantas vezes, de quanto em quanto tempo, andando, virando ou encolhendo |
| `aCada` | Em uma fase, de quantos em quantos segundos |
| `peso` | Quanto lugar pede. Com a horda inteira apanhando, quem pede pode não aparecer |

## O que o motor já resolve

A receita não precisa pensar nisto, e não consegue furar:

- **Tela inteira:** uma a cada 2,5 segundos, só para o poder de quem joga. `quadrinho` é um pedido, e pode ser recusado.
- **Opção de reduzir:** em Leve não há tela inteira; em Mínima, também não há palavras nem tranco.
- **Perigo:** os avisos vermelhos sobem por cima da tinta.
- **Volume**, e o som mais baixo para os poderes dos outros.
- **Teto:** 70 desenhos soltos ao mesmo tempo, e até 140 para os de quem joga. As manchas secam, e cabem 60.

## Criar uma peça

Só se nenhuma junção das que existem servir. Ela é uma função em `motor/pecas.ts`, com os valores de fábrica em `padrao`. `agir` acontece uma vez; `desenhar` se pinta a cada quadro, com `m.t` de 0 a 1. Não pergunte qual é o poder. Os controles da bancada e a conferência dos campos aparecem sozinhos.

## Como o teste acha dois iguais

`motor/semelhanca.ts` casa as peças de um com as do outro e dá uma nota de 0 a 100%. Cor, palavra e som não contam. A partir de 72%, o teste falha. Ele também falha se outro poder usa a mesma peça do `traco` com quase os mesmos números. Ele mede desenho, e não gosto: dois poderes que passam ainda podem parecer parentes, e quem decide isso é o Charles.

## Os três de prova

Estão na bancada, e não no jogo.

| Poder | O que pediu |
| --- | --- |
| Passo do Trovão | Só receita |
| Colheita | A peça `foice`. Serve também para Lâmina do Vento |
| Andarilho | A peça `funil` |

Ainda são código, e não receita, só o lobo e a sombra: eles trocam ou copiam o corpo de quem joga. Um poder novo de transformação também vai pedir isso. Bichos e objetos novos (uma pipa, uma árvore que anda) pedem um desenho em `packages/arte` e uma linha em `figuras.ts`.
