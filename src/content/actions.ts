import type { ActionEntry } from '../engine/content-types';
import { DIFF, slug } from './parse';

const parse = (prefix: string, data: string): ActionEntry[] =>
  data.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
    const [text, d, alt, clue] = line.split('|');
    if (!text || !d || !(d in DIFF) || !alt || !clue) throw new Error(`Linha inválida: ${line}`);
    return { id: `${prefix}/${slug(text)}`, text, alt, clue, difficulty: DIFF[d]! };
  });

/** Ações que dá para mostrar só com gestos: ação|dificuldade|ação parecida|pista */
export const ACTIONS = parse('mimica', `
Escovar os dentes|f|Pentear o cabelo|Você faz de manhã
Dirigir|f|Andar de moto|Leva você a algum lugar
Tocar violão|f|Tocar violino|Precisa das duas mãos
Pescar|f|Empinar pipa|Exige paciência e um fio
Nadar|f|Voar|Os braços trabalham
Dormir|f|Morrer em cena|Quase não se mexe
Chorar|f|Cortar cebola|Rosto molhado
Cozinhar|f|Lavar a louça|Acontece na cozinha
Falar ao telefone|f|Ouvir música no fone|Tem a ver com a orelha
Tirar selfie|f|Passar maquiagem|Olha para o próprio rosto
Jogar futebol|f|Dançar frevo|Pernas agitadas
Jogar basquete|f|Jogar vôlei|Braços para cima
Lutar boxe|f|Espantar mosquito|Mãos rápidas
Tomar banho|f|Passar protetor solar|Mãos pelo corpo
Comer espaguete|f|Comer com pauzinhos|Tem comida
Beber água|f|Tomar chimarrão|Mão perto da boca
Soprar velinhas|f|Encher balão|Usa o fôlego
Abrir presente|f|Abrir marmita|Surpresa nas mãos
Ler um livro|f|Ler o jornal|Olhos de um lado para o outro
Digitar|f|Tocar piano|Dedos ágeis
Varrer o chão|f|Remar|Um cabo comprido
Passar roupa|f|Lixar madeira|Vai e volta
Pregar um quadro|m|Matar barata|Precisa de mira
Subir escada|f|Pedalar|Joelhos trabalhando
Andar de bicicleta|f|Correr na esteira|Não sai muito do lugar
Pular corda|f|Pular amarelinha|Pés fora do chão
Andar na corda bamba|m|Andar no escuro|Um passo por vez
Escalar uma montanha|m|Subir em árvore|Rumo ao alto
Surfar|f|Andar de skate|Equilíbrio
Esquiar|m|Patinar no gelo|Desliza
Remar|m|Mexer panela grande|Braços repetindo o movimento
Fazer flexão|f|Procurar algo embaixo da cama|Perto do chão
Levantar peso|f|Carregar mala pesada|Faz força
Trocar pneu|m|Montar móvel|Trabalho agachado
Trocar lâmpada|f|Colher fruta do pé|Estica o braço
Pintar parede|f|Limpar vidro|Mão espalmada subindo e descendo
Pintar um quadro|m|Reger orquestra|Coisa de artista
Costurar|m|Fazer tricô|Trabalho delicado
Colocar lente de contato|m|Pingar colírio|Mexe no olho
Fazer a barba|f|Fazer depilação|Cuidado com a pele
Pintar as unhas|f|Colocar anel|Olha para os dedos
Amarrar o tênis|f|Cortar a unha do pé|Dobra o corpo para baixo
Vestir calça apertada|m|Calçar bota|Luta com a roupa
Colocar capacete|m|Colocar chapéu|Algo na cabeça
Trocar fralda|m|Embrulhar presente|Deitado em cima da mesa
Ninar um bebê|f|Segurar um gato|Algo no colo
Passear com cachorro|f|Empinar cavalo|Alguém puxa
Montar a cavalo|f|Andar de touro mecânico|Sobe e desce
Ordenhar vaca|m|Tocar sino|Puxa para baixo
Fugir de abelha|f|Dançar rock|Agitação repentina
Pisar em algo nojento|f|Pisar na areia quente|O pé sofre
Queimar a língua|m|Chupar limão|Careta
Comer pimenta|f|Ter calor|Abana a boca
Sentir frio|f|Sentir medo|Treme
Espirrar|f|Bocejar|Reação do corpo
Ter soluço|m|Engasgar|Corpo que pula
Roncar|f|Rezar|Olhos fechados
Procurar os óculos|m|Procurar a chave|Perdeu alguma coisa
Perder o ônibus|f|Chamar táxi|Braço levantado na rua
Andar de ônibus lotado|m|Dançar agarradinho|Muita gente perto
Tirar foto de alguém|f|Usar binóculo|Mãos perto do rosto
Ser fotografado|f|Posar para estátua|Fica parado
Desfilar|f|Marchar|Anda com postura
Dançar balé|f|Alongar|Na ponta dos pés
Dançar funk|f|Usar bambolê|Quadril mexe
Dançar valsa|f|Dançar forró|Um passo para cada lado
Tocar bateria|f|Bater ovos|Mãos agitadas
Tocar gaita|m|Dobrar lençol|Abre e fecha
Cantar no karaokê|f|Discursar|Algo perto da boca
Ser DJ|m|Lavar roupa no tanque|Mãos em cima da mesa
Fazer mágica|m|Jogar cartas|Mãos escondem algo
Embaralhar cartas|m|Contar dinheiro|Dedos e papel
Jogar boliche|f|Jogar bocha|Lança rente ao chão
Jogar sinuca|m|Cutucar com vara|Mira com um olho fechado
Jogar tênis|f|Matar mosca|Golpe no ar
Jogar golfe|m|Capinar|Gira o corpo com algo nas mãos
Atirar com arco|m|Usar estilingue|Puxa e solta
Lutar com espada|f|Reger banda|Braço esticado
Cobrar pênalti|f|Chutar porta|Toma distância
Defender um gol|m|Pegar buquê|Pula para agarrar
Ser juiz de futebol|m|Ser guarda de trânsito|Braços dão ordens
Pular de paraquedas|m|Deitar na rede|Frio na barriga
Dirigir ônibus|m|Girar roda de navio|Volante enorme
Ser astronauta|m|Andar na lua|Movimento lento
Ser robô|f|Ser boneco de posto|Não parece gente
Ser zumbi|f|Ser sonâmbulo|Braços para a frente
Imitar galinha|f|Imitar pinguim|Tem asas
Imitar macaco|f|Imitar gorila|Bicho parecido com a gente
Imitar cobra|m|Imitar minhoca|Bicho sem perna
Imitar elefante|f|Imitar girafa|Bicho grande
Assistir a filme de terror|m|Assistir a filme triste|Sentado e com emoção
Comer pipoca no cinema|f|Comer salgadinho escondido|Mão vai e volta
Abrir guarda-chuva|f|Abrir champanhe|Algo se abre de repente
Pegar chuva|f|Entrar no mar gelado|Fica molhado
Acender fogueira|m|Fazer churrasco|Tem fogo
Virar carne na grelha|f|Virar panqueca|Precisa de jeito
Fazer pastel|m|Fazer pão|Massa nas mãos
Descascar banana|f|Descascar laranja|Antes de comer
Abrir lata difícil|m|Abrir pote emperrado|Força nos dedos
Quebrar ovo|m|Quebrar noz|Com cuidado, senão suja
Provar vinho|m|Tomar remédio ruim|Um gole pequeno
Ficar bêbado|f|Andar em navio balançando|Falta equilíbrio
Pagar com cartão|m|Usar controle remoto|Algo retangular na mão
Fazer compras|f|Empurrar carrinho de bebê|Empurra e escolhe
Passar no raio-x do aeroporto|d|Ser revistado|Braços abertos
Assaltar um banco|m|Ser assaltado|Tensão
Fugir da prisão|m|Rastejar no quartel|Escondido
Pedir casamento|f|Procurar brinco no chão|De joelhos
Jogar buquê|m|Jogar sal por cima do ombro|De costas
Beijar na bochecha|m|Contar segredo|Rosto perto de alguém
Pedir silêncio|f|Fazer fofoca|Dedo perto da boca
Dar aula|m|Apresentar previsão do tempo|Aponta para algo atrás
Fazer cirurgia|m|Consertar relógio|Mãos firmes
Ir ao dentista|f|Cantar ópera|Boca bem aberta
Medir a pressão|d|Vestir luva comprida|Algo no braço
Tomar injeção|f|Ser beliscado|Dói rapidinho
Fazer ioga|m|Fazer estátua|Fica parado respirando
Fazer polichinelo|f|Fazer anjo na neve|Abre braços e pernas
Montar barraca|m|Forrar a cama|Estica e prende
Plantar uma árvore|m|Enterrar tesouro|Mexe na terra
Regar plantas|f|Encher o copo de todos|Inclina e derrama
Colher uva|d|Catar piolho|Dedos escolhem
Pentear cachorro|m|Lavar o carro|Cuida de algo grande
Dar comida para pombos|m|Jogar arroz nos noivos|Joga aos pouquinhos
Matar pernilongo de noite|f|Bater palmas|As mãos se encontram
Lavar o carro|f|Lavar janela|Água, sabão e braço
Passar fio dental|m|Palitar os dentes|Acontece na boca
Pintar o cabelo|m|Lavar o cabelo|Mãos na cabeça
Espremer limão|f|Torcer um pano|Força nas mãos
Abrir um vinho|m|Abrir pote de azeitona|Precisa de jeito
Tomar sorvete|f|Chupar limão|Língua de fora
Estourar plástico-bolha|m|Digitar no celular|Dedos ocupados
Chutar a quina da cama|f|Pisar em peça de montar|Dói
Passar por porta giratória|d|Andar em círculo|Dá voltas
Empurrar carro quebrado|f|Empurrar carrinho de mercado|Corpo inclinado
Carregar sacolas pesadas|f|Levar mala|Braços para baixo
Puxar rede de pesca|d|Cabo de guerra|Puxa com força
Andar de patins|m|Patinar no gelo|Equilíbrio
Andar de skate|m|Andar de patinete|Um pé trabalha mais
Dirigir moto|m|Andar de jet ski|Mãos no guidão
Pilotar avião|m|Dirigir trator|Muitos botões
Jogar videogame|f|Mandar mensagem|Polegares rápidos
Jogar pingue-pongue|f|Jogar frescobol|Vai e volta depressa
Jogar peteca|m|Bater bolo|Palma da mão
Fazer embaixadinha|f|Pisar em brasa|Um pé no ar
Fazer abdominal|f|Levantar da cama|A barriga trabalha
Meditar|m|Dormir sentado|Quase nada acontece
Espreguiçar|f|Bocejar|Coisa de manhã
Tocar violino|m|Serrar madeira|Um braço vai e vem
Tocar flauta|f|Beber de canudo|Perto da boca
Reger uma orquestra|m|Espantar mosca|Braços no ar
Tocar sanfona|m|Abrir jornal|Abre e fecha
Cantar parabéns|f|Aplaudir um show|Todo mundo faz junto
Dançar quadrilha|m|Dançar forró|Precisa de par
Dançar tango|d|Dançar bolero|Drama e par
Imitar pinguim|f|Imitar pato|Bicho que anda engraçado
Imitar canguru|m|Imitar sapo|Bicho que pula
Imitar caranguejo|m|Imitar aranha|Muitas pernas
Ser estátua|f|Ser manequim|Nada se mexe
Ser vampiro|m|Ser lobisomem|Dá medo à noite
Ser garçom|f|Ser malabarista|Equilíbrio nas mãos
Ser guarda de trânsito|m|Ser técnico de futebol|Dá ordens com os braços
Apagar incêndio|m|Lavar a calçada|Mangueira
Fazer tatuagem|m|Levar ponto|Dói um pouco
Montar quebra-cabeça|m|Jogar dominó|Peças
Procurar sinal de celular|f|Trocar canal de antena|Braço levantado
Entrar em água gelada|f|Pisar em areia quente|O pé vai primeiro
Enterrar alguém na areia|d|Cavar um buraco|Pá e paciência
Enrolar brigadeiro|f|Fazer bolinha de massinha|Mãos em círculo
Assoar o nariz|f|Cheirar uma flor|No meio do rosto
`);

