import type { PlaceEntry } from '../engine/content-types';
import { DIFF, slug } from './parse';

/** lugar|dificuldade|funções típicas separadas por ponto e vírgula */
const DATA = `
Aeroporto|f|Piloto;Comissária de bordo;Turista atrasado;Fiscal de bagagem;Vendedor do duty free;Criança perdida;Agente da imigração
Hospital|f|Cirurgião;Enfermeira;Paciente em jejum;Visitante com flores;Recepcionista;Motorista de ambulância;Faxineiro
Praia|f|Salva-vidas;Vendedor de milho;Turista queimado;Surfista;Criança com baldinho;Pescador;Vendedor de óculos
Delegacia|f|Delegado;Escrivão;Suspeito;Advogado;Testemunha;Vítima de furto;Investigador
Estádio de futebol|f|Goleiro;Técnico;Torcedor fanático;Gandula;Vendedor de amendoim;Repórter de campo;Juiz
Escola|f|Diretora;Professor de matemática;Aluno novo;Merendeira;Inspetor de corredor;Mãe reclamando;Repetente
Shopping|f|Segurança;Vendedora;Adolescente à toa;Papai Noel;Cliente trocando presente;Faxineira;Gerente de loja
Fazenda|f|Dono das terras;Peão;Veterinário;Cozinheira;Neto da cidade;Tratorista;Comprador de gado
Acampamento|f|Monitor;Escoteiro;Pessoa com medo de bicho;Cozinheiro da fogueira;Guarda florestal;Violeiro;Quem esqueceu a barraca
Hotel|f|Recepcionista;Camareira;Hóspede exigente;Carregador de malas;Chef do restaurante;Casal em lua de mel;Gerente
Restaurante chique|f|Chef;Garçom;Crítico de comida;Casal no primeiro encontro;Sommelier;Lavador de pratos;Cliente sem reserva
Supermercado|f|Caixa;Repositor;Açougueiro;Cliente indeciso;Promotora de degustação;Criança no carrinho;Segurança
Cinema|f|Bilheteiro;Pipoqueiro;Casal no fundo;Quem fala durante a sessão;Lanterninha;Crítico;Quem dormiu
Igreja|f|Padre;Noiva;Coroinha;Organista;Fiel atrasado;Padrinho;Beata
Circo|f|Palhaço;Trapezista;Mágico;Domador;Bilheteira;Criança encantada;Malabarista
Zoológico|f|Tratador;Veterinária;Excursão da escola;Fotógrafo;Vendedor de pipoca;Guia;Fugitivo da jaula
Academia|f|Personal trainer;Novato perdido;Fisiculturista;Quem só tira foto;Recepcionista;Professor de spinning;Dono
Navio de cruzeiro|m|Capitão;Animador;Passageiro enjoado;Cozinheiro;Cantora do bar;Aposentado em férias;Marinheiro
Estação espacial|m|Comandante;Engenheira de voo;Cientista;Turista milionário;Médico de bordo;Astronauta novato;Alguém da base pelo rádio
Submarino|m|Capitão;Operador de sonar;Cozinheiro;Mecânico;Marinheiro com claustrofobia;Espião;Mergulhador
Castelo medieval|m|Rei;Rainha;Bobo da corte;Cavaleiro;Cozinheira real;Prisioneiro;Ferreiro
Navio pirata|m|Capitão;Papagaio falante;Grumete;Prisioneiro;Cozinheiro de bordo;Vigia do mastro;Traidor
Biblioteca|f|Bibliotecária;Estudante desesperado;Leitor que dorme;Escritor;Criança barulhenta;Restaurador de livros;Quem deve multa
Museu|f|Guia;Vigia;Artista;Excursão entediada;Restauradora;Ladrão de quadros;Turista fotografando
Cassino|m|Crupiê;Apostador azarado;Segurança;Milionário;Garçonete;Trapaceiro;Gerente
Teatro|f|Atriz principal;Diretor;Contrarregra;Figurinista;Crítico;Quem esqueceu a fala;Plateia da primeira fila
Prisão|m|Diretor;Guarda;Preso novo;Líder do pavilhão;Cozinheiro;Advogado;Quem planeja fugir
Trem|m|Maquinista;Cobrador;Passageiro sem bilhete;Vendedor de bala;Turista;Músico de vagão;Detetive
Ônibus lotado|f|Motorista;Cobrador;Vendedor ambulante;Quem dormiu no ombro alheio;Idosa em pé;Estudante com mochila;Quem perdeu o ponto
Avião em voo|f|Piloto;Comissário;Bebê chorando;Passageiro com medo;Quem ocupa o braço da cadeira;Executivo;Médico chamado às pressas
Padaria|f|Padeiro;Balconista;Cliente de todo dia;Confeiteira;Entregador;Caixa;Quem só quer café
Salão de beleza|f|Cabeleireira;Manicure;Noiva;Cliente arrependida;Recepcionista;Aprendiz;Fofoqueira
Barbearia|f|Barbeiro;Cliente careca;Pai com filho pequeno;Aprendiz;Quem só veio conversar;Noivo;Dono do ponto
Consultório de dentista|f|Dentista;Auxiliar;Paciente com medo;Criança com cárie;Recepcionista;Adolescente de aparelho;Acompanhante
Clínica veterinária|m|Veterinária;Dono aflito;Cachorro com cone;Tosador;Recepcionista;Dono de cobra;Estagiário
Velório|m|Viúva;Padre;Primo distante;Agente funerário;Quem errou de sala;Amigo de infância;Herdeiro ansioso
Casamento|f|Noiva;Noivo;Padrinho bêbado;Fotógrafo;Sogra;Penetra;Cerimonialista
Festa infantil|f|Aniversariante;Palhaço;Mãe organizadora;Tio do churrasco;Criança que chora;Monitor do pula-pula;Fotógrafo
Balada|f|DJ;Barman;Segurança;Quem perdeu os amigos;Aniversariante;Promoter;Quem dança sem parar
Show de rock|f|Vocalista;Baterista;Fã da grade;Técnico de som;Segurança;Vendedor de camiseta;Pai acompanhando a filha
Desfile de Carnaval|m|Rainha de bateria;Mestre-sala;Puxador de samba;Jurado;Turista perdido;Costureira;Empurrador de carro alegórico
Festa junina|f|Noiva da quadrilha;Sanfoneiro;Barraqueiro da pescaria;Padre da brincadeira;Vendedora de quentão;Marcador da quadrilha;Criança com bombinha
CTG|m|Patrão;Prenda;Gaiteiro;Peão dançarino;Assador;Visitante de fora;Declamador
Churrascaria rodízio|f|Garçom com espeto;Assador;Cliente em jejum desde ontem;Vegetariana;Aniversariante;Caixa;Criança só na batata
Feira livre|f|Feirante de fruta;Pasteleiro;Dona de casa pechinchando;Vendedor de ervas;Músico de rua;Fiscal;Carregador de sacola
Mercado de peixe|m|Peixeiro;Pescador;Cliente desconfiado;Gato da banca;Cozinheiro de restaurante;Limpador de escamas;Turista
Posto de gasolina|f|Frentista;Caminhoneiro;Família na estrada;Caixa da conveniência;Motoqueiro;Quem pede ajuda para empurrar;Gerente
Oficina mecânica|f|Mecânico;Cliente sem entender nada;Aprendiz;Dona do carro antigo;Vendedor de peças;Guincheiro;Pintor
Estação de esqui|m|Instrutor;Iniciante caindo;Socorrista;Operador do teleférico;Atleta;Vendedora de chocolate quente;Turista de bermuda
Ilha deserta|m|Náufrago;Piloto do avião caído;Médica;Quem sabe fazer fogo;Quem come tudo;Nativo;Quem escreve o diário
Deserto|m|Guia de camelos;Arqueóloga;Turista sem água;Beduíno;Motorista de jipe;Fotógrafo;Quem vê miragem
Floresta amazônica|m|Bióloga;Guia ribeirinho;Turista com repelente;Fotógrafa de aves;Barqueiro;Pesquisador perdido;Fiscal ambiental
Safári|m|Guia;Turista medroso;Motorista do jipe;Fotógrafa;Biólogo;Guarda-parque;Criança contando zebras
Vulcão|d|Vulcanólogo;Turista curioso;Guia;Repórter;Piloto de helicóptero;Morador da vila;Cinegrafista
Caverna|m|Espeleólogo;Guia;Quem tem medo do escuro;Arqueóloga;Mergulhador;Turista cansado;Fotógrafo de morcego
Montanha nevada|m|Alpinista;Guia local;Médico da expedição;Carregador;Quem quer desistir;Cinegrafista;Cozinheiro do acampamento
Parque aquático|f|Salva-vidas;Criança no toboágua;Pai com medo;Vendedor de açaí;Operador de brinquedo;Quem perdeu a sunga;Animadora
Parque de diversões|f|Operador da montanha-russa;Vendedor de algodão-doce;Quem passou mal;Mascote;Criança pequena demais;Fantasma do trem;Fotógrafo
Casa mal-assombrada|m|Fantasma;Caça-fantasmas;Corretor de imóveis;Mordomo;Adolescente corajoso;Vizinha que avisou;Médium
Cemitério à noite|d|Coveiro;Vigia;Viúva;Vampiro;Grupo de amigos em desafio;Escritora de terror;Gato preto
Estúdio de televisão|m|Apresentadora;Câmera;Diretor;Convidado nervoso;Maquiador;Plateia paga;Redator
Redação de jornal|d|Editora-chefe;Repórter policial;Estagiário;Fotógrafo;Horoscopista;Diagramador;Fonte anônima
Set de filmagem|m|Diretora;Ator principal;Dublê;Figurante;Maquiadora;Operador de microfone;Roteirista ignorado
Passarela de moda|m|Modelo;Estilista;Fotógrafo;Celebridade na primeira fila;Camareira;Cabeleireiro;Blogueira
Laboratório secreto|m|Cientista maluco;Assistente;Cobaia;Espiã;Segurança;Faxineiro que sabe tudo;Investidor
Quartel|m|Coronel;Recruta;Sargento gritando;Cozinheiro;Médica;Sentinela com sono;Corneteiro
Corpo de bombeiros|f|Comandante;Bombeira;Motorista do caminhão;Telefonista;Cachorro de resgate;Novato;Criança em visita
Tribunal|m|Juíza;Advogado de defesa;Promotora;Réu;Jurado;Testemunha surpresa;Escrevente
Banco|f|Gerente;Caixa;Assaltante;Cliente na fila;Vigilante;Aposentado;Office boy
Canteiro de obras|f|Engenheira;Pedreiro;Mestre de obras;Servente;Eletricista;Dono apressado;Vizinho reclamando
Fábrica de chocolate|m|Provador;Operadora de máquina;Dono excêntrico;Visitante guloso;Embaladora;Inspetor sanitário;Entregador
Vinícola|m|Enóloga;Turista alegre;Colhedor de uva;Dono da família;Garçom;Guia;Quem cospe o vinho
Cozinha de reality show|m|Jurado bravo;Apresentadora;Participante chorando;Participante arrogante;Produtora;Quem queimou tudo;Câmera
Casa do reality show|m|Líder da semana;Quem está no paredão;Apresentador;Planta da casa;Quem briga por comida;Casal da edição;Produtor na voz
Elevador parado|d|Síndico;Quem tem claustrofobia;Entregador de pizza;Grávida;Técnico no interfone;Vizinha fofoqueira;Executivo atrasado
Pedágio na estrada|d|Cobradora;Caminhoneiro;Família em férias;Quem não tem dinheiro;Policial rodoviário;Vendedor de água;Motoqueiro
Rodoviária|f|Motorista;Vendedor de passagem;Mochileiro;Família com muitas malas;Quem se despede chorando;Lanchonete;Quem dormiu no banco
Lavanderia|d|Atendente;Estudante sem roupa limpa;Cliente que perdeu a meia;Técnico da máquina;Mãe de quatro;Quem lê revista;Dono
Sala de cirurgia|d|Cirurgiã-chefe;Anestesista;Instrumentador;Paciente acordando;Residente;Enfermeiro;Faxineira
Escape room|d|Monitor do jogo;Quem acha todas as pistas;Quem entra em pânico;Casal brigando;Ator fantasiado;Quem força a porta;Aniversariante
Aquário gigante|d|Mergulhadora;Bióloga;Criança grudada no vidro;Tratador de tubarão;Guia;Casal em encontro;Fotógrafa
Observatório astronômico|d|Astrônoma;Guia;Quem acredita em ETs;Estudante;Vigia noturno;Fotógrafo do céu;Criança curiosa
Convento|d|Madre superiora;Noviça;Jardineira;Padre visitante;Cozinheira de doces;Turista;Sineira
Plataforma de petróleo|d|Engenheiro;Mergulhadora;Cozinheiro;Piloto de helicóptero;Soldador;Médico;Quem conta os dias
Pizzaria|f|Pizzaiolo;Garçom;Entregador;Família comemorando;Quem pede metade e metade;Caixa;Criança dormindo na cadeira
Farmácia|f|Farmacêutico;Caixa;Cliente com tosse;Idoso com dez receitas;Entregador;Quem só veio se pesar;Segurança
Praça da cidade|f|Pipoqueiro;Jogador de dominó;Casal no banco;Criança no balanço;Vendedor de balão;Guarda municipal;Aposentado com os pombos
Clube com piscina|f|Salva-vidas;Professor de natação;Sócio antigo;Criança sem touca;Churrasqueiro;Porteiro;Quem só toma sol
Karaokê|f|Cantor desafinado;Dono do bar;Quem escolhe a música;Jurado exigente;Aniversariante;Quem tem vergonha;Garçom
Restaurante japonês|m|Sushiman;Garçonete;Quem nunca usou hashi;Casal calado;Crítico de comida;Entregador;Cliente que só come frito
Reunião de condomínio|m|Síndico;Morador do último andar;Vizinho que reclama de tudo;Zelador;Quem nunca paga;Advogado;Moradora com cachorro
Autoescola|m|Instrutor;Aluno nervoso;Examinador;Quem reprovou cinco vezes;Recepcionista;Pedestre assustado;Mecânico
Estação de metrô|m|Maquinista;Passageiro atrasado;Músico;Segurança;Vendedor ambulante;Turista perdido;Bilheteira
Estúdio de tatuagem|m|Tatuador;Cliente arrependido;Acompanhante corajoso;Quem coloca piercing;Recepcionista;Quem desmaiou;Aprendiz
Quadra de escola de samba|m|Mestre de bateria;Passista;Porta-bandeira;Intérprete;Carnavalesco;Costureira;Turista encantado
Fábrica de brinquedos|m|Projetista;Operária;Testador;Inspetor de qualidade;Motorista do caminhão;Gerente;Criança em visita
Feira de adoção de animais|m|Veterinária;Voluntário;Família indecisa;Criança que quer todos;Fotógrafo;Doador de ração;Tosador
Mina de ouro|d|Garimpeiro;Engenheira;Dono da mina;Comprador;Geólogo;Cozinheiro;Fiscal
Leilão de arte|d|Leiloeiro;Colecionador;Pintor desconhecido;Segurança;Falsificador;Jornalista;Quem levantou a mão sem querer
Base na Antártida|d|Cientista;Cozinheiro;Piloto de helicóptero;Médica;Mecânico;Operador de rádio;Fotógrafo de pinguins
`;

export const PLACES: PlaceEntry[] = DATA.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
  const [place, d, roles] = line.split('|');
  if (!place || !d || !(d in DIFF) || !roles) throw new Error(`Local inválido: ${line}`);
  return { id: `local/${slug(place)}`, place, difficulty: DIFF[d]!, roles: roles.split(';') };
});
