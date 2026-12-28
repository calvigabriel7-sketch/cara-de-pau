# Cara de Pau: guia de desenvolvimento

Coleção de jogos presenciais em português brasileiro (impostor, dedução, festa, desafios e amigos), um celular para a roda toda, 100% offline depois da primeira visita. React, TypeScript, Vite, Zustand e Motion; PWA com Workbox; publicado no GitHub Pages. Não há backend, e nada do jogador sai do aparelho.

Tudo que o usuário lê, os comentários e os nomes de teste são em pt-BR. Identificadores de código são em inglês, exceto valores de domínio (`'classico'`, `'votacao'`).

## Comandos

```sh
npm run dev          # desenvolvimento, sem Service Worker
npm test             # unidade (poucos segundos)
npm run test:e2e     # navegação sobre o build de produção (de 2 a 4 min)
npx playwright test modes -g "Mímica"   # só uma parte
SEM_BUILD=1 npx playwright test ...      # repete sem refazer o build, só se `src` não mudou
npm run check        # tipos + unidade + build + navegação, igual ao deploy
npm run release -- patch|minor|major
```

Unidade e navegação ao mesmo tempo disputam o processador e estouram prazos: rode uma de cada vez.

Os testes de navegação geram `dist` e `dist-anterior` (versão 0.9.0, ponto de partida do teste de atualização). Fotos de cada etapa ficam em `test-results/etapas`: olhe-as depois de mexer em tela.

## Arquitetura

```
src/config/app.ts     nome do jogo, limites de jogadores e prefixo do armazenamento
src/engine/           regras puras dos modos de impostor: não importa React, store nem navegador
  modes/              um arquivo por modo + registro em index.ts
  match.ts            máquina de estados da partida (funções Match -> Match)
  draw.ts             sorteio de papéis e de conteúdo
  voting.ts           cédulas, soma dos votos, mais votados e empate na última vaga
  outcome.ts          vitória e pontos padrão
  options.ts          configurações dos modos: rótulo, grupo, opções, conjuntos prontos e quando aparecem
  option-types.ts     formato das configurações, comum a todos os jogos
  modifiers.ts        regras do Caos e conflitos entre elas
  clock.ts            relógio por horário real, não por contagem de intervalos
  stats.ts            estatísticas e destaques
src/games/            os outros jogos, um módulo por pasta
  types.ts            contrato: GameCard, GameState, GameModule
  families.ts         famílias e ordem da coleção na tela inicial
  catalog.ts          fichas de tudo o que se joga e carregamento sob demanda
  engine-kit.ts       sorteio, colocação, nomes e plural, comuns aos motores
  content-kit.ts      leitura dos blocos de conteúdo
  <id>/               card.ts, engine.ts, content.ts, View.tsx, index.ts
src/content/          palavras, perguntas, lugares, ações, histórias, temas, categorias próprias
src/store/            estado e armazenamento no aparelho (Zustand + localStorage)
src/pwa/              Service Worker, instalação, atualização, tela acesa, novidades
src/audio/            sons gerados na hora, sem arquivos
src/ui/               telas (screens/), etapas dos modos (match/), peças dos outros jogos (game/), componentes, arte e styles.css
tests/unit, tests/e2e
```

O caminho é sempre `ui -> store -> engine`. O motor recebe de fora o sorteador (`Rng`) e a hora (`now`), por isso é testável com semente fixa. A interface avança a partida só por `play((m) => ...)`.

**Dois tipos de jogo.** Os modos de impostor (`ModeId`) dividem uma máquina de estados só, em `engine/match.ts`. Os outros (`GameId`) são independentes: cada um tem estado, etapas, vitória e telas próprias. `PlayId` é qualquer um dos dois, e `listing(id)` dá a ficha de qualquer um.

**Uma partida aberta por vez.** `store/table.ts` é a porta única: `startPlay`, `useOpenTable`, `clearTable`. Ela decide entre `store/match.ts` e `store/game.ts`.

