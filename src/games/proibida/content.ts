import { slug } from '../../content/parse';
import type { Card } from '../engine-kit';

/** Palavras que aparecem em conversa. `facil` escapa em minutos; `dificil` pede que alguém puxe o assunto. */
const LISTS: Record<string, Record<'facil' | 'medio' | 'dificil', string>> = {
  conversa: {
    facil: 'sim; não; também; agora; depois; nunca; sempre; verdade; mentira; talvez; então; porque; muito; pouco; hoje; amanhã; ontem; nada; tudo; coisa; certo; errado; olha; espera; melhor',
    medio: 'domingo; segunda-feira; semana; problema; história; ideia; desculpa; obrigado; engraçado; difícil; importante; dinheiro; caro; barato; frio; calor; chuva; saudade; medo; sono; cansado; feliz; bonito; feio; estranho',
    dificil: 'promessa; segredo; coincidência; paciência; futuro; destino; vergonha; coragem; azar; sorte; surpresa; aniversário; feriado; notícia; eleição; terremoto; eclipse; milagre; herança; loteria',
  },
  girias: {
    facil: 'cara; tipo; mano; legal; top; sério; nossa; beleza; tranquilo; massa; gente; credo; eita; caramba; véio; bah; tá ligado; show',
    medio: 'rolê; treta; zoeira; mico; gambiarra; perrengue; bagulho; parada; furada; moleza; sinistro; bicho; mole; furão; boleto; crush',
    dificil: 'pindaíba; muvuca; chinfra; bafafá; lambança; quiproquó; mequetrefe; fuzuê; piriri; xodó; bugiganga; cafundó',
  },
  comida: {
    facil: 'água; cerveja; fome; comer; beber; carne; gelo; copo; pizza; café; pão; doce',
    medio: 'churrasco; arroz; feijão; queijo; salada; refrigerante; chocolate; limão; sobremesa; batata; hambúrguer; frango; ovo; sorvete; garfo; faca; prato; tempero; cebola; dieta',
    dificil: 'coentro; vinagre; canela; berinjela; pipoca; panqueca; geleia; pepino; mostarda; canudo; lasanha; beterraba; brócolis; abacaxi; farofa; pimenta',
  },
  casa: {
    facil: 'celular; carregador; casa; porta; banheiro; chave; mesa; cadeira; luz; televisão',
    medio: 'geladeira; sofá; janela; chinelo; mochila; óculos; relógio; toalha; travesseiro; cobertor; ventilador; espelho; tomada; controle remoto; lixo; sabonete; guarda-chuva; isqueiro',
    dificil: 'escada; martelo; tapete; cortina; liquidificador; abajur; tesoura; vassoura; aspirador; cadeado; vela; furadeira; almofada; cofre; varal; ralo',
  },
  gente: {
    facil: 'mãe; pai; amigo; namorado; namorada; família; irmão; irmã; chefe',
    medio: 'vizinho; avó; tio; primo; sogra; bebê; criança; professor; médico; motorista; polícia; casamento; ex; cachorro; gato',
    dificil: 'dentista; padre; advogado; síndico; gêmeos; padrinho; cunhado; presidente; ladrão; palhaço; veterinário; detetive; astronauta; fantasma',
  },
  role: {
    facil: 'praia; festa; carro; música; foto; férias; viagem; jogo; bar',
    medio: 'piscina; hotel; avião; aeroporto; estrada; gasolina; Uber; ingresso; fila; mala; protetor solar; areia; onda; futebol; cinema; plateia; karaokê; academia; trânsito; estacionamento',
    dificil: 'passaporte; cachoeira; barraca; caiaque; pedágio; mapa; trilha; mergulho; navio; montanha-russa; camping; museu; fogueira; teleférico; bússola',
  },
  trabalho: {
    facil: 'trabalho; reunião; segunda; salário; horário; e-mail; prova; aula',
    medio: 'faculdade; férias remuneradas; computador; senha; planilha; relatório; cliente; entrevista; currículo; curso; caneta; estágio; projeto; prazo; grupo; internet',
    dificil: 'crachá; carimbo; demissão; aumento; sindicato; formatura; monografia; impressora; auditoria; cafezinho; recreio; diploma; biblioteca',
  },
};

export const FORBIDDEN: Card[] = Object.entries(LISTS).flatMap(([pack, levels]) =>
  Object.entries(levels).flatMap(([level, text]) => text.split(';').map((t) => t.trim()).filter(Boolean).map((t): Card => ({ id: `proibida/${slug(t)}`, pack, text: t, level: level as Card['level'] }))));
