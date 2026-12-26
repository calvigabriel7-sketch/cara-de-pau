import { packs } from '../common-options';
import { OWN_PACK, type GameCard } from '../types';

export type QuestionKind = 'aberta' | 'multipla' | 'numero';

export interface AmigosOptions {
  kinds: QuestionKind[];
  /** celular: cada um responde no aparelho. voz: todos dizem em voz alta e a roda marca quem acertou. */
  answers: 'celular' | 'voz';
  packs: string[];
  /** Quantas vezes cada pessoa é o assunto. */
  laps: number;
  shuffleOrder: boolean;
  /** Só com número: quem crava leva em dobro. */
  bullseye: boolean;
}

export const PACKS = [
  { id: 'gostos', name: 'Gostos' }, { id: 'manias', name: 'Manias' }, { id: 'historia', name: 'História de vida' }, { id: 'sonhos', name: 'Sonhos' },
  { id: 'decisoes', name: 'O que faria se…' }, { id: 'roda', name: 'Sobre a turma' }, { id: 'adulto', name: 'Picante', adult: true },
];

export const card: GameCard<AmigosOptions> = {
  id: 'amigos',
  name: 'Conhece Teus Amigos?',
  tagline: 'Anos de amizade, e você erra a cor preferida.',
  paper: 'azul',
  min: 2,
  max: 16,
  minutes: [10, 30],
  steps: [
    'Uma pessoa vira o assunto e responde em segredo a uma pergunta sobre si mesma.',
    'Os outros tentam adivinhar o que ela respondeu.',
    'O app revela a resposta de verdade e conta os acertos.',
    'O assunto muda a cada pergunta, até todo mundo passar pela berlinda.',
  ],
  win: 'Vence quem mais acertar sobre os outros: é quem melhor conhece a roda.',
  score: '1 ponto por acerto. Com número, pontua quem chegar mais perto, e cravar vale 2.',
  options: {
    kinds: { group: 'conteudo', label: 'Tipos de pergunta', control: { type: 'multi', choices: [['multipla', 'Múltipla escolha'], ['aberta', 'Resposta aberta'], ['numero', 'Número']] } },
    packs: packs('Assuntos'),
    answers: { group: 'especiais', label: 'Como os outros respondem', help: 'Em voz alta é mais rápido: contem até três, falem juntos e marquem quem acertou.', control: { type: 'choice', choices: [['celular', 'No celular'], ['voz', 'Em voz alta']] } },
    laps: { group: 'tempo', label: 'Voltas na roda', control: { type: 'stepper', min: 1, max: 5 } },
    shuffleOrder: { group: 'tempo', label: 'Ordem sorteada', help: 'Desligado, a berlinda segue a ordem da roda.', control: { type: 'toggle' } },
    bullseye: { group: 'pontos', label: 'Cravar vale em dobro', control: { type: 'toggle' }, when: (o) => o.kinds.includes('numero') && o.answers === 'celular' },
  },
  quick: ['kinds', 'packs', 'answers', 'laps'],
  defaults: { kinds: ['multipla', 'aberta', 'numero'], answers: 'celular', packs: ['gostos', 'manias', 'historia', 'sonhos', 'decisoes', 'roda', OWN_PACK], laps: 1, shuffleOrder: false, bullseye: true },
  presets: [],
  packs: PACKS,
  custom: [{ id: 'pergunta', name: 'Perguntas', placeholder: 'Qual foi o maior mico de {nome} na praia?\nPraia ou serra para {nome}? / Praia / Serra', help: 'Uma por linha. {nome} vira a pessoa da vez. Com opções separadas por barra, vira múltipla escolha.' }],
};