**Cada jogo é um arquivo à parte no build**, já guardado pelo Service Worker. A ficha (`card.ts`) fica sempre na memória, então precisa ser leve: não importe conteúdo nem motor nela. Um defeito na tela de um jogo para no `Fence`, em `GameScreen.tsx`, e o resto do app continua.

**Caminho de quem joga:** início (coleção) → ficha → turma, se faltar gente → preparar → jogo → resultado → de novo, outro jogo ou início. Ninguém precisa cadastrar pessoas para ver os jogos.

Etapas dos modos de impostor (`Stage`): `regras`, `revelacao`, `registro`, `mural`, `turnos`, `desenho`, `interrogatorio`, `discussao`, `votacao`, `apuracao`, `chance`, `resultado`. Cada modo usa as que precisa.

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

**Conteúdo 18+** só entra com a chave geral ligada por confirmação, mesmo que a categoria ou o pacote estejam marcados.

**Sigilo nos outros jogos.** Segredo só aparece no `HoldCard`, e o celular passa por uma tela neutra (`Private`, em `game/kit.tsx`). Na noite da Cidade Dorme todos fazem os mesmos toques, inclusive quem não tem poder; `tests/e2e/games-safety.spec.ts` compara pixels, sons e vibrações entre papéis.

**Duvido!** Quem está na vez aumenta a aposta ou duvida de quem apostou por último, nunca de outra pessoa. Quem perde o confronto perde uma vida; sem vidas, sai da ordem. Depois de cada confronto vem pergunta nova. Acaba com um sobrevivente.

**Cidade Dorme.** Proteção vale antes do ataque. A cidade vence sem infiltrados; os infiltrados, ao igualar o resto. Papel que já saiu continua sendo chamado pelo narrador, para ninguém deduzir. As combinações de papéis possíveis saem de `roles.ts`.

**Quem Sou Eu?** A tela inteira são dois botões (`ui/game/Halves.tsx`): a metade de cima é acertou; a de baixo, próximo nome contra o relógio ou passar a vez em uma por pessoa. Dá para acertar sem olhar e com outro dedo apoiado. Nada de voz nem de movimento, e nenhum texto pode dar a entender que o app escuta. Em uma por pessoa, quem passa a vez continua com o mesmo nome na volta seguinte, e a tela de passar o celular nunca mostra nome nenhum. O que a roda responde não passa pela tela: nada de contar perguntas. O nome cresce até o limite do cartão, em pé ou deitado.

**Festa sem pressão.** Beber nunca é regra, e toda pergunta ou desafio pode ser pulado sem castigo. Nada perigoso, humilhante ou que envolva alguém sem que a pessoa tope. Há teste procurando esses termos.

**Sem rede.** Nenhuma fonte, imagem, script ou medição externa. Há teste para isso.

## Dados no aparelho

Chaves `cdp:partida` (modos de impostor), `cdp:jogo` (outros jogos), `cdp:historico` (sessão, estatísticas, campeonatos, turmas), `cdp:turma`, `cdp:ajustes`, `cdp:categorias` e `cdp:proprios` (o que a turma escreveu para os jogos). O prefixo `cdp` **nunca** muda, nem se o jogo trocar de nome.

As migrações da partida, dos outros jogos e dos ajustes ficam em `src/store/upgrade.ts`; `tests/unit/upgrade.test.ts` abre dados reais das versões anteriores (`fixtures/`) e joga até o fim. Mudou o estado de um jogo já publicado? Guarde partidas da versão antiga em `fixtures/` antes de mexer no motor.

