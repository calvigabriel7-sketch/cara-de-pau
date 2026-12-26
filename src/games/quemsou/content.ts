import { WORDS } from '../../content';
import { slug } from '../../content/parse';
import type { Card } from '../engine-kit';

/** Listas separadas por ponto e vírgula, uma linha por nível. */
const LISTS: Record<string, Partial<Record<'facil' | 'medio' | 'dificil', string>>> = {
  celebridades: {
    facil: 'Pelé; Neymar; Anitta; Silvio Santos; Xuxa; Faustão; Ivete Sangalo; Roberto Carlos; Ayrton Senna; Michael Jackson; Madonna; Beyoncé; Lady Gaga; Shakira; Elvis Presley; Albert Einstein; Cristiano Ronaldo; Lionel Messi; Usain Bolt; Marília Mendonça; Gusttavo Lima; Luciano Huck; Ana Maria Braga; Hebe Camargo; Tiririca; Whindersson Nunes; Papa Francisco; Leonardo da Vinci; Santos Dumont; Cleópatra',
    medio: 'Charlie Chaplin; Marilyn Monroe; Bob Marley; Freddie Mercury; Rihanna; Adele; Bruno Mars; Brad Pitt; Angelina Jolie; Will Smith; Tom Cruise; Dwayne Johnson; Leonardo DiCaprio; Fernanda Montenegro; Lázaro Ramos; Tatá Werneck; Paulo Gustavo; Rodrigo Santoro; Gisele Bündchen; Sabrina Sato; Zeca Pagodinho; Gilberto Gil; Caetano Veloso; Raul Seixas; Tim Maia; Rita Lee; Elis Regina; Cazuza; Maria Bethânia; Chitãozinho; Rebeca Andrade; Rayssa Leal; Guga; Marta; Napoleão Bonaparte; Dom Pedro II; Princesa Isabel; Tiradentes; Lampião; Frida Kahlo; Shakespeare; Mozart; Galileu Galilei; Isaac Newton',
    dificil: 'Machado de Assis; Clarice Lispector; Carlos Drummond de Andrade; Tarsila do Amaral; Oscar Niemeyer; Chiquinha Gonzaga; Anita Garibaldi; Zumbi dos Palmares; Oswaldo Cruz; Paulo Freire; Marie Curie; Charles Darwin; Joana d’Arc; Júlio César; Beethoven; Pablo Picasso; Salvador Dalí; Agatha Christie; Alfred Hitchcock; Nelson Mandela; Mahatma Gandhi',
  },
  personagens: {
    facil: 'Batman; Super-Homem; Homem-Aranha; Mulher-Maravilha; Hulk; Homem de Ferro; Mickey; Pato Donald; Pateta; Branca de Neve; Cinderela; Pinóquio; Peter Pan; Shrek; Burro do Shrek; Elsa; Simba; Nemo; Woody; Buzz Lightyear; Bob Esponja; Patrick Estrela; Scooby-Doo; Tom e Jerry; Pica-Pau; Pernalonga; Homer Simpson; Bart Simpson; Mônica; Cebolinha; Cascão; Magali; Chaves; Seu Madruga; Dona Florinda; Kiko; Chiquinha; Harry Potter; Darth Vader; Mario; Sonic; Pikachu; Goku; Papai Noel; Coelhinho da Páscoa; Chapeuzinho Vermelho; Lobo Mau; Saci-Pererê; Emília',
    medio: 'Coringa; Capitão América; Thor; Pantera Negra; Wolverine; Deadpool; Thanos; Hermione; Voldemort; Dumbledore; Yoda; Chewbacca; Indiana Jones; James Bond; Rocky Balboa; Forrest Gump; Jack Sparrow; Edward Mãos de Tesoura; E.T.; King Kong; Godzilla; Drácula; Frankenstein; Zorro; Robin Hood; Sherlock Holmes; Tarzan; Alice no País das Maravilhas; Chapeleiro Maluco; Malévola; Úrsula; Moana; Mulan; Rapunzel; Olaf; Minions; Dory; Garfield; Popeye; Fred Flintstone; Velma; Penadinho; Chico Bento; Cuca; Visconde de Sabugosa; Professor Girafales; Chapolin Colorado; Naruto; Vegeta; Luigi; Princesa Peach; Lara Croft; Wandinha; Capitão Nascimento; Zé Pequeno; Barbie',
    dificil: 'Dom Quixote; Capitu; Macunaíma; Policarpo Quaresma; João Grilo; Chicó; Dona Flor; Odorico Paraguaçu; Sinhozinho Malta; Nazaré Tedesco; Carminha; Hannibal Lecter; Norman Bates; Gandalf; Gollum; Legolas; Katniss; Neo; Trinity; Walter White; Michael Corleone; Ulisses; Medusa; Hércules',
  },
  futebol: {
    facil: 'Pelé; Neymar; Ronaldo Fenômeno; Ronaldinho Gaúcho; Romário; Zico; Kaká; Marta; Messi; Cristiano Ronaldo; Mbappé; Maradona; Juiz de futebol; Goleiro; Gandula; Bandeirinha; Técnico; Torcedor',
    medio: 'Garrincha; Sócrates; Rivaldo; Bebeto; Cafu; Roberto Carlos; Taffarel; Rogério Ceni; Dida; Adriano Imperador; Robinho; Gabigol; Vini Jr.; Casemiro; Thiago Silva; David Luiz; Zidane; Beckham; Ibrahimović; Suárez; Haaland; Modrić; Neuer; Buffon; Felipão; Tite; Renato Gaúcho; Luxemburgo; Formiga; Cristiane; D’Alessandro; Falcão do futsal; Galvão Bueno; Massagista; Cobrador de pênalti; Reserva que nunca entra; Mascote do time',
    dificil: 'Tostão; Rivellino; Jairzinho; Carlos Alberto Torres; Falcão; Júnior; Leônidas da Silva; Didi; Nilton Santos; Gérson; Vavá; Cruyff; Beckenbauer; Puskás; Eusébio; Platini; Van Basten; Lev Yashin; Zagallo; Telê Santana; Cláudio Taffarel; Sissi',
  },
  memes: {
    facil: 'Nazaré confusa; Gretchen; Chapolin sincero; Tiozão do pavê; Mãe no WhatsApp; Bom dia com flor; Fila do pão; Galinha Pintadinha; Menino da internet caindo; Cachorro caramelo; Capivara; Dancinha do TikTok; Vizinha fofoqueira; Tia do zap; Gato bravo na mesa; Influenciador em Dubai; Golpista do Pix; Coach motivacional; Hater de internet; Fiscal da natureza',
    medio: 'Bebê de punho cerrado; Namorado olhando para trás; Grávida de Taubaté; Já acabou, Jéssica?; Raiz contra Nutella; Senhora?; Para nossa alegria; Luiza que está no Canadá; Tapa na pantera; Agostinho Carrara; Inês Brasil; Dona Hermínia; Menina do Oxi; Pablo Escobar triste; Doge; Pepe, o sapo; Rickroll; Homem-Aranha apontando; Vovó da nota de cem; Alemão do 7 a 1',
    dificil: 'Ruth Lemos; Sanduíche-iche; Avaiana de pau; Trollface; Nyan Cat; Bambam, vai dar certo; Galo cego; Árvore da vida; Cadê o isqueiro; Harambe',
  },
  brasil: {
    facil: 'Curupira; Iara; Boto cor-de-rosa; Mula sem cabeça; Boi-bumbá; Cristo Redentor; Pão de queijo; Brigadeiro; Coxinha; Feijoada; Caipirinha; Chimarrão; Havaianas; Fusca; Berimbau; Capoeirista; Passista de escola de samba; Vendedor de mate na praia; Camelô; Motoboy; Noiva da quadrilha; Rei Momo; Trio elétrico; Papagaio; Arara; Onça-pintada; Tamanduá; Mico-leão-dourado; Jabuti',
    medio: 'Lobisomem; Boitatá; Cobra Grande; Negrinho do Pastoreio; Bumba meu boi; Maria Bonita; Padre Cícero; Nossa Senhora Aparecida; Baiana do acarajé; Gaúcho pilchado; Vaqueiro nordestino; Carioca da gema; Caiçara; Repentista; Sanfoneiro; Mestre-sala; Porta-bandeira; Pipoqueiro; Guarda de trânsito; Despachante; Síndico; Orelhão; Filtro de barro; Rede de descanso; Paçoca; Açaí; Tapioca; Guaraná; Farofa; Pau de arara; Elevador Lacerda; Pelourinho; Maracanã; Pantanal; Cataratas do Iguaçu; Jeitinho brasileiro',
    dificil: 'Mapinguari; Caipora; Corpo-Seco; Cumade Fulozinha; Besta-Fera; Mazzaropi; Jeca Tatu; Grande Otelo; Dercy Gonçalves; Chacrinha; Dorival Caymmi; Luiz Gonzaga; Patativa do Assaré; Aleijadinho; Mestre Vitalino; Maria Quitéria; Chica da Silva; Barão de Mauá; Borba Gato; Antônio Conselheiro',
  },
};

const FROM_WORDS = ['animais', 'profissoes', 'objetos'];

export const IDENTITIES: Card[] = [
  ...Object.entries(LISTS).flatMap(([pack, levels]) => Object.entries(levels).flatMap(([level, text]) => text.split(';').map((t) => t.trim()).filter(Boolean).map((t): Card => ({ id: `quemsou/${pack}/${slug(t)}`, pack, text: t, level: level as Card['level'] })))),
  ...WORDS.filter((w) => FROM_WORDS.includes(w.categoryId)).map((w): Card => ({ id: `quemsou/${w.categoryId}/${slug(w.word)}`, pack: w.categoryId, text: w.word, level: w.difficulty })),
];