/** Temas de desenho: tema|dificuldade|tema parecido|pista parcial */
export const DRAWINGS = parse('desenho', `
Casa na praia|f|Casa na montanha|Um lugar para ficar
Árvore de Natal|f|Pinheiro na neve|Fica enfeitada
Barco a vela|f|Navio pirata|Anda na água
Bicicleta|f|Moto|Tem rodas
Bolo de aniversário|f|Pudim|Vai para a mesa
Boneco de neve|f|Espantalho|Não é gente, mas parece
Cachorro|f|Lobo|Tem quatro patas
Gato|f|Raposa|Tem orelhas pontudas
Peixe|f|Tubarão|Vive na água
Elefante|f|Tamanduá|Tem um nariz curioso
Girafa|f|Cavalo|É alta
Borboleta|f|Abelha|Voa
Aranha na teia|f|Polvo|Muitas pernas
Caracol|f|Tartaruga|É lento
Cobra|f|Minhoca|É comprida
Pinguim|f|Galinha|Ave
Coruja|m|Papagaio|Tem olhos grandes
Dinossauro|f|Dragão|É enorme
Unicórnio|f|Cavalo-marinho|Não existe de verdade
Sereia|f|Golfinho|Mora no mar
Robô|f|Astronauta|Coisa do futuro
Foguete|f|Lápis|Aponta para cima
Avião|f|Pássaro|Fica no céu
Helicóptero|m|Drone|Gira
Trem|f|Ônibus|Leva muita gente
Carro|f|Caminhão|Anda na rua
Trator|m|Escavadeira|Trabalha pesado
Castelo|f|Igreja|Tem torre
Ponte|m|Arco-íris|Liga dois lados
Farol|m|Vela acesa|Ilumina
Vulcão|f|Montanha|É perigoso
Ilha com coqueiro|f|Oásis|Cercada
Cachoeira|m|Chafariz|Água caindo
Sol e nuvem|f|Lua e estrelas|Está lá em cima
Arco-íris|f|Leque|Muitas cores
Chuva com guarda-chuva|f|Sombrinha de praia|Proteção
Fogueira|f|Churrasqueira|É quente
Churrasco|f|Piquenique|Reunião de gente
Pizza|f|Relógio de parede|É redonda
Hambúrguer|f|Sanduíche|Tem camadas
Sorvete na casquinha|f|Microfone|Segura-se com a mão
Picolé|f|Sabonete|Fica na ponta de um palito
Melancia|f|Laranja|Fruta
Abacaxi|f|Cacto|Espeta
Banana|f|Bumerangue|Tem curva
Cacho de uva|m|Colmeia|Muitas bolinhas
Cenoura|f|Rabanete|Vem de baixo da terra
Milho|m|Espada|Tem palha
Xícara de café|f|Bule|Sai fumaça
Cuia de chimarrão|m|Vaso de planta|Tem algo dentro
Garrafa|f|Vaso|De vidro
Óculos|f|Bicicleta vista de cima|Duas partes iguais
Chapéu|f|Disco voador|Tem aba
Tênis|f|Bota|Anda em par
Camiseta|f|Casaco|Fica no armário
Coroa|f|Cerca|Tem pontas
Relógio|f|Bússola|Tem ponteiro
Chave|m|Violão|Abre
Tesoura|m|Alicate|Tem duas pernas
Martelo|f|Machado|Ferramenta
Guitarra|f|Raquete|Tem cordas
Piano|m|Zebra|Preto e branco
Tambor|m|Bolo|Faz barulho
Televisão|f|Quadro|Fica na sala
Celular|f|Calculadora|Tem botões
Computador|f|Micro-ondas|Tem tela
Lâmpada|m|Balão|Tem formato de pera
Livro aberto|f|Borboleta|Tem duas metades
Mochila|m|Mala|Carrega coisas
Presente com laço|f|Baú|Guarda surpresa
Balão de festa|f|Balão de ar quente|Sobe
Pipa|f|Arraia|Precisa de vento
Bola de futebol|f|Globo|Rola
Gol|m|Rede de pesca|Tem rede
Skate|m|Patinete|Tem rodinhas
Prancha de surfe|m|Barco|Anda na onda
Barraca de acampamento|f|Pirâmide|Tem ponta em cima
Escada|f|Trilho de trem|Tem degraus
Porta|f|Geladeira|Abre e fecha
Cama|f|Sofá|Serve para descansar
Cadeira|f|Banco de praça|Tem quatro pés
Guarda-sol e cadeira|f|Rede na varanda|Descanso
Rede de dormir|m|Sorriso|Fica pendurada
Banheira|m|Barco|Fica molhada
Vaso sanitário|m|Poltrona|Todo mundo usa sentado
Chuveiro|m|Regador|Solta água
Dente|m|Fantasma|É branco
Olho|f|Ovo frito|É redondo no meio
Mão|f|Cacto|Tem cinco partes
Coração|f|Morango|É vermelho
Caveira|f|Lâmpada|Dá medo
Fantasma|f|Água-viva|Flutua
Bruxa na vassoura|m|Pessoa de moto|Voa à noite
Vampiro|m|Morcego|Sai à noite
Palhaço|f|Rei|Tem roupa chamativa
Noiva|f|Fantasma|Usa branco
Pirata|m|Capitão|Mora no navio
Super-herói|f|Vampiro|Usa capa
Bebê|f|Idoso|Pessoa
Sapo|m|Hipopótamo|Mora na lagoa
Vaca|f|Cachorro malhado|Tem manchas
Porco|f|Tomada|Tem focinho
Ovelha|f|Nuvem|É fofa
Coelho|f|Burro|Orelhas compridas
Pato|f|Cisne|Nada e anda
Caranguejo|m|Aranha|Anda de lado
Flor no vaso|f|Girassol|Precisa de água
Cacto|f|Garfo|Vive no seco
Cogumelo|f|Guarda-chuva|Aparece depois da chuva
Fazenda|m|Zoológico|Lugar com bichos
Parque de diversões|d|Circo|Lugar divertido
Jogo de futebol|d|Show de rock|Muita gente junta
Cidade à noite|d|Teclado de piano|Cheia de janelas
Trânsito|d|Fila de formigas|Tudo parado
Sala de aula|d|Cinema|Pessoas olhando para a frente
Abelha|f|Joaninha|Bicho pequeno
Tubarão|f|Golfinho|Vive no mar
Polvo|f|Água-viva|Tem tentáculo
Baleia|f|Submarino|Grande e molhada
Tartaruga|f|Caracol|Devagar e sempre
Leão|f|Cachorro peludo|Tem muito pelo
Canguru|m|Dinossauro|Anda em pé
Jacaré|f|Lagarto|Boca comprida
Ninho com ovos|m|Cesta de frutas|Redondinhos juntos
Colmeia|d|Favo de janela|Muitos iguais
Submarino|m|Baleia|Embaixo da água
Disco voador|f|Chapéu|Aba em volta
Lua e estrelas|f|Sol e nuvem|Fica no céu
Planeta com anéis|m|Olho|Um círculo no meio
Caminhão|f|Ônibus|Tem rodas
Ônibus|f|Trem|Leva muita gente
Moto|m|Bicicleta|Duas rodas
Roda-gigante|m|Relógio de parede|Círculo cheio de coisa
Carrossel|d|Circo|Diversão
Semáforo|f|Controle remoto|Três bolinhas
Moinho de vento|m|Ventilador|Gira
Ventilador|f|Flor|Pétalas em volta
Geladeira|f|Guarda-roupa|Tem porta
Fogão|m|Máquina de lavar|Aparelho de casa
Cadeira de balanço|m|Cavalinho de pau|Vai e volta
Espantalho|m|Boneco de neve|Boneco parado
Múmia|m|Rolo de papel|Toda enrolada
Bolo de casamento|f|Torre|Vários andares
Espaguete|m|Novelo de lã|Um fio só confuso
Ovo frito|f|Sol|Amarelo no meio
Coxinha|m|Gota|Ponta em cima
Balão de ar quente|f|Lâmpada|Redondo em cima, pequeno embaixo
Mapa do tesouro|m|Papel de carta|Papel com linhas
Labirinto|d|Impressão digital|Muitas linhas
Estante de livros|d|Teclado de piano|Retângulos lado a lado
`);