Cada jogo guarda as próprias escolhas em `perMode[id]`, só com o que foi mudado. Voltar ao padrão apaga essa entrada e mais nada.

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
- Cada família tem cor, selo e textura próprios (classes `fam-<id>`); a cor do jogo vem de `paper`, na ficha.
- Bordas irregulares por `--cut-1/2/3`; textura de goiva por `--chips`. Sem degradê, sem sombra borrada, sem canto arredondado.
- Ação principal embaixo, ao alcance do polegar. Uma por tela.
- `prefers-reduced-motion` e a opção "Animações intensas" precisam continuar valendo.

Componentes comuns: `components/basics.tsx` (tela, botão, folha, confirmação), `HoldCard` (segurar para ver), `People` (escolher pessoas), `Options` (configurações rápidas, avançadas e conjuntos prontos de qualquer jogo), `Rules`, `After` (o que fazer depois do resultado), `Icon`, `ClockView`, `toast`. Nos modos de impostor, `match/shared.tsx` traz `Stage`, que já inclui regras e saída; nos outros, `game/kit.tsx` traz `Stage`, `Private`, `PlayCard`, `Strip` e `BigClock`.

Textos: curtos, falados, segunda pessoa. Diga o que fazer, não como o app funciona.

## Como adicionar palavras e categorias

Em `src/content/words/*.ts`. Uma linha por palavra:

```
> pista vaga, que serve para todas as palavras do bloco
palavra|dificuldade (f, m, d)|palavra parecida|pista média|pista específica
```

Categoria nova é mais um objeto `{ id, name, forbidden, data }` na lista do arquivo; aparece sozinha no app. Quem já tem o app só a recebe ligada se uma migração dos ajustes fizer isso (veja `V2_CATEGORIES` em `upgrade.ts`). `forbidden` são palavras comuns do tema usadas pela Dica Proibida. O `id` não muda depois de publicado.

Um bom par permite a mesma dica para os dois lados (Praia / Piscina). Uma boa pista não contém a palavra nem a entrega. Palavras não se repetem entre categorias. `npm test` acusa repetição, pista que vaza e linha malformada.

Os outros conteúdos (`questions.ts`, `places.ts`, `actions.ts`, `stories.ts`, `themes.ts`) explicam o próprio formato no topo do arquivo. O dos jogos de `src/games` fica no `content.ts` de cada um: `> pacote` abre um bloco, `texto|nível` é uma carta, `{outro}` e `{nome}` viram alguém da roda.

## Como adicionar um jogo

1. Acrescente o id em `GameId` (`games/types.ts`) e em `GAME_IDS` e `FAMILIES` (`games/families.ts`).
2. Crie `src/games/<id>/` com `card.ts`, `engine.ts`, `content.ts`, `View.tsx` e `index.ts`. Comece pelo mais parecido: `eununca` (cartas), `duvido` (turnos e eliminação), `cidade` (papéis secretos), `telefone` (celular passando).
3. O motor são funções `estado -> estado`, com `rng` e `now` de fora. A última etapa é sempre `'resultado'`, com `outcome` preenchido; jogo sem disputa deixa `winners` e `ranking` vazios.
4. Ligue a ficha e o carregamento em `games/catalog.ts` e desenhe a ilustração em `ui/art/PlayArt.tsx`.
5. Configurações entram em `options` da ficha, com `group`; as que ficam à vista, em `quick`. Tela de configuração não precisa de código.
6. Testes: partidas sorteadas com `runMany` (`tests/unit/games-kit.ts`), um piloto em `tests/e2e/games-kit.ts` e um caso em `games.spec.ts`. `games.test.ts` já confere ficha, configurações e conteúdo de qualquer jogo novo.

## Como adicionar um modo de impostor

1. Crie `src/engine/modes/<id>.ts` exportando uma `ModeDefinition` (contrato comentado em `definition.ts`). Comece copiando o mais parecido: `classico` (palavra), `pergunta` (respostas), `desenho` (canvas), `faccoes` (vitória própria).
2. Acrescente o id em `ModeId` e `BaseModeId` (`types.ts`), o modo em `BASE_MODES` (`modes/index.ts`) e na família certa em `games/families.ts`.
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
