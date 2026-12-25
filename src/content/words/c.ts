import type { RawCategory } from '../parse';

export const PARTE_C: RawCategory[] = [
  {
    id: 'marcas', name: 'Marcas conhecidas', forbidden: ['marca', 'comprar', 'famosa', 'loja', 'empresa'],
    data: `
> Está no armário ou na geladeira
Coca-Cola|f|Pepsi|Vermelha no mundo todo|Ursos polares no comercial
Nescau|f|Toddy|Briga de café da manhã|Pó para o leite
Bombril|m|Assolan|Mil e uma|Areia panela e já foi antena
Havaianas|f|Rider|Pés do país inteiro|Não solta as tiras
Leite Moça|f|Itambé|Camponesa no rótulo|Base do brigadeiro
Maizena|d|Farinha Láctea|Caixa amarela|Engrossa o molho
Omo|m|Ariel|Deixa branco|Se sujar faz bem
Guaraná Antarctica|f|Dolly|Verde na embalagem|Pipoca com ele, dizia o jingle
Skol|f|Brahma|Desce redondo|Seta girando no logotipo
Miojo|f|Cup Noodles|Salva estudante|Três minutos
Hellmann's|m|Heinz|A verdadeira|Pote de tampa azul
Danone|d|Yakult|Vale por um bifinho|Potinho rosa
Trident|d|Halls|Mastiga e não engole|Dentista recomenda sem açúcar
Bis|f|KitKat|Quem come um|Caixinha azul com vinte
Sadia|d|Perdigão|Frango de capacete|Peru no Natal
Ypê|d|Limpol|Fica na pia|Detergente com flor de árvore
> Você veste ou calça
Nike|f|Adidas|Só um risco|Apenas faça
Melissa|d|Crocs|Tem cheiro próprio|Plástico que virou moda
Lacoste|m|Polo Ralph Lauren|Bicho no peito|Jacarezinho
Gucci|m|Louis Vuitton|Cara demais|Dois Gs
Ray-Ban|m|Chilli Beans|Dia de sol|Modelo aviador
All Star|f|Vans|Nunca saiu de moda|Estrela no tornozelo
Hering|d|Malwee|Básica|Dois peixinhos
> Vende para todo mundo
McDonald's|f|Burger King|Arcos amarelos|Palhaço e batata
Magazine Luiza|f|Casas Bahia|Assistente virtual famosa|Vai de caçula a gigante, de Franca
Mercado Livre|f|Shopee|Aperto de mãos|Caixa amarela no portão
iFood|f|Rappi|Salva a sexta-feira|Motoboy com bolsa vermelha
Natura|m|O Boticário|Revista da vizinha|Perfume e floresta
Lojas Americanas|m|Renner|Ovo de Páscoa no teto|Sempre alguém comendo chocolate na fila
Cacau Show|m|Kopenhagen|Presente de última hora|Trufa no shopping
> Liga na tomada ou na internet
Apple|f|Samsung|Mordida|Fila no lançamento
Google|m|Bing|Responde tudo|Virou verbo
Netflix|m|Prime Video|Ainda está assistindo?|Tudum
WhatsApp|f|Telegram|Verde|Bolinha com telefone
Spotify|f|Deezer|Retrospectiva em dezembro|Playlist
Uber|f|99|Avalia de volta|Qual a placa?
Nubank|f|Inter|Roxinho|Cartão sem anuidade
Globo|m|SBT|Plim-plim|Bola colorida na tela
> Motor e viagem
Ferrari|f|Porsche|Vermelha e barulhenta|Cavalo empinado
Volkswagen|d|Fiat|Alemã muito brasileira|Gol e Fusca saíram de lá
Harley-Davidson|m|Honda|Faz barulho de propósito|Jaqueta de couro e estrada
Ipiranga|m|Shell|Pergunta lá|Posto que responde tudo
Lego|m|Playmobil|Machuca o pé|Pecinhas de encaixar
Barbie|m|Polly Pocket|Rosa dos pés à cabeça|Já teve todas as profissões
`,
  },
  {
    id: 'praia', name: 'Praia e verão', forbidden: ['praia', 'verão', 'sol', 'mar', 'calor'],
    data: `
> Vai na sacola
Protetor solar|f|Bronzeador|Todo mundo esquece as costas|Fator cinquenta
Canga|m|Toalha de banho|Estende no chão|Vira saia também
Guarda-sol|f|Tenda|Voa e vira arma|Finca e abre
Biquíni|f|Maiô|Tem parte de cima e de baixo|Deixa marquinha
Sunga|f|Bermuda|Curta demais para alguns|Eles usam para nadar
Cadeira de praia|f|Espreguiçadeira|Dobra o dedo de quem monta|Alumínio e listras
Caixa térmica|f|Balde de gelo|Todos querem perto|Isopor cheio
Boné|m|Chapéu de palha|Protege a testa|Aba curva
Boia|m|Colchão inflável|Tem de flamingo|Enche no pulmão
Pé de pato|d|Snorkel|Anda-se de costas com ele|Borracha para nadar rápido
Baldinho e pá|f|Forminha de areia|Diversão de criança|Obra na beira da água
Frescobol de madeira|m|Peteca de areia|Ninguém marca ponto|Toc-toc entre duas pessoas
> Vendem passando
Milho verde|f|Espiga assada|Suja a cara toda|Manteiga e sal na palha
Queijo coalho|f|Espetinho de camarão|Braseiro na mão do vendedor|Orégano e melado
Picolé|f|Sacolé|Pinga no braço|Palito premiado
Canudinho de doce de leite|d|Cocada|Tabuleiro na cabeça|Crocante e recheado
Óculos falsificado|m|Pulseirinha artesanal|Painel ambulante|Só hoje, dois por cinquenta
Bola de vôlei furada|d|Raquete quebrada|Acaba com a manhã|Murchou no espinho
> Acontece por lá
Castelo de areia|f|Buraco na areia|Dura até a maré|Torre com pingos
Onda gigante|f|Correnteza|Derruba distraído|Leva o chinelo
Insolação|f|Queimadura de água-viva|Vermelho camarão|Febre depois do passeio
Arrastão|d|Ressaca do mar|Todo mundo corre|Notícia de feriado
Maré baixa|d|Maré alta|Aparece mais chão|Dá para ir andando até a pedra
Banho de mar|f|Banho de rio|Lava a alma|Entra molhando os pulsos
Bronzeamento|f|Descascar a pele|Vira-se como frango|Marca do relógio
Areia no pão|f|Vento forte|Crocante sem querer|Estraga o lanche
Pôr do sol|m|Nascer do sol|Todos fotografam|Aplausos no Arpoador
Congestionamento na serra|f|Fila da balsa|Descida de feriado|Quatro horas para oitenta quilômetros
Caminhada na orla|m|Corrida na areia|Cedo ou no fim da tarde|Calçadão e cachorro
Luau|f|Fogueira|Violão e lua|Pé descalço à noite
> Vida na temporada
Casa alugada|f|Casa de parente|Vinte pessoas e um banheiro|Fotos eram melhores no anúncio
Quiosque|f|Barraca|Cobra consumação|Porção e conta alta
Salva-vidas de plantão|m|Surfista local|Cadeira alta e apito|Avisa da bandeira vermelha
Chuva de verão|m|Mormaço|Chega às quatro da tarde|Corre recolher a roupa
Concha|m|Pedrinha colorida|Dizem que se ouve algo nela|Criança leva para casa
Coqueiro|m|Palmeira|Sombra perigosa|Rede entre dois
Ilha deserta|m|Praia selvagem|O que você levaria?|Náufrago e bola Wilson
Passeio de barco|f|Banana boat|Alguém enjoa|Escuna com som alto
Jet ski|f|Lancha|Rico ou alugado|Moto que molha
Férias escolares|m|Feriado prolongado|Pais contam os dias|Janeiro inteiro
Marquinha de sol|d|Cabelo com sal|Lembrança na pele|Prova de que foi
Picada de borrachudo|m|Bicho-de-pé|Só percebe depois|Coça uma semana na perna
Piscina|f|Banheira|Fundo azul|Cloro e bomba
Esteira de palha|d|Pareô|Deixa risco nas costas|Enrola debaixo do braço
`,
  },
  {
    id: 'festas', name: 'Festas', forbidden: ['festa', 'dançar', 'convidado', 'comemorar', 'música'],
    data: `
> Tem convite
Casamento|f|Formatura|Alguém chora|Sim no altar
Aniversário de criança|f|Chá de bebê|Correria e doce|Apaga a velinha
Festa de quinze anos|f|Baile de debutante|Valsa e vestido|Troca o sapato
Festa à fantasia|f|Halloween|Metade não vai a caráter|Pirata, enfermeira e lençol
Amigo secreto|f|Bingo da firma|Papelzinho e mentira|Ganha meia
Confraternização da empresa|f|Happy hour|Alguém passa vergonha|Chefe dançando em dezembro
Festa surpresa|f|Chá revelação|Todos mentindo|Apaga a luz e fica quieto
Despedida de solteiro|f|Bodas|Última noite, dizem|Amigos e segredo
Batizado|f|Primeira comunhão|Padrinho e madrinha|Água na testa
Open house|d|Mudança|Lugar novo|Leva um presente para a cozinha
Ano-Novo|f|Natal|Promessas que duram pouco|Fogos à meia-noite
Balada|m|Festival|Volta quando clareia|Pista escura e fila
Rave|d|Matinê|Dura dias|Longe de tudo e eletrônica
> Está no salão
Bolo|f|Torta|Todo mundo canta antes|Primeiro pedaço vai para quem?
Balão|m|Bandeirinha|Estoura e assusta|Enche na boca
Pista de dança|f|Palco|Vazia até alguém começar|Globo no teto
DJ|f|Banda ao vivo|Não aceita seu pedido|Fone em um ouvido só
Mesa de doces|f|Mesa de frios|Todos vigiam|Ninguém pode mexer antes do parabéns
Lembrancinha|m|Convite|Leva para casa e perde|Tag com nome e data
Piñata|d|Balão surpresa|Pancada e chuva|Cavalinho de papel cheio de bala
Copo descartável|m|Guardanapo|Escreva seu nome|Some e pega outro
Cabine de fotos|m|Mural de fotos|Plaquinha engraçada|Quatro poses em tirinha
Globo espelhado|d|Luz estroboscópica|Gira no teto|Pontinhos na parede
Máquina de fumaça|m|Gelo seco|Deixa tudo misterioso|Ninguém enxerga nada
Pula-pula|f|Piscina de bolinhas|Criança suada|Tira o sapato para entrar
Buquê|m|Gravata cortada|Vai pelos ares|Solteiras se empurram
Parabéns a você|f|Com quem será|Ninguém sabe onde pôr as mãos|É pique
> Figura garantida
Penetra|m|Convidado que chega cedo|Ninguém sabe quem chamou|Come bem e some
Tio dançarino|f|Tia do karaokê|Solta-se após a segunda dose|Passinho dos anos setenta
Aniversariante|f|Noiva|Não consegue comer|Ganha todos os abraços
Animador de festa infantil|m|Mestre de cerimônias|Energia demais|Bexiga em forma de cachorro
Quem dorme no sofá|m|Quem vai embora sem avisar|Festa seguia sem ele|Acorda com desenho na cara
> Parte de sempre
Fila do banheiro|f|Fila do bar|Amizade instantânea|Cadê o papel?
Dança da cadeira|f|Limbo|Sempre sobra um|Para a música e senta
Vaquinha|m|Rachar a conta|Alguém não paga|Cada um dá um pouco
Vizinho reclamando|f|Polícia na porta|Depois das dez|Abaixa o som
Discurso emocionado|d|Brinde|Microfone e papel tremendo|Padrinho que bebeu
Saideira|m|Última música|Nunca é de verdade|Só mais uma
Conga|d|Trenzinho|Mão no ombro da frente|Fila que dá a volta no salão
Karaokê em casa|m|Mímica entre amigos|Ninguém larga o microfone|Evidências, com certeza
Marmita de festa|m|Resto do bolo|Papel-alumínio|Mãe leva no fim
Look repetido|d|Sapato apertado|Alguém foi igual|Mesma roupa da outra vez
`,
  },
  {
    id: 'churrasco', name: 'Churrasco', forbidden: ['carne', 'assar', 'brasa', 'comer', 'domingo'],
    data: `
> Fica perto do fogo
Picanha|f|Maminha|A mais disputada|Capa de gordura
Costela|f|Cupim no bafo|Exige horas|Desmancha do osso
Linguiça|f|Salsichão|Sai primeiro|Vai no pão antes de tudo
Coração de galinha|f|Moela|Pequeno e em fila|Espeto cheio deles
Pão de alho|f|Torrada|Some em um minuto|Creme branco e casquinha
Asa de frango|f|Coxinha da asa|Suja os dedos|Tulipa
Alcatra|m|Contrafilé|Nome de respeito|Fica perto da picanha no boi
Fraldinha|d|Vazio|Parece coisa de bebê|Corte macio com nome curioso
Abacaxi com canela|m|Banana na grelha|Doce no lugar errado|Rodízio serve no espeto
Queijo na brasa|m|Provolone|Derrete e vira casquinha|Espetinho para quem não come boi
Legumes grelhados|m|Cogumelo|Sobram sempre|Abobrinha e pimentão
Costelinha de porco|m|Lombo|Limão por cima|Barbecue combina
> Está na mão do assador
Espeto|m|Grelha|Comprido e pontudo|Gira
Carvão|m|Lenha|Suja tudo|Preto antes, cinza depois
Sal grosso|m|Tempero pronto|Simples e suficiente|Pedrinhas brancas
Faca afiada|f|Tábua de corte|Ninguém pode mexer|Passa na chaira
Avental engraçado|m|Boné do assador|Presente de Dia dos Pais|Corpo sarado estampado
Pegador|d|Garfo comprido|Faz clac-clac|Vira sem furar
Abanador|d|Secador de cabelo|Improvisa-se com papelão|Aviva o fogo
Álcool em gel no fogo|d|Jornal com óleo|Perigo na largada|Atalho de quem não sabe acender
Churrasqueira|f|Fogo de chão|Motivo para escolher o apartamento|Tijolinho e chaminé
Fumaça|m|Fuligem|Persegue sempre a mesma pessoa|Fica na roupa
> Acompanha
Vinagrete|f|Molho de alho|Azedinho e picado|Tomate e cebola em cubinhos
Maionese da tia|f|Salada de batata|Não deixe no calor|Tem quem ponha maçã
Arroz branco|f|Mandioca cozida|Neutro|Ninguém foi lá por causa dele
Farofa pronta|m|Farofa de ovo|Pacote ou panela|Faz a carne render
Molho chimichurri|m|Molho barbecue|Vem da Argentina|Verde, com ervas e azeite
Cerveja trincando|f|Refrigerante de dois litros|Véu de noiva|Garrafa de vidro suada
Salada que ninguém come|f|Prato vegetariano|Enfeite da mesa|Alface triste
> Gente e momentos
Churrasqueiro|f|Ajudante de cozinha|Não senta nunca|Come em pé
Palpiteiro|m|Cunhado|Eu faria diferente|Fica do lado do fogo só opinando
Vegetariano no churrasco|m|Quem está de dieta|Prato de acompanhamentos|Tem algo para mim?
Quem só leva gelo|f|Quem não leva nada|Contribuição mínima|Um saco e um sorriso
Rodízio|f|Buffet|Verde ou vermelho|Não para de chegar
Mal passada|f|Bem passada|Briga eterna|Ainda mugindo
Primeira lasca|d|Pedaço queimado|Na tábua, com a mão|Prêmio de quem fica perto
Cachorro pidão|f|Gato no muro|Olhar que convence|Esperando cair
Futebol no quintal|m|Truco na mesa|Barriga cheia não ajuda|Antes da sobremesa
Sono da tarde|f|Digestão|Rede disputada|Depois do terceiro prato
Laje|m|Área de serviço|Vista e varal|Sol, piscina de plástico e som
Conta do açougue|d|Lista de compras|Susto|Meio quilo por pessoa, dizem
Matambre recheado|d|Rosbife|Enrolado|Nome espanhol de matar a fome
`,
  },
  {
    id: 'faculdade', name: 'Faculdade', forbidden: ['faculdade', 'estudar', 'aluno', 'curso', 'aula'],
    data: `
> Tira o sono
TCC|f|Dissertação|Todo mundo deixa para depois|Tem banca no fim
Prova final|f|Trabalho em grupo|Última chance|Exame em dezembro
Prazo de entrega|f|Data da prova|Onze e cinquenta e nove|Chega mais rápido do que você
Normas da ABNT|f|Gramática|Ninguém decora|Margem três e dois
Reprovação|f|Dependência|Encontra a mesma matéria de novo|Pega de novo no semestre que vem
Orientador|m|Coordenador|Some quando mais precisa|Responde o e-mail com "ok"
Seminário|f|Prova oral|Mão suando|Slide lido em voz alta
Cálculo 1|f|Física 3|Derruba turmas|Limite e derivada
Vestibular|f|Concurso público|Ano inteiro para um dia|Caneta preta e portão fechando
Estágio|f|Primeiro emprego|Experiência exigida para ter experiência|Faz café e planilha
Bibliografia|d|Citação|Fica no final|Autor, ano e ponto no lugar certo
Plágio|d|Cola|Copia e cola|Programa detecta porcentagem
> Fica no campus
Bandejão|m|Cantina|Barato e misterioso|Carne de quê?
Biblioteca universitária|f|Sala de estudos|Cheia só em semana difícil|Multa por atraso
República|m|Kitnet|Louça de três semanas|Aluguel dividido
Centro acadêmico|m|Atlética|Sofá furado e política|Sigla com duas letras
Laboratório|f|Oficina de maquetes|Não toque sem luva|Jaleco
Xerox|m|Papelaria|Pasta do professor|Fila antes da prova
Estacionamento lotado|m|Ponto de ônibus|Chega às sete ou desiste|Vaga longe do prédio
Auditório|d|Sala trezentos e dois|Palestra vale horas|Poltrona que dobra e ar gelado
Secretaria acadêmica|m|Reitoria|Só abre quando você não pode|Pede protocolo
> Todo mundo passa por isso
Trote|m|Primeira semana|Tinta na cara|Pede moeda no semáforo
Matrícula|f|Grade de horários|O sistema cai|Disputa por turma boa
Chopada|f|Churrasco da turma|Caneca pendurada|Festa patrocinada pela atlética
Jogos universitários|f|Intercâmbio|Quatro dias sem dormir|Ônibus, bateria e alojamento
Colação de grau|f|Baile de formatura|Nome chamado errado|Beca e canudo vazio
Lista de presença|m|Chamada oral|Assina por mim|Folha que roda na sala
Greve|m|Recesso|Muda o calendário todo|Assembleia vota
Semana acadêmica|m|Feira de profissões|Certificado é o objetivo|Palestras e brindes
Trancar o curso|d|Mudar de curso|Conversa difícil em casa|Pausa que pode ser para sempre
Virar a noite|f|Acordar às cinco|Café e arrependimento|Terminar o trabalho às seis da manhã
Bolsa de estudos|m|Financiamento|Alivia o bolso|Precisa manter a média
> Figura conhecida
Calouro|f|Veterano|Perdido no corredor|Chega adiantado e de caderno novo
Nerd da turma|f|Representante de turma|Todos sentam perto na prova|Pergunta faltando um minuto
Quem some do grupo|f|Quem faz tudo sozinho|Aparece na apresentação|Coloca meu nome aí
Professor carrasco|f|Professor gente boa|Fama atravessa gerações|Ninguém tira dez comigo
Aluno que só aparece na prova|m|Aluno de intercâmbio|Quem é esse?|Mistério da última fileira
Monitor|d|Bolsista|Salva na véspera|Explica melhor que o professor
Formando|d|Doutorando|Já não liga para nada|Falta só entregar as horas complementares
> Vai na mochila
Post-it|d|Marca-texto|Colorido e gruda|Amarelo na parede do quarto
Calculadora científica|m|Régua de cálculo|Quase ninguém usa os botões|Seno e cosseno
Apostila|m|Slides da aula|Espiral|Pilha de cópias encadernadas
`,
  },
];
