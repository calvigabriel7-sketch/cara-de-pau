import type { ReactNode } from 'react';
import type { Paper } from '../../engine/modes';

/**
 * As 24 caras do jogo: máscaras de madeira montadas com peças entalhadas. Cada uma combina
 * formato, enfeite, olhos, nariz, boca e marcas; nada de imagem externa.
 */
const HEADS = {
  oval: 'M50 16 C73 15 84 35 82 57 C80 79 66 93 50 93 C34 93 20 79 18 57 C16 35 27 15 50 16Z',
  quina: 'M24 25 L50 15 L77 26 L85 53 L70 85 L50 94 L30 85 L15 53Z',
  bloco: 'M20 21 L80 19 L83 82 L65 93 L35 92 L17 83Z',
  coracao: 'M50 25 C60 11 86 15 84 43 C82 67 64 84 50 95 C36 84 18 67 16 43 C14 15 40 11 50 25Z',
  pera: 'M50 14 C66 14 72 29 74 45 C89 59 85 93 50 93 C15 93 11 59 26 45 C28 29 34 14 50 14Z',
  larga: 'M13 54 C13 30 31 21 50 21 C69 21 87 30 87 54 C87 77 70 89 50 89 C30 89 13 77 13 54Z',
} as const;

const TOPS: Record<string, ReactNode> = {
  nada: null,
  chifres: <path className="ink" d="M24 32 C8 28 4 12 10 3 C14 14 24 18 36 20Z M76 32 C92 28 96 12 90 3 C86 14 76 18 64 20Z" />,
  gato: <path className="ink" d="M17 44 L15 6 L43 22Z M83 44 L85 6 L57 22Z" />,
  urso: <path className="ink" d="M12 26 a13 13 0 1 1 26 -4 L20 40Z M88 26 a13 13 0 1 0 -26 -4 L80 40Z" />,
  coroa: <path className="ink" d="M22 32 L16 4 L34 16 L50 0 L66 16 L84 4 L78 32Z" />,
  cartola: <path className="ink" d="M30 2 L70 1 L71 22 L88 23 L88 30 L12 31 L12 24 L29 23Z" />,
  palha: <><path className="ink" d="M4 32 C20 22 28 26 31 10 C36 2 64 2 69 10 C72 26 80 22 96 32 C70 37 30 37 4 32Z" /><path className="cut" d="M32 20 C44 24 56 24 68 20 L69 24 C56 28 44 28 31 24Z" /></>,
  raios: <path className="ink" d="M18 40 L2 30 L19 27 L10 9 L29 18 L31 0 L43 15 L52 -1 L60 15 L74 2 L73 19 L92 11 L82 28 L98 33 L82 42Z" />,
  topete: <path className="ink" d="M24 30 C22 12 40 -2 66 4 C60 6 60 10 64 12 C74 12 80 20 78 32 C66 22 40 20 24 30Z" />,
  coque: <><circle className="ink" cx="50" cy="8" r="11" /><path className="ink" d="M20 42 C20 18 38 12 50 12 C62 12 80 18 80 42 C70 28 30 28 20 42Z" /></>,
  folha: <path className="ink" d="M48 20 C47 12 47 8 49 2 C58 -4 72 0 76 8 C66 14 56 12 52 8 L53 20Z M47 12 C38 14 30 10 26 3 C34 0 44 2 48 8Z" />,
  bone: <path className="ink" d="M18 32 C18 10 36 4 52 4 C70 4 80 14 80 26 L98 30 C98 37 84 38 74 36 C54 32 34 32 18 36Z" />,
  antenas: <path className="ink" d="M36 22 L26 6 L31 3 L42 19Z M64 22 L74 6 L69 3 L58 19Z M19 5 a7 7 0 1 1 14 0 a7 7 0 1 1 -14 0Z M67 5 a7 7 0 1 1 14 0 a7 7 0 1 1 -14 0Z" />,
  crista: <path className="ink" d="M34 24 C28 10 36 4 41 10 C42 -2 54 -2 55 9 C62 1 72 8 66 24 C56 18 44 18 34 24Z" />,
  laco: <path className="ink" d="M50 17 L26 3 L24 29Z M50 17 L74 3 L76 29Z M44 10 h12 v14 h-12Z" />,
  gorro: <><path className="ink" d="M16 38 C16 12 36 4 50 4 C64 4 84 12 84 38 C62 30 38 30 16 38Z" /><circle className="ink" cx="50" cy="3" r="7" /></>,
  boina: <path className="ink" d="M10 26 C16 6 50 0 74 8 C94 14 94 30 82 34 C60 24 34 26 18 36 C12 34 9 30 10 26Z" />,
  tranca: <path className="ink" d="M18 46 C16 16 40 10 50 10 C60 10 84 16 82 46 C74 28 60 24 50 24 C40 24 26 28 18 46Z M10 48 l10 -4 l3 12 l-6 8 l5 8 l-6 10 l-7 -8 l3 -8 l-5 -8Z M90 48 l-10 -4 l-3 12 l6 8 l-5 8 l6 10 l7 -8 l-3 -8 l5 -8Z" />,
};

