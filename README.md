# Cara de Pau

Uma coleção de jogos para a roda inteira com um celular só: impostor, dedução, blefe, desafios e festa. Feita para churrasco, viagem e praia: depois da primeira visita, funciona sem internet.

**Jogar:** https://calvigabriel7-sketch.github.io/cara-de-pau/

- 25 jogos, de 2 a 24 pessoas:
  - **Impostor:** Clássico, com Pista, Invisível, Identidades Misturadas, Mímica, Desenho Coletivo, História Sabotada, Misterioso, Caos e Roleta.
  - **Perguntas e respostas:** Tá Sabendo?, com sete modalidades (Quiz Clássico, Passa a Vez, Duelo, Tudo ou Nada, Relâmpago, Sobrevivência e Quiz em Equipes).
  - **Dedução social:** Cidade Dorme, Local Secreto, Pergunta Diferente, Sabe Demais e Duas Facções.
  - **Desafios e blefe:** Duvido!, Palavra Proibida, Quem Sou Eu? e Telefone Sem Fio.
  - **Festa:** Eu Nunca, Verdade ou Desafio, Quem É Mais Provável? e Escolha Impossível.
  - **Entre amigos:** Conhece Teus Amigos?
- Mais de 2.000 perguntas de conhecimento em 24 categorias, com quatro níveis e explicação.
- Mais de 1.300 palavras e milhares de perguntas, desafios, frases e identidades em português.
- Regras ajustáveis em cada jogo, com conjuntos prontos (Casual, Rápido, Competitivo) e as últimas escolhas guardadas.
- Conteúdo da turma, grupos salvos, campeonatos, placar e estatísticas.
- Sem cadastro, sem anúncio, sem servidor. Nomes, palavras e placar ficam só no aparelho.

## Instalar no celular

**Android (Chrome):** abra o endereço, toque em **Instalar** na tela inicial do jogo e confirme. Se o botão não aparecer, use o menu de três pontos e **Instalar aplicativo** (ou **Adicionar à tela inicial**).

**iPhone (Safari):** abra o endereço no Safari, toque em **Compartilhar**, escolha **Adicionar à Tela de Início** e confirme em **Adicionar**.

Nos dois casos, abra o jogo uma vez pelo ícone, com internet, e espere aparecer **Pronto para jogar sem internet**. A partir daí pode ligar o modo avião.

## Rodar no computador

Precisa do Node 22 ou mais novo.

```sh
npm install
npm run dev
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | abre o jogo em modo de desenvolvimento (sem o modo offline) |
| `npm test` | testes do motor, do conteúdo e do armazenamento |
| `npm run build` | confere os tipos e gera a versão final em `dist` |
| `npm run preview` | serve a versão final, com o modo offline |
| `npm run test:e2e` | joga partidas inteiras em navegadores de verdade |
| `npm run check` | tudo acima, na ordem do deploy |
| `npm run icons` | redesenha ícones e telas de abertura |

Na primeira vez, os testes de navegação pedem `npx playwright install chromium webkit`. No Windows, os testes do Chrome usam o Edge já instalado.

## Publicar uma atualização

1. Faça a mudança.
2. Escreva as novidades no topo da lista do [CHANGELOG.md](CHANGELOG.md), com o número novo.
3. Rode `npm run release -- patch` (correção), `minor` (novidade) ou `major` (mudança grande). O comando testa tudo e cria o commit.
4. Rode `git push --follow-tags origin main`.

O GitHub testa de novo e só publica se tudo passar. Quem já instalou recebe a versão nova em segundo plano, com o aviso **Versão nova pronta** no início ou depois do resultado, nunca no meio da partida. Os dados do aparelho continuam.

## Continuar o desenvolvimento

Arquitetura, regras, identidade visual e o passo a passo para criar jogos, modos e categorias estão no [CLAUDE.md](CLAUDE.md).
