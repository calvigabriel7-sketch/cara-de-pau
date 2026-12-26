import { parseCards } from '../content-kit';

/**
 * Mais de 500 desafios de citar. Cada linha começa com `a` (Quantas) ou `o` (Quantos) e completa
 * "… você consegue citar?". Só entra o que tem pelo menos uma dúzia de respostas fáceis de conferir.
 */
const DATA = `
> gerais
a profissões|f
a cores, contando os tons|f
a peças de roupa|f
o instrumentos musicais|f
o sobrenomes comuns|f
o nomes de pessoa com a letra A|f
o nomes de pessoa com a letra J|f
o nomes de pessoa com a letra M|f
a partes do corpo humano|f
o móveis de uma casa|f
o objetos que cabem na mão|f
a coisas redondas|f
a coisas que voam|f
o meios de transporte|f
a línguas faladas no mundo|m
o ossos do corpo humano|d
o órgãos do corpo humano|m
a doenças|m
a unidades de medida|m
o elementos químicos|d
o tipos de tecido|m
a ferramentas|f
o materiais de escritório|f
a palavras que terminam em ão|f
a palavras que rimam com amor|m
o verbos terminados em ir|m
a coisas que se compra na farmácia|f
a coisas que se encontra em um hospital|f
o esportes, danças ou lutas que alguém ensina em academia|m
a figuras geométricas|m
> engracadas
a desculpas para não ir a um rolê|f
a desculpas para chegar atrasado|f
a mentiras que os pais contam para as crianças|m
o apelidos carinhosos de casal|f
o jeitos de pedir dinheiro emprestado|m
a coisas que ninguém admite que faz|m
o motivos para terminar um namoro|f
a frases de tio no churrasco|m
a coisas que você faria com um milhão|f
o apelidos para quem é careca|m
o motivos para brigar no grupo da família|f
a coisas que dão vergonha alheia|f
a coisas que irritam no trânsito|f
o presentes ruins de amigo secreto|f
a coisas que você nunca emprestaria|f
a frases que mãe fala|f
a coisas para levar para uma ilha deserta|f
o jeitos de matar o tempo na fila|m
o nomes bons para um cachorro|f
o nomes ruins para um bebê|f
a coisas que somem dentro de casa|f
a cantadas ruins|m
a coisas que se faz escondido no trabalho|f
o jeitos de acordar alguém|f
a coisas para reclamar em um hotel|f
o motivos para ser expulso de uma festa|f
o nomes de banda que não existem|m
o superpoderes inúteis|m
a coisas que você não diria no primeiro encontro|f
a frases de quem já bebeu demais|m
> brasil
o estados do Brasil|f
a capitais brasileiras|f
a comidas típicas brasileiras|f
a praias brasileiras|m
o presidentes do Brasil|m
o rios brasileiros|m
a festas e datas comemorativas brasileiras|f
a gírias brasileiras|f
o ditados populares|m
o pontos turísticos do Brasil|f
a lendas e personagens do folclore|m
o ritmos musicais brasileiros|m
o animais da fauna brasileira|f
a frutas que dão no Brasil|f
o escritores e escritoras do Brasil|m
a cidades do Rio de Janeiro|m
a cidades do estado de São Paulo|f
a cidades da Bahia|m
a cidades de Minas Gerais|m
a cidades de Santa Catarina|m
a cidades do Paraná|m
o bairros da cidade do Rio de Janeiro|m
o bairros da cidade de São Paulo|m
o doces brasileiros|f
a redes de loja brasileiras|m
o bancos que funcionam no Brasil|m
> rs
a cidades do Rio Grande do Sul|f
a cidades da Serra Gaúcha|m
a praias do litoral gaúcho|m
o bairros de Porto Alegre|m
a gírias gaúchas|f
a comidas típicas gaúchas|m
o cortes de carne de um churrasco gaúcho|m
a cidades gaúchas com nome de santo ou santa|m
o músicos e bandas do Rio Grande do Sul|m
o times de futebol gaúchos|m
o jogadores que passaram pelo Grêmio|m
o jogadores que passaram pelo Internacional|m
a coisas que não faltam em um CTG|m
a coisas para fazer em Gramado|m
a cidades da região metropolitana de Porto Alegre|d
o famosos nascidos no Rio Grande do Sul|m
a peças do traje gaúcho e da montaria|d
a marcas e empresas gaúchas|d
a coisas que um gaúcho leva para a praia|f
a expressões de quem está com frio|m
> futebol
o times do Brasil|f
o times da Europa|f
o jogadores da seleção brasileira de qualquer época|f
o jogadores argentinos|m
o técnicos de futebol|m
o estádios brasileiros|m
o goleiros|m
o atacantes que ainda jogam|m
a seleções que já jogaram uma Copa do Mundo|f
o times de São Paulo|m
o times do Nordeste|m
o times da Inglaterra|m
o times da Espanha|m
o times da Itália|m
o jogadores que já passaram pelo Flamengo|m
o jogadores que já passaram pelo Corinthians|m
o jogadores que já passaram pelo Real Madrid|m
o jogadores que já passaram pelo Barcelona|m
a jogadoras de futebol|m
a expressões de narrador de futebol|m
a posições e funções dentro de um time|m
o campeonatos de futebol|m
o ídolos aposentados|f
o jogadores com apelido no lugar do nome|m
o times com vermelho na camisa|m
> esportes
o esportes olímpicos|f
o esportes com bola|f
o esportes que se joga em dupla ou time|f
o esportes de luta|m
o esportes na água|m
o atletas brasileiros fora do futebol|m
o jogadores de basquete|m
o pilotos de Fórmula 1|m
o tenistas|m
a marcas de material esportivo|f
o exercícios de academia|f
o equipamentos esportivos|f
o times da NBA|m
o lutadores de MMA ou boxe|m
o esportes radicais|m
o esportes que não usam bola|f
a coisas que se vê em um ginásio ou estádio|f
o países que já ganharam medalha em Olimpíada|f
o aparelhos e máquinas de uma academia|m
o esportes que dá para praticar na praia|f
a brincadeiras de rua que cansam|f
a provas de atletismo e natação|d
> carros
o modelos de carro|f
a marcas de carro|f
o modelos da Volkswagen|m
o modelos da Fiat|m
o modelos da Chevrolet|m
o modelos da Ford|m
o carros que saíram de linha|m
o SUVs|m
o carros esportivos|m
a picapes|m
o carros elétricos ou híbridos|d
o carros que já foram da sua família ou de amigos|f
o carros com número ou letra solta no nome|m
a marcas de carro de luxo|m
a marcas de carro asiáticas|m
a marcas de carro europeias|m
a cores de carro|f
o carros famosos de filme, desenho ou novela|m
o carros que se via na rua nos anos 90|m
o modelos de Toyota, Honda ou Hyundai|m
> automoveis
a peças de um carro|f
a coisas que se vê no painel|m
a marcas de moto|m
o modelos de moto|d
a placas de trânsito|m
a multas e infrações|m
a coisas que ficam no porta-luvas|f
a coisas que dão problema em carro velho|f
o acessórios para carro|f
a coisas que se faz em um posto de gasolina|f
o tipos de veículo com rodas|f
o serviços de uma oficina|m
o barulhos que um carro faz|m
a coisas que não se deve fazer dirigindo|f
a coisas obrigatórias para tirar a carteira ou rodar em dia|d
a marcas de pneu, óleo ou combustível|d
o veículos usados em obra ou na roça|m
a coisas que se encontra em uma estrada|f
a partes de uma bicicleta|m
o jeitos de ir de uma cidade a outra|m
> marcas
a marcas de roupa ou tênis|f
a marcas de celular ou computador|f
a marcas de chocolate|f
a marcas de refrigerante|f
a marcas de cerveja|f
a marcas de xampu, sabonete ou desodorante|f
a marcas de produto de limpeza|m
a marcas de eletrodoméstico|m
a marcas de bolacha ou salgadinho|f
a marcas de perfume ou maquiagem|m
a marcas de relógio, bolsa ou óculos|m
a redes de fast-food e restaurante|f
a redes de supermercado|m
a lojas de shopping|f
a marcas de brinquedo|m
a marcas de café, leite ou iogurte|m
a marcas de sorvete|m
a marcas com animal no logotipo|m
a marcas que viraram nome da coisa|m
a marcas brasileiras|m
a marcas com vermelho no logotipo|m
o aplicativos de entrega, transporte ou banco|f
a companhias aéreas|m
a marcas de margarina, maionese ou molho|m
> paises
o países da Europa|f
o países da América|f
o países da África|m
o países da Ásia|m
o países com a letra A|m
o países com a letra B|m
o países com a letra C|m
o países com a letra M|m
o países com a letra P|m
o países com a letra S|m
o países que falam espanhol|m
o países com praia bonita|f
o países com vermelho na bandeira|m
o países com azul na bandeira|m
o países com estrela na bandeira|m
o países que são ilhas|m
o países com nome curto, de até cinco letras|m
o países frios|m
o países que terminam em ia|m
a moedas do mundo|m
o países que já sediaram Copa ou Olimpíada|m
o países para onde você viajaria amanhã|f
a nacionalidades|f
o países que você sabe a capital|m
> cidades
a cidades dos Estados Unidos|f
a cidades da Itália|m
a cidades da França, Espanha ou Portugal|f
a capitais da Europa|m
a cidades com praia|f
a cidades com a letra S|f
a cidades com a letra C|f
a cidades com a letra P|f
a cidades com nome de santo|f
a cidades com mais de um milhão de habitantes|m
a cidades da América do Sul fora do Brasil|m
a cidades da Ásia|m
a cidades que aparecem em filme|m
a cidades brasileiras que não são capital|f
a cidades com nome de duas palavras|f
a cidades com metrô|m
a cidades com time de futebol famoso|m
a cidades turísticas|f
a cidades da África ou da Oceania|d
a cidades onde você já dormiu|f
a cidades frias|m
a cidades com nome engraçado|m
> geografia
a capitais do mundo|m
a montanhas, serras e cordilheiras|m
o rios do mundo|m
o desertos, ilhas e arquipélagos|m
a ilhas|m
o acidentes geográficos, como baía e península|d
o vulcões, lagos ou cachoeiras famosos|d
o mares e oceanos|m
o fenômenos da natureza|f
a palavras usadas na previsão do tempo|f
o pontos turísticos do mundo|f
a coisas que se vê em um mapa|m
a árvores e plantas|f
a flores|f
a pedras e minerais|m
a bandeiras que você sabe descrever|m
o parques, florestas e reservas|d
a coisas que se encontra na Amazônia|m
a coisas que se encontra no deserto|m
a coisas que se encontra no fundo do mar|f
> historia
o personagens históricos|f
a guerras, revoltas e revoluções|m
o reis, rainhas e imperadores|m
o inventores e cientistas|m
a invenções que mudaram o mundo|f
o presidentes ou governantes de outros países|m
a civilizações e povos antigos|d
o deuses de qualquer mitologia|m
o filósofos, pintores ou escritores antigos|m
o fatos da história do Brasil|m
a coisas que não existiam há 30 anos|f
a coisas que não existiam há 100 anos|f
a coisas que seus avós usavam|f
a armas antigas|m
a profissões que quase não existem mais|m
o monumentos e construções históricas|m
o exploradores, piratas e navegadores|d
o personagens da Bíblia|m
a coisas que havia em um castelo|m
o brinquedos de antigamente|f
a roupas e acessórios de época|m
> animais
o animais com a letra C|f
o animais com a letra P|f
o animais com a letra G|m
o animais com a letra T|m
a raças de cachorro|f
o animais marinhos|f
a aves|f
o insetos e outros bichos pequenos|f
o animais que botam ovo|f
o animais perigosos|f
o animais de fazenda|f
o animais que vivem na África|f
o felinos|m
o répteis e anfíbios|m
o peixes|m
o animais com rabo comprido|m
o animais noturnos|m
o animais que cabem na palma da mão|f
o animais mais pesados que você|f
o animais com chifre, tromba ou casco|m
o barulhos de animal|f
o animais listrados ou manchados|m
o bichos que alguém teria em casa|f
o animais famosos de filme ou desenho|f
o animais que não voam nem nadam|f
> comidas
a frutas|f
a verduras e legumes|f
o doces e sobremesas|f
o sabores de pizza|f
o sabores de sorvete|f
o queijos|m
o temperos e molhos|m
a massas|m
a carnes e cortes|m
a comidas de festa infantil|f
a comidas de festa junina|f
a coisas que se come no café da manhã|f
a coisas que se come com a mão|f
o pratos com arroz|m
o pratos com ovo|f
o recheios de pastel ou tapioca|f
a comidas japonesas, árabes ou chinesas|m
a comidas italianas|m
a comidas amarelas|m
a comidas vermelhas|m
a frutas com a letra M ou P|m
a coisas que se põe na churrasqueira|f
o ingredientes de um hambúrguer caprichado|f
a coisas para passar no pão|f
a comidas que dão bafo|f
a comidas que você não come de jeito nenhum|f
a coisas que se compra na padaria|f
> bebidas
a bebidas sem álcool|f
o sucos de fruta|f
o drinques e coquetéis|m
o tipos de café|m
o chás|m
a bebidas quentes|m
a bebidas geladas|f
a coisas que se bebe na praia|f
a bebidas com álcool|f
a coisas que se mistura com leite|f
a coisas que se põe em uma vitamina|f
a bebidas de festa|f
a bebidas doces|f
o recipientes para beber|m
a coisas que curam ressaca, segundo o povo|m
a combinações de suco com duas frutas|f
a bebidas que criança gosta|f
a bebidas típicas de algum lugar|d
a coisas que se pede no bar|f
o motivos para tomar água|m
> filmes
o filmes brasileiros|m
o filmes de super-herói|f
o filmes de terror|m
o filmes de animação|f
o filmes da Disney ou da Pixar|f
o filmes de comédia|f
o filmes de ação|f
o filmes com continuação|f
o filmes românticos|m
o filmes com animal|m
o vilões de filme|m
o filmes com uma palavra só no título|m
o filmes com número no título|m
o filmes que fazem chorar|m
a princesas e heroínas de filme|f
o super-heróis|f
o filmes que se passam no espaço ou no futuro|m
o filmes que ganharam Oscar|d
o filmes baseados em livro|m
o filmes de quando você era criança|f
a frases famosas de filme|d
o filmes com carro, avião ou navio|m
o personagens de Harry Potter ou Star Wars|m
> series
a séries|f
o desenhos animados|f
a novelas|f
o personagens do Chaves e do Chapolin, contando atores e bordões|m
o personagens de Os Simpsons|m
o personagens da Turma da Mônica|m
a séries de comédia|m
a séries de crime ou mistério|m
a séries com médico, advogado ou policial|m
o reality shows|f
o programas de auditório ou de domingo|m
o personagens de Friends, contando os secundários|d
o apresentadores de TV|f
o personagens de desenho com bicho falante|f
a séries brasileiras|m
o programas infantis|m
o vilões e vilãs de novela|m
a séries com mais de cinco temporadas|d
o canais de TV|f
o animes|m
o personagens de Pokémon ou Dragon Ball|m
o jornalistas e repórteres|m
a séries que você já terminou|f
> musicas
a músicas de sertanejo|f
a músicas de funk ou pagode|f
a músicas de rock|m
a músicas em inglês|f
a músicas de criança|f
a músicas de Natal, São João ou carnaval|m
a músicas com nome de mulher|m
a músicas com a palavra amor|f
a músicas com cor no título|d
a músicas brasileiras dos anos 80 ou 90|m
a músicas de axé ou forró|m
a músicas de novela, filme ou desenho|m
a músicas que tocam em casamento|m
a músicas para cantar no karaokê|f
o estilos de música|f
o hinos de time ou de país|d
a músicas sobre festa ou bebida|f
a músicas sobre fim de namoro|f
a músicas com saudade, coração ou beijo na letra|f
a músicas que falam de carro ou estrada|d
a músicas que todo mundo sabe a coreografia|m
a músicas que grudam na cabeça|f
> artistas
a duplas sertanejas|f
a cantoras brasileiras|f
o cantores brasileiros|f
o cantores e cantoras de outros países|f
a bandas de rock|f
o atores brasileiros|f
a atrizes brasileiras|f
o atores e atrizes de Hollywood|f
o humoristas|m
o cantores de pagode ou samba|m
o funkeiros e rappers|m
o grupos e bandas dos anos 90 ou 2000|m
o pintores, escultores ou arquitetos|d
o escritores do mundo|m
o artistas que usam nome artístico|m
o artistas que já morreram|m
o artistas com uma palavra só no nome|m
o DJs, produtores ou instrumentistas|d
o artistas da Bahia ou do Nordeste|m
o artistas que você já viu ao vivo|m
a cantoras de pop|f
o artistas que fizeram novela e música|d
> celebridades
o influenciadores digitais|f
o famosos com a letra L|m
o famosos com a letra A|m
o famosos casados ou que já foram casados entre si|m
o famosos que são pais ou filhos de famosos|m
o ex-BBBs|m
o famosos carecas|m
o famosos ruivos ou de cabelo colorido|m
o famosos com mais de 60 anos|m
o milionários e bilionários|m
o famosos com tatuagem|m
a modelos e misses|d
o famosos que você convidaria para jantar|f
o famosos que você não aguentaria por uma hora|f
o atletas que viraram celebridade|m
o chefs, médicos ou especialistas da TV|d
o famosos portugueses, argentinos ou espanhóis|d
o casais famosos da ficção|m
o famosos conhecidos pelo apelido|m
a celebridades que já fizeram comercial|m
o famosos que você seguiria só para falar mal|f
> tecnologia
o aplicativos de celular|f
a redes sociais e aplicativos de conversa|f
o aparelhos que precisam de tomada|f
o aparelhos que usam pilha ou bateria|f
a partes de um computador|m
o sites|f
a empresas de tecnologia|m
a coisas que o celular substituiu|f
a palavras em inglês usadas em informática|m
a coisas que se faz com inteligência artificial|m
o emojis que você consegue descrever|f
a coisas que se conecta por Bluetooth ou wi-fi|m
o programas de computador|m
a tecnologias que já ficaram velhas|m
o serviços de streaming de vídeo, música ou jogo|m
a coisas que dá para pagar pelo celular|f
o golpes de internet|m
o motivos para a internet cair|m
a configurações do celular|m
o robôs e computadores da ficção|d
a coisas que se faz antes de dormir com o celular|f
o tipos de arquivo ou extensão|d
> jogos
o jogos de tabuleiro ou de mesa|m
o jogos de videogame|f
o personagens de videogame|m
o jogos de cartas|m
a brincadeiras de criança|f
o jogos de celular|f
o consoles e computadores de jogo|m
o jogos de futebol, corrida ou luta|m
o personagens de Mario, Sonic ou outros clássicos|m
o jogos de tiro ou de sobrevivência|m
a coisas que se diz jogando baralho ou truco|m
o jogos que se joga com bola|f
o brinquedos de parque ou praça|m
a profissões e papéis de RPG|d
o jogos que acabam em briga|m
o jogos que dá para jogar na praia|f
o brinquedos de criança|f
o prêmios de parque, rifa ou bingo|m
o itens que se coleta em um jogo|m
o jogos que dá para jogar só com papel e caneta|d
o motivos para virar a mesa de jogo|f
o jogos com número ou contagem|d
`;

export const CHALLENGES = parseCards('duvido', DATA).map((c) => {
  const [who, ...words] = c.text.split(' ');
  if (who !== 'a' && who !== 'o') throw new Error(`Desafio sem "a" ou "o": ${c.text}`);
  return { ...c, text: `${who === 'a' ? 'Quantas' : 'Quantos'} ${words.join(' ')} você consegue citar?` };
});
