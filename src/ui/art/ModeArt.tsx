import type { ReactNode } from 'react';
import type { ModeId } from '../../engine/types';

/** Xilogravuras dos 14 modos. `ink` é a tinta, `cut` é o papel que aparece no entalhe. */
const ART: Record<ModeId, ReactNode> = {
  // A roda inteira olha para um; um olha para você.
  classico: (
    <>
      <path className="ink" d="M4 120 C4 92 14 82 24 80 A14 15 0 1 1 38 80 C46 82 52 90 53 104 L52 120Z M68 120 L67 104 C68 90 74 82 82 80 A14 15 0 1 1 96 80 C106 82 116 92 116 120Z" />
      <path className="cut" d="M22 64 h8 v3 h-8Z M33 64 h6 v3 h-6Z M81 64 h6 v3 h-6Z M90 64 h8 v3 h-8Z M14 104 C16 96 20 92 26 90 L27 93 C22 95 19 99 17 105Z M106 104 C104 96 100 92 94 90 L93 93 C98 95 101 99 103 105Z" />
      <path className="ink" d="M30 120 C31 84 42 72 52 69 L52 62 C38 52 38 20 60 18 C82 20 82 52 68 62 L68 69 C78 72 89 84 90 120Z" stroke="var(--paper)" strokeWidth="3" />
      <path className="cut" d="M46 35 L58 40 L56 45 L48 42Z M74 35 L62 40 L64 45 L72 42Z M50 53 C57 56 66 55 71 49 L73 52 C68 60 56 61 49 56Z M40 104 C43 92 48 86 55 82 L56 85 C50 89 46 95 43 105Z M80 104 C77 92 72 86 65 82 L64 85 C70 89 74 95 77 105Z" />
    </>
  ),
  // Lupa que encontra um olho.
  pista: (
    <>
      <path className="ink" d="M74 74 L84 65 L116 98 C120 104 110 116 103 112Z" />
      <circle className="ink" cx="50" cy="48" r="41" />
      <circle className="cut" cx="50" cy="48" r="32" />
      <path className="ink" d="M23 50 C34 32 66 32 77 50 C66 67 34 67 23 50Z" />
      <circle className="cut" cx="50" cy="49" r="10.500" />
      <circle className="ink" cx="50" cy="49" r="5.500" />
      <path className="ink" d="M31 33 l-5 -7 3 -2 6 7Z M44 27 l-2 -8 4 -1 2 8Z M58 26 l3 -8 4 1.500 -3 8Z M70 32 l6 -6 3 3 -6 6Z" />
      <path className="cut" d="M90 78 l17 18 -3 3 -17 -18Z M12 38 C15 26 23 17 34 13 L35 16 C26 20 19 28 16 39Z" />
    </>
  ),
  // Chapéu, óculos e gola, sem ninguém dentro.
  invisivel: (
    <>
      <path className="ink" d="M6 38 C22 30 32 34 36 14 C40 4 52 9 60 8 C70 8 80 4 84 14 C88 34 98 30 114 38 C96 48 24 48 6 38Z" />
      <path className="cut" d="M35 27 C50 33 70 33 85 27 L86 32 C70 38 50 38 34 32Z" />
      <path className="ink" d="M22 56 L56 57 L53 73 L40 79 L27 73Z M98 56 L64 57 L67 73 L80 79 L93 73Z M52 58 C57 55 63 55 68 58 L68 62 C63 59 57 59 52 62Z" />
      <path className="cut" d="M29 60 h11 l-8 11Z M69 61 h11 l-8 11Z" />
      <path className="ink" d="M18 120 C20 102 30 94 44 90 L60 104 L76 90 C90 94 100 102 102 120Z" />
      <path className="cut" d="M46 95 L58 108 L48 114Z M74 95 L62 108 L72 114Z" />
    </>
  ),
  // Três rostos em um: cada parte conta uma história.
  misturadas: (
    <>
      <path className="ink" d="M16 14 C32 8 48 8 58 12 L56 104 C32 100 14 72 16 14Z" />
      <path className="cut" d="M26 42 C32 34 44 34 50 42 C44 48 32 48 26 42Z M28 68 C36 80 46 84 56 84 L56 90 C42 90 32 82 25 71Z" />
      <path className="wood" d="M62 12 C76 8 92 9 104 15 C108 72 88 102 62 105Z" />
      <path className="ink" d="M70 46 C76 36 88 36 94 46 L90 49 C84 42 79 42 73 49Z M64 88 C74 78 84 76 92 80 L94 76 C82 70 72 72 64 80Z M84 54 C89 62 88 68 84 68 C80 68 79 62 84 54Z" />
      <path className="ink" d="M52 116 l8 -10 8 10 -8 4Z M4 96 l10 4 -4 8Z M116 96 l-10 4 4 8Z" />
      <path className="cut" d="M22 24 h14 v3 h-14Z M23 31 h9 v3 h-9Z" />
    </>
  ),
  // Duas interrogações: uma está ao contrário.
  pergunta: (
    <>
      <path className="ink" d="M8 36 C6 12 54 6 56 34 C57 50 40 52 40 66 L40 74 L24 74 L24 62 C24 48 40 46 40 36 C40 24 24 26 24 38Z M23 82 h18 v17 h-18Z" />
      <path className="ink" d="M112 84 C114 108 66 114 64 86 C63 70 80 68 80 54 L80 46 L96 46 L96 58 C96 72 80 74 80 84 C80 96 96 94 96 82Z M79 21 h18 v17 h-18Z" />
      <path className="cut" d="M16 30 C20 20 32 17 42 21 L41 24 C32 21 22 23 19 31Z M28 86 h8 v3 h-8Z M104 90 C100 100 88 103 78 99 L79 96 C88 99 98 97 101 89Z M84 31 h8 v3 h-8Z" />
    </>
  ),
  // Alfinete com janela acesa, fincado num mapa dobrado.
  local: (
    <>
      <path className="ink" d="M4 82 L36 72 L36 112 L4 120Z M40 72 L80 82 L80 120 L40 112Z M84 82 L116 72 L116 112 L84 120Z" />
      <path className="cut" d="M10 100 C20 90 28 98 34 90 L34 94 C28 102 20 95 10 105Z M46 98 l8 3 M88 100 C96 92 104 102 112 92 L112 96 C104 107 96 97 88 105Z M46 88 l12 3 v3 l-12 -3Z M46 97 l9 2 v3 l-9 -2Z" />
      <path className="ink" d="M60 104 C38 74 28 58 28 38 C28 18 42 4 60 4 C78 4 92 18 92 38 C92 58 82 74 60 104Z" stroke="var(--paper)" strokeWidth="3.500" />
      <path className="cut" d="M60 16 L80 34 L75 38 L75 56 L45 56 L45 38 L40 34Z" />
      <path className="ink" d="M55 42 h10 v14 h-10Z M57 28 h6 v7 h-6Z" />
    </>
  ),
  // A coruja sabe.
  sabedemais: (
    <>
      <path className="ink" d="M20 8 C32 18 44 20 60 20 C76 20 88 18 100 8 C100 28 104 40 102 62 C100 92 84 110 60 112 C36 110 20 92 18 62 C16 40 20 28 20 8Z" />
      <circle className="cut" cx="41" cy="45" r="17" /><circle className="cut" cx="79" cy="45" r="17" />
      <circle className="ink" cx="41" cy="45" r="9.500" /><circle className="ink" cx="79" cy="45" r="9.500" />
      <circle className="cut" cx="44" cy="42" r="3.200" /><circle className="cut" cx="82" cy="42" r="3.200" />
      <path className="cut" d="M60 50 L68 60 L60 73 L52 60Z" />
      <path className="cut" d="M40 78 l6 5 6 -5 v4 l-6 5 -6 -5Z M54 82 l6 5 6 -5 v4 l-6 5 -6 -5Z M68 78 l6 5 6 -5 v4 l-6 5 -6 -5Z M46 92 l6 5 6 -5 v4 l-6 5 -6 -5Z M62 92 l6 5 6 -5 v4 l-6 5 -6 -5Z M24 66 C25 80 30 90 38 97 L36 99 C27 92 22 80 21 66Z M96 66 C95 80 90 90 82 97 L84 99 C93 92 98 80 99 66Z" />
      <path className="ink" d="M4 112 h112 v6 h-112Z" />
    </>
  ),
  // Mão que fala.
  mimica: (
    <>
      <path className="ink" d="M36 118 L34 92 C20 78 10 66 8 58 C12 50 22 54 32 66 L28 24 C30 14 41 14 43 24 L47 52 L48 14 C50 4 62 4 63 14 L63 52 L70 18 C73 9 84 11 83 21 L78 56 L88 34 C92 26 102 30 100 39 L90 76 C88 88 84 92 82 98 L82 118Z" />
      <path className="cut" d="M34 26 L38 54 L35 55 L31 27Z M54 16 h3 v36 h-3Z M76 22 L70 54 L67 53 L73 21Z M92 40 L84 62 L81 60 L89 38Z M40 78 C50 70 66 70 76 76 L75 79 C66 74 51 74 42 81Z M46 88 C54 84 64 84 72 87 L71 90 C64 87 54 87 47 91Z M38 106 h42 v3 h-42Z" />
      <path className="ink" d="M4 34 C2 26 4 18 9 12 L12 15 C8 20 7 26 8 33Z M14 38 C12 31 13 25 17 20 L20 22 C17 26 16 31 17 37Z M112 70 C118 64 119 56 117 48 L113 49 C115 56 114 62 109 67Z M103 62 C107 58 108 53 107 49 L103 50 C104 53 103 56 100 59Z" />
    </>
  ),
  // Lápis e um risco que cada um continua.
  desenho: (
    <>
      <path className="ink" d="M112 8 C116 12 116 18 112 22 L60 76 L40 84 L46 63 L98 8 C102 4 108 4 112 8Z" />
      <path className="cut" d="M94 18 L104 28 L101 31 L91 21Z M86 26 L53 61 L51 59 L84 24Z M95 34 L62 69 L60 67 L93 32Z M44 80 L48 68 L55 76Z" />
      <path className="ink" d="M40 82 C30 88 14 78 10 90 C6 104 34 92 40 102 C46 114 62 94 72 102 C80 110 96 104 112 108 L112 114 C94 112 78 118 68 109 C58 102 44 122 35 107 C30 98 2 112 4 90 C8 68 30 82 38 76Z" />
      <circle className="ink" cx="14" cy="60" r="5" /><circle className="ink" cx="26" cy="46" r="3.500" /><circle className="ink" cx="30" cy="62" r="2.600" />
    </>
  ),
  // Livro aberto com o enredo cortado ao meio.
  historia: (
    <>
      <path className="ink" d="M4 34 C22 24 42 26 58 38 L54 56 L60 66 L54 80 L59 106 C42 94 22 94 4 102Z M116 34 C98 24 80 26 65 36 L61 54 L67 66 L61 80 L65 106 C80 94 98 94 116 102Z" />
      <path className="cut" d="M12 44 C24 38 36 39 47 45 L46 48 C36 43 24 42 12 48Z M12 56 C24 50 34 51 44 56 L43 59 C34 55 24 54 12 60Z M12 68 C24 62 34 63 45 68 L44 71 C34 67 24 66 12 72Z M12 80 C22 75 32 75 42 80 L41 83 C32 79 22 79 12 84Z M108 44 C96 38 86 39 75 45 L76 48 C86 43 96 42 108 48Z M108 56 C98 51 88 51 79 56 L80 59 C88 55 98 54 108 60Z M108 80 C98 75 88 75 78 80 L79 83 C88 79 98 79 108 84Z" />
      <path className="cut" d="M84 66 l6 -5 5 5 6 -5 5 5 -2 3 -4 -3 -5 5 -5 -5 -5 4Z" />
      <path className="ink" d="M60 2 L66 14 L58 18 L64 30 L54 20 L60 15 L52 8Z" />
    </>
  ),
  // Olhos no escuro. Quantos?
  misterioso: (
    <>
      <path className="ink" d="M10 20 C28 2 62 8 78 6 C102 4 118 24 114 48 C122 74 108 104 84 110 C58 120 26 118 14 96 C-2 74 0 38 10 20Z" />
      <path className="cut" d="M22 34 C28 26 38 26 43 34 C37 41 28 41 22 34Z M50 32 C55 25 65 25 70 32 C64 39 55 39 50 32Z M78 48 C82 40 90 40 95 47 L88 54 C84 54 80 52 78 48Z M100 50 C103 44 108 44 111 49 C108 54 103 54 100 50Z M30 62 h16 l-2 6 h-12Z M52 62 h16 l-2 6 h-12Z M20 86 C24 80 31 80 35 86 C31 91 24 91 20 86Z M40 88 C44 82 51 82 55 88 C51 93 44 93 40 88Z M72 80 l14 -4 0 6 -12 4Z M92 76 l12 4 -2 5 -11 -4Z" />
      <circle className="ink" cx="33" cy="34" r="3.600" /><circle className="ink" cx="60" cy="32" r="3.600" /><circle className="ink" cx="87" cy="48" r="3" /><circle className="ink" cx="106" cy="49" r="2.200" /><circle className="ink" cx="28" cy="86" r="2.600" /><circle className="ink" cx="48" cy="88" r="2.600" /><path className="ink" d="M37 62 h4 v5 h-4Z M58 62 h4 v5 h-4Z" />
    </>
  ),
  // Dois perfis: ou uma taça entre eles.
  faccoes: (
    <>
      <path className="ink" d="M0 4 L40 4 C48 16 44 26 46 34 C50 44 56 50 55 54 L47 58 L52 66 L46 70 L50 77 C50 86 38 88 36 94 C36 104 44 110 46 118 L0 118Z" />
      <path className="wood" d="M118 4 L80 4 C72 16 76 26 74 34 C70 44 64 50 65 54 L73 58 L68 66 L74 70 L70 77 C70 86 82 88 84 94 C84 104 76 110 74 118 L118 118Z" />
      <path className="cut" d="M26 38 L42 36 C40 46 30 48 26 38Z M10 14 C18 18 24 26 26 34 L23 35 C20 27 15 20 8 17Z M6 34 C12 38 15 44 16 52 L13 52 C11 46 9 41 4 37Z M10 88 C18 90 24 98 26 108 L23 109 C21 101 16 94 9 91Z" />
      <path className="ink" d="M94 38 L78 36 C80 46 90 48 94 38Z M110 14 C102 18 96 26 94 34 L97 35 C100 27 105 20 112 17Z M114 34 C108 38 105 44 104 52 L107 52 C109 46 111 41 116 37Z M110 88 C102 90 96 98 94 108 L97 109 C99 101 104 94 111 91Z" />
    </>
  ),
  // Redemoinho levando tudo.
  caos: (
    <>
      <path className="ink" d="M4 18 C30 2 92 2 114 16 C118 30 92 36 60 36 C36 36 10 32 4 18Z" />
      <path className="cut" d="M20 18 C40 9 80 9 100 18 C82 26 40 27 20 18Z" />
      <path className="ink" d="M34 16 C50 11 72 12 86 18 C74 23 48 23 34 16Z M12 36 C40 46 84 45 108 32 C104 48 86 54 62 55 C40 55 20 50 12 36Z M28 56 C48 63 78 62 96 52 C92 66 78 71 62 72 C48 72 34 68 28 56Z M44 74 C56 78 74 77 84 69 C82 80 72 86 64 87 C54 87 46 83 44 74Z M56 90 C62 92 70 91 76 86 C74 96 66 102 58 118 C58 108 60 102 56 90Z" />
      <path className="ink" d="M6 62 l12 -4 2 11 -11 3Z M100 72 l10 6 -7 9 -9 -6Z M14 88 l9 2 -4 9 -8 -4Z M92 98 l8 -4 4 9 -9 3Z M30 104 l7 -5 4 8 -7 4Z M110 50 l7 1 -2 8 -7 -2Z" />
    </>
  ),
  // Roda de feira com o ponteiro.
  roleta: (
    <>
      <circle className="ink" cx="60" cy="66" r="52" />
      <circle className="cut" cx="60" cy="66" r="45" />
      <path className="ink" d="M60 66 L60 21 A45 45 0 0 1 91.800 34.200Z M60 66 L105 66 A45 45 0 0 1 91.800 97.800Z M60 66 L60 111 A45 45 0 0 1 28.200 97.800Z M60 66 L15 66 A45 45 0 0 1 28.200 34.200Z" />
      <circle className="cut" cx="60" cy="66" r="13" /><circle className="ink" cx="60" cy="66" r="7" />
      <path className="ink" d="M47 0 L73 0 L68 14 L60 30 L52 14Z" stroke="var(--paper)" strokeWidth="3" />
      <path className="cut" d="M75 40 l5 5 -3 3 -4 -6Z M90 72 l-1 7 -4 -1 1 -6Z M45 92 l-5 -5 3 -3 4 6Z M30 60 l1 -7 4 1 -1 6Z" />
    </>
  ),
};

export const ModeArt = ({ mode, className = '' }: { mode: ModeId; className?: string }) => (
  <svg className={`mode-art ${className}`} viewBox="0 0 120 122" aria-hidden="true">
    {ART[mode]}
  </svg>
);
