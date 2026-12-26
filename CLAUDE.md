# Cara de Pau: guia de desenvolvimento

Party game de blefe em português brasileiro, um celular para a roda toda, 100% offline depois da primeira visita. React, TypeScript, Vite, Zustand e Motion; PWA com Workbox; publicado no GitHub Pages. Não há backend, e nada do jogador sai do aparelho.

Tudo que o usuário lê, os comentários e os nomes de teste são em pt-BR. Identificadores de código são em inglês, exceto valores de domínio (`'classico'`, `'votacao'`).

## Comandos

```sh
npm run dev          # desenvolvimento, sem Service Worker
npm test             # unidade (poucos segundos)
npm run test:e2e     # navegação sobre o build de produção (cerca de 1 min)
npx playwright test modes -g "Mímica"   # só uma parte
npm run check        # tipos + unidade + build + navegação, igual ao deploy
npm run release -- patch|minor|major
```

Os testes de navegação geram `dist` e `dist-anterior` (versão 0.9.0, ponto de partida do teste de atualização). Fotos de cada etapa ficam em `test-results/etapas`: olhe-as depois de mexer em tela.

## Arquitetura

```
src/config/app.ts     nome do jogo, limites de jogadores e prefixo do armazenamento
src/engine/           regras puras: não importa React, store nem navegador
  modes/              um arquivo por modo + registro em index.ts
  match.ts            máquina de estados da partida (funções Match -> Match)
  draw.ts             sorteio de papéis e de conteúdo
  voting.ts           cédulas, soma dos votos, mais votados e empate na última vaga
  outcome.ts          vitória e pontos padrão
  options.ts          configurações: rótulo, opções e quando aparecem
  modifiers.ts        regras do Caos e conflitos entre elas
  clock.ts            relógio por horário real, não por contagem de intervalos
  stats.ts            estatísticas e destaques
src/content/          palavras, perguntas, lugares, ações, histórias, temas, categorias próprias
src/store/            estado e armazenamento no aparelho (Zustand + localStorage)
src/pwa/              Service Worker, instalação, atualização, tela acesa, novidades
src/audio/            sons gerados na hora, sem arquivos
src/ui/               telas (screens/), etapas da partida (match/), componentes, arte e styles.css
tests/unit, tests/e2e
```

O caminho é sempre `ui -> store -> engine`. O motor recebe de fora o sorteador (`Rng`) e a hora (`now`), por isso é testável com semente fixa. A interface avança a partida só por `play((m) => ...)`.

Etapas (`Stage`): `regras`, `revelacao`, `registro`, `mural`, `turnos`, `desenho`, `interrogatorio`, `discussao`, `votacao`, `apuracao`, `chance`, `resultado`. Cada modo usa as que precisa.

## Regras que não podem quebrar

**Segredo.** O segredo só existe no HTML enquanto o dedo segura o folheto. Soltar, minimizar, bloquear ou trocar de aba esconde na hora. Som, vibração, tempo, cor e tamanho por fora são idênticos para todos os papéis. Não existe voltar para o jogador anterior, e recarregar nunca reabre um segredo. `tests/e2e/privacy.spec.ts` compara pixels, sons e vibrações entre papéis; não afrouxe esse teste.

**Quem sabe que mente** recebe `secret.role` ("Você é o impostor"), o maior texto do folheto. A pista, quando existe, vai em `main`, menor. Texto comprido encolhe até caber; `tests/e2e/reveal.spec.ts` confere o tamanho e os cortes em três telas.

**Modos em que ninguém sabe o próprio papel** (Invisível, Pergunta, Misterioso, Facções, História): o texto da revelação não pode sugerir que a pessoa é impostora.

**Vitória padrão.** Dois formatos (`format`). `unica`, o padrão: uma votação só, saem tantos quantos forem os impostores vivos (`vote.slots`), sempre os mais votados, e o grupo só vence se pegar todos. `eliminacao`: sai um por rodada; o grupo vence ao tirar todos, e os impostores ao igualar o grupo em número. Quem não recebeu voto nunca sai para completar a conta. Misterioso e Facções têm `judge` próprio.

**Empate.** Só a última vaga vai a desempate: quem ficou acima dela já está garantido (`vote.kept`), mas ninguém sai nem tem o papel mostrado antes de o desempate acabar. O segundo empate na mesma rodada não tira mais ninguém. Segue a opção `tie`.

**Votação.** `contagem`, o padrão: votos ditos em voz alta e somados na tela (`countVote`, `closeCount`). `digital`: o celular passa em segredo (`cast`). `verbal`: a roda só marca os nomes (`decideAloud`). Com `secretCount`, a tela mostra o máximo possível de impostores, nunca quantos são.

**Pergunta nova por rodada.** O modo que define `renew` troca o conteúdo e refaz a revelação a cada rodada, com os mesmos impostores e só com quem continua na roda. Hoje é o Pergunta Diferente. As rodadas passadas ficam em `match.past`.

**Palpite final.** A palavra nunca aparece antes do palpite.

**Sorteio equilibrado.** Quem está há mais partidas sem papel especial ganha peso, com teto de 3, para não virar previsível.

**Conteúdo 18+** só entra com a chave geral ligada por confirmação, mesmo que a categoria esteja marcada.

**Sem rede.** Nenhuma fonte, imagem, script ou medição externa. Há teste para isso.

## Dados no aparelho

Chaves `cdp:partida`, `cdp:historico`, `cdp:turma`, `cdp:ajustes`, `cdp:categorias`. O prefixo `cdp` **nunca** muda, nem se o jogo trocar de nome.

