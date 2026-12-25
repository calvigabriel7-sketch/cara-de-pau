import type { RawCategory } from '../parse';

/**
 * Formato de cada bloco:
 *   > pista vaga, válida para todas as palavras do grupo
 *   palavra|dificuldade (f, m, d)|par parecido|pista média|pista específica
 */
export const PARTE_A: RawCategory[] = [
  {
    id: 'objetos', name: 'Objetos', forbidden: ['casa', 'usar', 'coisa', 'guardar', 'comprar'],
    data: `
> Tem em quase toda casa
Travesseiro|m|Almofada|Fica melhor macio|A cabeça descansa ali
Vassoura|f|Rodo|Serve para limpar|Bruxa dirige uma
Espelho|m|Janela|Devolve o que recebe|Todo mundo confere antes de sair
Tesoura|m|Faca|Tem duas partes iguais|Perde para a pedra
Guarda-chuva|f|Capa de chuva|Some quando você precisa|Vira do avesso com vento
Chave|f|Cadeado|Pequena e importante|Vive perdida na bolsa
Abajur|m|Lanterna|Fica do lado da cama|Acende para ler deitado
Cortina|m|Persiana|Abre e fecha todo dia|Barra o sol da manhã
Tapete|f|Capacho|Fica no chão|Dá para esconder poeira embaixo
> Passa pela mão o dia todo
Relógio|f|Pulseira|Todo mundo consulta|Tem ponteiros
Caneta|f|Lápis|Some fácil|Alguém pede emprestada e não devolve
Carteira|f|Bolsa|Vai no bolso|Dói quando fica vazia
Óculos|f|Lupa|Melhora a visão das coisas|Fica apoiado no nariz
Isqueiro|d|Fósforo|Faz uma coisa só|Muda de dono em toda festa
Pente|f|Escova de cabelo|Organiza uma bagunça|Tem muitos dentes
Mochila|f|Mala|Carrega de tudo|Vai nas costas
> Mora na cozinha
Panela de pressão|f|Chaleira|Dá medo em muita gente|Chia quando está pronta
Garfo|f|Colher|Usado em toda refeição|Espeta
Abridor de latas|m|Saca-rolhas|Só lembra dele na hora|Resolve o problema do milho
Peneira|d|Escorredor|Deixa passar uma parte|Tapa o sol, no ditado
Garrafa térmica|m|Cuia|Mantém como estava|Café continua quente ali
Ralador|m|Descascador|Machuca os distraídos|Transforma queijo em fiapos
Liquidificador|f|Batedeira|Faz barulho|Prepara vitamina
> Resolve problema em casa
Martelo|f|Alicate|Precisa de mira|O dedo sofre
Furadeira|f|Parafusadeira|Incomoda o vizinho|Faz buraco na parede
Fita adesiva|m|Cola|Conserta quase tudo|A ponta sempre se perde
Escada|m|Banquinho|Leva para cima|Passar por baixo dá azar
Trena|d|Régua|Estica e volta|Pedreiro não vive sem
Extensão elétrica|d|Benjamim|Aumenta o alcance|Leva a tomada até você
> Coisa que quase ninguém percebe
Clipe|d|Grampo|Junta papéis|Fio dobrado
Ímã|m|Adesivo|Fica grudado|Enfeita a geladeira
Botão|m|Zíper|Pequeno e redondo|Cai da camisa
Alfinete|d|Agulha|Pontudo e fininho|Segura a barra da calça
Palito de dente|f|Fio dental|Usado depois de comer|Vem no copinho do restaurante
Elástico|d|Barbante|Estica|Prende dinheiro ou cabelo
> Ocupa espaço na sala
Sofá|f|Poltrona|Convida a ficar|Engole moedas
Ventilador|f|Ar-condicionado|Salva no calor|Gira sem sair do lugar
Controle remoto|f|Celular|Motivo de briga|Some entre as almofadas
Vela|m|Lampião|Aparece quando falta luz|Diminui enquanto trabalha
Porta-retrato|d|Quadro|Guarda memória|Tem a família dentro
Baú|d|Gaveta|Guarda coisa antiga|Pirata tem um
`,
  },
  {
    id: 'animais', name: 'Animais', forbidden: ['bicho', 'animal', 'pelo', 'pata', 'comer'],
    data: `
> Vive perto de gente
Cachorro|f|Gato|Bom de companhia|Balança o rabo
Galinha|f|Pato|Acorda cedo|Bota todo dia
Cavalo|f|Burro|Já foi meio de transporte|Usa ferradura
Vaca|f|Búfalo|Passa o dia mastigando|Dá leite
Porco|m|Javali|Tem fama de sujo|Vira bacon
Ovelha|m|Cabra|Anda em grupo|Ajuda quem não consegue dormir
Papagaio|f|Arara|Colorido|Repete o que ouve
Hamster|d|Porquinho-da-índia|Pequeno e agitado|Corre numa roda
Coelho|f|Lebre|Tem dentes famosos|Trabalha na Páscoa
> Está mais para a selva
Leão|f|Tigre|Impõe respeito|Tem juba
Elefante|f|Rinoceronte|Enorme|Dizem que não esquece
Girafa|f|Avestruz|Vê tudo de cima|Pescoço interminável
Macaco|f|Gorila|Muito parecido com a gente|Vive de galho em galho
Zebra|f|Cavalo-marinho|Tem estampa própria|Também é resultado inesperado
Hipopótamo|m|Anta|Passa o dia na água|Boca gigante
Hiena|d|Lobo-guará|Tem fama de debochada|Ri sem motivo
Camaleão|d|Lagartixa|Discreto demais|Muda de cor
> Vive molhado
Tubarão|f|Orca|Assusta banhista|Tem trilha sonora de suspense
Golfinho|f|Boto|Inteligente e simpático|Pula para fora da água
Baleia|f|Peixe-boi|Não é peixe|Esguicha
Polvo|m|Lula|Cheio de braços|Solta tinta
Caranguejo|m|Siri|Anda estranho|Vai de lado
Tartaruga|f|Jabuti|Sem pressa nenhuma|Leva a casa junto
Água-viva|m|Medusa|Melhor não encostar|Transparente e queima
Estrela-do-mar|d|Ouriço|Parada no fundo|Tem cinco pontas
> Pequeno e irritante
Mosquito|f|Pernilongo|Estraga a noite|Canta no ouvido
Barata|f|Besouro|Provoca gritos|Dizem que sobrevive a tudo
Formiga|f|Cupim|Trabalha em equipe|Acha o doce esquecido
Aranha|f|Escorpião|Tem quem morra de medo|Mora no próprio bordado
Abelha|f|Vespa|Trabalha com flores|Fabrica mel
Carrapato|d|Pulga|Gruda|Aparece depois do mato
Borboleta|m|Mariposa|Muda muito na vida|Já foi lagarta
> Tem fama por aqui
Capivara|f|Ratão-do-banhado|Tranquila com todo mundo|Toma sol na beira do lago
Tamanduá|d|Tatu|Focinho comprido|Dá um abraço perigoso
Bicho-preguiça|f|Coala|Não tem pressa|Demora para descer da árvore
Onça-pintada|f|Jaguatirica|Caçadora silenciosa|Está na nota de cinquenta
Tucano|f|Pica-pau|Reconhecido pelo perfil|Bico maior que o resto
Quero-quero|d|Seriema|Defende seu gramado|Ataca jogador em campo
Jacaré|f|Crocodilo|Toma sol de boca aberta|Vira bolsa cara
Morcego|m|Coruja|Trabalha à noite|Dorme de cabeça para baixo
Urubu|d|Gavião|Aparece quando algo acaba|Voa em círculos
`,
  },
  {
    id: 'comidas', name: 'Comidas', forbidden: ['comer', 'gostoso', 'prato', 'fome', 'sabor'],
    data: `
> Dá para comer com a mão
Pizza|f|Esfiha|Vem para dividir|Chega numa caixa quadrada
Hambúrguer|f|Cachorro-quente|Precisa de abrir bem a boca|Mora no meio do pão
Coxinha|f|Risole|Estrela de festa|Tem formato de gota
Pastel|f|Empada|Combina com feira|Metade é vento
Pão de queijo|f|Biscoito de polvilho|Bom quentinho|Mineiro tem orgulho
Batata frita|f|Mandioca frita|Impossível pegar só uma|Vai no ketchup
Pipoca|f|Amendoim|Faz barulho no preparo|Companheira de filme
Tapioca|d|Crepe|Aceita qualquer recheio|Parece neve antes de ir ao fogo
> Almoço de verdade
Feijoada|f|Dobradinha|Dá sono depois|Vai laranja junto
Lasanha|f|Canelone|Construída em andares|Almoço de domingo na vó
Strogonoff|f|Fricassê|Cremoso|Exige batata palha
Macarronada|f|Nhoque|Suja a camisa|Enrola no garfo
Arroz carreteiro|d|Galinhada|Tudo numa panela só|Aproveita a carne que sobrou
Moqueca|d|Bobó de camarão|Tem gosto de litoral|Leva leite de coco
Purê de batata|m|Polenta|Macio|Amassado com leite e manteiga
Omelete|m|Ovo mexido|Resolve o jantar|Quebra antes de começar
Sopa|m|Caldo verde|Boa no frio|Se toma de colher
Sushi|f|Temaki|Divide opiniões|Precisa de habilidade com pauzinhos
> Termina a refeição
Brigadeiro|f|Beijinho|Some da mesa antes da hora|Bolinha com granulado
Pudim|f|Quindim|Treme|Tem um furo no meio e calda
Sorvete|f|Açaí|Não pode esperar|Derrete na mão
Bolo de cenoura|f|Bolo de fubá|Tem legume e ninguém reclama|Cobertura de chocolate por cima
Paçoca|m|Pé de moleque|Desmancha|Esfarela na camisa toda
Torta de limão|m|Cheesecake|Azedinha|Tem merengue em cima
Churros|f|Sonho|Comprado na rua|Comprido com recheio
Gelatina|m|Sagu|Coisa de hospital|Balança e é colorida
> Vem da natureza quase pronta
Melancia|f|Melão|Pesada para carregar|Mais água que outra coisa
Abacaxi|f|Kiwi|Difícil de abrir|Usa coroa
Banana|f|Maçã|Vem com embalagem própria|A casca derruba gente
Manga|f|Pêssego|Deixa fiapo no dente|Dizem que não combina com leite
Jaca|d|Fruta-pão|Tem cheiro forte|Perigosa se cair na cabeça
Abacate|m|Mamão|Uns querem com sal, outros com açúcar|Vira guacamole
Uva|f|Jabuticaba|Anda em cacho|Vira vinho
> Está sempre na mesa
Queijo|f|Presunto|Existe em mil versões|Rato de desenho ama
Farofa|m|Farinha|Seca, mas querida|Faz tossir quem fala de boca cheia
Pão francês|m|Baguete|Compra-se todo dia|Muda de nome em cada estado
Manteiga|m|Requeijão|Passa por cima|Derrete no quente
Azeitona|d|Picles|Vem com surpresa dura|Tem na pizza, com caroço
Pimenta|m|Mostarda|Nem todo mundo aguenta|Faz suar
Palmito|d|Aspargo|Mora no vidro|Miolo de palmeira
Granola|d|Aveia|Coisa de gente saudável|Crocante no iogurte
`,
  },
  {
    id: 'bebidas', name: 'Bebidas', forbidden: ['beber', 'copo', 'líquido', 'gelado', 'sede'],
    data: `
> Começa o dia
Café|f|Chá preto|Muita gente não funciona sem|Preto e forte
Leite|m|Iogurte|Vem de fora da cidade|Deixa bigode branco
Achocolatado|f|Chocolate quente|Preferido da infância|Vai pó dentro
Suco de laranja|f|Limonada|Tem vitamina|Precisa espremer
Cappuccino|m|Café com leite|Tem espuma|Leva canela por cima
Chimarrão|f|Tererê|Passa de mão em mão|A bomba não é explosiva
Vitamina de banana|m|Milk-shake|Sustenta|Barulho de liquidificador cedo
> Mata a sede
Água de coco|f|Água com gás|Tem cara de férias|Vem com canudo na própria casca
Refrigerante|f|Suco de caixinha|Tem gás|Faz arrotar
Guaraná|f|Tubaína|Tem nome de fruta|Bem brasileiro e cor de caramelo
Caldo de cana|m|Mate gelado|Combina com pastel|Sai de uma moenda
Isotônico|m|Energético|Tem cor de marca-texto|Atleta toma
Água tônica|d|Soda|Amarga|Par da gim
Água mineral|m|Gelo|Não tem gosto|Todo médico recomenda
Suco verde|m|Suco detox|Mais saudável do que gostoso|Tem couve
> Só para adulto
Cerveja|f|Chope|Boa em roda de amigos|Tem colarinho
Vinho tinto|f|Vinho branco|Melhora com a idade|Mancha a toalha
Caipirinha|f|Batida de coco|Famosa lá fora|Limão amassado
Cachaça|f|Tequila|Tem mil apelidos|Vem da cana e queima
Espumante|f|Sidra|Aparece em comemoração|Estoura à meia-noite
Uísque|f|Conhaque|Coisa de filme de executivo|Escocês, com duas pedras
Vodca|m|Gim|Parece água|Russa
Quentão|m|Vinho quente|Aparece no meio do ano|Bebida de bandeirinha e gengibre
Licor|m|Vinho do porto|Pequena dose, muito doce|Vó guarda na cristaleira
Mojito|m|Gim-tônica|Cheio de folhas|Cuba e hortelã
Sangria|d|Ponche|Jarra com pedaços|Vinho com fruta picada
Aperol spritz|m|Campari|Laranja na foto|Queridinha do pôr do sol
Saquê|m|Soju|Vem de longe|Servido no quadradinho de madeira
Rum|m|Bourbon|Tem fama de marujo|Pirata gosta
Batida de maracujá|m|Batida de morango|Doce e traiçoeira|Acalma pela fruta, derruba pelo resto
> Tem hora e lugar
Chá de camomila|f|Chá de boldo|Remédio de vó|Ajuda a dormir
Chá gelado|m|Kombucha|Tem de pêssego e de limão|Vendido em lata na praia
Leite condensado|f|Creme de leite|Tecnicamente se bebe|Vem na lata e gruda
Água da torneira|m|Água da chuva|De graça|Tem gosto de cloro
Smoothie|d|Raspadinha|Nome chique para algo simples|Grosso, com fruta congelada
Bebida láctea|d|Leite fermentado|Vem em garrafinha|Parece o que não é
Café descafeinado|d|Cevada|Falta o principal|Não tira o sono de ninguém
Expresso|m|Café coado|Curtinho|Sai da máquina em segundos
Água saborizada|d|Suco em pó|Tenta ser outra coisa|Jarra com rodela de pepino
Gemada|d|Canjica|Receita antiga|Leva ovo cru batido
Shot|m|Drinque|Um gole só|Vira de uma vez no balcão
`,
  },
  {
    id: 'profissoes', name: 'Profissões', forbidden: ['trabalho', 'salário', 'emprego', 'chefe', 'profissão'],
    data: `
> Cuida dos outros
Médico|f|Enfermeiro|Estuda por muitos anos|Letra impossível de ler
Dentista|m|Ortodontista|Pouca gente visita feliz|Pede para abrir a boca
Professor|f|Diretor de escola|Fala para muita gente|Leva prova para casa
Bombeiro|m|Salva-vidas|Chega rápido|Desce por um cano
Psicólogo|f|Padre|Bom de ouvir|Tem divã
Veterinário|f|Tratador de zoológico|O cliente não explica o que sente|Atende cachorro
Babá|m|Cuidador de idosos|Precisa de paciência|Coloca para dormir
Personal trainer|m|Nutricionista|Cobra de você|Conta até doze
> Trabalha de uniforme
Policial|f|Detetive|Anda atento|Usa algema
Piloto de avião|f|Motorista de ônibus|Fala pelo alto-falante|Avisa da turbulência
Garçom|f|Barman|Tem boa memória|Anda com bandeja
Chef de cozinha|f|Padeiro|Trabalha no calor|Chapéu alto e branco
Carteiro|m|Entregador|Conhece todos os endereços|Foge de cachorro
Porteiro|m|Segurança|Sabe de tudo no prédio|Interfona quando chega alguém
Gari|d|Lixeiro|Deixa a rua melhor|Samba famoso com a vassoura
Juiz de futebol|f|Bandeirinha|Ninguém elogia|Apita
> Usa a cabeça ou as mãos
Advogado|f|Juiz|Fala difícil|Usa terno e cita artigo
Engenheiro|f|Arquiteto|Faz muita conta|Usa capacete na obra
Contador|d|Auditor|Procurado em abril|Resolve imposto
Programador|f|Hacker|Passa o dia sentado|Conversa com a máquina
Pedreiro|f|Pintor de parede|Levanta coisas|Mistura cimento
Eletricista|f|Encanador|Um erro dá choque|Mexe no disjuntor
Mecânico|m|Borracheiro|Sempre acha mais um problema|Vive com graxa
Costureira|m|Sapateiro|Ajusta detalhes|Trabalha com linha e agulha
Marceneiro|d|Serralheiro|Faz sob medida|Serragem por todo lado
Jardineiro|m|Florista|Trabalha ao ar livre|Conversa com plantas
Agricultor|f|Pescador|Depende do tempo|Acorda com o galo
Relojoeiro|d|Joalheiro|Precisa de lupa|Peças minúsculas que giram
> Aparece para o público
Ator|f|Dublador|Finge muito bem|Decora texto
Jornalista|f|Apresentador de TV|Faz perguntas|Dá furo
Fotógrafo|f|Cinegrafista|Pede para sorrir|Está no casamento e não sai nas fotos
Palhaço|f|Mímico|Uns amam, outros temem|Nariz vermelho
Mágico|f|Vidente|Não conta como faz|Tira coisa da cartola
Influenciador|f|Modelo|Emprego novo|Vive de seguidores
Político|m|Síndico|Promete|Abraça criança em ano par
Leiloeiro|d|Feirante|Fala muito rápido|Bate o martelo
> Pouca gente pensa nesse
Coveiro|d|Agente funerário|Clientela silenciosa|Trabalha entre lápides
Taxista|m|Motorista de aplicativo|Conta histórias|Liga o taxímetro
Astronauta|f|Mergulhador|Viaja muito longe|Flutua no serviço
Cabeleireiro|f|Barbeiro|Sabe das fofocas|Tira só as pontinhas
Tatuador|d|Cirurgião plástico|Você vai lembrar para sempre|Desenha e dói
Dublê|d|Lutador|Se machuca no lugar de alguém|Cai da escada pelo ator
`,
  },
  {
    id: 'lugares', name: 'Lugares', forbidden: ['lugar', 'ir', 'gente', 'cidade', 'entrar'],
    data: `
> Todo mundo já esteve em um
Supermercado|f|Feira|Você sai com mais do que queria|Tem carrinho
Shopping|f|Galeria|Bom em dia de chuva|Escada rolante e praça de alimentação
Hospital|f|Posto de saúde|Ninguém quer ficar|Cheiro de álcool e corredor branco
Escola|f|Creche|Toca um sinal|Tem recreio
Padaria|m|Confeitaria|Cheira bem|Sai fornada às cinco
Banco|f|Lotérica|Tem fila|Porta giratória trava
Farmácia|f|Mercadinho|Tem em toda esquina|Dá para se pesar de graça
Posto de gasolina|m|Oficina|Parada rápida|Enche o tanque
Restaurante|f|Lanchonete|Melhor com reserva|Cobra dez por cento
> Lugar de lazer
Cinema|f|Teatro|Apagam a luz|Pipoca cara
Parque de diversões|f|Circo|Tem gritaria|Montanha-russa
Zoológico|f|Aquário|Cheio de grades|Você olha os bichos
Museu|f|Biblioteca|Fala-se baixo|Não encoste em nada
Academia|f|Quadra de esportes|Muita gente paga e não vai|Tem espelho e anilha
Boate|f|Karaokê|Não dá para conversar|Pulseira e fumaça
Praça|m|Parque|Tem banco para sentar|Coreto e pombos
Fliperama|m|Sala de jogos|Era cheio nos anos noventa|Funciona com ficha
> Fica longe de casa
Aeroporto|f|Rodoviária|Muitas despedidas|Esteira de malas
Hotel|f|Pousada|Você dorme e não arruma a cama|Café da manhã incluso
Acampamento|f|Sítio|Tem mosquito e estrela|Dorme-se no chão
Montanha|m|Vulcão|Vista linda|Falta ar no topo
Deserto|m|Duna|Quase nada em volta|Tem miragem
Ilha|m|Península|Cercada|Náufrago conhece bem
Cachoeira|m|Rio|Barulho que relaxa|Lava a alma e gela
Caverna|f|Túnel|Escuro e úmido|Tem morcego e eco
Fazenda|f|Haras|Acorda-se cedo|Cheiro de curral
> Clima mais pesado
Cemitério|f|Igreja|Silêncio respeitoso|Muitas flores e datas
Delegacia|f|Fórum|Ninguém vai por gosto|Lá se faz boletim
Prisão|f|Quartel|Rotina rígida|Banho de sol com hora marcada
Casa mal-assombrada|f|Castelo|Cenário de filme|Portas rangendo sozinhas
Porão|d|Sótão|Guarda tralha|Embaixo da casa
Beco|d|Viela|Estreito|Sem saída
> Passa-se sem reparar
Elevador|m|Escada rolante|Silêncio constrangedor|Todo mundo olha o número
Garagem|m|Lava-rápido|Tem óleo no chão|Também é onde banda começa
Lavanderia|d|Banheiro|Barulho constante|Some uma meia
Sala de espera|d|Recepção|O tempo não passa|Revista de 2009
Corredor|d|Varanda|Leva a outros|Comprido e estreito
Pedágio|d|Fronteira|Interrompe a viagem|Paga para seguir
Farol|d|Mirante|Serve de guia|Luz que gira perto do mar
Ponte|m|Viaduto|Liga dois lados|Passa por cima da água
Estacionamento|m|Terreno baldio|Você esquece onde deixou|Vagas numeradas
`,
  },
  {
    id: 'paises', name: 'Países', forbidden: ['país', 'viagem', 'língua', 'bandeira', 'capital'],
    data: `
> Fica perto de nós
Argentina|f|Uruguai|Rival e vizinha|Tango e alfajor
Paraguai|m|Bolívia|Muita gente vai às compras|Fala guarani
Chile|m|Equador|Bem fininho|Tem o Atacama
Peru|m|Colômbia|Nome de ave|Machu Picchu
Venezuela|m|Guiana|Tem petróleo|Capital Caracas
Cuba|f|República Dominicana|Carros antigos|Charuto e ilha
México|f|Guatemala|Caveiras coloridas|Pimenta e mariachi
> Fica na Europa
Portugal|f|Galiza|Nos entende quase sempre|Pastel de nata
Espanha|f|Andorra|Gosta de dormir à tarde|Tourada e paella
França|f|Bélgica|Tem fama de romântica|Croissant e torre
Itália|f|San Marino|Fala com as mãos|Tem formato de bota
Alemanha|f|Áustria|Pontual|O sete a um
Inglaterra|f|Escócia|Chove bastante|Chá e ônibus vermelho
Holanda|f|Dinamarca|Bicicleta para todo lado|Tulipas e moinhos
Suíça|m|Liechtenstein|Muito organizada|Relógio, chocolate e conta bancária
Grécia|m|Chipre|Muito antiga|Casinhas brancas e deuses
Suécia|d|Noruega|Bem fria e rica|Móveis para montar
Irlanda|m|País de Gales|Muito verde|Trevo e duende
Islândia|d|Groenlândia|Pouca gente|Gelo e vulcão juntos
Polônia|d|República Tcheca|Leste do continente|Capital Varsóvia
Rússia|f|Ucrânia|Enorme|Boneca dentro de boneca
Croácia|m|Sérvia|Camisa xadrez|Nos tirou da Copa de 2022
> Do outro lado do mundo
Japão|f|Coreia do Sul|Tudo funciona|Trem-bala e cerejeira
China|f|Taiwan|Faz quase tudo que você tem|Muralha
Índia|f|Paquistão|Muito tempero|Vaca sagrada
Tailândia|d|Vietnã|Praias e templos|Bangkok
Austrália|f|Nova Zelândia|Bichos perigosos|Canguru
Indonésia|d|Filipinas|Muitas ilhas|Bali fica lá
Coreia do Norte|m|Mongólia|Difícil de visitar|Muito fechada, um líder só
Nepal|d|Butão|Muito alto|Ponto de partida para o Everest
Turquia|m|Irã|Entre dois mundos|Balões na Capadócia
> Calor garantido
Egito|f|Marrocos|Muita areia|Pirâmides
África do Sul|m|Namíbia|Safári|Sediou a Copa de 2010
Angola|d|Moçambique|Fala como a gente|Capital Luanda
Nigéria|d|Gana|Muita gente e muita música|Afrobeat
Quênia|d|Etiópia|Bom de corrida|Maratonistas
Jamaica|f|Haiti|Ritmo tranquilo|Reggae e corredor veloz
Emirados Árabes|m|Catar|Muito dinheiro|Prédio mais alto do mundo
Arábia Saudita|m|Iraque|Petróleo e deserto|Meca
Madagascar|d|Sri Lanka|Ilha grande|Tem filme com pinguins
Canadá|f|Estados Unidos|Gente educada e frio|Folha na bandeira
`,
  },
  {
    id: 'brasil', name: 'Brasil', forbidden: ['Brasil', 'estado', 'brasileiro', 'turista', 'região'],
    data: `
> Cartão-postal
Cristo Redentor|f|Pão de Açúcar|Vê a cidade toda|Está de braços abertos
Cataratas do Iguaçu|f|Foz do Amazonas|Muito barulho|Você sai molhado
Amazônia|f|Pantanal|Imensa e verde|Chamam de pulmão
Fernando de Noronha|f|Ilha Grande|Caro e lindo|Taxa para entrar e golfinhos
Lençóis Maranhenses|f|Jalapão|Parece outro planeta|Lagoas no meio da areia
Elevador Lacerda|d|Teleférico|Liga cidade alta e baixa|Fica em Salvador
Chapada Diamantina|m|Chapada dos Veadeiros|Trilha e poço azul|Interior da Bahia
Avenida Paulista|f|Copacabana|Sempre cheia|Fecha para carros no domingo
Pelourinho|m|Ouro Preto|Ladeira e história|Tem tambor e casarão colorido
Teatro Amazonas|d|Theatro Municipal|Luxo inesperado|Construído com dinheiro da borracha
Ponte Estaiada|d|Ponte Hercílio Luz|Vista em telejornal|Cabos em cima do rio Pinheiros
> Cidade
São Paulo|f|Rio de Janeiro|Não para|Garoa e trânsito
Brasília|f|Goiânia|Planejada|Vista do alto, parece um avião
Salvador|f|Recife|Axé e dendê|Primeira capital
Florianópolis|f|Balneário Camboriú|Ilha com muita praia|Magia e ponte iluminada
Manaus|m|Belém|Calor úmido|Encontro das águas
Curitiba|m|Joinville|Fria e organizada|Ninguém dá bom-dia, dizem
Fortaleza|f|Natal|Sol o ano inteiro|Terra de humoristas
Belo Horizonte|f|Uberlândia|Muito bar|Serra em volta e pão de queijo
> História que se aprende na escola
Pedro Álvares Cabral|f|Cristóvão Colombo|Chegou de barco|Procurava as Índias, dizem
Dom Pedro I|m|Dom João VI|Deu um grito|Às margens do Ipiranga
Tiradentes|m|Zumbi dos Palmares|Virou feriado|Acabou na forca
Princesa Isabel|d|Dona Leopoldina|Assinou algo importante|Lei Áurea
Lampião|f|Maria Bonita|Temido no sertão|Rei do cangaço
Getúlio Vargas|m|Juscelino Kubitschek|Governou muito tempo|Gaúcho que criou a carteira de trabalho
Santos Dumont|f|Irmãos Wright|Olhava para cima|14-Bis
Independência|m|Proclamação da República|Feriado de desfile|Sete de setembro
> Símbolo nacional
Bandeira do Brasil|f|Hino Nacional|Tem frase no meio|Ordem e progresso
Real|m|Cruzeiro|Vive perdendo valor|Tem bichos estampados
Jeitinho brasileiro|m|Gambiarra|Resolve o impossível|Todo mundo dá um
Fusca|f|Kombi|Marcou época|Dá soco quem vê um
SUS|m|INSS|Todos têm direito|Vacina de graça
Vira-lata caramelo|f|Capivara de Curitiba|Querido por todos|Quase virou nota de duzentos
Pau-brasil|m|Ipê-amarelo|Deu nome a algo grande|Árvore que tinge de vermelho
Horário eleitoral|d|Voz do Brasil|Interrompe a novela|Números e promessas
Favela|m|Condomínio|Cresce para cima|Muita laje
Sertão|m|Caatinga|Falta água|Terra rachada e mandacaru
Rio São Francisco|m|Rio Tietê|Atravessa vários estados|Velho Chico
Semáforo com malabarista|d|Vendedor de bala|Aparece por um minuto|Show no sinal fechado
Itaipu|d|Belo Monte|Obra gigante|Gera luz na fronteira
Petrobras|d|Vale|Sempre no noticiário|Tira riqueza do fundo do mar
`,
  },
  {
    id: 'riogrande', name: 'Rio Grande do Sul', forbidden: ['gaúcho', 'tchê', 'sul', 'tradição', 'frio'],
    data: `
> Roupa e lida de campo
Bombacha|f|Bota|Larga e confortável|Calça de galpão
Lenço no pescoço|m|Guaiaca|Diz de que lado você é|Vermelho ou branco
Poncho|m|Pala|Esquenta e cobre tudo|Tem um buraco para a cabeça
Laço|m|Boleadeira|Exige pontaria|Pega o boi
Facão|d|Espora|Vai na cintura|Risca o chão na dança
Cavalo crioulo|m|Petiço|Orgulho da raça|Vence o Freio de Ouro
Galpão|d|Mangueira|Lugar de prosa|Fogo de chão no meio
Vestido de prenda|f|Saia rodada|Colorido e comprido|Elas usam no baile
> Coisa de entrevero cultural
CTG|f|Piquete|Todo mundo dança lá|Sigla com invernadas
Semana Farroupilha|f|Dia do Gaúcho|Cavalo na cidade|Acontece em setembro
Guerra dos Farrapos|d|Revolução Federalista|Durou dez anos|Bento Gonçalves lutou
Vaneira|m|Milonga|Embala o salão|Ritmo de gaita
Chula|d|Dança dos facões|Desafio de pés|Uma lança no chão
Gaita|f|Violão|Abre e fecha|Alma do baile
Trova|d|Pajada|Improviso|Versos em desafio
ENART|d|Rodeio de Vacaria|Muito ensaio|Competição de danças em Santa Cruz
Negrinho do Pastoreio|m|Salamanca do Jarau|Acha coisa perdida|Lenda com formigueiro
Teiniaguá|d|Boitatá|Lenda missioneira|Lagartixa com pedra na cabeça
Baile de galpão|m|Domingueira|Poeira e risada|Dança até o sol raiar
> Terra e passeio
Porto Alegre|f|Caxias do Sul|Pôr do sol famoso|Beira do Guaíba
Gramado|f|Canela|Natal exagerado|Fondue e hortênsias
Serra Gaúcha|f|Campanha|Vinho e neblina|Sobe-se cheio de curvas
Pampa|m|Coxilha|Horizonte sem fim|Campo aberto
Torres|f|Capão da Canoa|Praia com pedra|Festival de balões
Cânion Itaimbezinho|m|Cascata do Caracol|Paredão enorme|Fica em Cambará
Ruínas de São Miguel|d|Catedral de Pedra|Restos de um tempo|Jesuítas e guaranis
Praia do Cassino|m|Tramandaí|Muito comprida|A maior do mundo, garantem
Lagoa dos Patos|m|Lagoa Mirim|Parece mar|Nome de ave
Guaíba|f|Rio Uruguai|Discute-se o que é|Rio ou lago
Taim|d|Aparados da Serra|Muito bicho na estrada|Reserva perto do Chuí
> Vento, comida e jeito de falar
Minuano|m|Geada|Corta o rosto|Vento que assobia
Cuca|m|Chimia|Herança alemã|Pão doce com farofinha
Xis|f|Bauru|Prensado e enorme|Leva ervilha, milho e coração
Galeto|m|Radicci|Serra e italianos|Frango novo na brasa
Negrinho|f|Branquinho|Doce que muda de nome no resto do país|Vai granulado por cima
Bergamota|m|Laranja-do-céu|Deixa cheiro na mão|Come-se no sol do inverno
Bah|f|Tri|Serve para tudo|Três letras de espanto
Guri|f|Piá|Pequeno|Menino por aqui
Grenal|f|Bra-Pel|Divide famílias|Azul contra vermelho
Festa da Uva|m|Oktoberfest de Santa Cruz|Tem rainha|Caxias, cachos e carros alegóricos
Oigalê|d|Barbaridade|Espanto antigo|Interjeição de gaudério
`,
  },
];
