import { parseCards } from '../content-kit';
import type { Card } from '../engine-kit';

export interface Dilemma extends Card { a: string; b: string }

/** Uma linha por dilema: opção|nível|outra opção. As duas precisam doer, ou tentar, na mesma medida. */
const DATA = `
> absurdas
ter um teto que canta à noite|f|ter um chão que ri quando você pisa
espirrar confete|f|chorar purpurina
ter um braço de borracha|f|ter uma perna de mola
morar dentro de um shopping|f|morar dentro de um parque de diversões
só poder conversar cantando|f|só poder conversar por mímica
ser seguido por uma nuvem de chuva|f|ser seguido por uma banda de fanfarra
falar rimando para sempre|f|só poder sussurrar
ter dedos no lugar dos dentes|m|ter dentes no lugar dos dedos
soluçar a cada cinco minutos|f|espirrar toda vez que alguém disser seu nome
ter um pinguim de estimação dentro de casa|f|ter uma girafa no quintal
andar só de costas|f|andar só pulando
ter a voz do Pato Donald|f|ter a risada de uma hiena
viver em um filme de terror|f|viver em uma novela das nove
brigar com um pato do tamanho de um cavalo|f|brigar com cem cavalos do tamanho de um pato
usar nadadeiras o dia todo|f|usar luvas de boxe o dia todo
suar maionese|m|chorar ketchup
ter sobrancelha até o queixo|f|ter unha que cresce um metro por dia
ser perseguido por um ganso todo dia|f|ser perseguido por um mariachi todo dia
morar em uma casa sem teto|m|morar em uma casa sem banheiro
só poder entrar nos lugares dando cambalhota|f|só poder sair gritando o próprio nome
ter rabo de macaco|f|ter orelha de elefante
que tudo que você toca vire gelatina|f|que tudo que você cheira vire peixe
trocar de corpo com seu cachorro por um mês|f|trocar de corpo com seu chefe por um mês
ter um narrador contando a sua vida em voz alta|f|ter uma plateia rindo de tudo o que você faz
dormir em pé|f|comer deitado
ser famoso por um meme ridículo|f|ser desconhecido e genial
> dificeis
ganhar um milhão agora|f|ganhar dez mil por mês para sempre
ser lembrado por uma vergonha|f|ser esquecido por todos
nunca mais mentir|m|nunca mais acreditar em ninguém
viver sem música|f|viver sem doce
saber o que falam de você|m|nunca saber que falam de você
viajar sozinho pelo mundo|f|ficar em casa com quem você ama
saber o dia em que vai morrer|m|saber como vai morrer
perder todas as fotos|f|perder todos os contatos
voltar dez anos no tempo|f|avançar dez anos
nunca mais ouvir música|f|nunca mais ver filme nem série
sempre dizer a verdade|m|sempre mentir
ter muito dinheiro e pouco tempo|f|ter muito tempo e pouco dinheiro
esquecer todo mundo que você conhece|m|ser esquecido por todo mundo
morar longe da família em um lugar perfeito|m|morar perto da família em um lugar ruim
ler o pensamento dos outros|m|que todos leiam o seu
nunca mais usar o celular|f|nunca mais viajar
trabalhar com o que odeia ganhando muito|f|trabalhar com o que ama ganhando pouco
perder a memória dos últimos cinco anos|m|perder a memória da infância
ser o mais inteligente da sala|f|ser o mais querido da sala
pedir desculpas para quem errou com você|m|nunca mais falar com a pessoa
salvar um desconhecido|m|salvar o seu bicho de estimação
viver mais vinte anos sem amigos|m|viver mais cinco com todos eles
contar um segredo seu para o mundo|m|descobrir um segredo da sua família
nunca mais sentir raiva|f|nunca mais sentir medo
recomeçar a vida em outro país amanhã|f|nunca mais sair da sua cidade
ter razão sempre|m|ser perdoado sempre
> comida
comer só com colher|f|comer só com palitinho
pão sem recheio nenhum|f|recheio sem pão nenhum
perder a última fatia da pizza|f|perder a primeira
miojo no Natal|f|peru no café da manhã
nunca mais tomar café|f|nunca mais tomar refrigerante
nunca mais comer queijo|f|nunca mais comer chocolate
viver só de pizza|f|viver só de churrasco
comer sempre comida fria|f|beber sempre bebida quente
abrir mão do arroz|f|abrir mão do pão
feijão por cima do arroz para sempre|f|arroz por cima do feijão para sempre
comer uma colher de sal|m|comer uma colher de pimenta
nunca mais comer doce|f|nunca mais comer salgado
comer com as mãos em restaurante chique|f|comer de garfo e faca no churrasco
abrir mão da batata frita|f|abrir mão da coxinha
café sem açúcar para sempre|f|suco sem gelo para sempre
pizza de banana toda sexta|f|estrogonofe com uva-passa todo domingo
comer a mesma marmita por um ano|f|nunca saber o que vai comer
só tomar água|f|só comer sopa
sorvete derretido|f|pastel frio
jantar às cinco da tarde|f|jantar à meia-noite
perder o olfato|m|perder o paladar
churrasco sem carne|f|festa sem bolo
comer rápido e passar mal|f|comer devagar e ficar sem repetir
> dia
nunca mais usar elevador|f|nunca mais usar escada rolante
ficar sem espelho|f|ficar sem relógio
perder todas as meias|f|perder todos os carregadores
vizinho que cozinha peixe todo dia|f|vizinho que ensaia trompete todo dia
esquecer a senha de tudo|f|ter a mesma senha que todo mundo conhece
acordar às cinco da manhã todo dia|f|dormir às cinco da manhã todo dia
ficar sem internet por um mês|f|ficar sem banho quente por um mês
calor de quarenta graus sem ventilador|f|frio de zero grau sem coberta
perder o celular|f|perder a carteira
ficar preso no elevador com o chefe|f|ficar preso no elevador com o ex
lavar toda a louça da sua vida de novo|f|lavar toda a roupa da sua vida de novo
sempre chegar uma hora antes|f|sempre chegar meia hora depois
nunca mais pegar fila|f|nunca mais pegar trânsito
usar só roupa social|f|usar só pijama
ter o cabelo sempre molhado|f|ter a meia sempre molhada
celular sempre com cinco por cento de bateria|f|internet sempre lenta
vizinho que toca bateria|f|vizinho que tem dez cachorros
segunda-feira duas vezes por semana|f|nunca mais ter feriado
perder um dedo do pé|m|perder um dente da frente
sapato um número menor|f|calça dois números maior
esquecer o nome de todo mundo|f|todo mundo errar o seu nome
trabalhar de casa para sempre|f|nunca trabalhar de casa
arrumar a casa todo dia|f|arrumar o guarda-roupa dos outros todo dia
> poderes
encolher até caber no bolso|f|crescer até tocar o teto
adivinhar o fim de todo filme|f|entrar dentro de um filme
nunca se perder|f|nunca se atrasar
conversar com plantas|f|conversar com objetos
aprender qualquer dança em um minuto|f|aprender qualquer receita em um minuto
voar a dois quilômetros por hora|f|ficar invisível só de olhos fechados
parar o tempo por dez segundos|f|voltar o tempo em dez segundos
falar com animais|f|falar todas as línguas do mundo
nunca precisar dormir|f|nunca precisar comer
teletransporte só para lugares onde já foi|f|voar para qualquer lugar
saber quando alguém mente|f|mentir sem nunca ser descoberto
ter superforça só às terças|f|ter supervelocidade só no banheiro
mudar de aparência quando quiser|f|mudar de idade quando quiser
respirar debaixo da água|f|andar nas paredes
curar qualquer doença dos outros|m|nunca mais ficar doente
ver o futuro sem poder mudar|m|mudar o passado sem saber no que dá
fazer dinheiro aparecer|f|fazer pessoas desaparecerem
controlar o clima|f|controlar o trânsito
lembrar de tudo para sempre|m|esquecer o que quiser
ganhar qualquer discussão|f|ganhar qualquer jogo
clonar você mesmo|f|trocar de lugar com quem quiser
saber todas as respostas|f|fazer sempre a pergunta certa
> nojo
beber um copo de suor|m|comer uma unha do pé
lamber o chão do ônibus|m|lamber a sola do seu tênis
usar a escova de dentes de um estranho|m|usar a cueca ou calcinha de um estranho
comer uma barata frita|m|comer uma aranha cozida
encontrar um cabelo na comida todo dia|f|encontrar um bicho na salada uma vez por mês
arrotar em toda frase|f|soltar pum a cada passo
dormir em lençol molhado|f|comer em prato sujo
beber leite vencido|m|comer ovo podre
nunca mais escovar os dentes|m|nunca mais lavar o cabelo
mergulhar em piscina de vômito|d|mergulhar em piscina de lixo
ter bafo eterno|m|ter chulé eterno
beijar um sapo|f|abraçar um gambá
limpar o banheiro da rodoviária|m|limpar o banheiro de um festival
mastigar chiclete usado|m|beber resto de copo de festa
espremer a espinha de um desconhecido|m|cortar a unha do pé de um desconhecido
> amor
ganhar serenata no trabalho|f|receber declaração no telão do estádio
namorar alguém que manda cem mensagens por dia|f|namorar alguém que responde uma por semana
casar na praia com chuva|f|casar no salão sem luz
dividir a senha do celular|m|dividir a conta do banco
namorar alguém que ronca|f|namorar alguém que fala dormindo
ter um grande amor que acaba|m|ter um amor morno para sempre
beijar sempre com gosto de cebola|f|nunca mais beijar
saber tudo sobre o ex da pessoa|m|a pessoa saber tudo sobre os seus
namorar alguém que odeia seus amigos|m|namorar alguém que a sua família odeia
ser traído e nunca saber|m|ser traído e ter que perdoar
casar com o primeiro amor|f|casar com o próximo
namorar alguém muito ciumento|f|namorar alguém que não liga para nada
levar um fora em público|f|dar um fora em público
encontrar o ex toda semana|m|trabalhar com o ex por um ano
ficar solteiro para sempre|m|casar com alguém escolhido pela roda
declarar amor por mensagem errada|f|terminar por engano
namoro à distância por cinco anos|m|morar junto no primeiro mês
nunca receber elogio|f|nunca receber presente
sogra morando com vocês|f|ex morando ao lado
> adulto
nunca mais transar|m|nunca mais beijar
ser pego no flagra pelos pais|m|pegar os pais no flagra
mandar nude para o chefe|m|receber nude do chefe
só transar de luz acesa|m|só transar em silêncio total
ter o histórico do navegador divulgado|m|ter as mensagens divulgadas
um ano sem sexo|m|um ano sem celular
saber quantos a pessoa já teve|m|contar quantos você já teve
transar uma vez por ano, perfeito|d|todo dia, mais ou menos
motel com espelho no teto|m|barraca no meio do mato
falar o nome errado na hora H|d|ouvir o nome errado na hora H
uma noite com alguém famoso|m|uma noite com a sua paixão antiga
strip-tease para a roda|d|ler as suas conversas picantes para a roda
`;

export const DILEMMAS: Dilemma[] = parseCards('escolha', DATA).map((c) => {
  if (c.rest.length !== 1 || !c.rest[0]) throw new Error(`Dilema sem as duas opções: ${c.text}`);
  return { ...c, a: c.text, b: c.rest[0] };
});
