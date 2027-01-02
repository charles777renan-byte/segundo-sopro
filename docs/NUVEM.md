# Guia para quem trabalha na nuvem

O trabalho pesado (código, desenhos, testes longos e revisões) é feito em uma sessão da nuvem. No computador do Charles fica só o jogo aberto, para ele experimentar. Leia antes o `CLAUDE.md` e o `docs/DECISOES.md`.

## Começar

Precisa do Node.js 22.18 ou mais novo.

| Comando | O que faz |
| --- | --- |
| `npm ci` | Instala as dependências |
| `npm run conferir` | Tipos, testes e versão final. Rode antes de cada commit |
| `npm run arte -- guardiao` | Desenha de novo uma folha. Sem nome, faz todas |
| `npm run boneco` | Desenha de novo as camadas do personagem. Levou de 11 a 22 minutos no computador do Charles |
| `npm run dev` | Liga o jogo em http://localhost:5173 |

Quem muda uma pose em `packages/arte/src/heroi` precisa gerar as folhas `guardiao`, `cacador`, `arcanista` e `desertor` e também as camadas: as duas têm de mostrar os mesmos movimentos.

O servidor só atende o próprio computador. Para testar, use outro arquivo de progresso com a variável `PROGRESSO`. Se um teste passar do tempo com tudo rodando junto, rode aquele arquivo sozinho antes de concluir que há defeito.

## Regras

- **O trabalho pesado é aqui, e não no computador do Charles:** gerar desenhos, a conferência inteira e os robôs que jogam.
- Responda ao Charles em português do Brasil, com linguagem simples.
- Trabalho novo vai em um ramo próprio. O `main` só muda depois de ele jogar e dizer que gostou.
- Teste no navegador e diga o que não conseguiu verificar.
- Não comece a fase 5, nem mercado, grupo, chat ou a árvore de builds, sem ele aprovar.
- Nunca envie senhas, chaves, arquivos `.env`, a pasta `dados/` ou qualquer `.sqlite`: o progresso dele fica só no computador dele.
- Não force envios nem reescreva o histórico.
- Nomes, povos, arte e regras são originais.

## Pendente em 1º de janeiro de 2027

- **Ramo `corrida`:** a corrida no jeito de PoE2, 32% mais lenta, com os inimigos no mesmo ritmo (ver `DECISOES.md`). Os desenhos novos foram gerados na nuvem e estão no ramo `corrida-desenhos`, esperando o Charles ver e aprovar. Gerar tudo levou uns 90 minutos lá. Se a pose mudar, refaça nesta ordem, na raiz do projeto:

  ```
  npm ci
  npm run arte -- guardiao cacador arcanista desertor icones
  npm run boneco
  npm run conferir
  ```

  `icones` entra porque a espada mudou de desenho. Depois: correr no jogo com as três armas, para os oito lados, e uma revisão por quem não escreveu. O Charles ainda não jogou; só junte ao `main` quando ele gostar.
- **Árvore de builds:** aprovada. O design está no ramo `builds`.
- **Som e música:** o jogo ainda é mudo. Foi sugerido a ele, que ainda não respondeu.
