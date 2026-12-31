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

- [x] Testes: esfera de 1 m tem 34 ± 1 pixels de largura; girar 45° leva uma peça de +z para o meio da tela; `dobrar` mantém o tamanho dos ossos e respeita o polo; o PNG gravado e lido volta igual; PNG cortado e PNG sem paleta dão erro
- [x] Ver falhar, escrever, ver passar, commit

### Tarefa 2: o herói

**Arquivos:** criar `src/heroi/{esqueleto,poses,roupa}.ts`, `src/folha.ts`, `src/gerar.ts`, `testes/heroi.test.ts`; saída em `apps/client/src/arte/imagens/`.

**Entrega:**
- Quadros por direção, nesta ordem: `parado` 8, `correr` 64 (8 rumos do passo em relação à mira × 8 quadros), `golpe0` 5, `recolher0` 2, `golpe1` 5, `recolher1` 2, `corte` 5, `recolherCorte` 2, `danca` 2, `carga` 2
- `guia.json`: por folha, `{ larguraDoQuadro, alturaDoQuadro, colunas, linhas, ancoraX, ancoraY, porDirecao, variacoes, animacoes: { nome: [inicio, quantos] } }`
- `npm run arte -- heroi` refaz só o herói
- Dois golpes que varrem de lado a lado: `golpe0` da direita para a esquerda e `golpe1` de volta, porque é isso que as regras acertam. Substitui o golpe de cima para baixo do estudo
- Correr para trás tem quadros próprios, com o pano soprado para o lado certo. O documento falava em inverter o passo

- [x] Testes: em toda pose, os dois pés ficam no chão ou acima dele e os ossos mantêm o tamanho; correndo, o pé de apoio anda para trás em relação ao rumo; no quadro 2 de cada golpe a espada aponta para a frente (até 65° de diferença)
- [x] Olhar as oito direções, a corrida e os golpes ampliados e corrigir antes de seguir; commit

### Tarefa 3: o rato

**Arquivos:** criar `src/rato.ts`; mudar `src/gerar.ts`.

**Entrega:** por direção, `parado` 4, `correr` 8, `preparar` 2, `bote` 2, `caido` 3; três paletas de pelo na mesma folha (`variacoes: 3`).

- [x] Teste: as três paletas têm o mesmo tamanho e só mudam as cores do pelo
- [x] Olhar ampliado, corrigir, commit

### Tarefa 4: no jogo

**Arquivos:** criar `apps/client/src/arte/{carregar,folha}.ts`, `apps/client/src/quadros.ts`, `apps/client/testes/{quadros,tela,carregar}.test.ts`; mudar `projecao.ts`, `tela.ts`, `sprites.ts`, `arte/assador.ts`, `heroi.ts`, `inimigos.ts`, `auras.ts`, `efeitos.ts`, `main.ts` e `testes/projecao.test.ts`.

**Entrega:**
- `carregarArte(): Promise<Arte>`; erro `ErroDeArte` com o nome da imagem
- `escolherEscala(altura: number): number` em `tela.ts`
- `Folha` ganha `escala` (1,5 na arte antiga) e a forma com paleta; `LoteDeSprites.por(..., variante = 0)`
- `quadroDoGuardiao(jogador, estado): number` e `quadroDoRato(rato, relogio): number`, sem Three.js

- [x] Testes: `escolherEscala` de 1080, 1440, 768 e 400 dá 2, 3, 1 e 1; no passo em que as regras emitem `golpe`, o quadro é o terceiro do golpe, e antes dele não; os oito rumos do passo caem na coluna certa; 2.000 passos com comandos sorteados e trocas de roupa nunca dão um quadro fora da folha; imagem ausente vira `ErroDeArte`
- [x] Jogar no navegador, conferir controles e arte antiga do mesmo tamanho; commit

### Tarefa 5: a arena

**Arquivos:** criar `packages/arte/src/{chao,muros,plantas,objetos}.ts`; mudar `src/gerar.ts`, `apps/client/src/cenario.ts`; apagar do cliente `arte/{chao,blocos,plantas}.ts`.

**Entrega:** chão inteiro em uma imagem; muros e cercas desenhados inteiros e fatiados de metro em metro, para a frente e o fundo continuarem certos; feno; trigo com 4 quadros de vento; árvore e poste do lado de fora. O guia guarda os obstáculos usados.

- [x] Teste: os obstáculos do guia são iguais aos de `ARENA_DE_HALMERE`; se não, a mensagem manda rodar `npm run arte`
- [x] Olhar no jogo: andar atrás e na frente de cada muro, cerca e feno; commit

### Tarefa 6: rastro, poeira e faíscas

**Arquivos:** mudar `apps/client/src/arte/{efeitos,sombra}.ts`, `apps/client/src/efeitos.ts`, `apps/client/src/heroi.ts`.

**Entrega:** rastro em meia-lua com o alcance e a abertura das regras; estrela curta em cada acerto direto; poeira nos passos, na Carga e nas quedas. Nada disso no dano repetido em área.

- [x] Teste: nenhum pixel do rastro passa do alcance do golpe
- [x] Olhar no jogo, commit

### Tarefa 7: medir e entregar

- [x] `npm run conferir`; quadros por segundo com 150 e 300 em 1920×1080 e em 1366×768; tamanho das imagens; sem erros
- [x] Atualizar `CLAUDE.md`, `docs/DECISOES.md` e o documento; `graphify update .`; commit

## Revisão final

Feita por um revisor que não viu o trabalho. Corrigido, com teste que falhou antes:

- [x] A Dança acendia até 25 estrelas brancas, 5 vezes por segundo. Agora a estrela só sai na espadada e no Corte que avança, com 12 por vez no máximo
- [x] O trigal acabava dentro da tela em janelas largas. Agora vai até onde a câmera alcança, e só as fileiras de perto balançam

Fica para depois, porque quase não se nota:

- [x] Trocar do Guardião para o Arcanista no mesmo instante do teleporte deixa o rastro do teleporte com a pose errada por 0,3 s
- [x] Voltar para o Guardião, ou recomeçar, logo depois de um golpe interrompido mostra o fim desse golpe por 0,18 s
- [x] Falta um "Carregando" enquanto as imagens chegam, e um limite de tempo se a rede travar
- [ ] `npm run arte -- chao` sozinho, depois de mudar a arena, deixa muros e cercas antigos sem o teste reclamar
- [x] `package.json` aceita Node 22.12, mas `npm run arte` só funciona direto a partir do 22.18
- [ ] A âncora da estrela fica em meio pixel e pode entortar uma linha com zoom 1 ou 3 (suspeita, não vista)

## Decisões tomadas no caminho

| Decisão | Por quê | Custo se estiver errada |
| --- | --- | --- |
| Imagens em `apps/client/src/arte/imagens`, e não em `public/arte` | O navegador nunca mistura guia novo com imagem velha | Mudar uma pasta |
| Cores de pelo a mais guardadas no guia | Um PNG só leva uma paleta | Mudar um campo do guia |
| 97 quadros por direção no herói, e não 76 | Andar para trás e de lado com o pano certo | Imagem um pouco maior (419 kB) |
| A fatia da ponta do muro fica com o que passa da linha | Sem isso, o lado do muro sumia | Uma pedra cobre 1 pixel a mais |
| Estrela só nos golpes de espada separados | O resto acerta sem parar e a tela piscaria | Flecha e fogo ficam sem estrela até serem refeitos |
| Efeitos e números desenhados depois da silhueta | A silhueta tampava o rastro e os números; já era assim antes | Um número por cima da silhueta |
