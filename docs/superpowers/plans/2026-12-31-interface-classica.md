# Interface Clássica: plano

**Objetivo:** trocar a barra provisória pela interface Clássica.

**Design:** `docs/superpowers/specs/2026-12-31-interface-classica-design.md`. A amostra em `apps/client/estudos/interface` é a referência de aparência.

**Caminho:** `packages/arte` gera as peças como imagens; `apps/client/src/interface/` monta a página com elas. O que decide fica em contas puras, com teste; o que mexe na página só obedece.

**Regras de todas as tarefas:** `packages/sim` não muda. Nada da interface usa `#ff5a36`. O mouse passa por toda a interface. Zoom sempre inteiro. Só mexer na página quando um valor muda.

## Riscos a conferir

- Recomeçar no meio de uma recarga não pode acender o botão. (Tarefa 2)
- Trocar de roupa com recarga correndo também não. (Tarefa 2)
- Vida 0,3 mostra 1, não 0. (Tarefa 2)
- Dois inimigos colados na mira: o alvo não fica pulando entre eles. (Tarefa 2)
- Recomeçar com um alvo na tela: ele some, não fica um inimigo da partida antiga. (Tarefa 2)

## Tarefa 1: imagens

- [x] Teste `packages/arte/testes/interface.test.ts`: retratos sem buraco dentro do aro e todos diferentes; o vão das barras está vazio onde o jogo desenha; algarismos e teclas não se repetem; nada usa a cor do perigo
- [x] `packages/arte/src/interface/`: `medidas.ts` (exportado como `@segundo-sopro/arte/interface`), `retratos.ts`, `coruja.ts`, `pedra.ts`, `letras.ts`
- [x] Folhas `retratos`, `corujas`, `placa`, `molduras`, `quadros`, `aro`, `algarismos`, `teclas`

## Tarefa 2: contas, em `apps/client/src/interface/`

- [x] `zoom.ts`: `escolherZoom(largura, altura)`, `alvoAoLado(largura, zoom)`
- [x] `medidor.ts`: `seguirRastro(rastro, quanto, segundos)`, `fraseDoMedidor(valor, maximo, extra)`, `forcaDoPerigo(vida)`
- [x] `alvo.ts`: `criarAlvo()` com `atualizar(mundo, segundos)` e `limpar()`
- [x] `situacao.ts`: `situacaoDoBotao(jogador, botao)` e `criarVoltas()` com `atualizar(jogador)` e `limpar()`

## Tarefa 3: página

- [x] `pecas.ts` (recortes e números), `quadros.ts`, `botoes.ts`, `mapa.ts`, `dica.ts` e `luta.ts`
- [x] `index.html`, `estilo.css`, `main.ts`, `mostrador.ts`, `conjuntos.ts`; tela de queda
- [x] Apagar `apps/client/src/habilidades.ts` e `apps/client/estudos`

## Tarefa 4: prova

- [x] `npm run conferir`; quatro janelas do design; 144 quadros por segundo com 300 inimigos; morrer e recomeçar; revisão por quem não escreveu
- [x] `CLAUDE.md`, `DECISOES.md`, situação no design
- [ ] Juntar ao `main` só depois de o Charles jogar e gostar
