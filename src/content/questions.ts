import type { QuestionPair } from '../engine/content-types';
import type { AnswerKind } from '../engine/types';
import { slug } from './parse';

/**
 * Pares com o mesmo formato de resposta. `>` abre um bloco com o tipo:
 * numero, nota (0 a 10), jogador (alguém da roda) ou texto. `+18` marca conteúdo adulto.
 * {jogador} vira o nome de alguém da partida, o mesmo nas duas perguntas.
 */
const DATA = `
> numero
Quantas horas você dorme por noite?|Quantas horas você trabalha ou estuda por dia?
Quanto você pagaria por um hambúrguer?|Quanto você pagaria por um ingresso de cinema?
Quanto você gastaria em uma festa sua?|Quanto você gastaria em um presente para alguém querido?
Quantos banhos você toma por semana?|Quantas vezes você escova os dentes por semana?
Quantos copos de água você bebe por dia?|Quantas xícaras de café você aguenta em um dia?
Quantos pares de sapato você tem?|Quantas camisetas você tem?
Com quantos anos você quer se aposentar?|Até que idade você acha que vai dançar em festa?
Quantas vezes por dia você olha o celular?|Quantas mensagens você manda por dia?
Quantos amigos você chamaria para um churrasco?|Quantas pessoas você chamaria para o seu casamento?
Quantos minutos você leva para se arrumar?|Quantos minutos você demora no banho?
Quantas fatias de pizza você come?|Quantos pedaços de bolo você come em um aniversário?
Quantos filhos você acha ideal?|Quantos cachorros você teria?
Quanto custa um corte de cabelo aceitável?|Quanto custa um almoço aceitável?
Quantos dias você aguenta sem internet?|Quantos dias você aguenta acampando?
Quantos quilômetros você consegue correr sem parar?|Quantos quilômetros você andaria a pé para economizar o ônibus?
Quantas horas você passa no celular por dia?|Quantas horas de série você vê em um domingo?
Quantos anos tinha quando deu o primeiro beijo?|Com quantos anos aprendeu a andar de bicicleta?
Quantos países você quer conhecer na vida?|Quantas cidades brasileiras você já visitou?
Quantos minutos de atraso você perdoa?|Quantos minutos você espera uma comida antes de reclamar?
Quantas vezes você aperta o soneca?|Quantas vezes você confere se trancou a porta?
Quanto você cobraria para comer uma barata?|Quanto você cobraria para raspar o cabelo?
Quantos reais tem na sua carteira agora?|Quantos reais você gasta em um lanche na rua?
Quantos livros você leu no último ano?|Quantos filmes você viu no último mês?
Quantas abas ficam abertas no seu navegador?|Quantos aplicativos você nunca usa no celular?
Qual temperatura é perfeita para você?|Qual temperatura você coloca no ar-condicionado?
Quantos pães de queijo você come de uma vez?|Quantos brigadeiros você come de uma vez?
Quantas horas dura uma festa boa?|Quantas horas de viagem de carro você aguenta?
Quantas músicas você sabe cantar inteiras?|Quantos números de telefone você sabe de cor?
Quanto tempo, em dias, dura uma mala bem-feita sua?|Em quantos dias você supera uma briga?
Quantas selfies você tira até gostar de uma?|Quantos filtros você testa antes de postar?
Quanto você daria de gorjeta em uma conta de cem reais?|Quanto você daria em uma vaquinha de aniversário?
Quantos travesseiros tem na sua cama?|Quantos controles remotos tem na sua casa?
Quantas pizzas esta roda come?|Quantos litros de refrigerante esta roda bebe?
Quantos degraus você sobe sem parar para respirar?|Quantas flexões você faz sem parar?
Quantos amigos sabem o seu maior segredo?|Quantos amigos você chamaria para ajudar em uma mudança?
Quanto você pagaria para nunca mais lavar louça?|Quanto você pagaria para nunca mais pegar trânsito?
Quantos minutos você aguenta em uma sauna?|Quantos minutos você aguenta em um banho gelado?
Quantos dias seguidos você usaria a mesma calça?|Quantos dias seguidos você comeria a mesma comida?
Quantas plantas vivas tem na sua casa?|Quantos ímãs tem na sua geladeira?
Quantas vezes você já mudou de casa?|Quantas vezes você já andou de avião?
Até que idade você acha que vai viver?|Até que idade alguém pode usar boné para trás?
Quantas fotos você tira em um dia de passeio?|Quantos áudios você manda em um dia?
Quantos minutos um filme bom pode ter?|Quantos minutos um casamento na igreja pode ter?
> nota
De 0 a 10, quanto você cozinha bem?|De 0 a 10, quanto você dança bem?
De 0 a 10, qual a sua paciência no trânsito?|De 0 a 10, qual a sua paciência com crianças?
De 0 a 10, quanto você é ciumento?|De 0 a 10, quanto você é curioso?
De 0 a 10, quanto {jogador} é pontual?|De 0 a 10, quanto {jogador} é organizado?
De 0 a 10, quanto você gosta de acordar cedo?|De 0 a 10, quanto você gosta de academia?
De 0 a 10, qual o seu medo de altura?|De 0 a 10, qual o seu medo de barata?
De 0 a 10, quanto você sobreviveria em uma ilha deserta?|De 0 a 10, quanto você sobreviveria a um apocalipse zumbi?
De 0 a 10, quanto você canta bem no chuveiro?|De 0 a 10, quanto você imita bem as pessoas?
De 0 a 10, qual nota você dá para abacaxi na pizza?|De 0 a 10, qual nota você dá para uva-passa no arroz?
De 0 a 10, quanto {jogador} sabe guardar segredo?|De 0 a 10, quanto {jogador} sabe contar piada?
De 0 a 10, quanto você confia no seu senso de direção?|De 0 a 10, quanto você confia na sua memória?
De 0 a 10, quanto você é bom de bola?|De 0 a 10, quanto você é bom em videogame?
De 0 a 10, quanto você gosta de Carnaval?|De 0 a 10, quanto você gosta de Natal?
De 0 a 10, quanto você se acha engraçado?|De 0 a 10, quanto você se acha elegante?
De 0 a 10, quanto você confiaria seu cachorro a {jogador}?|De 0 a 10, quanto você confiaria seu carro a {jogador}?
De 0 a 10, quanto você acredita em horóscopo?|De 0 a 10, quanto você acredita em alienígenas?
De 0 a 10, quão bagunçado é o seu quarto?|De 0 a 10, quão bagunçada é a sua bolsa ou mochila?
De 0 a 10, quanto a sua semana foi boa?|De 0 a 10, quanto as suas últimas férias foram boas?
De 0 a 10, quanto você é bom de papo com desconhecidos?|De 0 a 10, quanto você é bom em falar em público?
De 0 a 10, quanto você gosta de praia lotada?|De 0 a 10, quanto você gosta de show lotado?
De 0 a 10, quanto você come pimenta?|De 0 a 10, quanto você come doce?
De 0 a 10, quanto você é teimoso?|De 0 a 10, quanto você é competitivo?
De 0 a 10, quanto você acredita em amor à primeira vista?|De 0 a 10, quanto você acredita em destino?
De 0 a 10, quanto {jogador} aguentaria sem celular?|De 0 a 10, quanto {jogador} aguentaria sem café?
De 0 a 10, quanto você dirige bem, ou dirigiria?|De 0 a 10, quanto você é bom em dar carona e carregar gente?
De 0 a 10, quanto você é dramático?|De 0 a 10, quanto você é mandão?
De 0 a 10, quanto você gosta de surpresa?|De 0 a 10, quanto você gosta de rotina?
De 0 a 10, quanto você gosta de tirar foto?|De 0 a 10, quanto você gosta de receber visita?
De 0 a 10, quanto você é bom com dinheiro?|De 0 a 10, quanto você é bom com tecnologia?
De 0 a 10, quanto {jogador} manda bem em uma briga de travesseiro?|De 0 a 10, quanto {jogador} manda bem em uma gincana?
> jogador
Quem do grupo seria um bom presidente?|Quem do grupo seria um bom apresentador de televisão?
Quem do grupo sobreviveria mais tempo na selva?|Quem do grupo ganharia um reality show?
Quem do grupo chega sempre atrasado?|Quem do grupo dorme em qualquer lugar?
Quem do grupo daria o melhor conselho?|Quem do grupo cozinharia o melhor jantar?
Quem do grupo gastaria tudo se ganhasse na loteria?|Quem do grupo viajaria amanhã sem planejar?
Quem do grupo choraria em um filme infantil?|Quem do grupo falaria com um cachorro na rua?
Quem do grupo seria preso por engano?|Quem do grupo se perderia no shopping?
Quem do grupo daria um ótimo professor?|Quem do grupo daria um ótimo vendedor?
Quem do grupo tem mais chance de ficar famoso?|Quem do grupo tem mais chance de ficar rico?
Quem do grupo ficaria mais engraçado de peruca?|Quem do grupo ficaria mais engraçado de palhaço?
Quem do grupo você chamaria para esconder um segredo?|Quem do grupo você chamaria para consertar um chuveiro?
Quem do grupo come mais em rodízio?|Quem do grupo repete mais o prato no churrasco?
Quem do grupo mente melhor?|Quem do grupo negocia melhor?
Quem do grupo teria um canal de culinária?|Quem do grupo teria um canal de fofoca?
Quem do grupo dançaria em cima da mesa?|Quem do grupo cantaria primeiro no karaokê?
Quem do grupo seria o vilão da novela?|Quem do grupo seria o mocinho da novela?
Quem do grupo mais demora para responder mensagem?|Quem do grupo mais demora para se arrumar?
Quem do grupo você levaria para uma ilha deserta?|Quem do grupo você levaria para uma viagem de trem?
Quem do grupo seria chefe de todo mundo?|Quem do grupo seria capitão de um time?
Quem do grupo acreditaria em uma fake news?|Quem do grupo cairia em uma pegadinha?
Quem do grupo tem a risada mais contagiante?|Quem do grupo tem o melhor sorriso?
Quem do grupo teria doze gatos?|Quem do grupo teria uma horta?
Quem do grupo seria um bom detetive?|Quem do grupo seria um bom advogado?
Para quem do grupo você ligaria às três da manhã?|Quem do grupo você chamaria para dividir apartamento?
Quem do grupo faria amizade em uma fila de banco?|Quem do grupo dormiria em uma sala de espera?
Quem do grupo esqueceria o próprio aniversário?|Quem do grupo esqueceria a mala no aeroporto?
Quem do grupo compraria uma moto amanhã?|Quem do grupo compraria um sítio amanhã?
Quem do grupo seria pego colando na prova?|Quem do grupo seria o primeiro da turma?
Quem do grupo chora mais fácil?|Quem do grupo ri mais fácil?
Quem do grupo saltaria de paraquedas?|Quem do grupo seguraria uma cobra?
Quem do grupo pediria para falar com o gerente?|Quem do grupo conseguiria desconto em qualquer loja?
Quem do grupo manda os áudios mais longos?|Quem do grupo manda as melhores figurinhas?
Quem do grupo viraria influenciador?|Quem do grupo viraria político?
> texto
Qual animal você teria como estimação?|Qual animal você gostaria de ver em um safári?
Qual lugar do mundo você quer conhecer?|Em qual lugar do mundo você moraria?
Qual comida você comeria todo dia?|Qual comida você pediria em um primeiro encontro?
O que você levaria para uma ilha deserta?|O que você salvaria de um incêndio em casa?
Qual presente você gostaria de ganhar?|Qual presente você daria para {jogador}?
O que você faz quando não consegue dormir?|O que você faz quando falta luz?
Qual superpoder você escolheria?|Qual habilidade você queria aprender em um dia?
O que você compraria se ganhasse na loteria?|O que você compraria com mil reais hoje?
Qual é a melhor desculpa para faltar ao trabalho?|Qual é a melhor desculpa para ir embora de uma festa?
Qual música não pode faltar em uma festa?|Qual música você canta no carro?
Qual foi seu pior corte de cabelo ou visual?|Qual roupa você jamais usaria de novo?
O que não pode faltar na sua geladeira?|O que não pode faltar na sua mala?
Qual profissão você nunca teria?|Qual matéria você odiava na escola?
Que nome você daria para um barco?|Que nome você daria para um cachorro?
Qual comida você nunca comeria?|Qual cheiro você não suporta?
O que você faria se fosse invisível por um dia?|O que você faria se não existisse polícia por um dia?
Com quem famoso você jantaria?|Com quem famoso você ficaria preso no elevador?
Qual é o melhor sabor de sorvete?|Qual é o melhor recheio de bolo?
Qual filme você veria mil vezes?|Qual filme te fez chorar?
O que mais te irrita no trânsito?|O que mais te irrita no supermercado?
O que você pede em uma padaria?|O que você pede em um posto de estrada?
Em que você gasta dinheiro sem culpa?|Em que você gasta dinheiro e se arrepende?
O que {jogador} estaria fazendo às três da manhã?|O que {jogador} faria em um domingo de chuva?
Qual seria o nome da sua banda?|Qual seria o nome do seu restaurante?
O que você coleciona ou colecionaria?|O que tem demais na sua gaveta?
Qual foi a coisa mais estranha que você já comeu?|Qual foi a coisa mais estranha que você já achou na rua?
Que cheiro lembra a sua infância?|Que comida lembra a casa da sua avó?
O que você diria para um alienígena?|O que você diria para você mesmo de dez anos atrás?
Qual aplicativo você não vive sem?|Qual aplicativo você devia apagar?
Que objeto da sua casa tem mais história?|Que objeto da sua casa ninguém pode mexer?
Qual brincadeira de infância você toparia agora?|Qual jogo você sempre ganha?
Qual é a pior coisa para pisar descalço?|Qual é a pior coisa para achar na comida?
Onde você se esconderia em um esconde-esconde aqui?|Onde você esconderia um milhão de reais aqui?
Qual é a melhor hora do dia?|Qual é a melhor hora para comer pizza?
Que esporte você faria na Olimpíada?|Que esporte você acha mais chato de assistir?
Qual personagem de desenho parece com {jogador}?|Qual bicho parece com {jogador}?
O que você faz escondido em casa?|O que você faz quando ninguém está olhando no trabalho?
Qual palavra você mais fala?|Qual gíria você não aguenta mais?
Que cor representa você?|Que cor você pintaria o seu quarto?
O que você não empresta para ninguém?|O que você pede emprestado e esquece de devolver?
Qual seria a sua última refeição?|Qual é o melhor prato da sua família?
Qual época da história você visitaria?|Qual época da sua vida você repetiria?
O que faz uma viagem ser ruim?|O que faz um restaurante ser ruim?
Que mentira você conta com frequência?|Que mentira contaram para você na infância?
Qual é o melhor lugar para um primeiro encontro?|Qual é o melhor lugar para chorar?
O que você compraria em uma feira de rua?|O que você compraria em uma loja de aeroporto?
Qual é o seu maior medo bobo?|Qual é a sua maior mania?
O que você faria com um dia de folga amanhã?|O que você faria no último dia do mundo?
Que série ou novela todo mundo ama e você não?|Que comida todo mundo ama e você não?
Qual fantasia você usaria no Carnaval?|Qual fantasia você colocaria em {jogador}?
Qual é a melhor coisa do verão?|Qual é a melhor coisa das férias?
Qual é a melhor coisa do inverno?|Qual é a melhor coisa de um dia de chuva?
O que tem no churrasco perfeito?|O que tem no café da manhã perfeito?
O que você faria se {jogador} fosse seu chefe?|O que você faria se {jogador} fosse seu vizinho?
Que lei você criaria?|Que feriado você criaria?
Que comida você faz melhor que todo mundo?|Que comida você sempre erra?
O que você leva para a praia?|O que você leva para um piquenique?
Qual barulho te acalma?|Qual barulho te enlouquece?
Quem é a pessoa mais engraçada da televisão?|Quem é a pessoa mais irritante da televisão?
O que você faria se ficasse preso no elevador com {jogador}?|O que você faria se viajasse dez horas ao lado de {jogador}?
Que frase estaria na sua camiseta?|Que frase estaria na sua lápide?
Que bebida combina com a praia?|Que bebida combina com o frio?
Qual é o pior presente de amigo secreto?|Qual é o pior presente de aniversário?
Qual foi o último lugar onde você se perdeu?|Qual foi o último lugar onde você dormiu sem querer?
O que você aprendeu tarde demais?|O que você ainda não sabe fazer e finge que sabe?
Que ingrediente estraga qualquer prato?|Que ingrediente melhora qualquer prato?
Qual matéria faltou na escola?|Qual aula você daria de graça?
Em que loja você ficaria trancado uma noite?|Em que museu ou parque você passaria uma noite?
Que comida combina com ressaca?|Que comida combina com tristeza?
Que apelido você daria para {jogador}?|Que nome artístico você daria para {jogador}?
O que te faz desligar uma ligação?|O que te faz sair de um grupo de mensagens?
O que você sempre esquece antes de viajar?|O que você sempre esquece no mercado?
Qual tarefa de casa você odeia?|Qual tarefa de casa você faz sem reclamar?
Que coisa barata te deixa feliz?|Que coisa cara não vale o preço?
O que você faria com uma máquina do tempo?|O que você faria com um controle remoto que pausa o mundo?
O que você levaria para uma casa mal-assombrada?|O que você levaria para uma trilha no mato?
Que comida você faria para conquistar alguém?|Que comida você faria para espantar alguém?
Qual é o pior momento para o celular tocar?|Qual é o pior momento para ter soluço?
Que conselho você daria para quem vai casar?|Que conselho você daria para quem vai morar sozinho?
Qual barulho da casa te assusta de noite?|Qual barulho te acorda de manhã?
Qual seria o título do filme da sua vida?|Qual seria o título do seu livro de receitas?
O que você faria com uma piscina de gelatina?|O que você faria com um caminhão de sorvete?
Que profissão combina com {jogador}?|Que esporte combina com {jogador}?
O que você esconde quando chega visita?|O que você mostra quando chega visita?
Qual é o melhor esconderijo para um doce?|Qual é o melhor esconderijo para um presente?
Que frase a sua mãe sempre dizia?|Que frase a sua professora sempre dizia?
Que nome você daria para um planeta?|Que nome você daria para uma cachaça?
Que comida não pode faltar no Natal?|Que comida não pode faltar na festa junina?
O que você faria se acordasse com dez anos de idade?|O que você faria se acordasse com oitenta anos?
Qual é a pior fila para enfrentar?|Qual é o pior lugar para esquecer o guarda-chuva?
O que você faria se achasse uma mala de dinheiro?|O que você faria se achasse um filhote na rua?
Que comida você levaria para a Lua?|Que comida você esconderia dos amigos?
Qual é a melhor parte de um casamento?|Qual é a melhor parte de uma viagem de carro?
O que você gritaria do alto de uma montanha?|O que você gritaria em um estádio?
Que coisa você perde toda semana?|Que coisa você acha todo dia no bolso?
Que cheiro você colocaria em um perfume?|Que sabor você colocaria em um sorvete?
> numero +18
Quantos drinques você aguenta antes de falar besteira?|Quantos drinques você aguenta antes de mandar mensagem para o ex?
Com quantos encontros é normal ir para a cama?|Com quantos encontros é normal assumir namoro?
Quantos minutos deve durar uma preliminar?|Quantos minutos você leva para chegar a um encontro?
Quantas pessoas você já beijou em uma noite?|Quantas pessoas você já paquerou ao mesmo tempo?
> nota +18
De 0 a 10, quão atrevido você fica quando bebe?|De 0 a 10, quão sincero você fica quando bebe?
De 0 a 10, quanto você manda bem no beijo?|De 0 a 10, quanto você manda bem na paquera?
> jogador +18
Quem do grupo já foi pego no flagra?|Quem do grupo já voltou para casa com a roupa do avesso?
Quem do grupo toparia uma praia de nudismo?|Quem do grupo toparia posar sem roupa por dinheiro?
Quem do grupo tem mais histórias de motel?|Quem do grupo tem mais histórias de ressaca?
> texto +18
Qual é o lugar mais arriscado para namorar?|Qual é o lugar mais arriscado para dormir bêbado?
O que mata o clima na hora H?|O que mata o clima em um primeiro encontro?
O que não pode faltar em uma noite a dois?|O que não pode faltar em uma balada?
Qual foi a pior cantada que você já recebeu?|Qual foi a pior mensagem que você já mandou de madrugada?
O que você esconde na gaveta do quarto?|O que você esconde no histórico do navegador?
`;

function parse(): QuestionPair[] {
  let kind: AnswerKind = 'texto';
  let adult = false;
  return DATA.split('\n').map((l) => l.trim()).filter(Boolean).flatMap((line) => {
    if (line.startsWith('>')) {
      const [k, flag] = line.slice(1).trim().split(' ');
      kind = k as AnswerKind;
      adult = flag === '+18';
      return [];
    }
    const [main, alt] = line.split('|');
    if (!main || !alt) throw new Error(`Pergunta inválida: ${line}`);
    return [{ id: `pergunta/${slug(main).slice(0, 60)}`, kind, main, alt, adult }];
  });
}

export const QUESTIONS = parse();
