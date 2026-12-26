import type { ThemeEntry } from '../engine/content-types';
import { slug } from './parse';

/** Pista ampla|respostas possíveis separadas por ponto e vírgula. Cada resposta vira uma partida. */
const DATA = `
Algo que tem em todo casamento|Buquê;Choro;Valsa;Bem-casado;Primo bêbado
Algo que tem na praça|Banco;Pombo;Pipoqueiro;Coreto;Chafariz
Algo que tem na farmácia|Balança;Curativo;Xarope;Escova de dente;Termômetro
Algo que se faz no chuveiro|Cantar;Chorar;Pensar na vida;Ensaiar discussão;Depilar a perna
Algo que se faz antes de dormir|Rezar;Mexer no celular;Apagar a luz;Escovar os dentes;Trancar a porta
Algo que tem bico|Pato;Chaleira;Tucano;Mamadeira;Bule
Algo que tem cabo|Vassoura;Panela;Televisão;Martelo;Guarda-chuva
Algo que tem asa|Avião;Xícara;Galinha;Anjo;Borboleta
Algo que tem roda|Skate;Mala;Carrinho de feira;Patins;Cadeira de escritório
Algo que tem casca|Ovo;Banana;Árvore;Tartaruga;Amendoim
Algo que tem folha|Árvore;Caderno;Alface;Porta;Chá
Algo que tem rei|Baralho;Xadrez;Castelo;Carnaval;Conto de fadas
Algo redondo|Pizza;Lua;Moeda;Bola;Rosquinha
Algo amarelo|Banana;Sol;Girassol;Abacaxi;Ovo frito
Algo verde|Alface;Sapo;Semáforo;Cacto;Limão
Algo branco|Neve;Leite;Algodão;Papel higiênico;Vestido de noiva
Algo gelado|Picolé;Geladeira;Piso de manhã;Piscina;Nariz de cachorro
Algo quente|Café;Areia ao meio-dia;Ferro de passar;Sopa;Fofoca
Algo que arde|Pimenta;Álcool no corte;Xampu no olho;Sol nas costas;Saudade
Algo que coça|Etiqueta da roupa;Picada de mosquito;Suéter de lã;Piolho;Barba crescendo
Algo que se faz em silêncio|Prova;Oração;Leitura;Xadrez;Chegar tarde em casa
Algo que passa rápido|Férias;Fim de semana;Moto;Infância;Salário
Algo que demora|Fila do banco;Obra;Elevador;Gravidez;Resposta dele ou dela
Algo que tem no aniversário|Vela;Parabéns;Presente repetido;Brigadeiro;Tia que aperta a bochecha
Algo que encontramos no verão|Protetor solar;Picolé;Ventilador;Mosquito;Melancia
Algo que faz barulho à noite|Pernilongo;Vizinho;Cachorro latindo;Geladeira;Torneira pingando
Algo que cabe no bolso|Isqueiro;Moeda;Fone de ouvido;Chiclete;Chave
Algo que todo mundo perde|Guarda-chuva;Meia;Paciência;Controle remoto;Tampa de caneta
Algo que tem em toda festa|Coxinha;Balão;Tio inconveniente;Guardanapo;Gelo
Algo que se faz escondido|Comer doce;Fofocar;Fumar;Dançar;Ver o celular do outro
Algo que fica melhor velho|Vinho;Amizade;Queijo;Calça jeans;Violão
Algo que gira|Ventilador;Roda-gigante;Planeta;Liquidificador;Pião
Algo que dá medo|Barata;Boleto;Palhaço;Escuro;Avião
Algo que tem cheiro forte|Gasolina;Alho;Peixe;Perfume;Tinta fresca
Algo que se compra e não se usa|Esteira;Livro;Agenda;Roupa de academia;Máquina de pão
Algo que cai|Chuva;Cabelo;Internet;Folha;Dente de leite
Algo vermelho|Tomate;Extintor;Batom;Semáforo;Capa de super-herói
Algo que tem dentes|Pente;Tubarão;Serrote;Garfo;Zíper
Algo que acorda as pessoas|Despertador;Galo;Bebê;Café;Obra na rua
Algo que se guarda por anos|Carta;Foto;Mágoa;Dente de leite;Garantia da geladeira
Algo que se abre todo dia|Geladeira;Porta;Aplicativo;Olho;Torneira
Algo que não combina com chuva|Chinelo;Escova no cabelo;Varal;Churrasco;Papel
Algo que se empresta e não volta|Caneta;Livro;Dinheiro;Guarda-chuva;Pote de plástico
Algo que tem no aeroporto|Mala;Abraço;Fila;Pão de queijo caro;Passaporte
Algo que tem no hospital|Maca;Sopa sem sal;Seringa;Jaleco;Flor
Algo que tem na escola|Mochila;Recreio;Quadro;Boletim;Sinal
Algo que tem na cozinha da vó|Pano de prato;Bolo;Pote de sorvete com feijão;Rádio;Galinha de cerâmica
Algo que se faz no domingo|Churrasco;Nada;Missa;Faxina;Futebol
Algo que se faz deitado|Dormir;Tomar sol;Massagem;Ultrassom;Ver série
Algo que se faz com as mãos|Tricô;Massagem;Carinho;Pão;Mágica
Algo que irrita|Telemarketing;Fila;Mosca;Alarme;Barulho de mastigar
Algo que dá sono|Feijoada;Aula;Chuva;Missa;Viagem de ônibus
Algo que dá sorte|Trevo;Ferradura;Figa;Joaninha;Cueca da vitória
Algo que dá azar|Gato preto;Espelho quebrado;Sexta-feira 13;Escada;Falar antes da hora
Algo que custa caro|Casamento;Carro;Dentista;Filho;Viagem
Algo que é de graça|Abraço;Sol;Amostra;Conselho;Água do bar
Algo que se veste no frio|Gorro;Luva;Pijama;Poncho;Meia grossa
Algo que estica|Elástico;Chiclete;Massa de pizza;Gato;Conversa
Algo que derrete|Sorvete;Gelo;Vela;Manteiga;Coração
Algo que voa|Avião;Pipa;Tempo;Drone;Pomba
Algo que gruda|Chiclete;Ex;Fita;Arroz;Carrapato
Algo que brilha|Estrela;Glitter;Diamante;Careca;Vaga-lume
Algo que se quebra fácil|Ovo;Copo;Promessa;Tela do celular;Biscoito
Algo com muitas pernas|Centopeia;Polvo;Mesa grande;Aranha;Ciranda
Algo que tem no céu|Lua;Balão;Urubu;Nuvem;Satélite
Algo que fica embaixo da terra|Minhoca;Metrô;Raiz;Tesouro;Caixão
Algo que fica em cima da mesa|Toalha;Fruteira;Cotovelo;Conta;Vela
Algo que se leva para a praia|Canga;Caixa de som;Baldinho;Livro;Farofa
Algo que se leva para viagem|Remédio;Travesseiro;Mapa;Carregador;Expectativa
Algo que se perde na mudança|Tampa;Parafuso;Paciência;Cachorro;Lençol
Algo que se conta para criança|Fábula;Mentira;Carneirinho;Segredo;Papai Noel
Algo que criança coleciona|Figurinha;Pedra;Concha;Tampinha;Tazo
Algo que tem número|Camisa de time;Ônibus;Casa;Calendário;Calculadora
Algo que tem botão|Elevador;Camisa;Controle;Fogão;Acordeão
Algo que tem senha|Celular;Cofre;Wi-Fi;Fila do banco;Festa secreta
Algo que tem fila|Banco;Montanha-russa;Lotérica;Banheiro de show;Buffet
Algo que tem plateia|Teatro;Estádio;Tribunal;Briga;Programa de auditório
Algo que tem juiz|Futebol;Tribunal;Boxe;Casamento;Concurso de miss
Algo que tem noivo|Casamento;Festa junina;Novela;Bolo;Despedida
Algo que tem motor|Barco;Cortador de grama;Portão;Avião;Geladeira
Algo que se aprende apanhando|Bicicleta;Skate;Amor;Capoeira;Cozinhar
Algo que melhora com a prática|Violão;Beijo;Mentira;Estacionar;Bolo
Algo que se faz em dupla|Tango;Gangorra;Truco;Mudança;Dueto
Algo que se faz com pressa|Mala;Banho;Miojo;Trabalho da escola;Xixi na estrada
Algo que se joga fora|Lixo;Comida;Oportunidade;Carta de ex;Casca
Algo que se escreve|Bilhete;Diário;Testamento;Redação;Letra de música
Algo que se assina|Contrato;Cheque;Gesso;Revista;Lista de presença
Algo que se sopra|Vela;Balão;Bafômetro;Sopa;Apito
Algo que se morde|Maçã;Unha;Isca;Travesseiro;Tampa de caneta
Algo que se pede de joelhos|Perdão;Casamento;Milagre;Chuva;Pênalti
Algo que se corta|Cabelo;Cebola;Grama;Relação;Gastos
Algo que se troca|Fralda;Pneu;Figurinha;Lâmpada;Olhar
Algo que se esconde|Presente;Idade;Choro;Chave reserva;Chocolate
Algo que se bate|Ovo;Palma;Recorde;Ponto;Tapete
Algo que não se empresta|Escova de dentes;Senha;Cueca;Carro;Namorado
Algo que incomoda no pé|Pedrinha;Areia;Calo;Sapato novo;Meia molhada
Algo que tem no carro|Aromatizante;Buzina;Bala velha;Cadeirinha;Estepe
Algo que tem no bar|Amendoim;Karaokê;Sinuca;Garçom;Porta-copos
Algo que tem no circo|Trapézio;Lona;Algodão-doce;Mágico;Canhão
Algo que tem no Natal|Panetone;Peru;Pisca-pisca;Discussão;Amigo secreto
Algo que tem no churrasco|Vinagrete;Carvão;Cunhado;Gelo;Pagode
Algo que aparece no inverno|Sopa;Geada;Rinite;Lareira;Fondue
Algo que se vê pela janela|Vizinha;Chuva;Rua;Passarinho;Outro prédio
Algo que se ouve no rádio|Trânsito;Pagode;Futebol;Hino;Previsão do tempo
Algo que todo mundo já quis ser|Astronauta;Cantor;Invisível;Rico;Jogador
Algo que se espera muito|Férias;Ônibus;Bebê;Resultado;Sexta-feira
Algo que se conta nos dedos|Amigos;Dias;Dinheiro;Meses;Carneirinhos
Algo que tem no jardim|Anão de cerâmica;Formigueiro;Mangueira;Rosa;Balanço
`;

export const THEMES: ThemeEntry[] = DATA.split('\n').map((l) => l.trim()).filter(Boolean).flatMap((line) => {
  const [clue, words] = line.split('|');
  if (!clue || !words) throw new Error(`Pista inválida: ${line}`);
  return words.split(';').map((word) => ({ id: `tema/${slug(clue)}/${slug(word)}`, clue, word }));
});
