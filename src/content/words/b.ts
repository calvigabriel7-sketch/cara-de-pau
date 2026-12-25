import type { RawCategory } from '../parse';

export const PARTE_B: RawCategory[] = [
  {
    id: 'esportes', name: 'Esportes', forbidden: ['jogar', 'treino', 'atleta', 'ganhar', 'bola'],
    data: `
> Tem bola
Vôlei|f|Futevôlei|Tem rede|Corta e bloqueia
Basquete|f|Handebol|Altura ajuda|Enterra
Tênis|m|Beach tennis|Todos viram a cabeça juntos|Pontua de quinze em quinze
Pingue-pongue|m|Badminton|Rápido e leve|Mesa verde no meio
Golfe|d|Beisebol|Caminha-se muito|Dezoito buracos
Futebol americano|m|Rúgbi|Muito choque|Tem show no intervalo da final
Boliche|m|Bocha|Usa sapato emprestado|Strike
Sinuca|f|Bilhar|Clima de bar|Encaçapa
Polo aquático|d|Nado artístico|Cansa duas vezes|Gol dentro da piscina
> Combate
Boxe|f|MMA|Soa um gongo|Só vale soco
Judô|f|Jiu-jitsu|Começa com reverência|Ippon
Capoeira|m|Caratê|Parece dança|Berimbau dita o ritmo
Esgrima|d|Arco e flecha|Muito elegante|Roupa branca e espada fina
Sumô|m|Luta livre|Peso é vantagem|Empurra para fora do círculo
Queda de braço|f|Cabo de guerra|Decide aposta de bar|Cotovelo na mesa
> Na água ou perto dela
Natação|f|Hidroginástica|Touca obrigatória|Borboleta e costas
Surfe|f|Bodyboard|Espera-se muito|Precisa de onda e parafina
Remo|d|Canoagem|Todos no mesmo ritmo|Vai de costas para a chegada
Mergulho|m|Apneia|Silencioso|Cilindro nas costas
Stand up paddle|m|Caiaque|Exige equilíbrio|Prancha com um remo só
Vela esportiva|d|Windsurfe|Depende do vento|Já deu muita medalha ao Brasil
> Velocidade e altura
Fórmula 1|f|Kart|Barulho de motor|Troca de pneu em dois segundos
Skate|f|Patins|Começou na rua|Rayssa Leal
Ciclismo|m|Triatlo|Muita perna|Camisa amarela do líder
Maratona|f|Meia-maratona|Quarenta e dois|Número no peito e bolha no pé
Salto com vara|d|Salto em altura|Decola|Colchão enorme na chegada
Paraquedismo|f|Asa-delta|Frio na barriga|Alguém precisa ter dobrado direito
Escalada|m|Rapel|Não olhe para baixo|Magnésio na mão
Bungee jump|f|Tirolesa|Preso por um elástico|Pula da ponte e volta
Hipismo|d|Turfe|A dupla tem quatro patas a mais|Salta obstáculos montado
Esqui|f|Snowboard|Montanha abaixo|Neve e bastões
Patinação no gelo|d|Hóquei no gelo|Bonito, mas cai muito|Lâmina no pé
Curling|d|Trenó olímpico|Ninguém entende a regra|Varrem na frente da pedra
> Mais corpo do que placar
Ginástica artística|f|Ginástica rítmica|Nota dos jurados|Rebeca Andrade
Musculação|f|Crossfit|Dor no dia seguinte|Supino e série de dez
Ioga|f|Pilates|Respiração|Postura do cachorro olhando para baixo
Corrida de rua|f|Caminhada|Só precisa de tênis|Domingo cedo com kit e medalha
Pular corda|m|Bambolê|Brincadeira que cansa|Salta sem sair do lugar
Levantamento de peso|m|Arremesso de peso|Grito e pó branco|Barra acima da cabeça
Xadrez|m|Dama|Silêncio e raciocínio|Protege o rei
Peteca|m|Frescobol|Popular em Minas|Tem penas
Dardo|m|Tiro esportivo|Mira|Alvo na parede do bar
`,
  },
  {
    id: 'futebol', name: 'Futebol', forbidden: ['futebol', 'bola', 'campo', 'gol', 'jogador'],
    data: `
> Acontece na partida
Pênalti|f|Falta|Prende a respiração|Onze metros
Escanteio|m|Lateral|Todo mundo vai para a área|Bandeirinha no canto
Impedimento|m|Mão na bola|Difícil de explicar|Linha traçada na tela
Cartão vermelho|f|Cartão amarelo|Mais cedo para o chuveiro|Sobe do bolso do juiz
VAR|f|Bandeirinha de campo|Demora e irrita|Desenha um quadrado no ar
Gol contra|f|Frango|Vergonha total|Marca para o adversário
Gol de bicicleta|f|Voleio|Lindo e raro|De costas, no ar
Acréscimos|d|Prorrogação|Quem ganha acha muito|Plaquinha com número
Intervalo|d|Aquecimento|Hora do banheiro|Quinze minutos
Barreira|d|Paredão|Protegem-se com as mãos|Fica a nove metros e quinze
Drible|m|Caneta no adversário|Deixa alguém no chão|Garrincha era mestre
Cabeceio|d|Cobertura|Sem usar os pés|Testa na redonda
> Gente do jogo
Goleiro|f|Zagueiro|Diferente dos outros dez|Usa luvas
Artilheiro|m|Meia|Aparece na hora certa|Marca mais que todos
Técnico|m|Auxiliar|Culpado de tudo|Gesticula na beira
Gandula|d|Maqueiro|Corre e não aparece|Devolve rápido se estiver perdendo
Torcida organizada|f|Sócio-torcedor|Canta sem parar|Faixa e bateria
Capitão|d|Camisa dez|Braçadeira|Ergue a taça
Narrador|m|Comentarista|Vive de garganta|Estica uma vogal por meio minuto
Pelé|f|Garrincha|Majestade|Mil e tantos, camisa dez
Neymar|f|Vini Jr.|Divide opiniões|Rolou na Copa de 2018
Marta|f|Formiga|Rainha|Seis vezes a melhor do mundo
Ronaldo Fenômeno|f|Romário|Cabelo inesquecível|Cascão em 2002
Messi|f|Maradona|Baixinho genial|Enfim ganhou em 2022
Cristiano Ronaldo|f|Mbappé|Vaidoso|Siuuu
> Competição e lugar
Copa do Mundo|f|Eurocopa|Para o país|De quatro em quatro anos
Libertadores|f|Sul-Americana|Altitude e catimba|Glória eterna
Rebaixamento|f|Lanterna|Terror de dezembro|Série B espera
Maracanã|f|Mineirão|Já coube muita gente|Templo no Rio
Vestiário|d|Banco de reservas|Conversa séria|Cheiro de pomada
Sete a um|f|Maracanazo|Ninguém quer lembrar|Alemanha em 2014
Clássico|m|Decisão|Não tem favorito|Rivais frente a frente
> Fora do profissional
Pelada|m|Futsal|Toda quarta à noite|Quem perde sai
Chuteira|f|Caneleira|Calça e amarra|Tem travas
Álbum de figurinhas|f|Bafo|Febre de Copa|Troca as repetidas
Bolão|m|Cartola|Todo mundo vira especialista|Palpite na firma
Camisa do time|f|Bandeira do time|Presente de aniversário|Usada na segunda depois da vitória
Churrasco pós-jogo|m|Terceiro tempo|Melhor parte para muitos|Cerveja e desculpas pela derrota
Golzinho de chinelo|m|Gol a gol|Infância na rua|Par de Havaianas vira trave
Estádio lotado|m|Bar com telão|Barulho enorme|Ola nas arquibancadas
Transferência|d|Empréstimo|Negócio milionário|Janela que abre e fecha
Grito de campeão|m|Olé|Preso na garganta|Sai depois do apito final
`,
  },
  {
    id: 'filmes', name: 'Filmes e séries', forbidden: ['filme', 'série', 'ator', 'assistir', 'personagem'],
    data: `
> Clássico de Hollywood
Titanic|m|Pearl Harbor|Choro garantido|Cabia mais um na porta
Matrix|m|A Origem|Você duvida de tudo|Pílula vermelha ou azul
Jurassic Park|f|King Kong|Deu errado, claro|Dinossauros no parque
Star Wars|f|Star Trek|Confusão de família|Sabre de luz
O Poderoso Chefão|f|Scarface|Ninguém recusa a proposta|Máfia e cabeça de cavalo
Forrest Gump|m|Náufrago|Conta tudo num banco|Caixa de chocolates
De Volta para o Futuro|f|O Exterminador do Futuro|Muda o passado|DeLorean
E.T.|f|Alien|Visita de longe|Telefone, casa
Tubarão, o filme|d|Piranha|Duas notas de medo|Vamos precisar de um barco maior
Rocky|d|Karatê Kid|Superação|Sobe a escadaria correndo
Indiana Jones|d|A Múmia|Aventura e poeira|Chapéu, chicote e medo de cobra
> Fantasia e heróis
Harry Potter|f|Percy Jackson|Escola diferente|Cicatriz na testa
O Senhor dos Anéis|f|O Hobbit|Caminhada longa|Um só para todos governar
Homem-Aranha|f|Demolidor|Vive pendurado|Vizinhança e teia
Batman|m|Homem de Ferro|Rico e triste|Sai à noite em Gotham
Coringa|m|Pennywise|Ri de nervoso|Dança na escada
Vingadores|f|Liga da Justiça|Muita gente reunida|Estalar de dedos
Avatar|m|Pocahontas|Tudo azul|Pandora
Crepúsculo|f|Drácula|Triângulo amoroso|Vampiro que brilha
Piratas do Caribe|m|Peter Pan|Navios|Jack Sparrow
> Animação
Shrek|f|A Bela e a Fera|Fora do padrão|Verde, mora no pântano
O Rei Leão|f|Mogli|Traição na família|Hakuna matata
Toy Story|f|Os Sem-Floresta|Ganham vida escondidos|Ao infinito e além
Procurando Nemo|f|Moana|Pai preocupado|Peixe perdido
Frozen|f|Valente|Pais não aguentam mais a música|Irmãs e gelo
Divertida Mente|m|Soul|Terapia para crianças|Emoções com cor
Os Incríveis|f|Quarteto Fantástico|Família nada normal|Sem capas
Up: Altas Aventuras|d|Wall-E|Triste em dez minutos|Casa com balões
> Coisa nossa
Tropa de Elite|f|Carandiru|Cheio de frases repetidas|Pede para sair
Cidade de Deus|f|Central do Brasil|Orgulho nacional|Dadinho é o caramba
O Auto da Compadecida|f|Lisbela e o Prisioneiro|Só sei que foi assim|Chicó e João Grilo
Ainda Estou Aqui|f|O Agente Secreto|Emocionou lá fora|Fernanda Torres
Chaves|f|Chapolin|Reprisa desde sempre|Mora num barril
Avenida Brasil|f|Vale Tudo|Parou o país|Carminha
A Grande Família|d|Sai de Baixo|Domingo não, quinta|Agostinho e Lineu
> Maratona no sofá
Friends|m|How I Met Your Mother|Amigos num café|Sofá laranja
Breaking Bad|f|Narcos|Professor muda de ramo|Química azul
Game of Thrones|f|A Casa do Dragão|Não se apegue|O inverno está chegando
Stranger Things|f|Dark|Anos oitenta e bicicletas|Mundo invertido
Round 6|f|Jogos Vorazes|Brincadeira mortal|Boneca que canta
La Casa de Papel|f|Lupin|Assalto demorado|Macacão vermelho e máscara de Dalí
The Office|m|Brooklyn Nine-Nine|Olham para a câmera|Papel e chefe sem noção
Grey's Anatomy|d|House|Não acaba nunca|Hospital com muito romance
Black Mirror|d|Além da Imaginação|Dá medo do celular|Tecnologia dando errado
`,
  },
  {
    id: 'musica', name: 'Música', forbidden: ['música', 'cantar', 'som', 'ouvir', 'show'],
    data: `
> Dá para tocar
Guitarra|f|Baixo|Coisa de roqueiro|Precisa de amplificador
Piano|m|Teclado|Pesado de mudar|Preto e branco
Bateria|f|Percussão|O vizinho odeia|Dois pauzinhos
Violino|m|Violoncelo|Difícil no começo|Apoia no queixo
Cavaquinho|f|Ukulele|Pequeno e animado|Tem no samba
Flauta doce|m|Gaita de boca|Trauma da escola|Sopra e tampa buracos
Pandeiro|m|Tamborim|Vai na mão|Couro e platinelas
Saxofone|m|Trompete|Tem fama de sedutor|Dourado e curvo
Berimbau|d|Harpa|Uma corda só|Cabaça e arame
Triângulo|d|Agogô|Parece fácil|Metal no forró
Serenata|d|Declaração no rádio|Coragem e vergonha|Debaixo da janela
> Ritmo
Samba|f|Pagode|Tem no pé|Escola e enredo
Sertanejo|f|Modão|Dupla|Chapéu, bota e traição
Funk|f|Trap|Som alto no carro|Batidão carioca
Forró|f|Xote|Agarradinho|Sanfona e poeira
Rock|f|Metal|Cabelo comprido|Mão com chifrinho
Bossa nova|m|Jazz|Baixinho e praia|Garota de Ipanema
Axé|f|Frevo|Tem coreografia|Trio elétrico baiano
Reggae|m|Ska|Sem pressa|Bob Marley
Rap|m|Slam|Muita letra|Rima com batida
Música eletrônica|f|Techno|Dura a noite toda|DJ e graves
Ópera|d|Musical|Tem quem durma|Voz que quebra taça
Música clássica|d|Trilha sonora|Sem letra|Orquestra e maestro
Gospel|d|Música de igreja|Mãos para cima|Louvor
K-pop|f|J-pop|Fãs muito dedicados|Grupo coreano ensaiadíssimo
> Quem faz sucesso
Roberto Carlos|f|Erasmo Carlos|Todo fim de ano|Rosas e azul
Anitta|f|Ludmilla|Rebolou para o mundo|Garota do Rio, poderosa
Ivete Sangalo|f|Claudia Leitte|Energia sem fim|Levanta poeira
Marília Mendonça|f|Maiara e Maraisa|Fez o país chorar|Rainha da sofrência
Tim Maia|f|Jorge Ben Jor|Faltava aos compromissos|Pedia mais retorno
Raul Seixas|f|Rita Lee|Sempre pedem num bar|Metamorfose ambulante
Legião Urbana|f|Capital Inicial|Letras enormes|Faroeste caboclo
Beatles|f|Rolling Stones|Quatro|Atravessaram a faixa
Michael Jackson|f|Prince|Rei|Andava para trás
Queen|f|ABBA|Todo mundo bate palma junto|Bigode de Freddie
Shakira|f|Jennifer Lopez|Os quadris não mentem|Colombiana que faturou com o ex
Taylor Swift|f|Beyoncé|Escreve sobre ex|Pulseiras da amizade
Mamonas Assassinas|f|Raimundos|Durou pouco|Brasília amarela
> Em volta do palco
Karaokê do bar|m|Videokê|Coragem líquida|Nota injusta no final
Rock in Rio|f|Lollapalooza|Muita lama e fila|Cidade maravilhosa, palco Mundo
Fone de ouvido|m|Caixa de som|Isola do mundo|Embola no bolso
Disco de vinil|f|Fita cassete|Voltou à moda|Lado A e lado B
Refrão|d|Solo|Gruda|Parte que todo mundo sabe
`,
  },
  {
    id: 'cultura', name: 'Cultura brasileira', forbidden: ['cultura', 'povo', 'tradição', 'Brasil', 'antigo'],
    data: `
> Reúne multidão
Carnaval|f|Micareta|Dura mais do que deveria|Quarta-feira de cinzas acaba
Festa junina|f|Quermesse|Todo mundo de xadrez|Fogueira e bandeirinha
Trio elétrico|f|Carro alegórico|Anda devagar e alto|Abadá em volta
Bloco de rua|f|Escola de samba|Fantasia improvisada|Purpurina até março
Quadrilha|m|Ciranda|Tem casamento no meio|Olha a cobra
Bumba meu boi|m|Boi-bumbá|Morre e ressuscita|Estrela do Maranhão
Folia de Reis|d|Congada|Visita as casas|Janeiro e palhaços
Festa de Iemanjá|m|Procissão|Flores na água|Branco no dia dois de fevereiro
Réveillon de Copacabana|m|Virada na Paulista|Muita gente de branco|Pula sete ondas
> Lenda e crença
Saci|f|Curupira|Apronta|Uma perna e gorro
Mula sem cabeça|f|Lobisomem|Solta fogo|Falta a parte de cima
Iara|f|Sereia|Canta e atrai|Mãe das águas
Boto cor-de-rosa|m|Cobra-grande|Culpa dele o bebê|Usa chapéu na festa
Cuca do Sítio|m|Bruxa|Vem pegar quem não dorme|Jacaré loira
Loira do banheiro|f|Mulher de branco|Terror da escola|Dá descarga três vezes
Simpatia|d|Promessa|Não custa tentar|Santo Antônio de cabeça para baixo
Fitinha do Bonfim|m|Figa|Não pode tirar|Três nós, três pedidos
Olho gordo|m|Mau-olhado|Culpado de tudo que quebra|Arruda resolve
> Palavra e papel
Machado de Assis|f|José de Alencar|Leitura obrigatória|Capitu traiu?
Turma da Mônica|f|Menino Maluquinho|Todo mundo leu no dentista|Coelhinho azul
Sítio do Picapau Amarelo|f|Castelo Rá-Tim-Bum|Boneca que fala|Emília e Visconde
Literatura de cordel|m|Repente|Pendurada para vender|Xilogravura na capa
Clarice Lispector|d|Cecília Meireles|Citada até sem ter dito|A Hora da Estrela
Paulo Coelho|d|Augusto Cury|Vende muito|O Alquimista
> Tela e palco
Novela das nove|f|Minissérie|Todo mundo comenta|Vilã rica e escada
Silvio Santos|f|Chacrinha|Domingo inteiro|Aviãozinho de dinheiro
Xuxa|m|Angélica|Rainha dos pequenos|Desce da nave
Fausto Silva|f|Gugu|Ô loco|Videocassetadas
Big Brother Brasil|f|A Fazenda|Dão uma espiadinha|Paredão na terça
Os Trapalhões|f|Zorra Total|Quatro atrapalhados|Didi e Mussum
Jô Soares|m|Marília Gabriela|Caneca na mesa|Beijo do gordo
Ana Maria Braga|f|Palmirinha|Acorda, menina|Papagaio de fantoche
> Do nosso jeito
Rede de dormir|m|Cadeira de balanço|Difícil de sair|Balança entre dois ganchos
Chinelo de dedo|f|Tamanco|Sempre em algum pé|Arma de mãe
Filtro de barro|d|Moringa|Água fresquinha|Cerâmica na cozinha da vó
Jogo do bicho|m|Loteria|Todo mundo sabe onde fica|Deu zebra, vinte e cinco opções
Cafuné|m|Abraço|Não tem tradução|Dedos no cabelo
Saudade|m|Nostalgia|Dizem que só existe em português|Aperta quando está longe
Fofoca de portão|m|Conversa de salão|Rede social antiga|Sabe da vida de todos
Boteco|m|Restaurante por quilo|Mesa na calçada|Torresmo e ovo colorido
Capelinha de beira de estrada|d|Cruz na estrada|Você passa rápido por ela|Santo atrás do vidro
Azulejo português|d|Ladrilho hidráulico|Enfeita fachada|Azul e branco em casarão
Oscar Niemeyer|m|Lina Bo Bardi|Gostava de curvas|Desenhou a capital
Tarsila do Amaral|d|Portinari|Pés enormes|Abaporu
`,
  },
  {
    id: 'internet', name: 'Internet e memes', forbidden: ['internet', 'celular', 'online', 'postar', 'vídeo'],
    data: `
> Você usa todo dia
Grupo da família|f|Grupo do condomínio|Bom-dia com flor|Tia manda corrente
Áudio de cinco minutos|f|Ligação sem avisar|Ninguém quer ouvir|Dá para acelerar
Figurinha|m|Emoji|Fala sem palavras|A dos amigos é a pior
Visualizou e não respondeu|f|Última vez online|Gera ansiedade|Dois tracinhos azuis
Selfie|m|Foto no espelho|Braço esticado|Trinta tentativas
Stories|f|Reels|Dura pouco|Some em vinte e quatro horas
Hashtag|d|Arroba|Já foi mais importante|Jogo da velha
Status misterioso|m|Indireta|Todo mundo pergunta o que houve|Não é sobre você, mas é
Senha do Wi-Fi|f|Roteador|Primeira pergunta na visita|Papelzinho na geladeira
Print|m|Encaminhada|Prova do crime|Guarda a conversa
> Virou piada
Nazaré confusa|f|Cachorro caramelo da internet|Fazendo contas|Vilã com fórmulas
Gretchen|f|Inês Brasil|Rainha dos memes|Tem reação para tudo
Já acabou, Jéssica?|f|Taca-lhe pau, Marcos|Briga de escola|Pergunta depois da surra
Gemidão do Zap|f|Vídeo de susto|Constrange no silêncio|Volume no máximo na hora errada
Bom dia do grupo|d|Corrente da sorte|Glitter e oração|Cachorrinho com xícara
Gato na mesa de jantar|m|Doge|Mulher gritando ao lado|Cara de desprezo com salada
Rickroll|d|Vírus de pop-up|Pegadinha com link|Nunca vou desistir de você
Tio do pavê|f|Piada do sogro|Natal garantido|É para ver ou para comer
Três reais ou um presente misterioso|m|Topa ou não topa|Oferta duvidosa|Menino na rua com nota
Senhora?|m|Fuja, Bino|Repórter atrás|Mulher correndo da câmera
> Gente da rede
Youtuber|f|Streamer|Se inscreve no canal|Ativa o sininho
Hater|f|Fã-clube|Comenta tudo|Odeia de graça
Stalker|m|Seguidor fantasma|Sabe demais|Curtiu sem querer foto de 2014
Coach|m|Palestrante|Acorda às cinco|Mude seu mindset
Blogueirinha|f|Tiktoker|Oi, meninas|Recebidos do dia
Bot|d|Conta fake|Responde rápido demais|Marque todas as fotos com semáforo
Golpista do Pix|m|Príncipe nigeriano|Oi, mãe, troquei de número|Pede dinheiro urgente
> Coisa que acontece
Cancelamento|f|Flop|Dura uma semana|Pedido de desculpas em fundo branco
Dancinha do TikTok|f|Desafio do gelo|Todo mundo igual|Passos com os braços
Unboxing|d|Review|Abrir vira espetáculo|Caixa e estilete
Spoiler|m|Trailer|Estraga|Conta o final
Fake news|f|Teoria da conspiração|Tio acredita|Checar antes de compartilhar
Live|m|Podcast|Oi, está me ouvindo?|Ao vivo na quarentena
Catfish|d|Perfil comercial|Não era quem parecia|Foto de outra pessoa
Cookies|d|Termos de uso|Aceitar todos|Parece de comer
Algoritmo|m|Anúncio|Sabe o que você pensa|Mostra o tênis que você comentou
Nudes|m|Fotos de viagem|Melhor não mandar|Sem roupa e sem rosto
Biscoiteiro|f|Fiscal de rede social|Quer elogio|Foto triste pedindo curtida
Meme velho|d|Texto motivacional|Sua mãe acabou de descobrir|Chega com anos de atraso
Orkut|f|MSN|Saudade digital|Depoimento e comunidade
Fotolog|d|Blog|Uma por dia|Diário com franja
Trollagem|m|Pegadinha do João Kléber|Ri de alguém|Câmera escondida em casa
`,
  },
  {
    id: 'jogos', name: 'Jogos', forbidden: ['jogo', 'jogar', 'ganhar', 'partida', 'pontos'],
    data: `
> Videogame
Super Mario|f|Sonic|Bigode famoso|Encanador que salva princesa
Minecraft|f|Roblox|Tudo quadrado|Constrói e foge do Creeper
Counter-Strike|f|Free Fire|Tiroteio|Planta a bomba
GTA|f|Mafia|Mães não gostam|Rouba carro
FIFA|f|Pro Evolution Soccer|Compra todo ano a mesma coisa|Ultimate Team
Tetris|m|Candy Crush|Nunca termina bem|Peças que caem
Pac-Man|f|Space Invaders|Come tudo|Amarelo fugindo de fantasma
Pokémon|f|Digimon|Precisa pegar todos|Bola vermelha e branca
Mortal Kombat|f|Street Fighter|Violento demais|Finalize ele
The Sims|f|SimCity|Brincar de vida|Tira a escada da piscina
Among Us|f|Fall Guys|Alguém mente|Astronautas coloridos
League of Legends|f|Dota|Todo mundo briga no chat|Três rotas e uma selva
Fortnite|f|PUBG|Dança depois de vencer|Cai do ônibus
Guitar Hero|d|Just Dance|Festa em casa|Botões coloridos no braço
Zelda|m|God of War|O herói não é ela|Link e espada
Snake do celular|m|Campo minado|Tijolão Nokia|Cresce e bate no próprio rabo
Tamagotchi|d|Farmville|Morria se esquecesse|Bichinho no chaveiro
> Bom para dia de chuva
Banco Imobiliário|f|Jogo da Vida|Acaba amizade|Compra rua e cobra aluguel
War|m|Combate|Dura horas|Dominar vinte e quatro territórios
Detetive de tabuleiro|f|Scotland Yard|Quem, onde e com quê|Coronel Mostarda
Imagem & Ação|f|Perfil|Desenha mal e grita|Ampulheta e caneta
Uno|m|Mau-mau|Mais quatro|Esqueceu de gritar no fim
Truco|f|Escopa|Gritaria|Seis, ladrão
Pôquer|f|Blackjack|Cara de paisagem|Fichas e blefe
Buraco|d|Canastra|Vó joga valendo|Junta sequência na mesa
Paciência|m|Sudoku|Joga-se sem ninguém|Computador antigo no serviço
Dominó|m|Baralho|Praça e aposentado|Seis com seis
Gamão|d|Go|Muito antigo|Dados e triângulos
Bingo|m|Raspadinha da sorte|Alguém grita|Pedra cantada na igreja
Jenga|d|Pega-varetas|Mão firme|A torre cai
Quebra-cabeça|m|Cubo mágico|Paciência|Começa pelas bordas
> Brincadeira de infância
Esconde-esconde|f|Pega-pega|Alguém conta|Lá vou eu
Amarelinha|m|Elástico de pular|Céu no fim|Pedrinha e giz
Bolinha de gude|f|Pião|Dedão certeiro|Vidro colorido no chão
Queimada|m|Rouba-bandeira|Educação física|Foge da bolada
Pipa|m|Aviãozinho de papel|Precisa de vento|Cerol é proibido
Verdade ou consequência|f|Eu nunca|Gira a garrafa|Pergunta ou mico
Cabra-cega|d|Gato mia|No escuro|Venda nos olhos
Batata quente|m|Passa anel|Não fique com ela|Queimou
Stop|d|Forca|Papel e letra|Nome, lugar, objeto
Pedra, papel e tesoura|f|Cara ou coroa|Decide rápido|Melhor de três com a mão
Jogo da velha|f|Ligue os pontos|Quase sempre empata|X e bolinha
`,
  },
  {
    id: 'tecnologia', name: 'Tecnologia', forbidden: ['tecnologia', 'máquina', 'ligar', 'moderno', 'computador'],
    data: `
> Está perto de você agora
Smartphone|f|Tablet|Ninguém larga|Última coisa antes de dormir
Notebook|f|Computador de mesa|Vai na mochila|Fecha como livro
Carregador|f|Bateria externa|Sempre emprestam e somem com ele|Só funciona num jeitinho
Smartwatch|m|Pulseira fitness|Conta seus passos|Vibra no pulso
Fone sem fio|f|Fone com fio|Cai no bueiro|Estojo que carrega
Mouse|m|Touchpad|Nome de bicho|Clica
Teclado mecânico|m|Controle de videogame|Barulhento|Luzinhas e tec-tec
Pen drive|f|Cartão de memória|Nunca entra de primeira|Pequeno e guarda arquivos
Impressora|m|Scanner|Sente o seu medo|Acabou a tinta de novo
Webcam|d|Câmera de segurança|Alguns tampam com fita|Reunião mostra seu rosto
Televisão|f|Projetor|Reúne a família|Já teve bombril na antena
> Não dá para pegar com a mão
Wi-Fi|f|Bluetooth|Todo mundo procura|Tem senha e cai
Nuvem|d|HD externo|Está em toda parte|Guarda fotos longe
Aplicativo|m|Site|Pede para atualizar|Tem ícone na tela
Inteligência artificial|f|Assistente de voz|Assusta e ajuda|Responde como gente
Senha|m|Impressão digital|Você esqueceu|Precisa de maiúscula e símbolo
Antivírus|d|Firewall|Atrapalha mais que ajuda|Avisa de ameaça
GPS|m|Mapa de papel|Recalculando|Vire à direita
QR code|f|Código de barras|Aponta e abre|Quadrado do cardápio
Pix|f|Boleto|Resolveu a vaquinha|Chave aleatória
E-mail|m|Carta|Caixa cheia|Atenciosamente
Vírus de computador|f|Spam|Não clique|Janela que não fecha
Backup|m|Atualização|Lembra tarde demais|Cópia de segurança
Modo avião|m|Modo silencioso|Some do mundo|Antes da decolagem
Reconhecimento facial|m|Leitor de íris|Não funciona de máscara|Olha e desbloqueia
Realidade virtual|m|Cinema 3D|Você bate na parede|Óculos que tampam tudo
Criptomoeda|m|Ações na bolsa|Primo investiu|Bitcoin
Código aberto|d|Software pirata|De graça e feito por muitos|Linux
Captcha|m|Verificação em duas etapas|Prove que é humano|Selecione as faixas de pedestre
> Tamanho grande ou futuro
Robô aspirador|f|Lava-louças|Trabalha sozinho|Passeia com o gato em cima
Drone|f|Helicóptero de brinquedo|Zumbe no alto|Filma casamento de cima
Carro elétrico|f|Carro a gás|Quase não faz barulho|Recarrega na tomada
Satélite|d|Estação espacial|Lá em cima vendo tudo|Gira em volta da Terra
Impressora 3D|m|Máquina de corte a laser|Faz peça do nada|Camada por camada
Foguete|m|Míssil|Contagem regressiva|Vai para Marte um dia
Painel solar|d|Turbina eólica|Mora no telhado|Conta de luz menor
Caixa eletrônico|f|Maquininha de cartão|Fecha às dez da noite|Conta as notas
Catraca|d|Porta automática|Bip e passa|Gira uma pessoa por vez
> Já foi novidade
Telefone fixo|f|Interfone|Só toca engano|Tem fio enrolado
Disquete|m|CD|Virou ícone de salvar|Cabia quase nada
Fax|d|Telegrama|Papel que chega pelo fio|Confirma se recebeu
Orelhão|f|Cabine telefônica|Precisava de ficha|Concha na calçada
Videocassete|m|DVD|Rebobine antes de devolver|Fita da locadora
Internet discada|m|Lan house|Só depois da meia-noite|Barulho de conexão
Pager|d|Walkie-talkie|Médico usava|Bipava na cintura
Máquina de escrever|m|Calculadora|Sem botão de apagar|Plim no fim da linha
`,
  },
];