const EYES: Record<string, ReactNode> = {
  redondo: <><circle className="cut" cx="35" cy="48" r="9" /><circle className="cut" cx="65" cy="48" r="9" /><circle className="ink" cx="37" cy="49" r="4.6" /><circle className="ink" cx="67" cy="49" r="4.6" /></>,
  fenda: <path className="ink" d="M23 45 L46 50 L44 55 L27 52Z M77 45 L54 50 L56 55 L73 52Z" />,
  sono: <><path className="ink" d="M24 46 h22 v4 c-2 9 -20 9 -22 0Z M54 46 h22 v4 c-2 9 -20 9 -22 0Z" /><path className="cut" d="M30 51 h10 v3 h-10Z M60 51 h10 v3 h-10Z" /></>,
  espanto: <><circle className="ink" cx="35" cy="47" r="11" /><circle className="ink" cx="65" cy="47" r="11" /><circle className="cut" cx="35" cy="47" r="6.5" /><circle className="cut" cx="65" cy="47" r="6.5" /><circle className="ink" cx="35" cy="47" r="2.4" /><circle className="ink" cx="65" cy="47" r="2.4" /></>,
  estrela: <path className="ink" d="M35 36 l3.4 7.6 8.2 .8 -6.2 5.4 1.8 8.1 -7.2 -4.2 -7.2 4.2 1.8 -8.1 -6.2 -5.4 8.2 -.8Z M65 36 l3.4 7.6 8.2 .8 -6.2 5.4 1.8 8.1 -7.2 -4.2 -7.2 4.2 1.8 -8.1 -6.2 -5.4 8.2 -.8Z" />,
  xis: <path className="ink" d="M27 40 l8 6 8 -6 3 4 -7 5 7 6 -4 4 -7 -6 -8 6 -3 -4 7 -6 -7 -5Z M57 40 l8 6 8 -6 3 4 -7 5 7 6 -4 4 -7 -6 -8 6 -3 -4 7 -6 -7 -5Z" />,
  oculos: <><path className="ink" d="M20 40 h26 l-2 16 -11 4 -11 -4Z M54 40 h26 l-2 16 -11 4 -11 -4Z M44 43 h12 v4 h-12Z" /><path className="cut" d="M26 44 h7 l-5 9Z M60 44 h7 l-5 9Z" /></>,
  pisca: <><circle className="ink" cx="35" cy="48" r="8" /><circle className="cut" cx="37.5" cy="45.5" r="2.6" /><path className="ink" d="M54 50 C60 42 72 42 77 50 L74 53 C69 48 62 48 57 53Z" /></>,
  ciclope: <><path className="ink" d="M24 48 C34 32 66 32 76 48 C66 64 34 64 24 48Z" /><circle className="cut" cx="50" cy="48" r="9" /><circle className="ink" cx="50" cy="48" r="4.5" /></>,
  cilios: <path className="ink" d="M25 50 C29 42 41 42 45 50 C40 55 30 55 25 50Z M24 43 l-4 -5 M31 40 l-2 -6 M39 40 l2 -6 M55 50 C59 42 71 42 75 50 C70 55 60 55 55 50Z M61 40 l-2 -6 M69 40 l2 -6 M76 43 l4 -5" stroke="var(--ink)" strokeWidth="2.6" />,
  tapa: <><path className="ink" d="M14 34 L84 42 L83 46 L14 38Z M22 40 h24 l-3 17 -9 4 -9 -4Z" /><circle className="cut" cx="66" cy="50" r="7" /><circle className="ink" cx="66" cy="50" r="3.6" /></>,
  desconfiado: <><path className="cut" d="M24 47 h22 v7 h-22Z M54 47 h22 v7 h-22Z" /><path className="ink" d="M22 41 L47 45 V49 L23 47Z M78 41 L53 45 V49 L77 47Z" /><circle className="ink" cx="41" cy="51" r="3.4" /><circle className="ink" cx="71" cy="51" r="3.4" /></>,
};

