import { difficulty, packs, type Level } from '../common-options';
import { OWN_PACK, type GameCard } from '../types';

export interface TelefoneOptions {
  /** falado: cochicho de ouvido em ouvido. desenho: desenha, escreve, desenha. */
  style: 'falado' | 'desenho';
  packs: string[];
  difficulty: Level;
  rounds: number;
  /** Segundos para desenhar; 0 = sem pressa. */
  time: number;
  shuffleOrder: boolean;
}

export const PACKS = [{ id: 'absurdas', name: 'Absurdas' }, { id: 'cotidiano', name: 'Dia a dia' }, { id: 'fofoca', name: 'Fofoca' }, { id: 'travalingua', name: 'Enrola-língua' }];

export const card: GameCard<TelefoneOptions> = {
  id: 'telefone',
  name: 'Telefone Sem Fio',
  tagline: 'Entrou uma frase. Saiu outra coisa.',
  paper: 'lilas',
  min: 3,
  max: 24,
  minutes: [5, 20],
  steps: [
    'Falado: a primeira pessoa lê a frase em segredo e cochicha para a próxima, uma vez só.',
    'A última escreve no celular o que entendeu, e o app compara.',
    'Com desenho: a primeira desenha a frase, a seguinte vê só o desenho e escreve o que é, a outra desenha isso, e assim vai.',
    'No fim, o app mostra o estrago do começo ao fim.',
  ],
  win: 'Ninguém vence. Quanto pior a mensagem chegar, melhor.',
  score: 'Não vale ponto. O app só conta quantas palavras sobreviveram.',
  options: {
    style: { group: 'especiais', label: 'Como jogar', control: { type: 'choice', choices: [['falado', 'Cochichando'], ['desenho', 'Com desenhos']] } },
    packs: packs('Frases'),
    difficulty: difficulty(),
    rounds: { group: 'tempo', label: 'Rodadas', control: { type: 'stepper', min: 1, max: 5 } },
    time: { group: 'tempo', label: 'Tempo para desenhar', control: { type: 'duration', presets: [0, 30, 60, 90], max: 300 }, when: (o) => o.style === 'desenho' },
    shuffleOrder: { group: 'tempo', label: 'Ordem sorteada', help: 'Desligado, a frase segue a ordem da roda.', control: { type: 'toggle' }, when: (o) => o.style === 'desenho' },
  },
  quick: ['style', 'rounds', 'time', 'difficulty'],
  defaults: { style: 'falado', packs: ['absurdas', 'cotidiano', 'fofoca', 'travalingua', OWN_PACK], difficulty: 'misturado', rounds: 1, time: 60, shuffleOrder: false },
  presets: [],
  packs: PACKS,
  custom: [{ id: 'frase', name: 'Frases', placeholder: 'O Beto trocou o pneu do carro com uma colher de sopa', help: 'Uma por linha. De seis a doze palavras funciona melhor.' }],
};
