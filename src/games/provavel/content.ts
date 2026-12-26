import { parseCards } from '../content-kit';

/** Completa "Quem é mais provável de …?". {nome} vira alguém da roda. */
export const SITUATIONS = parseCards('provavel', `
> cotidiano
dormir no cinema|f
ligar para a mãe para perguntar como se cozinha arroz|f
ter uma gaveta só de sacolas|f
falar "estou chegando" ainda no banho|f
guardar cardápio de restaurante que já fechou|f
levar guarda-chuva só no dia de sol|f
chegar atrasado no próprio aniversário|f
esquecer onde estacionou o carro|f
responder a mensagem só no dia seguinte|f
dormir com a televisão ligada|f
queimar um miojo|f
perder a chave dentro de casa|f
comprar uma coisa que nunca vai usar|f
ficar meia hora escolhendo um filme e dormir no começo|f
brigar com o GPS|f
falar com os bichos como se fossem gente|f
ir ao mercado comprar pão e voltar com tudo, menos o pão|f
usar a mesma roupa três dias seguidos|f
ter dezessete alarmes no celular|f
comer a sobremesa antes do almoço|f
decorar o cardápio do delivery|f
mandar áudio de oito minutos|f
reclamar do frio e do calor no mesmo dia|f
puxar assunto com desconhecido no elevador|f
chorar vendo comercial de margarina|f
esquecer a panela no fogo|f
fazer lista de tarefas e perder a lista|f
ter mais de mil e-mails não lidos|f
> festa
dançar antes de a música começar|f
chegar quando a festa já acabou|f
levar um pote para guardar o que sobrar|f
convencer todo mundo a ir para o mar de madrugada|m
aparecer fantasiado sem ser à fantasia|f
fazer um discurso que ninguém pediu|f
dormir no sofá antes da meia-noite|f
subir na mesa para dançar|f
ser o último a ir embora|f
puxar o parabéns na hora errada|f
fazer amizade com o segurança|f
sumir sem se despedir|f
acabar cuidando de todo mundo|f
pegar o microfone e não devolver|f
comer a mesa de doces inteira|f
convidar gente que ninguém conhece|m
chorar no fim da noite|m
prometer que nunca mais bebe|m
mandar mensagem para o ex de madrugada|m
perder um sapato|f
virar atração principal sem querer|f
acabar em outra festa|m
aprender a coreografia inteira em dois minutos|f
brigar por causa da música|f
ligar para {nome} às quatro da manhã|f
ser expulso de um karaokê|m
> futuro
dar nome de comida para um filho|f
virar o tio ou a tia do pavê|f
abrir um restaurante e fechar em um mês|f
descobrir um parente rico|f
aprender a surfar aos sessenta|f
ter um podcast que só {nome} escuta|f
ficar milionário|f
virar meme|f
morar em outro país|f
largar tudo e abrir uma pousada na praia|f
casar primeiro|f
casar três vezes|m
ter cinco filhos|f
virar político|m
aparecer em um reality show|f
escrever um livro contando os podres da turma|m
virar chefe de todo mundo daqui|f
viver até os cem anos|f
ir para o espaço só por curiosidade|f
ter uma casa com quinze gatos|f
ganhar na loteria e perder o bilhete|f
ficar famoso por uma coisa ridícula|f
entrar para uma banda depois dos quarenta|f
virar guru de alguma coisa inventada|f
ainda morar com os pais daqui a dez anos|m
virar vizinho de {nome}|f
> desastre
ficar preso em um provador|f
quebrar a cadeira na casa dos sogros|f
pintar a parede da cor errada|f
colocar sal no café da visita|f
derrubar a árvore de Natal|f
mandar {nome} para o endereço errado|f
ser o primeiro a morrer em um filme de terror|f
cair na piscina de roupa|f
travar a porta por dentro e ficar para fora|f
ser preso por engano|f
ser preso sem engano nenhum|m
colocar fogo na cozinha|f
se perder em um shopping|f
acreditar em um golpe de internet|f
mandar mensagem falando mal da pessoa para a própria pessoa|m
derrubar o bolo do casamento|f
esquecer uma criança no mercado|m
ser atacado por um ganso|f
quebrar o celular novo no primeiro dia|f
comprar passagem para a cidade errada|f
sobreviver a um apocalipse zumbi|f
trocar o nome da noiva no altar|m
cair no palco ao receber um prêmio|f
descer do ônibus no lugar errado|f
tentar consertar e piorar|f
arrastar {nome} para uma furada|f
> amor
chorar em casamento de desconhecido|f
planejar o casamento no segundo encontro|f
errar o nome da sogra|f
se apaixonar em uma fila|f
levar a mãe no primeiro encontro|f
guardar carta de amor da quinta série|f
se apaixonar em uma semana|f
levar um fora e achar que foi elogio|f
voltar com o ex|m
esquecer o aniversário de namoro|f
namorar alguém só pela comida da sogra|f
chorar por amor ouvindo sertanejo|f
stalkear até o primo de quem está paquerando|m
terminar por mensagem|m
mandar flores para si mesmo|f
casar em Las Vegas com um desconhecido|m
ter um amor secreto agora mesmo|m
ficar com alguém comprometido sem saber|d
paquerar o garçom ou a garçonete|f
se declarar bêbado|m
escrever uma música para quem gosta|f
dar presente feito à mão|f
se apaixonar por alguém da família de {nome}|d
ficar com alguém desta roda|d
ter mais de um perfil em aplicativo de namoro|d
namorar uma pessoa famosa|f
> turma
criar mais um grupo no WhatsApp|f
chorar de rir antes de terminar a piada|f
esquecer que combinou com a turma|f
chamar todo mundo para um negócio furado|m
saber a senha do celular de {nome}|m
ficar bravo por perder este jogo|f
contar um segredo sem perceber|m
guardar um segredo até o túmulo|f
salvar todo mundo em uma emergência|f
dar o melhor conselho|f
dar o pior conselho com a maior certeza|f
mentir melhor do que todo mundo|m
pagar a conta de todo mundo|f
sumir na hora de pagar a conta|m
começar uma discussão no grupo|m
ter print de todas as conversas|m
organizar a próxima viagem|f
desmarcar em cima da hora|f
convencer a roda a fazer uma besteira|f
trocar a turma por um namoro novo|m
lembrar de uma coisa que você disse há dez anos|f
imitar {nome} com perfeição|f
defender {nome} em uma briga|f
roubar a comida do prato de {nome}|f
rir em um velório|m
falar a verdade quando ninguém quer ouvir|m
ganhar este jogo sem entender as regras|f
estar mentindo agora mesmo|f
> adulto
mandar nude para a pessoa errada|m
ser pego no flagra|m
transar no primeiro encontro|m
ter a lista mais comprida|m
esquecer o nome da pessoa no dia seguinte|m
ter um vídeo que não devia existir|d
topar uma festa a três|d
sair do motel e encontrar alguém da família|m
ter uma gaveta que ninguém pode abrir|m
fazer barulho e acordar os vizinhos|d
ficar com duas pessoas da mesma família|d
transar na praia e se arrepender da areia|d
ter uma fantasia que chocaria a roda|d
dormir no meio|m
contar detalhes demais|m
ir a uma praia de nudismo|m
`);