const NOSES: Record<string, ReactNode> = {
  tri: <path className="ink" d="M50 50 L58 68 L43 67Z" />,
  longo: <><path className="ink" d="M46 54 L54 53 L88 66 L87 72 L46 65Z" /><path className="cut" d="M56 60 L76 66.5 L75 68 L56 62.5Z" /></>,
  bola: <><circle className="ink" cx="50" cy="63" r="8" /><circle className="cut" cx="47" cy="60" r="2.2" /></>,
  risco: <path className="ink" d="M48 48 h5 l3 18 h-11Z" />,
  focinho: <path className="ink" d="M41 58 C41 54 59 54 59 58 C58 64 53 67 50 67 C47 67 42 64 41 58Z" />,
  gancho: <path className="ink" d="M48 46 C56 50 62 60 56 69 C53 66 47 67 44 66Z" />,
};

const MOUTHS: Record<string, ReactNode> = {
  dentes: <><path className="ink" d="M30 72 C42 77 58 77 70 72 C68 85 32 85 30 72Z" /><path className="cut" d="M37 75.5 l6 1 v4 l-5 -1.4Z M46 77 h8 v4.4 h-8Z M57 76.5 l6 -1 -1 3.600 -5 1.400Z" /></>,
  sorriso: <path className="ink" d="M28 70 C40 80 60 80 72 70 C68 86 32 86 28 70Z" />,
  bigode: <path className="ink" d="M50 70 C42 64 30 66 20 76 C32 78 44 78 50 73 C56 78 68 78 80 76 C70 66 58 64 50 70Z M42 81 h16 v4 h-16Z" />,
  lingua: <><path className="ink" d="M30 72 h40 l-2 6 h-36Z" /><path className="cut2" d="M46 76 h16 v9 a8 8 0 0 1 -16 0Z" /></>,
  reta: <path className="ink" d="M32 75 L68 73 L68 79 L32 80Z" />,
  o: <ellipse className="ink" cx="50" cy="79" rx="8" ry="7" />,
  presas: <><path className="ink" d="M28 72 h44 l-4 6 h-36Z" /><path className="cut" d="M34 76 l8 0 -4 11Z M58 76 l8 0 -4 11Z" /></>,
  barba: <path className="ink" d="M20 62 C30 72 40 68 50 70 C60 68 70 72 80 62 C82 82 66 98 50 98 C34 98 18 82 20 62Z M50 70Z" />,
  torta: <path className="ink" d="M32 78 C44 82 58 78 70 68 L73 73 C62 86 44 88 32 84Z" />,
  bico: <path className="ink" d="M40 72 L60 72 L50 86Z" />,
};

