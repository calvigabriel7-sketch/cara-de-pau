import type { StoryPair } from '../engine/content-types';
import { slug } from './parse';

/** `>` abre um gênero. Cada linha: premissa do grupo|premissa do impostor. */
const DATA = `
> Praia
O quiosque mais famoso da orla só abre quando chove.|A sorveteria mais famosa da serra só abre quando neva.
Uma família aluga caiaques e acorda em outra praia.|Uma família aluga bicicletas e acaba em outra cidade.
O concurso de castelos de areia tem um participante que não é humano.|O concurso de bolos tem um jurado que não é humano.
Um grupo de amigos encontra um baú enterrado na praia.|Um grupo de amigos encontra um objeto misterioso durante um acampamento.
Alguém perde a roupa no mar e precisa voltar para o hotel.|Alguém perde a mala no aeroporto e precisa ir a um casamento.
Um vendedor de milho descobre que é herdeiro de uma ilha.|Um vendedor de pipoca descobre que é herdeiro de um circo.
Uma garrafa com um bilhete chega à areia, pedindo socorro.|Uma pipa com um bilhete cai no quintal, pedindo socorro.
A casa alugada para o verão já tem outra família dentro.|O quarto de hotel reservado já tem outro hóspede dentro.
Um tubarão aparece no raso, mas só quer fazer amizade.|Um urso aparece no acampamento, mas só quer fazer amizade.
O castelo de areia que as crianças fizeram ganha moradores.|A casa na árvore que as crianças fizeram ganha moradores.
Um surfista pega uma onda que não acaba nunca.|Um esquiador desce uma montanha que não acaba nunca.
O salva-vidas da praia não sabe nadar.|O piloto do balão não sabe pousar.
Durante um luau, a lua simplesmente desaparece.|Durante um piquenique, o sol simplesmente não se põe.
> Festas
Um karaokê realiza tudo o que a letra da música diz.|Um livro de receitas realiza tudo o que a página diz.
A noiva chega ao altar e o noivo está em uma videochamada.|O formando chega ao palco e o diploma está em outra língua.
Na festa da firma, a pessoa mais tímida pega o microfone.|Na reunião de pais, a pessoa mais tímida pega o microfone.
Na festa de aniversário, ninguém sabe quem é o aniversariante.|No casamento, ninguém sabe quem é a noiva.
O bolo do casamento some meia hora antes da festa.|As alianças do casamento somem meia hora antes da cerimônia.
Um penetra é confundido com o convidado de honra.|Um garçom é confundido com o dono da festa.
A festa surpresa acontece na casa errada.|A mudança é entregue na casa errada.
O DJ só consegue tocar uma única música a noite inteira.|A banda esquece todas as músicas no meio do show.
No amigo secreto da firma, todos tiraram o chefe.|No sorteio da firma, todos ganharam o mesmo prêmio.
Uma festa à fantasia recebe um monstro de verdade.|Um baile de máscaras recebe um ladrão procurado.
A festa junina sai do controle quando a fogueira começa a falar.|A ceia de Natal sai do controle quando o peru começa a falar.
> Mistério
As fotos antigas da família mostram sempre o mesmo estranho ao fundo.|Os vídeos antigos da família têm sempre a mesma voz desconhecida.
O elevador chega ao térreo com uma mala que ninguém reconhece.|O caminhão de mudança entrega um piano que ninguém comprou.
Toda noite, alguém rega as plantas da praça sem ser visto.|Toda noite, alguém pinta os bancos da estação sem ser visto.
Todos os relógios da cidade param às três da manhã.|Todos os telefones da cidade tocam às três da manhã.
O quadro da sala muda um pouco a cada noite.|O espelho do corredor atrasa um segundo a cada noite.
Um detetive recebe uma carta escrita por ele mesmo.|Um carteiro recebe uma carta com a data de amanhã.
A nova vizinha nunca é vista de dia.|O novo professor nunca aparece em fotos.
Alguém deixa uma flor na mesma porta toda segunda-feira.|Alguém deixa uma chave na mesma caixa de correio toda sexta-feira.
Um trem chega à estação sem nenhum passageiro nem maquinista.|Um navio chega ao porto sem nenhum tripulante.
Uma cidade inteira esquece o que aconteceu ontem.|Uma família inteira acorda sem lembrar o próprio sobrenome.
No fundo do guarda-roupa existe uma escada que desce.|No fundo do quintal existe uma porta sem parede.
Um livro da biblioteca conta a vida de quem o abre.|Um rádio antigo transmite as conversas de quem está na sala.
Uma ligação anônima avisa tudo o que vai acontecer no dia.|Um bolo da sorte acerta tudo o que vai acontecer no dia.
O detector de metais apita em um túmulo vazio.|O cachorro late toda noite para uma cadeira vazia.
> Viagens
O passaporte de uma turista tem carimbos de países que não existem.|O álbum de uma turista tem fotos de dias que não existiram.
Um casal faz check-in e descobre que o hotel é um navio.|Um casal compra uma casa e descobre que ela é um cenário de novela.
Uma excursão entra no ônibus errado e vira torcida organizada.|Uma excursão entra no teatro errado e vira elenco da peça.
Uma família pega a estrada com o GPS falando mentiras.|Uma família pega a estrada com um caroneiro muito estranho.
O avião faz um pouso de emergência em uma cidade que não está no mapa.|O ônibus quebra em uma cidade onde todos se chamam João.
Dois amigos trocam de mala sem querer no aeroporto.|Dois amigos trocam de passaporte sem querer no hotel.
Um grupo atravessa o país em uma Kombi sem freio.|Um grupo desce um rio em uma jangada feita de geladeira.
A excursão da terceira idade se perde em uma balada.|A excursão da escola se perde em um cassino.
Em um cruzeiro, o capitão confessa que não sabe navegar.|Em um voo, o piloto confessa que tem medo de altura.
Turistas são recebidos em uma vila como se fossem reis.|Turistas são recebidos em uma vila como se fossem fugitivos.
O hotel barato demais tem uma única regra: não abrir a janela.|A pousada charmosa tem uma única regra: não falar com o cachorro.
Um mochileiro viaja o mundo sem gastar um centavo.|Um milionário viaja o mundo fingindo ser pobre.
Um taxista leva um passageiro que não sabe para onde quer ir.|Um guia turístico conduz um grupo que se recusa a sair do ônibus.
A lua de mel acontece junto com a excursão dos sogros.|As férias da família acontecem no mesmo hotel do chefe.
> Situações absurdas
Os semáforos da cidade começam a dar conselhos amorosos.|Os caixas eletrônicos da cidade começam a dar broncas.
Um prédio inteiro acorda de ponta-cabeça.|Um bairro inteiro acorda sem cor.
Um cachorro é contratado como gerente e faz sucesso.|Um papagaio é eleito síndico e faz sucesso.
As vacas de uma fazenda decidem entrar em greve.|Os pombos de uma praça decidem abrir uma empresa.
Um homem acorda falando só em rimas.|Uma mulher acorda ouvindo o pensamento das plantas.
A gravidade é desligada por dez minutos todo dia.|O som é desligado por dez minutos todo dia.
Uma batata vence a eleição para prefeito.|Um cachorro é contratado como gerente de banco.
Chove macarrão em cima de uma cidade em dieta.|Neva sorvete em cima de uma cidade no sertão.
O elevador do prédio passa a parar em um andar que não existe.|A escada rolante do shopping passa a levar para outro século.
Alguém descobre que o próprio gato é agente secreto.|Alguém descobre que a própria avó é super-heroína.
Os móveis da casa votam para expulsar o dono.|Os aparelhos da cozinha montam uma banda.
Uma pessoa espirra e troca de lugar com quem estiver por perto.|Uma pessoa boceja e volta cinco minutos no tempo.
Todos os sapatos esquerdos do mundo somem.|Todas as portas do mundo passam a abrir para o mesmo lugar.
O Papai Noel perde o emprego e procura vaga de verão.|O Coelho da Páscoa se machuca e procura um substituto.
> Aventura
Uma equipe precisa devolver um ovo gigante antes de ele chocar.|Uma equipe precisa devolver uma coroa antes de o rei acordar.
Quatro desconhecidos acordam em um barco sem remos.|Quatro desconhecidos acordam em um trem sem portas.
Uma alpinista chega ao topo e encontra uma lanchonete.|Uma mergulhadora chega ao fundo e encontra uma padaria.
Três irmãos seguem um mapa achado dentro de um livro velho.|Três irmãos seguem um rastro de tinta que sai da parede.
Um explorador cai em um templo cheio de armadilhas.|Um mergulhador entra em um navio afundado cheio de armadilhas.
Uma tripulação precisa consertar a nave antes de o oxigênio acabar.|Uma equipe precisa consertar o submarino antes de a luz acabar.
Uma arqueóloga acorda uma múmia muito educada.|Uma cientista descongela um homem das cavernas muito vaidoso.
Dois rivais precisam atravessar a floresta amarrados um ao outro.|Dois rivais precisam atravessar o deserto com uma garrafa de água só.
Um entregador precisa levar um pacote que se mexe até o alto da montanha.|Um motorista precisa levar um caixão que faz barulho até outra cidade.
Um grupo fica preso no shopping durante um apocalipse zumbi.|Um grupo fica preso no zoológico durante um apagão.
Uma menina encontra um dragão do tamanho de um gato.|Um menino encontra um dinossauro do tamanho de uma galinha.
Piratas aposentados são chamados para uma última missão.|Ladrões aposentados são chamados para um último golpe.
Um farol abandonado volta a acender sozinho, e alguém precisa ir até lá.|Um poço seco volta a ter água sozinho, e alguém precisa descer até o fundo.
O campeão mundial de pique-esconde sumiu, e é preciso achá-lo.|O maior mágico do mundo sumiu no próprio truque, e é preciso achá-lo.
> Cotidiano
Alguém compra um sofá usado e leva a vida do dono junto.|Alguém compra um carro usado e leva a avó do dono junto.
O despertador toca, e é o mesmo dia de ontem.|O despertador toca, e já se passaram dez anos.
A vizinha pede uma xícara de açúcar e não vai mais embora.|O encanador vem ver um vazamento e não vai mais embora.
Alguém manda no grupo da família uma mensagem que era para outra pessoa.|Alguém manda para o chefe uma mensagem que era para outra pessoa.
A fila do banco não anda há três dias.|A sala de espera do dentista não anda há três dias.
O vizinho de cima se muda, mas os passos continuam.|O vizinho do lado viaja, mas a música continua.
Um casal tenta montar um guarda-roupa sem manual.|Um casal tenta cozinhar um jantar chique sem receita.
O primeiro dia de trabalho acontece na empresa errada.|O primeiro dia de aula acontece na escola errada.
A mãe aprende a usar o celular e descobre tudo.|O avô aprende a usar a internet e vira famoso.
Uma pessoa fica presa no banheiro durante uma visita.|Uma pessoa fica presa na varanda durante uma reunião on-line.
O churrasco de domingo acaba sem carvão no meio.|A feijoada de sábado acaba sem gás no meio.
A chave da casa cai no bueiro à meia-noite.|O celular cai na privada na véspera da viagem.
O entregador traz um pedido que ninguém da casa fez.|O correio traz um convite para uma festa que já passou.
Alguém ganha na loteria e perde o bilhete dentro de casa.|Alguém ganha um carro no sorteio e não sabe dirigir.
> Comédia
Um ator decora o texto da peça errada na noite de estreia.|Um professor prepara a aula da turma errada no primeiro dia.
Dois ladrões escolhem a mesma casa na mesma noite.|Dois detetives seguem um ao outro por engano.
A avó vence um campeonato de videogame e vira lenda.|O avô vence uma batalha de rima e vira lenda.
Um ladrão entra na casa e acaba ajudando na faxina.|Um ladrão entra na casa e acaba ficando para jantar.
Um palhaço é contratado por engano para um velório.|Um padre é contratado por engano para animar festa infantil.
Um cozinheiro serve ração por engano ao crítico de comida.|Um garçom serve detergente por engano ao prefeito.
Um rapaz finge falar francês para impressionar alguém.|Um rapaz finge ser médico para impressionar alguém.
Dois noivos fogem do próprio casamento e se encontram na estrada.|Dois presos fogem da cadeia e se escondem em um convento.
O time de futebol mais fraco do bairro contrata uma vidente.|A banda mais desafinada do bairro contrata um sonâmbulo como baterista.
Um casal briga em libras no meio de um cinema mudo.|Um casal briga aos cochichos no meio de uma biblioteca.
Um síndico declara independência do condomínio.|Um professor declara independência da sala de aula.
Uma senhora vira influenciadora falando mal dos netos.|Uma criança vira influenciadora falando mal da escola.
O dublê de um ator famoso é confundido com ele no supermercado.|O sósia de um cantor famoso é obrigado a fazer o show.
Um personal trainer tenta esconder que mora em cima de uma confeitaria.|Uma nutricionista tenta esconder que é viciada em salgadinho.
`;

function parse(): StoryPair[] {
  let genre = '';
  return DATA.split('\n').map((l) => l.trim()).filter(Boolean).flatMap((line) => {
    if (line.startsWith('>')) {
      genre = line.slice(1).trim();
      return [];
    }
    const [main, alt] = line.split('|');
    if (!main || !alt) throw new Error(`História inválida: ${line}`);
    return [{ id: `historia/${slug(main).slice(0, 60)}`, genre, main, alt }];
  });
}

export const STORIES = parse();
