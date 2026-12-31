# Amostra do estilo Anime: plano

> **Para quem executa:** feito nesta sessão, tarefa por tarefa (superpowers:executing-plans). Os quadrados marcam o andamento.

**Meta:** o herói do Guardião, o rato e a arena no estilo Anime, jogáveis, sem mudar nenhuma regra.

**Arquitetura:** `packages/arte` gera as imagens fora do jogo e grava PNG com paleta mais um guia (`guia.json`). O cliente lê o número da cor de cada pixel e pinta pela paleta na placa de vídeo. A arte antiga continua com a escala dela e é ampliada 1,5 vez, o que dá na tela o mesmo tamanho de hoje.

**Tecnologia:** TypeScript direto no Node, Three.js, Vitest. Nada novo para instalar.

**Documento:** `docs/superpowers/specs/2026-12-30-estilo-anime-design.md`

## Regras para todas as tarefas

- Trabalhar no ramo `estilo-anime`. `packages/sim` não muda.
- 1 metro = 24×12 pixels no chão e 29 de altura. Zoom inteiro, `round(altura / 540)`, mínimo 1.
- Azul-esverdeado `#2bbcb4` só para o Sopro; `#ff5a36` só para perigo; forro do casaco em vinho.
- Direção `d` de 0 a 7: o modelo gira `d × 45°`; 0 olha para +z, igual a `linhaDaDirecao`.
- Nomes e comentários em português, sem acento nos nomes.
- Gerar tudo em cerca de 1 minuto, com 9 processos no máximo.

## Pontos de atenção

1. Uma imagem não carrega: aparece um aviso que diz isso, e não uma tela preta (tarefa 4).
2. PNG cortado ou de outro tipo: o leitor recusa com erro claro, sem mostrar lixo (tarefa 1).
3. A arena muda nas regras e o chão desenhado fica velho: um teste falha e manda rodar `npm run arte` (tarefa 5).
4. Ataque segurado, andar para trás e trocar de roupa no meio: o quadro escolhido existe sempre (tarefa 4).
5. Janela baixa ou monitor grande: o zoom continua inteiro e pelo menos 1 (tarefa 4).

---

### Tarefa 1: o gerador

**Arquivos:** criar `packages/arte/{package.json,tsconfig.json}`, `src/{vetores,modelo,desenhar,material,png}.ts`, `testes/{desenhar,png}.test.ts`; mudar os scripts `tipos` e `arte` em `package.json`.

**Entrega:**
- `vetores.ts`: `V3`, `Base`, `base`, `em`, `rumo`, `mover`, `inclinar`, `virar`, `tombar`, `apontar`, `dobrar(a, c, l1, l2, polo): { meio, fim }`
- `modelo.ts`: `class Modelo { grupo(k); cone(m, a, b, ra, rb); ovo(m, base, raios); caixa(m, base, meia, raio); carimbo(c) }`
- `material.ts`: `Material`, `material(linha, 'tons do escuro ao claro', extra?)`, `hex(cor): number`
- `desenhar.ts`: `desenhar(modelo, giro, area: { largura, altura, ancoraX, ancoraY }): Desenho`, com `Desenho = { cores: Int32Array /* -1 vazio */, fundo: Float32Array }`
- `png.ts`: `escreverPng({ largura, altura, indices, paleta }): Uint8Array` e `lerPng(bytes): Promise<Imagem>`; o índice 0 é o vazio

- [ ] Testes: esfera de 1 m tem 34 ± 1 pixels de largura; girar 45° leva uma peça de +z para o meio da tela; `dobrar` mantém o tamanho dos ossos e respeita o polo; o PNG gravado e lido volta igual; PNG cortado e PNG sem paleta dão erro
- [ ] Ver falhar, escrever, ver passar, commit

### Tarefa 2: o herói

**Arquivos:** criar `src/heroi/{esqueleto,poses,roupa}.ts`, `src/folha.ts`, `src/gerar.ts`, `testes/heroi.test.ts`; saída em `apps/client/src/arte/imagens/`.

