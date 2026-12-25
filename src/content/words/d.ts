import type { RawCategory } from '../parse';

export const PARTE_D: RawCategory[] = [
  {
    id: 'cotidiano', name: 'Situações do cotidiano', forbidden: ['sempre', 'dia', 'gente', 'acontece', 'normal'],
    data: `
> Começo do dia
Perder a hora|f|Perder o ônibus|Correria|Só mais cinco minutos
Fila do pão|f|Fila do banco|Conversa de vizinho|Seis, bem moreninhos
Acabar o gás|f|Cair a internet|Sempre na pior hora|No meio do banho ou do arroz
Banho gelado|m|Banho demorado|Coragem|Chuveiro queimou
Trânsito|m|Metrô lotado|Desculpa universal|Buzina e rádio
Elevador quebrado|f|Portão emperrado|Décimo andar|Escada com sacolas
Pisar em peça de brinquedo|m|Bater o dedinho na quina|Palavrão garantido|No escuro e descalço
Esquecer o guarda-chuva|f|Esquecer a chave|Bem hoje|Céu limpo quando saiu
Vestir a roupa do avesso|m|Sair com meias trocadas|Alguém avisa no fim do dia|Etiqueta para fora
> Encontro constrangedor
Esquecer o nome da pessoa|f|Confundir alguém na rua|Oi, você!|Apresentem-se vocês mesmos
Dar tchau para quem não era|f|Rir na hora errada|Disfarça coçando a cabeça|O aceno ia para outra pessoa
Conversa de elevador|f|Conversa com taxista|Esfriou, né?|Vinte segundos falando do tempo
Porta de puxar que você empurra|m|Vidro limpo demais|Está escrito bem ali|Força para o lado errado
Cumprimento atrapalhado|d|Beijo no lado errado|Mão, abraço ou soquinho?|Um beijo ou dois
Roncar no ônibus|m|Dormir no cinema|Acorda e finge|Cabeça na janela
Falar com a boca cheia|f|Engasgar com água|Nem tente|Mão na frente e desculpa
Barriga roncando na reunião|m|Celular tocando no velório|Todos ouviram|Fome no silêncio
Voz gravada|d|Foto de documento|Não é possível que eu seja assim|Ouvir a si mesmo no áudio
> Problema doméstico
Lavar a louça|f|Lavar o banheiro|Ninguém se oferece|Mais nasce do que acaba
Estender roupa|f|Passar roupa|Olha para o céu antes|Prendedor na boca
Trocar a lâmpada|f|Desentupir a pia|Quantos são necessários?|Sobe na cadeira
Pagar boleto|m|Declarar imposto|Todo mês|Dia dez e código comprido
Consertar o que estava bom|d|Montar móvel|Sobraram parafusos|Eu mesmo resolvo
Geladeira vazia|m|Pote sem tampa|Abre três vezes|Só água e mostarda
Cheiro de queimado|f|Vazamento|Alguém corre|Esqueceu a panela
Faxina de sábado|m|Mudança de casa|Música alta e balde|Mãe acorda todo mundo
Comida na marmita|f|Resto de ontem|Micro-ondas da firma|Pote de sorvete no freezer
> Rua e obrigação
Fila do supermercado|f|Consulta atrasada|A do lado anda mais|Só tenho três itens
Senha de atendimento|d|Ficha de cadastro|Papelzinho com número|Painel pula o seu
Dentista na segunda|m|Exame em jejum|Marcou e adia|Barulhinho do motor
Troco errado|d|Moeda no chão|Conta de cabeça|Percebe na calçada
Ônibus errado|f|Rua sem saída|Percebe tarde|Desce e volta
Encomenda extraviada|m|Encomenda na portaria|Saiu para entrega|Rastreio parado em Curitiba
Vizinho furando parede|m|Alarme de carro|Domingo às oito|Que quadro é esse?
Reunião que podia ser e-mail|f|Ligação de telemarketing|Todos concordam|Uma hora para um aviso
Chuva sem guarda-chuva|f|Vento no cabelo|Corre de marquise em marquise|Chega ensopado
Feriado na quarta|d|Sexta-feira|Não dá para emendar|Descanso no meio
Provar roupa|d|Trocar presente|Luz cruel|Cortina que não fecha
Pedir desconto|m|Parcelar em doze vezes|À vista tem?|Faz por quanto?
Fingir que está ocupado|m|Fingir que ouviu|Teclado rápido|Chefe passando
Promessa de segunda-feira|m|Resolução de Ano-Novo|Agora vai|Dieta e academia
`,
  },
  {
    id: 'relacionamentos', name: 'Relacionamentos', forbidden: ['amor', 'namorar', 'casal', 'relação', 'gostar'],
    data: `
> Começo
Primeiro encontro|f|Entrevista de emprego|Nervoso e perfumado|O que você faz da vida?
Primeiro beijo|f|Primeira viagem a dois|Ninguém esquece|De olhos fechados, talvez com aparelho
Aplicativo de namoro|f|Encontro às cegas|Direita ou esquerda|Foto com peixe
Cantada ruim|f|Elogio exagerado|Caiu do céu?|Seu pai é padeiro?
Correio elegante|f|Bilhetinho na aula|Anônimo e vermelho|Festa junina entrega
Amor à primeira vista|f|Amor platônico|Câmera lenta|Um olhar e pronto
Crush|m|Ficante|Olha e disfarça|Finge que não viu passar
Pedido de namoro|f|Pedido de casamento|Joelho opcional|Resposta de três letras
Conhecer os sogros|f|Conhecer os amigos|Melhor comportamento|Repete o prato por educação
Apelido carinhoso|m|Voz de bebê|Vergonhoso em público|Mozão
> Vida a dois
Aliança|m|Colar de casal|Volta completa|Mão esquerda ou direita
Lua de mel|f|Fim de semana romântico|Logo depois da festa|Pétalas e malas
Dia dos Namorados|f|Aniversário de namoro|Restaurante lotado|Doze de junho
Dormir de conchinha|f|Dividir o cobertor|Braço dormente|Encaixe de lado
Foto de perfil junto|m|Conta conjunta em rede social|Todos entendem o recado|Um rosto colado no outro
Dividir a senha|d|Dividir a sobremesa|Prova de confiança|Streaming usado por dois
Discutir o jantar|f|Escolher o filme|Tanto faz|Pode ser pizza? Pizza não
Ciúme|m|Insegurança|Quem é essa pessoa?|Curtida suspeita
Precisamos conversar|f|Me liga quando puder|Gela o sangue|Frase que nunca traz notícia boa
Morar junto|f|Adotar um cachorro|Guarda-roupa pequeno demais|Duas escovas no mesmo copo
Chá de panela|d|Lista de presentes|Prepara a casa|Amigas e liquidificador
Bodas de ouro|d|Renovação de votos|Muito tempo|Cinquenta anos
Relacionamento à distância|f|Namoro escondido|Saudade e passagem|Boa-noite por chamada
Presente esquecido|d|Data esquecida|Improvisa no posto|Flores murchas às pressas
> Drama
Término|f|Dar um tempo|Playlist triste|Não é você, sou eu
Ex|m|Sogra|Melhor nem falar|Aparece quando você está mal vestido
Recaída|m|Mensagem de madrugada|Jurou que não|Oi, sumida
Traição|f|Mentira|Batom no colarinho|Virou letra de sertanejo
Divórcio|f|Mudança de status|Papelada|Quem fica com o cachorro?
Segurar vela|m|Bancar o cupido|Terceiro na mesa|Fica olhando enquanto os dois se beijam
Friendzone|f|Amizade colorida|Você é como um irmão|Gosta e não é correspondido
Vácuo|m|Ghosting|Silêncio|Leu e sumiu
Tóxico|d|Grudento|Os amigos já avisaram|Bandeira vermelha
Buquê de desculpas|m|Carta de amor|Alguém errou|Flores fora de data
DR|f|Terapia de casal|Dura a madrugada|Duas letras temidas
> Gente e jeito
Alma gêmea|m|Metade da laranja|Existe só uma, dizem|Tampa da panela
Casal que briga em público|m|Casal grudento|Todo mundo finge que não vê|Clima na mesa do bar
Solteiro convicto|d|Viúvo|Melhor assim|Não divide a cama nem a pizza
Melhor amigo|f|Irmão|Sabe demais para virar inimigo|Padrinho garantido
Santo casamenteiro|m|Mãe casamenteira|Fica de castigo até resolver|Treze de junho
Paquera na academia|m|Paquera no trabalho|Vai usar esse aparelho?|Entre uma série e outra
Beijo na testa|d|Beijo na mão|Carinho ou despedida?|Sinal de respeito acima dos olhos
`,
  },
  {
    id: 'engracadas', name: 'Engraçadas', forbidden: ['engraçado', 'rir', 'piada', 'vergonha', 'ridículo'],
    data: `
> O corpo entrega
Pum no elevador|f|Arroto na mesa|Todos suspeitam de todos|Silencioso e mortal
Soluço|m|Espirro|Susto resolve|Hic
Cera de ouvido|f|Remela|Melhor não comentar|Cotonete encontra
Chulé|f|Cecê|Tira o sapato e pronto|Vem do tênis
Barriga de chope|f|Papada|Investimento de anos|Apoia o copo
Careca brilhante|f|Peruca torta|Reflete|Economiza no xampu
Unha encravada|m|Calo|Dói mais do que parece|Dedão sofre
Dente com alface|f|Zíper aberto|Ninguém avisa|Sorriso verde
Dança desengonçada|f|Passinho ensaiado|Sente a música do jeito dele|Cotovelo para todo lado
Bigode de leite|d|Batom no dente|A pessoa não percebeu|Branco acima da boca
Risada de porco|m|Gargalhada escandalosa|Contagia|Ronco no meio
> Objeto suspeito
Papel higiênico|f|Lenço umedecido|Faz falta na hora|Por cima ou por baixo?
Cueca furada|f|Meia sem par|Da sorte|Não joga fora, é confortável
Desentupidor|d|Escova de privada|Ventosa|Borracha com cabo no banheiro
Pijama de bichinho|m|Pantufa|Não abra a porta assim|Capuz com orelha
Pochete|m|Doleira|Voltou à moda?|Na cintura do turista
Dentadura|f|Aparelho móvel|Dorme no copo|Sorriso que se tira
Boneco de posto|m|Espantalho|Dança com o vento|Braços infláveis
Galinha de borracha|d|Almofada de pum|Loja de pegadinha|Aperta e grita
Bidê|d|Chuveirinho|Já foi chique|Banheiro da vó
Peruca|m|Aplique|Vento é inimigo|Cabelo que não é seu
> Situação absurda
Fugir de ganso|f|Fugir de abelha|Ele não tem medo de você|Bico e fúria no lago
Cair da cadeira|f|Escorregar na casca de banana|Chão mais perto do que parecia|Quatro pernas falharam
Ficar preso na roupa do provador|m|Ficar entalado na boia|Pede ajuda ou rasga|Braços para cima e pânico
Falar dormindo|m|Andar dormindo|Entrega segredos|Boa noite cheia de frases
Mandar mensagem para a pessoa errada|f|Curtir foto antiga|Apaga, apaga!|Era sobre ela
Cantar no chuveiro|f|Dançar sozinho|Acústica perfeita|Xampu vira microfone
Conversar com planta|d|Brigar com objeto|Dizem que ela cresce|Bom dia, samambaia
Correr atrás do ônibus|f|Correr atrás do chapéu|O motorista viu|Tapa na lataria
Entrar no carro errado|m|Entrar na sala errada|Quem é você?|Mesma cor, outro motorista
Rir em velório|m|Chorar em comercial|Quanto mais segura, pior|Hora proibida
Imitar o chefe|m|Imitar sotaque|Ele está atrás de mim, né?|Silêncio repentino no escritório
> Figura
Tiozão do churrasco|f|Primo chato|Trocadilho pronto|Bermuda e meia alta
Vizinho pelado|m|Vizinho fofoqueiro|Compre uma cortina|Janela indiscreta
Bebê fazendo careta|f|Bebê com roupa de adulto|Provou limão|Olhos fechados e língua
Cachorro de roupa|f|Gato no aspirador|Não parece feliz|Fantasia de quatro patas
Dublê de rico|d|Falso humilde|Carro alugado para foto|Etiqueta ainda na roupa
Mímico irritante|d|Estátua viva|Parede que não existe|Cara branca e silêncio
Papai Noel de shopping|f|Coelho da Páscoa gigante|Barba escorregando|Colo, foto e suor
Mascote de time|m|Mascote de loja|Muito quente lá dentro|Cabeça enorme de pelúcia
Noivo desmaiando|m|Padrinho perdido|Na hora do sim|Terno no chão do altar
`,
  },
  {
    id: 'adulto', name: 'Adulto (18+)', adult: true, forbidden: ['sexo', 'pelado', 'cama', 'beber', 'safado'],
    data: `
> Tem a ver com desejo
Motel|f|Hotel|Paga por hora|Garagem com cortina
Camisinha|m|Pílula|Melhor ter e não precisar|Farmácia, com vergonha no caixa
Lingerie|f|Camisola|Rendada|Pouco tecido, muito preço
Strip-tease|f|Pole dance|Música lenta|Peça por peça
Algema de pelúcia|m|Venda nos olhos na cama|Perca a chave e passe vergonha|Rosa e fofinha
Sex shop|f|Loja de lingerie|Entra olhando para os lados|Sacola preta
Kama Sutra|d|Livro de ioga|Exige alongamento|Indiano com figuras
Beijo de língua|f|Chupão|Treino no espelho|Molhado
Rapidinha|f|Preliminar|Ninguém pode demorar|Cinco minutos bastam
Fio dental de roupa|m|Cueca boxer|Quase nada|Some atrás
Ménage|d|Troca de casais|Conta ímpar|Francês e a três
Massagem com óleo|f|Banho a dois|Começa nas costas|Vela e mão escorregando
Fantasia de enfermeira|f|Fantasia de bombeiro|Não é para trabalhar|Jaleco curto
Viagra|f|Catuaba|Azulzinho|Efeito por horas
Brinquedo adulto|m|Brinquedo do cachorro|Pilha acabou na hora errada|Gaveta trancada
Sexo no carro|f|Sexo na praia|Vidro embaçado|Freio de mão atrapalha
Praia de nudismo|m|Sauna|Olhe nos olhos|Sem marquinha
> Vida noturna
Ressaca|f|Enxaqueca|Nunca mais, você jura|Água e arrependimento
Bebedeira|f|Virose|Teto girando|Abraça a privada
Mensagem para o ex bêbado|f|Ligação da madrugada|Apague antes de dormir|Oi, saudade, digitada torta
Amnésia alcoólica|d|Dormir de roupa|Os amigos contam depois|O que eu fiz ontem?
Bafômetro|m|Exame de sangue|Sopra|Blitz da Lei Seca
Casa de swing|d|Boate de striptease|Regras na entrada|Casais e curiosidade
Dançar até o chão|f|Dançar colado|Joelho reclama|Funk e desinibição
Vomitar no Uber|m|Dormir na festa|Taxa de limpeza|Encosta, moço!
Shot de tequila|m|Shot flamejante|Sal e limão|Três seguidos e já era
Acordar em lugar desconhecido|m|Acordar com tatuagem nova|Cadê minha roupa?|Teto que você nunca viu
> Vida amorosa complicada
Amante|m|Contatinho|Nome trocado na agenda|Dentista, terça às dez
Sexo sem compromisso|f|Casamento aberto|Alguém se apega|Só isso e tchau
Mandar foto ousada|f|Mandar áudio sussurrado|Corta o rosto|Some depois de vista
Nome errado na hora H|f|Falar da ex no encontro|Silêncio mortal|Quem é Patrícia?
Fingir orgasmo|f|Fingir dor de cabeça|Atuação digna de prêmio|Cena famosa na lanchonete
Seca|m|Celibato|Faz tempo|Meses no deserto
Vizinho ouvindo tudo|f|Cama rangendo|Parede fina|Batida na parede às duas
Pais entrando no quarto|m|Filho batendo na porta|Tranque|Lençol até o pescoço
Teste de gravidez|f|Exame de DST|Dois risquinhos|Minutos longos no banheiro
Sugar daddy|m|Coroa enxuto|Paga a conta|Mais velho e generoso
Poliamor|d|Quadrisal|Agenda compartilhada|Mais de dois, todos sabendo
Walk of shame|d|Sair de fininho|Domingo cedo com roupa de sábado|Salto na mão
Depilação íntima|m|Depilação a laser|Cera quente|Coragem deitada na maca
`,
  },
];
