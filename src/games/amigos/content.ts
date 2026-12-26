import { parseCards } from '../content-kit';
import type { Question } from './engine';

/**
 * Perguntas sobre {nome}. Sem coluna extra, a resposta é aberta. Com `#`, é um número.
 * Com opções separadas por ponto e vírgula, é múltipla escolha.
 */
const DATA = `
> gostos
Que cheiro {nome} mais gosta?|m
Qual é o lanche da madrugada de {nome}?|f
Que série {nome} indicaria para todo mundo?|f
O que {nome} pede em uma lanchonete?|f|Hambúrguer; Coxinha; Suco e salada; O que os outros pedirem
Que horário {nome} funciona melhor?|f|Bem cedo; De tarde; De noite; De madrugada
De 0 a 10, quanto {nome} gosta de dias de chuva?|f|#
Qual é a comida preferida de {nome}?|f
Que música {nome} colocaria para tocar agora?|f
Qual é o filme que {nome} já viu mais vezes?|f
Qual é a sobremesa preferida de {nome}?|f
Que sabor de pizza {nome} pediria sem pensar?|f
Que comida {nome} não come de jeito nenhum?|f
Qual é a cor preferida de {nome}?|f
Que lugar do mundo {nome} mais quer conhecer?|f
Que matéria da escola {nome} mais gostava?|f
Quem é o famoso preferido de {nome}?|f
O que {nome} prefere no fim de semana?|f|Praia; Festa; Sofá e série; Churrasco
Que bicho {nome} teria em casa?|f|Cachorro; Gato; Nenhum; Um bem estranho
Qual é a estação do ano de {nome}?|f|Verão; Outono; Inverno; Primavera
Como {nome} gosta do café?|f|Puro; Com açúcar; Com leite; Não gosta
O que {nome} escolheria no churrasco?|f|Picanha; Linguiça; Pão de alho; Salada
Que tipo de filme {nome} escolhe?|f|Terror; Comédia; Romance; Ação
Praia, serra, cidade ou mato: qual é a de {nome}?|f|Praia; Serra; Cidade; Mato
Doce ou salgado, se {nome} só pudesse ficar com um?|f|Doce; Salgado
De 0 a 10, quanto {nome} gosta de dançar?|f|#
De 0 a 10, quanto {nome} gosta de cozinhar?|f|#
De 0 a 10, quanto {nome} gosta de futebol?|f|#
> manias
O que {nome} faz quando está com raiva?|f
Qual foi a última coisa que {nome} comprou sem precisar?|f
Como {nome} reage quando perde um jogo?|f|Ri; Pede revanche; Fica quieto; Diz que não valeu
O que {nome} faz em uma fila?|f|Mexe no celular; Puxa papo; Reclama; Desiste
Quantas vezes por semana {nome} pede comida em casa?|f|#
Quantas fotos {nome} tem no celular, mais ou menos?|m|#
Qual é a mania mais irritante de {nome}, segundo {nome}?|f
Que palavra ou frase {nome} fala o tempo todo?|f
O que {nome} faz primeiro ao acordar?|f
Que aplicativo {nome} mais usa?|f
O que {nome} sempre esquece?|f
O que nunca falta na geladeira de {nome}?|f
Que desculpa {nome} usa para não sair?|f
O que mais irrita {nome} nos outros?|f
A que horas {nome} dorme de verdade?|f|Antes das 22h; Entre 22h e meia-noite; Entre meia-noite e 2h; Depois das 2h
Como {nome} se atrasa?|f|Nunca se atrasa; Uns dez minutos; Meia hora; Nem avisa
Como {nome} responde às mensagens?|f|Na hora; Em algumas horas; No outro dia; Só visualiza
Como é o quarto de {nome} agora?|f|Impecável; Uma cadeira cheia de roupa; Bagunça geral; Melhor não falar
Quantos alarmes {nome} coloca para acordar?|f|#
Quantas horas por dia {nome} fica no celular?|f|#
Quantos banhos {nome} toma em um dia de calor?|f|#
Quantos pares de calçado {nome} tem?|m|#
Quantas xícaras de café {nome} toma por dia?|f|#
Quantos minutos {nome} demora para se arrumar?|f|#
> historia
Qual era o apelido de {nome} na escola?|f
Qual foi o primeiro emprego ou a primeira forma de {nome} ganhar dinheiro?|f
Qual foi o maior mico da vida de {nome}?|f
Qual foi a melhor viagem de {nome}?|f
O que {nome} queria ser quando crescesse?|f
Qual foi o primeiro show ou grande evento de {nome}?|m
Do que {nome} tinha medo quando era criança?|f
Qual foi o pior corte de cabelo de {nome}?|m
Qual foi o melhor presente que {nome} já ganhou?|f
Como {nome} era na escola?|f|Do fundão; Da primeira fila; Invisível; Da turma do lanche
{nome} já quebrou algum osso?|f|Nunca; Um; Mais de um
Quantos anos {nome} tinha no primeiro beijo?|m|#
Em quantas casas {nome} já morou?|m|#
Quantos países {nome} já visitou?|m|#
Em quantas escolas {nome} já estudou?|m|#
Com quantos anos {nome} aprendeu a andar de bicicleta?|m|#
Quantos pontos {nome} já levou no corpo, somando todos os machucados?|m|#
Quantas tatuagens {nome} tem?|f|#
> sonhos
Que instrumento {nome} queria saber tocar?|f
Em que programa de televisão {nome} gostaria de aparecer?|f
Para onde {nome} iria se pudesse viajar hoje?|f
O que {nome} faria com um ano de folga?|f|Viajaria; Estudaria; Dormiria; Abriria um negócio
O que {nome} compraria primeiro se ganhasse na loteria?|f
Qual é o emprego dos sonhos de {nome}?|f
Em que cidade {nome} moraria se pudesse escolher qualquer uma?|f
Que talento {nome} queria ter?|f
Que carro {nome} teria se dinheiro não importasse?|f
Com que famoso {nome} jantaria?|f
O que {nome} quer estar fazendo daqui a dez anos?|f
Que curso ou aula {nome} faria só por diversão?|f
Que superpoder {nome} escolheria?|f|Voar; Ficar invisível; Ler pensamentos; Voltar no tempo
Como seria a casa dos sonhos de {nome}?|f|Na praia; No campo; Um apartamento alto; Uma casa sobre rodas
Quantos filhos {nome} quer ter, contando os que já tem?|f|#
Com quantos anos {nome} quer parar de trabalhar?|f|#
> decisoes
O que {nome} faria se faltasse luz por um dia?|f
Se {nome} visse alguém furando a fila, faria o quê?|f|Reclamava alto; Resmungava baixinho; Deixava; Furava também
Se {nome} recebesse troco a mais, faria o quê?|f|Devolvia; Ficava quieto; Só percebia em casa
Quanto {nome} pagaria por um jantar perfeito, em reais?|m|#
O que {nome} salvaria primeiro em um incêndio, fora gente e bicho?|f
O que {nome} levaria para uma ilha deserta?|f
O que {nome} faria com um dia inteiro sem ninguém por perto?|f
Que lei {nome} criaria se mandasse no país?|f
O que {nome} faria se achasse uma carteira cheia na rua?|f|Devolvia na hora; Devolvia sem o dinheiro; Ficava pensando; Fingia que não viu
Se o garçom errasse a conta a favor de {nome}, o que {nome} faria?|m|Avisava; Ficava quieto; Dava uma gorjeta maior; Perguntava para a mesa
Preso no elevador, {nome} faria o quê?|f|Entrava em pânico; Puxava conversa; Fazia piada; Dormia
Em um filme de terror, {nome} seria quem?|f|O primeiro a morrer; Quem sobrevive; O vilão; Quem abre a porta errada
Em um apocalipse zumbi, quantos dias {nome} sobreviveria?|f|#
Por quanto dinheiro {nome} rasparia a cabeça, em reais?|m|#
Quantos dias {nome} aguentaria sem celular?|f|#
Se recebesse uma ligação de número desconhecido, {nome} faria o quê?|f|Atendia; Deixava tocar; Desligava; Mandava mensagem perguntando
> roda
Quem desta roda {nome} escolheria para narrar a própria vida?|f
Quem desta roda faz {nome} rir mais?|f
Quem desta roda {nome} venceria em uma queda de braço?|f
De 0 a 10, quanto {nome} confia em si para ganhar este jogo?|f|#
Quem desta roda {nome} chamaria para esconder um segredo?|f
Quem desta roda {nome} levaria para uma ilha deserta?|f
Quem desta roda {nome} acha que mente melhor?|f
Quem desta roda {nome} conhece há mais tempo?|f
Quem desta roda cozinha melhor, na opinião de {nome}?|f
Quem desta roda {nome} chamaria se fosse preso?|f
Quem desta roda vai ficar rico primeiro, segundo {nome}?|f
Quem desta roda {nome} não deixaria escolher a música?|f
Quem desta roda se atrasa mais, na opinião de {nome}?|f
De 0 a 10, que nota {nome} dá para o próprio humor?|f|#
De 0 a 10, quanto {nome} se acha ciumento?|m|#
O que {nome} é nesta roda?|f|O organizador; O palhaço; O sensato; O perdido
> adulto
Qual foi o lugar mais inusitado onde {nome} já transou?|m
Qual é a parte do corpo que mais atrai {nome}?|m
Qual foi a pior cantada que {nome} já recebeu?|m
Luz acesa ou apagada para {nome}?|m|Acesa; Apagada; Tanto faz
{nome} já mandou nude?|m|Nunca; Uma vez; Algumas; Perdeu a conta
O que mais tira o clima para {nome}?|m
Quantas pessoas {nome} já beijou em uma noite?|m|#
{nome} já ficou com alguém desta roda?|d|Sim; Não; Quase
Com quantos anos {nome} perdeu a virgindade?|d|#
O que {nome} prefere?|m|Beijo demorado; Massagem; Conversa quente; Ir direto ao ponto
`;

export const QUESTIONS: Question[] = parseCards('amigos', DATA).map(({ rest: [extra], ...c }) => {
  const choices = extra && extra !== '#' ? extra.split(';').map((x) => x.trim()) : [];
  if (extra && extra !== '#' && choices.length < 2) throw new Error(`Faltam opções: ${c.text}`);
  return { ...c, kind: extra === '#' ? 'numero' : choices.length ? 'multipla' : 'aberta', choices };
});