**Entrega:**
- Quadros por direção, nesta ordem: `parado` 8, `correr` 64 (8 rumos do passo em relação à mira × 8 quadros), `golpe0` 5, `recolher0` 2, `golpe1` 5, `recolher1` 2, `corte` 5, `recolherCorte` 2, `danca` 2, `carga` 2
- `guia.json`: por folha, `{ larguraDoQuadro, alturaDoQuadro, colunas, linhas, ancoraX, ancoraY, porDirecao, variacoes, animacoes: { nome: [inicio, quantos] } }`
- `npm run arte -- heroi` refaz só o herói
- Dois golpes que varrem de lado a lado: `golpe0` da direita para a esquerda e `golpe1` de volta, porque é isso que as regras acertam. Substitui o golpe de cima para baixo do estudo
- Correr para trás tem quadros próprios, com o pano soprado para o lado certo. O documento falava em inverter o passo

- [ ] Testes: em toda pose, os dois pés ficam no chão ou acima dele e os ossos mantêm o tamanho; correndo, o pé de apoio anda para trás em relação ao rumo; no quadro 2 de cada golpe a espada aponta para a frente (até 65° de diferença)
- [ ] Olhar as oito direções, a corrida e os golpes ampliados e corrigir antes de seguir; commit

### Tarefa 3: o rato

**Arquivos:** criar `src/rato.ts`; mudar `src/gerar.ts`.

**Entrega:** por direção, `parado` 4, `correr` 8, `preparar` 2, `bote` 2, `caido` 3; três paletas de pelo na mesma folha (`variacoes: 3`).

- [ ] Teste: as três paletas têm o mesmo tamanho e só mudam as cores do pelo
- [ ] Olhar ampliado, corrigir, commit

### Tarefa 4: no jogo

**Arquivos:** criar `apps/client/src/arte/{carregar,folha}.ts`, `apps/client/src/quadros.ts`, `apps/client/testes/{quadros,tela,carregar}.test.ts`; mudar `projecao.ts`, `tela.ts`, `sprites.ts`, `arte/assador.ts`, `heroi.ts`, `inimigos.ts`, `auras.ts`, `efeitos.ts`, `main.ts` e `testes/projecao.test.ts`.

**Entrega:**
- `carregarArte(): Promise<Arte>`; erro `ErroDeArte` com o nome da imagem
- `escolherEscala(altura: number): number` em `tela.ts`
- `Folha` ganha `escala` (1,5 na arte antiga) e a forma com paleta; `LoteDeSprites.por(..., variante = 0)`
- `quadroDoGuardiao(jogador, estado): number` e `quadroDoRato(rato, relogio): number`, sem Three.js

- [ ] Testes: `escolherEscala` de 1080, 1440, 768 e 400 dá 2, 3, 1 e 1; no passo em que as regras emitem `golpe`, o quadro é o terceiro do golpe, e antes dele não; os oito rumos do passo caem na coluna certa; 2.000 passos com comandos sorteados e trocas de roupa nunca dão um quadro fora da folha; imagem ausente vira `ErroDeArte`
- [ ] Jogar no navegador, conferir controles e arte antiga do mesmo tamanho; commit

### Tarefa 5: a arena

**Arquivos:** criar `packages/arte/src/{chao,muros,plantas,objetos}.ts`; mudar `src/gerar.ts`, `apps/client/src/cenario.ts`; apagar do cliente `arte/{chao,blocos,plantas}.ts`.

**Entrega:** chão inteiro em uma imagem; muros e cercas desenhados inteiros e fatiados de metro em metro, para a frente e o fundo continuarem certos; feno; trigo com 4 quadros de vento; árvore e poste do lado de fora. O guia guarda os obstáculos usados.

- [ ] Teste: os obstáculos do guia são iguais aos de `ARENA_DE_HALMERE`; se não, a mensagem manda rodar `npm run arte`
- [ ] Olhar no jogo: andar atrás e na frente de cada muro, cerca e feno; commit

### Tarefa 6: rastro, poeira e faíscas

**Arquivos:** mudar `apps/client/src/arte/{efeitos,sombra}.ts`, `apps/client/src/efeitos.ts`, `apps/client/src/heroi.ts`.

**Entrega:** rastro em meia-lua com o alcance e a abertura das regras; estrela curta em cada acerto direto; poeira nos passos, na Carga e nas quedas. Nada disso no dano repetido em área.

- [ ] Teste: nenhum pixel do rastro passa do alcance do golpe
- [ ] Olhar no jogo, commit

### Tarefa 7: medir e entregar

- [ ] `npm run conferir`; quadros por segundo com 150 e 300 em 1920×1080 e em 1366×768; tamanho das imagens; sem erros
- [ ] Atualizar `CLAUDE.md`, `docs/DECISOES.md` e o documento; `graphify update .`; commit
