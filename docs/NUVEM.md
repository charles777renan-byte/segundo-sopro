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

- Responda ao Charles em português do Brasil, com linguagem simples.
- Trabalho novo vai em um ramo próprio. O `main` só muda depois de ele jogar e dizer que gostou.
- Teste no navegador e diga o que não conseguiu verificar.
- Não comece a fase 5, nem mercado, grupo, chat ou a árvore de builds, sem ele aprovar.
- Nunca envie senhas, chaves, arquivos `.env`, a pasta `dados/` ou qualquer `.sqlite`: o progresso dele fica só no computador dele.
- Não force envios nem reescreva o histórico.
- Nomes, povos, arte e regras são originais.

## Pendente em 1º de janeiro de 2027

- **Ramo `corrida`:** o corpo olha para onde anda, e a corrida foi refeita. Testado, mas o Charles ainda não aprovou. Falta ver o cajado correndo no jogo, e uma revisão por quem não escreveu.
- **Árvore de builds:** o design existe em um ramo que ficou só no computador dele, e espera a aprovação.
- **Som e música:** o jogo ainda é mudo. Foi sugerido a ele, que ainda não respondeu.
