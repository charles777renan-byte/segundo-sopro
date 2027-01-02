# Como criar um tipo de arma

Espada, arco e cajado são conteúdo de teste. As regras não contam com eles: um teste (`apps/server/testes/armaNova.test.ts`) põe uma lança inventada em `ARMAS` e confere que ela luta, troca, viaja pela rede, veste e aceita poderes. **Que armas o jogo vai ter é escolha do Charles.**

## Nas regras

Um registro no fim de `ARMAS`, em `packages/sim/src/armas.ts`:

| Campo | O que é |
| --- | --- |
| `nome`, `curto`, `golpe` | Como ela aparece nas telas, no meio de uma frase, e o nome do ataque básico |
| `familia` | A família dela no catálogo de itens, que é também a da Maestria |
| `jeito` | `corte`, `flecha` ou `brasa`: o que acontece na luta e como o corpo se mexe |
| `tracos` | O que os poderes perguntam: `deLonge`, `umaMao`. Sem traço, ela usa os poderes que servem em qualquer arma |
| O resto | Dano, tempos, empurrão, e alcance e abertura no corte ou velocidade no tiro |

Ela entra no fim porque a ordem é a dos bytes na rede. Nenhuma regra pergunta o nome da arma: pergunta o jeito ou os traços. Um jeito novo de bater (um chicote, um martelo que carrega) pede uma parte nova em `atacarComArma`, em `acoes.ts`, e os movimentos dele.

## No resto

- **Peças:** uma linha por Grau em `packages/itens/src/catalogo/pecas.json`. O catálogo recusa uma família que nenhuma arma tem.
- **Desenho:** o ícone, a arma na mão (`packages/arte/src/boneco/camadas.ts` e `heroi/roupa.ts`) e os movimentos (`boneco/desenharParte.ts`). O TypeScript aponta cada lugar que falta.
- **Teia:** opcional. Sem uma região com o nome dela, valem as correntes.
- **Habilidades próprias:** opcionais, em `DA_ARMA`, em `equipamento.ts`.
- **Arca do começo:** opcional, em `PECAS_DO_COMECO`, no catálogo, e uma opção na missão `acordar`.