const MARKS: Record<string, ReactNode> = {
  nada: null,
  bochecha: <path className="ink" d="M22 62 l8 -1 v2.600 l-8 1Z M22 67 l7 -1 v2.600 l-7 1Z M78 62 l-8 -1 v2.600 l8 1Z M78 67 l-7 -1 v2.600 l7 1Z" />,
  testa: <path className="ink" d="M36 30 C44 27 56 27 64 30 L64 32.600 C56 30 44 30 36 32.600Z M40 35 C46 33 54 33 60 35 L60 37.400 C54 35.600 46 35.600 40 37.400Z" />,
  pontos: <path className="ink" d="M24 62 a2 2 0 1 1 4 0 a2 2 0 1 1 -4 0Z M28 68 a2 2 0 1 1 4 0 a2 2 0 1 1 -4 0Z M72 62 a2 2 0 1 1 4 0 a2 2 0 1 1 -4 0Z M68 68 a2 2 0 1 1 4 0 a2 2 0 1 1 -4 0Z" />,
  listra: <path className="ink" d="M46 22 h8 l-2 18 h-4Z M33 25 l6 -2 2 11 -4 1Z M67 25 l-6 -2 -2 11 4 1Z" />,
  lagrima: <path className="ink" d="M66 58 C71 65 71 71 66 71 C61 71 61 65 66 58Z" />,
};

type Config = [Paper, keyof typeof HEADS, string, string, string, string, string];

const FACES: Config[] = [
  ['amarelo', 'oval', 'folha', 'desconfiado', 'longo', 'torta', 'testa'],
  ['rosa', 'larga', 'laco', 'cilios', 'bola', 'sorriso', 'bochecha'],
  ['verde', 'quina', 'chifres', 'fenda', 'tri', 'presas', 'nada'],
  ['azul', 'bloco', 'antenas', 'espanto', 'risco', 'reta', 'nada'],
  ['laranja', 'coracao', 'gato', 'fenda', 'focinho', 'bico', 'pontos'],
  ['lilas', 'pera', 'cartola', 'pisca', 'gancho', 'bigode', 'nada'],
  ['branco', 'oval', 'nada', 'xis', 'tri', 'dentes', 'listra'],
  ['vermelho', 'quina', 'coroa', 'sono', 'risco', 'barba', 'nada'],
  ['amarelo', 'larga', 'urso', 'redondo', 'focinho', 'sorriso', 'bochecha'],
  ['azul', 'oval', 'gorro', 'redondo', 'bola', 'o', 'bochecha'],
  ['rosa', 'pera', 'coque', 'oculos', 'risco', 'reta', 'nada'],
  ['verde', 'larga', 'nada', 'ciclope', 'nada', 'dentes', 'pontos'],
  ['laranja', 'oval', 'raios', 'redondo', 'tri', 'dentes', 'bochecha'],
  ['lilas', 'quina', 'topete', 'oculos', 'gancho', 'torta', 'nada'],
  ['branco', 'larga', 'crista', 'espanto', 'nada', 'bico', 'bochecha'],
  ['vermelho', 'bloco', 'palha', 'pisca', 'bola', 'bigode', 'nada'],
  ['amarelo', 'bloco', 'bone', 'desconfiado', 'risco', 'lingua', 'nada'],
  ['azul', 'coracao', 'tranca', 'cilios', 'tri', 'sorriso', 'pontos'],
  ['verde', 'pera', 'boina', 'sono', 'bola', 'bigode', 'nada'],
  ['rosa', 'quina', 'raios', 'estrela', 'tri', 'lingua', 'nada'],
  ['laranja', 'larga', 'palha', 'fenda', 'longo', 'reta', 'nada'],
  ['lilas', 'oval', 'chifres', 'espanto', 'focinho', 'o', 'listra'],
  ['branco', 'bloco', 'topete', 'tapa', 'gancho', 'dentes', 'nada'],
  ['vermelho', 'oval', 'coque', 'redondo', 'tri', 'reta', 'lagrima'],
];

export const faceCount = FACES.length;

export function Face({ id, size, className = '' }: { id: number; size?: number | string; className?: string }) {
  const [paper, head, top, eyes, nose, mouth, mark] = FACES[id % FACES.length]!;
  return (
    <svg className={`face p-${paper} ${className}`} viewBox="-2 -8 104 108" aria-hidden="true" style={size ? { width: size, height: size } : undefined}>
      <g className="top">{TOPS[top]}</g>
      <path className="wood" d={HEADS[head]} />
      {MARKS[mark]}
      {EYES[eyes]}
      {MOUTHS[mouth]}
      {NOSES[nose]}
    </svg>
  );
}