As migrações da partida e dos ajustes ficam em `src/store/upgrade.ts`; `tests/unit/upgrade.test.ts` abre partidas reais da 1.0.1 (`fixtures/`) e joga até o fim.

Para mudar o formato de um store: aumente a versão passada a `persisted(...)` e acrescente a migração com o número novo (`{ 2: (old) => ({ ...old, novo: valor }) }`). Migração publicada não se edita. Teste com dados da versão anterior.

## Atualização

`registerType: 'prompt'`: a versão nova baixa em segundo plano e espera. O aviso só aparece no início e no resultado; `applyUpdate()` troca e recarrega. Não use `skipWaiting` nem `clientsClaim` automáticos: trocariam arquivos no meio da partida.

"Pronto para jogar sem internet" só aparece depois de `verifyOffline()` achar os arquivos no cache.

`base: './'`: o mesmo build serve em `/cara-de-pau/`, em domínio próprio ou no Capacitor. Não escreva caminhos absolutos. A URL do site faz parte da instalação: mudar o nome do repositório separa quem já instalou dos próprios dados.

## Identidade visual

Literatura de cordel e xilogravura. Os modos são folhetos pendurados num varal, os jogadores são máscaras talhadas (24) e o mascote é um mentiroso de nariz comprido.

- Fontes: Londrina Solid (títulos e botões) e Atkinson Hyperlegible Next (texto). Ambas embutidas.
- Cores só pelas variáveis de `styles.css`: tinta `--ink`, oito papéis (`--amarelo` a `--branco`), `--bg`, `--fg`, `--accent`, `--alert`. Texto sobre papel é sempre `--ink`.
- Temas `noite` e `sol`. O segundo é branco, preto e cor cheia, para ler na areia. Todo par de texto e fundo tem contraste de 4,5 ou mais, com teste.
- Bordas irregulares por `--cut-1/2/3`; textura de goiva por `--chips`. Sem degradê, sem sombra borrada, sem canto arredondado.
- Ação principal embaixo, ao alcance do polegar. Uma por tela.
- `prefers-reduced-motion` e a opção "Animações intensas" precisam continuar valendo.

Componentes comuns: `components/basics.tsx` (tela, botão, folha, confirmação), `HoldCard` (segurar para ver), `People` (escolher pessoas), `Options` (configurações), `Icon`, `ClockView`, `toast`. Na partida, `match/shared.tsx` traz `Stage`, que já inclui regras e saída.

Textos: curtos, falados, segunda pessoa. Diga o que fazer, não como o app funciona.

## Como adicionar palavras e categorias

Em `src/content/words/*.ts`. Uma linha por palavra:

```
> pista vaga, que serve para todas as palavras do bloco
palavra|dificuldade (f, m, d)|palavra parecida|pista média|pista específica
```

Categoria nova é mais um objeto `{ id, name, forbidden, data }` na lista do arquivo; aparece sozinha no app. `forbidden` são palavras comuns do tema usadas pela Dica Proibida. O `id` não muda depois de publicado.

Um bom par permite a mesma dica para os dois lados (Praia / Piscina). Uma boa pista não contém a palavra nem a entrega. Palavras não se repetem entre categorias. `npm test` acusa repetição, pista que vaza e linha malformada.

Os outros conteúdos (`questions.ts`, `places.ts`, `actions.ts`, `stories.ts`, `themes.ts`) explicam o próprio formato no topo do arquivo.

## Como adicionar um modo

1. Crie `src/engine/modes/<id>.ts` exportando uma `ModeDefinition` (contrato comentado em `definition.ts`). Comece copiando o mais parecido: `classico` (palavra), `pergunta` (respostas), `desenho` (canvas), `faccoes` (vitória própria).
2. Acrescente o id em `ModeId` e `BaseModeId` (`types.ts`), o modo em `BASE_MODES` e no grupo certo de `MODE_GROUPS` (`modes/index.ts`).
3. Desenhe a ilustração em `src/ui/art/ModeArt.tsx`.
4. Papel novo: `RoleId` em `types.ts`. Configuração nova: `MatchOptions` e `options.ts`. Etapa nova: `Stage`, `match.ts` e um componente em `ui/match/`, ligado na `MatchScreen`.
5. Liste em `modifiers` só as regras do Caos que fazem sentido. Com três ou mais, o modo entra sozinho no Caos.
6. Testes: um caso em `tests/unit/sim-*.test.ts` (milhares de partidas simuladas) e um em `tests/e2e/modes.spec.ts`.

O TypeScript acusa o que faltar nos passos 2 a 4.

## Versão e publicação

A fonte das novidades é o `CHANGELOG.md`; o app mostra a lista após atualizar. Um teste exige que a versão do `package.json` seja a primeira da lista.

`npm run release -- patch` confere as novidades, muda o número, roda tudo e cria commit e etiqueta. `git push --follow-tags origin main` dispara `.github/workflows/publicar.yml`, que testa de novo e publica a mesma pasta `dist` que testou. Teste vermelho não publica.

O repositório é público: nada de nomes reais, tokens ou arquivos pessoais.

## APK no futuro

O build já é relativo e sem servidor. Com Capacitor: `npx cap init`, `webDir: 'dist'`, `npx cap add android`. Dentro do APK o Service Worker é dispensável, e a atualização passa a ser pela loja ou por um APK novo.

## Limites conhecidos

- iPhone não vibra em páginas web.
- O Safari pode apagar os dados de um site não instalado depois de cerca de 7 dias de uso sem visitá-lo. Instalado na tela de início, não.
- Testes de iPhone aqui usam o WebKit do Playwright, não um aparelho.
