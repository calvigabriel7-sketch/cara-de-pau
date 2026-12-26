import type { RawCategory } from '../parse';

export const PARTE_E: RawCategory[] = [
  {
    id: 'trabalho', name: 'Trabalho', forbidden: ['trabalho', 'empresa', 'chefe', 'escritório', 'emprego'],
    data: `
> Acontece na firma
Reunião|f|Videochamada|Sempre demora mais que o previsto|Todo mundo com sono em volta da mesa
Entrevista de emprego|f|Primeiro encontro|Dá frio na barriga|Perguntam os seus defeitos
Demissão|m|Férias|Muda a vida em um dia|Sai com uma caixa na mão
Promoção de cargo|m|Aumento de salário|Motivo para comemorar|Título novo e mais problema
Hora extra|f|Plantão|O dia fica mais comprido|Às vezes vira folga no banco
Home office|f|Folga|Dá para ficar de meia|Pijama embaixo, camisa em cima
Happy hour|f|Festa da firma|Vem depois do expediente|Sexta no bar com os colegas
Treinamento|m|Palestra|A gente aprende, ou finge|Tem apostila e crachá
Dinâmica de grupo|d|Gincana|Todo mundo meio sem graça|O RH observa calado
Intervalo do café|f|Hora do almoço|Dura pouco|Fofoca ao lado da garrafa térmica
> Gente da firma
Chefe|f|Dono da empresa|Manda nos outros|Todo mundo disfarça quando chega
Estagiário|f|Trainee|Está começando|Sobra para ele imprimir tudo
Recursos humanos|m|Departamento pessoal|Cuida das pessoas|Chama para conversar, e dá medo
Secretária|f|Recepcionista|Organiza a vida de alguém|Atende, marca e desmarca
Sócio|m|Cunhado|Divide com você|Metade do lucro e da dor de cabeça
Cliente chato|f|Vizinho chato|Nunca está satisfeito|Sempre tem razão, dizem
Colega puxa-saco|m|Aluno queridinho|Elogia demais|Ri de toda piada do superior
Autônomo|m|Microempreendedor|Faz o próprio horário|Não tem férias pagas
Vigia noturno|m|Guarda-costas|Acordado quando todos dormem|Lanterna, rádio e café
> Tem na mesa ou na gaveta
Crachá|f|Carteirinha|Mostra quem você é|Pendurado no pescoço
Grampeador|m|Perfurador|Junta as coisas|Falha sempre na última folha
Planilha|f|Tabela|Cheia de quadradinhos|Uma fórmula errada estraga tudo
Caneca personalizada|f|Garrafinha|Cada um tem a sua|Frase engraçada e café frio
Cadeira giratória|m|Poltrona|Tem rodinhas|Todo mundo já apostou corrida nela
Quadro branco|m|Mural de avisos|Fica na parede|O canetão nunca funciona
Carimbo|m|Selo|Faz barulho na mesa|Sem ele, não vale
Agenda|f|Calendário|Organiza os dias|Comprada em janeiro, esquecida em março
Arquivo morto|d|Depósito|Ninguém quer mexer|Caixas com papel de vinte anos
Bebedouro|m|Filtro de barro|Ponto de encontro|Copinho e conversa
> Mexe com dinheiro ou papelada
Salário|f|Mesada|Chega e já vai embora|Cai no quinto dia útil
Vale-refeição|f|Cesta básica|Só serve para uma coisa|Acaba no dia vinte
Décimo terceiro|m|Bônus|Vem no fim do ano|Já chega comprometido com presente
Nota fiscal|m|Recibo|Pouca gente guarda|Perguntam se quer com CPF
Imposto de renda|m|IPVA|Ninguém gosta|O leão quer saber de tudo
Aposentadoria|f|Férias longas|Um dia chega|Dominó na praça
Currículo|f|Biografia|Resume uma vida|Jura inglês intermediário
Atestado médico|f|Receita|Justifica uma falta|Segunda-feira é campeã
> Palavra de quem usa gravata
Meta|m|Prazo|Sempre aumenta|Bateu, toca o sino
Networking|d|Amizade|Conhecer gente com interesse|Cartão de visita no coquetel
Feedback|d|Bronca|Vem depois do que você fez|Crítica no meio de dois elogios
Apresentação de slides|m|Seminário|Todos olham para a tela|O computador trava bem na hora
Ponto eletrônico|m|Catraca|Marca a hora|Todo mundo corre por causa dele às oito
`,
  },
  {
    id: 'infancia', name: 'Infância', forbidden: ['criança', 'brincar', 'pequeno', 'escola', 'brinquedo'],
    data: `
> Dá para brincar
Boneca|f|Urso de pelúcia|Vira filha de alguém|Ganha roupa, nome e penteado
Carrinho de controle remoto|m|Autorama|Corre pela sala|A pilha acaba rápido
Ioiô|f|Bilboquê|Sobe e desce|Preso no dedo por um fio
Bambolê|f|Corda|Precisa rebolar|Gira na cintura
Cama elástica|m|Escorregador|Fila de cinco em cinco minutos|Pula alto e sem sapato
Escorregador|f|Tobogã|Sobe de um jeito, desce de outro|Quente no sol do parquinho
Balanço|f|Gangorra|Vai para a frente e para trás|Alguém tem que empurrar
Gangorra|m|Balanço|Precisa de dois|Um sobe, outro desce
Massinha|f|Argila|Suja a mesa|Vira cobrinha colorida
Estilingue|m|Arminha de água|Assusta passarinho|Forquilha e borracha
Pião|f|Ioiô|Gira|Enrola a fieira e solta
Bolha de sabão|f|Balão de gás|Dura pouco|Sopra e estoura
Telefone de lata|d|Walkie-talkie|Dois falam, nem sempre se ouvem|Um barbante no meio
Casinha na árvore|m|Barraca|Clube secreto|Só entra com senha
Cabana de lençol|m|Barraca|Montada na sala|Vira castelo até a hora de dormir
Polícia e ladrão|f|Pega-pega|Correria em dois times|Um lado prende, o outro foge
Pega-pega|f|Polícia e ladrão|Só precisa de perna|Encostou, está com você
Passa-anel|d|Telefone sem fio|Todos sentados em roda|Mãos juntas e cara de quem não sabe
> Memória de criança
Dente de leite|f|Fada do dente|Cai e vira festa|Vale moeda embaixo do travesseiro
Fada do dente|m|Papai Noel|Visita de noite|Deixa moeda em troca
Bicho-papão|f|Homem do saco|Mora embaixo da cama|Ajudava os pais a mandar dormir
Amigo imaginário|m|Anjo da guarda|Só uma pessoa vê|Leva a culpa da bagunça
Cartinha para o Papai Noel|m|Lista de presentes|Escrita em dezembro|Jura que se comportou bem
Primeiro dia de aula|f|Primeiro dia de trabalho|Dá medo e alegria|Choro no portão e mochila nova
Lancheira|f|Marmita|Abre no recreio|Suco de caixinha e sanduíche
Recreio|f|Intervalo|A melhor parte da manhã|Toca o sinal e sai todo mundo correndo
Boletim|f|Carta da diretora|Os pais querem ver|Nota vermelha escondida na mochila
Diretoria da escola|m|Sala dos professores|Ninguém quer ir|Banquinho de espera e cara de santo
Bilhete para os pais|m|Bronca|Volta assinado|Falsificar a assinatura era um plano
Tabuada|f|Soletração|Decorada na marra|Sete vezes oito é o terror
Ditado|m|Redação|Um fala, os outros fazem|Palavra por palavra no caderno
Lápis de cor|f|Giz de cera|Vem em caixa de doze|O branco nunca acaba
Caderno de caligrafia|d|Diário|Repetição sem fim|Letra redonda dentro da linha
Festa do pijama|f|Acampamento|Ninguém dorme|Colchão na sala e conversa até tarde
Piolho|m|Catapora|Passa de um para o outro|Pente fino e cabeça coçando
Catapora|m|Sarampo|Todo mundo tinha que pegar|Bolinhas que coçam
Castigo|f|Bronca|Vem depois da arte|Uma semana sem televisão
Joelho ralado|f|Braço quebrado|Troféu de rua|Arde com merthiolate
Merthiolate|d|Band-aid|Ardia só de ver|Vermelho, com soprinho da mãe
Vacina|f|Exame de sangue|Protege, mas assusta|Pirulito depois da picada
> Dava alegria em qualquer tarde
Desenho animado|f|Gibi|Manhã de sábado|Bicho falante que nunca morre
Gibi|f|Álbum de figurinhas|Lido em qualquer lugar|Balõezinhos e quadrinhos
Canção de ninar|m|Parlenda|Baixinho e devagar|Boi da cara preta
Algodão-doce|f|Maçã do amor|Some na boca|Nuvem cor-de-rosa no palito
Geladinho|f|Raspadinha|Refresca e mancha a roupa|Vem em um saquinho comprido
Bala de goma|m|Pirulito|Gruda no dente|Colorida, com açúcar por fora
Pirulito|f|Bala|Doce com cabo|Dura bastante, se você não morder
`,
  },
  {
    id: 'roupas', name: 'Roupas e moda', forbidden: ['vestir', 'corpo', 'usar', 'loja', 'tecido'],
    data: `
> Veste da cintura para cima
Camiseta|f|Regata|Todo mundo tem várias|Manga curta e estampa
Regata|f|Top|Boa para o calor|Sem manga
Moletom|f|Casaco de lã|Abraça no frio|Capuz e bolso de canguru
Jaqueta de couro|m|Jaqueta jeans|Dá pinta de rebelde|Combina com moto
Terno|f|Smoking|Roupa de gente séria|Noivo, advogado e segurança
Colete|m|Suspensório|Sem manga, por cima|Pescador e fotógrafo têm o seu
Suéter|m|Cardigã|Esquenta|Presente tricotado pela avó
Sobretudo|d|Capa de chuva|Vai quase até o chão|Detetive de filme antigo
Camisa social|f|Camisa polo|Dá trabalho passar|Botão até o pescoço
Camisa xadrez|f|Camisa listrada|Quadradinhos|Sertanejo e lenhador
> Veste da cintura para baixo
Calça jeans|f|Calça de moletom|Vai com quase tudo|Azul, e melhora com o tempo
Bermuda|f|Shorts|Perna de fora|Proibida em repartição
Minissaia|f|Vestido curto|Já foi escândalo|Precisa cuidado para sentar
Legging|f|Meia-calça|Justa e confortável|Uniforme de academia
Cueca samba-canção|m|Short de pijama|Larga e antiga|Avô dorme com ela
Meia-calça|m|Legging|Fina e delicada|Desfia no pior momento
Saia longa|m|Vestido|Esconde os pés|Prende na escada rolante
> Vai no pé
Meia|f|Pantufa|O par sempre some|Fica por dentro do calçado
Salto alto|f|Plataforma|Ganha uns centímetros|Termina a festa na mão
Sandália|f|Rasteirinha|Deixa os dedos respirarem|Tem tirinhas e fivela
Bota|f|Galocha|Protege até a canela|Caubói não tira
Pantufa|f|Meia grossa|Só dentro de casa|Macia, às vezes com orelha de bicho
Sapato social|m|Mocassim|Precisa de graxa|Aperta o noivo
Palmilha|d|Cadarço|Ninguém vê|Vai dentro, para aliviar
Cadarço|m|Velcro|Se soltar, alguém cai|Laço de orelha de coelho
> Completa o visual
Gravata|f|Lenço de bolso|Aperta o pescoço|Nó que poucos sabem dar
Cinto|f|Suspensório|Segura as pontas|Ganha um furo a mais depois do Natal
Cachecol|f|Echarpe|Enrola no frio|Comprido, no pescoço
Luva|f|Munhequeira|Veste os dedos|Some sempre uma só
Boina|m|Chapéu|Fica de lado|Pintor francês
Bandana|m|Lenço|Amarra na cabeça|Motoqueiro e cachorro têm uma
Brinco|f|Piercing|Vem em par|Some um pelo caminho
Colar de pérolas|m|Corrente de ouro|Coisa de gente chique|Presente que veio da ostra
Pulseira de miçanga|m|Fitinha|Feita à mão|Bolinhas coloridas no elástico
Anel de formatura|d|Aliança|Pedra colorida no dedo|Só depois do diploma
Tiara|m|Faixa de cabelo|Coisa de princesa|Vai de orelha a orelha
Bolsa de grife|m|Bolsa falsificada|Cara demais|Ganha uma cadeira só para ela
> Mundo da moda
Passarela|m|Tapete vermelho|Todos olham quem anda ali|Modelo indo e voltando
Manequim|m|Modelo|Nunca reclama da pose|Parado na vitrine
Provador|f|Vestiário|Espelho que mente|Cortina que não fecha direito
Liquidação|f|Brechó|Deixa gente louca|Setenta por cento e sacola cheia
Brechó|m|Bazar|Tem história|Roupa de segunda mão
Etiqueta|m|Código de barras|Coça a nuca|Diz como lavar, e ninguém lê
Zíper|f|Velcro|Abre e fecha|Emperra na hora do aperto
Estampa de oncinha|m|Listra de zebra|Chama atenção|Selvagem, sem sair da cidade
Uniforme|f|Farda|Todo mundo igual|Escola, time e empresa
`,
  },
  {
    id: 'corpo', name: 'Corpo e saúde', forbidden: ['médico', 'doença', 'remédio', 'dor', 'pessoa'],
    data: `
> Faz parte da gente
Cotovelo|m|Joelho|Dobra|Bater ali dá choque
Umbigo|f|Orelha|Tem de dois tipos|Junta fiapo no meio da barriga
Tornozelo|m|Pulso|Torce fácil|Fim da perna, começo do pé
Nariz|f|Orelha|Fica bem no meio|Escorre no inverno
Orelha|f|Nariz|Vem em dupla|Segura brinco e óculos
Língua|f|Dente|Descansa pouco|Serve para provar e para provocar
Sobrancelha|m|Cílios|Fala sem abrir a boca|São duas, e às vezes uma só
Cílios|m|Sobrancelha|Pequenos e delicados|Caiu um, faz um pedido
Bigode|f|Barba|Nem todo rosto tem|Mora entre o nariz e a boca
Barba|f|Costeleta|Cresce sozinha|A do Papai Noel é branca
Covinha|d|Sarda|Aparece no sorriso|Buraquinho na bochecha
Sarda|d|Pinta|O sol ajuda a aparecer|Pontinhos no rosto do ruivo
Coração|f|Pulmão|Não tira folga|Dispara quando a gente se apaixona
Cérebro|f|Computador|Comanda tudo|Parece uma noz
Fígado|m|Rim|Sofre depois da festa|Filtra o que você bebeu
Esqueleto|f|Músculo|Sustenta tudo por dentro|Enfeite de Dia das Bruxas
Impressão digital|m|Assinatura|Só você tem a sua|Desbloqueia o celular e entrega ladrão
> O corpo faz sem pedir
Espirro|f|Tosse|Ninguém segura|Alguém responde saúde
Bocejo|f|Espirro|Pega em quem está perto|Boca aberta de sono
Arroto|f|Pum|Falta de educação à mesa|Refrigerante ajuda
Cócegas|f|Coceira|Faz rir sem graça nenhuma|Sola do pé e barriga
Arrepio|m|Calafrio|Vem com frio ou com medo|Pelo do braço em pé
Cãibra|m|Torcicolo|Chega sem avisar|Panturrilha dura no meio da noite
Suor|f|Lágrima|Sai no calor|Camisa marcada no sovaco
Lágrima|f|Suor|Salgada|Cebola e despedida
Formigamento|d|Cãibra|Dura pouco e incomoda|Sentou em cima da perna
Ronco|f|Assobio|Incomoda quem está do lado|Motosserra na madrugada
Sonho|f|Pesadelo|Some quando você tenta contar|Cinema de olho fechado
Pesadelo|m|Sonho|Acorda assustado|Corre e não sai do lugar
> Ninguém quer ter
Gripe|f|Resfriado|Derruba por uns dias|Lenço, chá e cobertor
Dor de barriga|f|Enjoo|Exige pressa|Banheiro longe é tragédia
Torcicolo|m|Dor nas costas|Olha só para um lado|Dormiu de mau jeito
Alergia|m|Coceira|Cada um tem a sua|Camarão, poeira ou pelo de gato
Enxaqueca|m|Ressaca|Pede escuro e silêncio|Lateja de um lado da cabeça
Verruga|d|Espinha|Cresce onde não foi chamada|Nariz de bruxa
Espinha|f|Verruga|Aparece na véspera|Adolescente conhece bem
Calo|m|Bolha|Culpa do sapato ou da enxada|Pele dura
Insônia|m|Pesadelo|A noite fica comprida|Contar carneiro não resolve
> Cuida da saúde
Injeção|f|Vacina|Dura um segundo|Agulha
Termômetro|f|Balança|Dá um número|Vai embaixo do braço
Curativo|f|Gaze|Cobre um machucado|Dói para tirar de uma vez
Muleta|m|Bengala|Ajuda a andar|Vem em par, embaixo do braço
Gesso|m|Tala|Fica um mês|Os amigos escrevem em cima
Aparelho nos dentes|f|Dentadura|Anos de paciência|Borrachinha colorida e sorriso de metal
Raio X|m|Ultrassom|Vê por dentro|Chapa em preto e branco
Massagem|f|Alongamento|Alivia|Um pouco mais para baixo, aí!
Dieta|f|Jejum|Começa sempre na segunda|Acaba no primeiro rodízio
Balança|f|Termômetro|Nem sempre dá boa notícia|Todo mundo tira o sapato antes
Check-up|d|Consulta|Uma vez por ano, em tese|Bateria de exames para ficar tranquilo
`,
  },
  {
    id: 'fantasia', name: 'Fantasia e terror', forbidden: ['história', 'filme', 'medo', 'livro', 'magia'],
    data: `
> Assusta
Vampiro|f|Morcego|Só sai de noite|Odeia alho
Lobisomem|f|Vampiro|Muda uma vez por mês|Lua cheia e muito pelo
Zumbi|f|Múmia|Anda devagar|Tem fome de cérebro
Múmia|f|Zumbi|Dormiu milhares de anos|Enrolada em faixas
Fantasma|f|Alma penada|Atravessa parede|Lençol com dois furos
Frankenstein|m|Robô|Feito de pedaços|Parafuso no pescoço
Boneco assassino|m|Palhaço assustador|Pequeno e perigoso|Parece brinquedo, mas tem faca
Bruxa|f|Feiticeira|Voa sem avião|Gato preto, verruga e caldeirão
Exorcismo|d|Benzimento|Alguém precisa sair dali|Cama que levanta e padre
Tábua ouija|d|Cartas de tarô|Pergunta sem saber quem responde|Letras e um copo que anda
Caixão|m|Baú|Cabe uma pessoa|Cama de quem odeia alho
Sexta-feira treze|f|Dia das Bruxas|Dia de azar|Gato preto e máscara de hóquei
Dia das Bruxas|f|Carnaval|Todo mundo fantasiado|Doces ou travessuras
Barulho no sótão|m|Passos no corredor|Deve ser o vento|Casa vazia, e alguém anda lá em cima
> Mora no conto de fadas
Princesa|f|Rainha|Mora em lugar chique|Espera alguém na torre
Príncipe encantado|f|Cavaleiro|Chega no fim e leva a fama|Cavalo branco e beijo
Dragão|f|Dinossauro|Guarda tesouro|Cospe fogo
Fada madrinha|m|Gênio da lâmpada|Resolve em cima da hora|Abóbora, vestido e prazo até meia-noite
Gênio da lâmpada|f|Fada madrinha|Atende pedidos|São três, e nada de pedir mais
Unicórnio|f|Cavalo alado|Todo mundo queria ver|Um chifre só e arco-íris
Sereia|f|Iara|Metade de um jeito, metade de outro|Canta e tem cauda
Duende|m|Gnomo|Pequeno e travesso|Pote de ouro e gorro
Ogro|m|Troll|Mal-humorado e grande|Mora no pântano
Varinha mágica|f|Cajado|Fina e poderosa|Um toque e puf
Poção|m|Chá|Bebe quem tem coragem|Ferve no caldeirão
Tapete voador|m|Vassoura de bruxa|Transporte sem trânsito|Aladim foi passear nele
Maçã envenenada|m|Poção do sono|Bonita por fora|Uma mordida e ela dorme
Sapatinho de cristal|m|Coroa|Só serve em uma pessoa|Perdido à meia-noite
Espelho mágico|m|Bola de cristal|Responde com sinceridade|Diz quem é a mais bela
Lobo mau|f|Raposa|Sopra forte|Engana a vovó
Casa de doces|m|Fábrica de chocolate|Boa demais para ser verdade|João e Maria caíram nessa
> Vem de outro mundo
Alienígena|f|Robô|Vem de longe|Verde, de olhos grandes
Disco voador|f|Satélite|Alguém filmou, tremido|Leva vaca embora
Abdução|d|Sequestro|Some e volta sem lembrar|Luz forte vinda do céu
Máquina do tempo|f|Teletransporte|Para consertar um erro antigo|Cuidado para não encontrar o seu avô
Teletransporte|m|Máquina do tempo|Adeus, trânsito|Some daqui e aparece lá
Super-herói|f|Vilão|Vida dupla|Capa e cueca por cima
Vilão|f|Mercenário|Tem um plano|Risada maligna e gato no colo
Capa da invisibilidade|m|Disfarce|Ninguém vê você com ela|Harry levou para a escola
Clone|m|Irmão gêmeo|Igualzinho a você|Feito em laboratório
Apocalipse|m|Eclipse|Depois disso, mais nada|Cidades vazias e estoque de enlatado
Portal|d|Túnel|Atravessou, está em outro lugar|Brilha no meio do nada
Profecia|d|Previsão|Ninguém leva a sério, no começo|Fala de um escolhido
Maldição|m|Praga|Passa de geração em geração|Quem abriu a tumba sabe
Ciclope|d|Gigante|Enxerga o suficiente|Um olho só
Centauro|d|Minotauro|Corre e conversa|Gente em cima, cavalo embaixo
`,
  },
  {
    id: 'natureza', name: 'Natureza e espaço', forbidden: ['terra', 'mundo', 'vida', 'planeta', 'grande'],
    data: `
> Olhando para cima
Lua|f|Sol|Muda de forma|São Jorge mora lá
Sol|f|Lua|Não dá para olhar direto|Nasce e se põe
Estrela cadente|f|Satélite|Passa rápido|Faz um pedido
Arco-íris|f|Aurora boreal|Aparece depois|Sete cores e um pote de ouro
Neblina|m|Fumaça|Some quando esquenta|Farol baixo na serra
Raio|f|Relâmpago|Dura um instante|Não cai duas vezes, dizem
Trovão|f|Fogos de artifício|Cachorro odeia|Vem logo depois do clarão
Cometa|m|Asteroide|Volta de tempos em tempos|Tem cauda
Eclipse|m|Lua cheia|Todo mundo olha para cima|Um entra na frente do outro
Via Láctea|d|Constelação|Longe e enorme|Nosso endereço no universo
Buraco negro|m|Ralo|Engole tudo|Nem a luz escapa
Saturno|m|Júpiter|Muito longe daqui|Tem anéis
Marte|f|Vênus|Querem morar lá|Vermelho, com jipe da Nasa
Aurora boreal|d|Arco-íris|Precisa ir longe e passar frio|Cortina verde no céu do norte
> A natureza quando se irrita
Terremoto|f|Vulcão|Tudo balança|O lustre avisa primeiro
Vulcão|f|Montanha|Dorme por séculos|Lava e cinza
Furacão|f|Tornado|Ganha nome de gente|Passa e leva o telhado
Tornado|m|Furacão|Gira|Levou a casa da Dorothy
Tsunami|m|Enchente|O mar recua antes|Uma parede de água
Enchente|f|Tsunami|Chuva demais|Sofá boiando na rua
Avalanche|m|Deslizamento|Um grito pode causar|Neve morro abaixo
Granizo|m|Neve|Estraga carro|Pedra de gelo caindo
Geada|m|Orvalho|Preocupa o agricultor|Campo branco de manhã
Redemoinho|m|Ralo|Gira e puxa|O saci viaja nele
Incêndio na mata|m|Fogueira|Se espalha rápido|Brigada, fumaça e bicho fugindo
> Aparece em uma trilha
Rio|f|Lago|Corre sem pernas|Nasce pequeno e acaba no mar
Lagoa|f|Rio|Água parada|Sapo e pedalinho
Floresta|f|Bosque|Fácil de se perder|Bicho e árvore por todo lado
Pântano|m|Mangue|O pé afunda|Casa de ogro e jacaré
Areia movediça|m|Lama|Quanto mais mexe, pior|Engole devagar
Girassol|f|Margarida|Muda de posição|Amarelo e segue a luz
Cacto|f|Coqueiro|Aguenta sede|Abraçar não é boa ideia
Rosa|f|Girassol|Presente clássico|Linda, mas tem espinho
Cogumelo|m|Alface|Aparece depois da chuva|Casa de duende, ou recheio de pizza
Trevo de quatro folhas|m|Ferradura|Difícil de achar|Traz sorte
Bambu|m|Cana|Enverga, mas não quebra|Comida de panda
Samambaia|d|Espada-de-são-jorge|Enfeita casa de vó|Pendurada na varanda
Árvore|f|Arbusto|Dá sombra|Tem tronco, galho e balanço
Semente|m|Raiz|Começa tudo|Vira planta se você regar
Orvalho|d|Geada|Molha sem chover|Gotinhas na grama cedinho
Pedra preciosa|m|Cristal|Vale muito|Diamante e esmeralda
Fóssil|d|Estátua|Guarda o passado|Osso de dinossauro na rocha
Eco|d|Sombra|Responde sem pensar|Repete o que você grita na montanha
Ninho|m|Toca|Feito de galhinhos|Ovos no alto
Colmeia|m|Formigueiro|Ninguém fica à toa ali|Rainha, zumbido e mel
`,
  },
];
