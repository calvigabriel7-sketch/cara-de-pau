import type { ReactNode } from 'react';
import { isGame } from '../../games/families';
import type { FamilyId, GameId, PlayId } from '../../games/types';
import { ModeArt } from './ModeArt';

/** Xilogravuras dos outros jogos, no mesmo talho das dos modos de impostor. */
const ART: Record<GameId, ReactNode> = {
  // Telhados, uma janela acesa e a lua olhando.
  cidade: (
    <>
      <path className="ink" d="M78 4 C100 4 114 20 112 40 C110 58 94 68 78 64 C92 58 98 46 95 32 C92 18 84 9 78 4Z" />
      <path className="cut" d="M101 26 C105 32 106 40 103 47 L100 46 C102 40 101 33 98 28Z" />
      <path className="ink" d="M4 120 L4 74 L20 56 L36 74 L36 60 L52 44 L68 60 L68 84 L84 68 L100 82 L116 82 L116 120Z" />
      <path className="cut" d="M46 64 h12 v16 h-12Z M12 82 h7 v9 h-7Z M23 82 h7 v9 h-7Z M78 90 h8 v10 h-8Z M92 90 h8 v10 h-8Z M12 100 h7 v9 h-7Z M46 94 h12 v26 h-12Z" />
      <path className="ink" d="M51 64 h2 v16 h-2Z M46 71 h12 v2 h-12Z M50 104 a2 2 0 1 0 .01 0Z" />
      <path className="ink" d="M14 14 l3 7 7 2 -7 3 -3 7 -3 -7 -7 -3 7 -2Z M46 10 l2 5 5 1.500 -5 2 -2 5 -2 -5 -5 -2 5 -1.500Z M34 34 l1.500 3.500 3.500 1 -3.500 1.500 -1.500 3.500 -1.500 -3.500 -3.500 -1.500 3.500 -1Z" />
    </>
  ),
  // Dedo na cara e o raio.
  duvido: (
    <>
      <path className="ink" d="M4 62 L30 54 C40 42 52 40 62 42 L108 34 C117 33 119 46 110 48 L78 55 C84 58 84 65 78 67 C83 71 81 78 75 79 C78 84 75 90 69 90 C60 98 42 98 32 90 L6 96Z" />
      <path className="cut" d="M64 49 L106 40 L107 43 L65 52Z M58 60 C64 58 72 60 77 61 L76 64 C70 62 64 62 58 63Z M56 71 C62 70 69 71 74 73 L73 76 C68 74 62 73 56 74Z M10 67 L25 62 L26 65 L11 70Z M10 76 L24 73 L25 76 L11 79Z M11 86 L24 83 L25 86 L12 89Z" />
      <path className="ink" d="M62 2 L44 24 L55 23 L48 36 L72 15 L60 16 L72 3Z M88 6 L82 24 L88 25 L98 9Z M106 14 L96 27 L101 30 L114 20Z" />
      <path className="ink" d="M84 98 h30 v6 h-30Z M90 108 h22 v6 h-22Z M4 108 h30 v6 h-30Z" />
    </>
  ),
  // Boca lacrada com fita em cruz.
  proibida: (
    <>
      <path className="ink" d="M4 60 C22 34 40 30 60 42 C80 30 98 34 116 60 C100 92 82 102 60 102 C38 102 20 92 4 60Z" />
      <path className="cut" d="M16 60 C34 54 48 54 60 60 C72 54 86 54 104 60 C86 66 74 68 60 66 C46 68 34 66 16 60Z M34 82 C50 92 70 92 86 82 L87 85 C70 96 50 96 33 85Z" />
      <path className="wood" d="M22 20 L36 12 L98 104 L84 112Z" />
      <path className="wood" d="M98 18 L84 11 L22 105 L36 113Z" />
      <path className="ink" d="M30 24 l5 -3 2 3 -5 3Z M42 42 l5 -3 2 3 -5 3Z M78 94 l5 -3 2 3 -5 3Z M88 26 l5 3 -2 3 -5 -3Z M42 92 l5 3 -2 3 -5 -3Z M56 58 l8 0 0 8 -8 0Z" />
    </>
  ),
  // Papel colado na testa.
  quemsou: (
    <>
      <path className="ink" d="M22 58 C22 36 38 26 60 26 C82 26 98 36 98 58 C98 86 84 106 60 106 C36 106 22 86 22 58Z" />
      <path className="ink" d="M36 104 L30 120 L90 120 L84 104Z M14 60 C8 60 8 78 18 80 L24 78 L22 60Z M106 60 C112 60 112 78 102 80 L96 78 L98 60Z" />
      <path className="wood" d="M34 6 L88 2 L90 50 L36 54Z" />
      <path className="ink" d="M50 22 C50 8 76 8 75 22 C74 31 65 30 65 38 L58 38 C57 28 67 28 67 22 C67 16 58 16 58 23Z M58 41 h8 v7 h-8Z" />
      <path className="cut" d="M34 64 C39 58 48 58 53 65 C47 71 39 71 34 64Z M67 65 C72 58 81 58 86 64 C81 71 73 71 67 65Z M57 74 h6 v8 h-6Z M44 90 C54 86 66 86 76 90 C66 97 54 97 44 90Z" />
      <circle className="ink" cx="45" cy="63" r="3.400" /><circle className="ink" cx="77" cy="63" r="3.400" />
    </>
  ),
  // Duas latas e um barbante que se enrola.
  telefone: (
    <>
      <path className="ink" d="M4 14 L40 6 L48 46 L12 54Z" />
      <path className="ink" d="M72 74 L108 68 L116 108 L80 116Z" />
      <path className="cut" d="M10 20 L37 14 L38 18 L11 24Z M13 34 L40 28 L41 31 L14 37Z M15 44 L42 38 L43 41 L16 47Z M78 80 L105 75 L106 79 L79 84Z M81 93 L108 88 L109 91 L82 96Z M83 104 L110 98 L111 101 L84 107Z" />
      <path d="M44 28 C70 18 92 26 80 40 C68 54 40 40 34 58 C28 76 66 58 62 78 C60 90 40 82 36 94 C34 104 58 104 78 96" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
      <path className="ink" d="M94 12 l14 -8 3 4 -14 8Z M98 24 l16 -2 1 5 -16 2Z M6 72 l12 -6 3 4 -12 7Z M4 86 l15 -2 1 5 -15 2Z M10 100 l13 2 -1 5 -13 -2Z" />
    </>
  ),
  // Auréola em cima, chifre embaixo.
  eununca: (
    <>
      <path className="ink" d="M60 4 C82 4 98 9 98 16 C98 23 82 28 60 28 C38 28 22 23 22 16 C22 9 38 4 60 4Z" />
      <path className="cut" d="M60 10 C74 10 86 12 86 16 C86 20 74 22 60 22 C46 22 34 20 34 16 C34 12 46 10 60 10Z" />
      <path className="ink" d="M24 48 C14 46 10 38 12 28 C18 36 26 38 34 40Z M96 48 C106 46 110 38 108 28 C102 36 94 38 86 40Z" />
      <path className="ink" d="M18 74 C18 50 36 38 60 38 C84 38 102 50 102 74 C102 100 84 118 60 118 C36 118 18 100 18 74Z" />
      <path className="cut" d="M30 66 C36 58 46 58 52 66 C50 68 48 68 46 66 C42 62 39 63 35 67Z M68 66 C74 58 84 58 90 66 L85 67 C81 63 78 62 74 66 C72 68 70 68 68 66Z M34 84 C50 92 70 92 86 84 C84 102 70 108 60 108 C50 108 36 102 34 84Z M24 78 h9 v3 h-9Z M87 78 h9 v3 h-9Z" />
      <path className="ink" d="M42 92 h36 v4 h-36Z M50 90 v8 h2 v-8Z M59 91 v9 h2 v-9Z M68 90 v8 h2 v-8Z" />
    </>
  ),
  // Garrafa girando na mesa.
  verdade: (
    <>
      <path className="ink" d="M94 8 L112 26 L104 34 L100 33 L88 46 C94 62 82 72 72 82 L46 108 C38 116 24 110 16 104 C10 96 4 82 12 74 L38 48 C48 38 58 26 74 32 L87 20 L86 16Z" />
      <path className="cut" d="M95 15 L105 25 L102 28 L92 18Z M30 62 L58 90 L48 100 L20 72Z M72 40 C76 41 79 44 80 48 L77 50 C76 46 74 44 71 43Z" />
      <path className="ink" d="M33 74 L46 87 L42 91 L29 78Z" />
      <path className="ink" d="M8 46 C10 26 26 10 48 8 L48 14 C30 16 17 28 14 46 L20 46 L10 58 L2 46Z M112 72 C112 94 96 110 74 114 L73 108 C92 104 104 92 106 73 L100 74 L108 61 L118 72Z" />
    </>
  ),
  // Todo mundo aponta para o mesmo.
  provavel: (
    <>
      <path className="ink" d="M60 38 C74 38 82 48 82 62 C82 76 74 86 60 86 C46 86 38 76 38 62 C38 48 46 38 60 38Z" />
      <path className="cut" d="M46 58 C50 53 55 53 58 58 C55 62 49 62 46 58Z M62 58 C65 53 70 53 74 58 C71 62 65 62 62 58Z M52 72 C57 69 63 69 68 72 C64 78 56 78 52 72Z" />
      <path className="ink" d="M52 2 L68 2 L68 16 L64 18 L62 32 C61 36 58 36 57 32 L56 18 L52 16Z M52 120 L68 120 L68 108 L64 106 L62 94 C61 90 58 90 57 94 L56 106 L52 108Z M2 54 L2 70 L14 70 L16 66 L28 64 C33 63 33 60 28 59 L16 58 L14 54Z M118 54 L118 70 L106 70 L104 66 L92 64 C87 63 87 60 92 59 L104 58 L106 54Z" />
      <path className="ink" d="M10 16 L20 6 L29 16 L27 20 L36 30 C39 34 37 36 33 33 L23 24 L19 26Z M110 16 L100 6 L91 16 L93 20 L84 30 C81 34 83 36 87 33 L97 24 L101 26Z M10 106 L20 116 L29 106 L27 102 L36 92 C39 88 37 86 33 89 L23 98 L19 96Z M110 106 L100 116 L91 106 L93 102 L84 92 C81 88 83 86 87 89 L97 98 L101 96Z" />
    </>
  ),
  // Placa de encruzilhada.
  escolha: (
    <>
      <path className="ink" d="M54 4 L66 4 L67 108 L53 108Z" />
      <path className="ink" d="M24 108 C34 100 44 104 60 102 C78 104 88 100 98 108 L104 120 L16 120Z" />
      <path className="wood" d="M46 14 L100 10 L116 26 L101 42 L46 40Z" />
      <path className="wood" d="M74 52 L20 48 L4 64 L19 80 L74 78Z" />
      <path className="ink" d="M58 22 h30 v3.500 h-30Z M58 29 h22 v3.500 h-22Z M32 60 h30 v3.500 h-30Z M40 67 h22 v3.500 h-22Z" />
      <path className="cut" d="M58 86 h3 v14 h-3Z M30 112 h12 v2.500 h-12Z M74 112 h14 v2.500 h-14Z" />
      <path className="ink" d="M92 62 C92 50 110 50 110 62 C110 70 103 70 103 77 L98 77 C98 68 105 68 105 62 C105 57 97 57 97 63Z M98 80 h6 v6 h-6Z" />
    </>
  ),
  // Botão de auditório disparando, com a dúvida estampada.
  sabendo: (
    <>
      <path className="ink" d="M57 2 L64 2 L62 26 L59 26Z M30 8 L37 5 L46 27 L43 29Z M84 5 L91 8 L78 29 L75 27Z M8 26 L13 20 L32 36 L30 39Z M108 20 L113 26 L91 39 L89 36Z M2 52 L4 45 L24 52 L23 55Z M117 45 L119 52 L98 55 L97 52Z" />
      <path className="ink" d="M8 100 L16 90 L104 90 L112 100 L116 120 L4 120Z" />
      <path className="cut" d="M14 104 h92 v3.500 h-92Z M12 112 h12 v3 h-12Z M30 112 h12 v3 h-12Z M48 112 h12 v3 h-12Z M66 112 h12 v3 h-12Z M84 112 h12 v3 h-12Z" />
      <path className="wood" d="M22 90 C20 58 36 38 60 38 C84 38 100 58 98 90Z" />
      <path className="ink" d="M46 60 C46 44 75 44 74 60 C73 70 64 69 64 77 L56 77 C55 65 65 66 65 60 C65 54 55 54 55 61Z M56 80 h8.500 v7 h-8.500Z" />
      <path className="ink" d="M31 78 C31 65 36 56 43 51 L45 54 C39 59 36 67 36 78Z M89 78 C89 70 87 64 84 59 L81 61 C83 66 84 71 84 78Z" />
    </>
  ),
  // Duas cabeças, um balão com coração no meio.
  amigos: (
    <>
      <path className="ink" d="M2 120 C2 104 10 96 22 94 L22 88 C8 82 6 52 28 50 C46 50 50 62 48 70 L54 78 L48 81 C48 90 44 94 37 93 L37 96 C46 100 50 108 50 120Z" />
      <path className="ink" d="M118 120 C118 104 110 96 98 94 L98 88 C112 82 114 52 92 50 C74 50 70 62 72 70 L66 78 L72 81 C72 90 76 94 83 93 L83 96 C74 100 70 108 70 120Z" />
      <path className="cut" d="M34 68 C37 65 41 65 44 68 L42 71 C40 69 37 69 35 71Z M86 68 C83 65 79 65 76 68 L78 71 C80 69 83 69 85 71Z M36 84 C40 86 43 86 46 84 L46 87 C43 89 39 89 35 87Z M84 84 C80 86 77 86 74 84 L74 87 C77 89 81 89 85 87Z M10 112 C12 106 16 102 22 100 L23 103 C18 105 15 108 13 113Z M110 112 C108 106 104 102 98 100 L97 103 C102 105 105 108 107 113Z" />
      <path className="ink" d="M26 4 L94 4 L96 40 L68 41 L60 52 L52 41 L24 40Z" />
      <path className="cut" d="M60 36 C46 28 44 22 45 17 C47 10 56 10 60 17 C64 10 73 10 75 17 C76 22 74 28 60 36Z" />
    </>
  ),
};

export const PlayArt = ({ id, className = '' }: { id: PlayId; className?: string }) =>
  isGame(id) ? <svg className={`mode-art ${className}`} viewBox="0 0 120 122" aria-hidden="true">{ART[id]}</svg> : <ModeArt mode={id} className={className} />;

/** Marca de cada modalidade do Tá Sabendo?. */
const WAYS: Record<string, string> = {
  // Estrela no palco.
  classico: 'M24 1 L28 12 L40 12 L31 19 L34 31 L24 24 L14 31 L17 19 L8 12 L20 12Z M3 35 L45 34 L47 46 L1 46Z M8 39 V42 H40 V39Z',
  // A pergunta sai de um e vai para outro.
  passa: 'M2 31 C5 12 21 5 32 12 L35 3 L47 19 L27 26 L30 18 C20 14 12 20 11 32Z M3 37 L45 36 L44 43 L4 44Z',
  // Espadas cruzadas.
  duelo: 'M4 2 L12 5 L24 19 L36 5 L44 2 L42 10 L29 25 L34 31 L38 27 L41 31 L36 35 L45 43 L42 46 L33 38 L29 43 L25 40 L29 36 L24 30 L19 36 L23 40 L19 43 L15 38 L6 46 L3 43 L12 35 L7 31 L10 27 L14 31 L19 25 L6 10Z',
  // Pilha de fichas.
  tudo: 'M24 2 C36 2 45 6 45 11 C45 16 36 20 24 20 C12 20 3 16 3 11 C3 6 12 2 24 2Z M24 7 C18 7 13 9 13 11 C13 13 18 15 24 15 C30 15 35 13 35 11 C35 9 30 7 24 7Z M3 17 C8 25 40 25 45 17 V23 C45 28 36 32 24 32 C12 32 3 28 3 23Z M3 29 C8 37 40 37 45 29 V36 C45 41 36 45 24 45 C12 45 3 41 3 36Z',
  // Raio.
  relampago: 'M31 0 L7 27 L21 27 L14 48 L42 18 L28 18 L37 1Z',
  // Coração rachado.
  sobrevivencia: 'M24 46 C4 32 0 19 5 11 C10 3 20 4 24 13 C28 4 38 3 43 11 C48 19 44 32 24 46Z M25 13 L18 24 L25 28 L19 39 L33 26 L25 22 L30 12Z',
  // Bandeiras de dois times.
  equipes: 'M4 2 L9 2 L9 5 L25 8 L20 14 L25 21 L9 23 L9 46 L4 46Z M39 18 L44 18 L44 46 L39 46 L39 40 L23 37 L28 31 L23 25 L39 22Z',
};
export const WayArt = ({ id }: { id: string }) => <svg className="way-art" viewBox="0 0 48 48" aria-hidden="true"><path fillRule="evenodd" d={WAYS[id]} /></svg>;

/** Selo de cada família, no cabeçalho da fileira. */
const SEALS: Record<FamilyId, string> = {
  // Máscara de meio rosto.
  impostor: 'M2 12 C10 4 18 8 24 11 C30 8 38 4 46 12 C48 26 42 38 32 38 C27 38 25 32 24 29 C23 32 21 38 16 38 C6 38 0 26 2 12Z M9 18 C13 14 19 16 20 22 C16 25 10 24 9 18Z M39 18 C35 14 29 16 28 22 C32 25 38 24 39 18Z',
  // Olho.
  deducao: 'M1 24 C10 8 38 8 47 24 C38 40 10 40 1 24Z M24 13 a11 11 0 1 0 .01 0Z M24 19 a5 5 0 1 1 -.01 0Z',
  // Punho e raio.
  desafios: 'M30 1 L8 27 L21 27 L15 47 L41 18 L28 18 L36 2Z',
  // Balão de São João.
  festa: 'M24 2 L42 18 L34 34 L14 34 L6 18Z M24 9 L14 18 L24 28 L34 18Z M19 37 h10 l-2 9 h-6Z',
  // Lâmpada acesa.
  saber: 'M24 9 C33 9 39 15 39 23 C39 29 34 32 32 37 L16 37 C14 32 9 29 9 23 C9 15 15 9 24 9Z M17 39 H31 V43 L28 47 H20 L17 43Z M22 0 H26 V6 H22Z M3 6 L6 3 L11 8 L8 11Z M45 6 L42 3 L37 8 L40 11Z M0 22 H6 V26 H0Z M42 22 H48 V26 H42Z M19 17 C15 19 14 22 14 25 L18 25 C18 22 19 21 21 20Z',
  // Mãos dadas em coração.
  amigos: 'M24 44 C4 30 0 18 5 10 C11 2 21 5 24 14 C27 5 37 2 43 10 C48 18 44 30 24 44Z M12 13 C9 17 10 22 13 26 L16 24 C13 21 13 17 15 14Z',
};
export const Seal = ({ family }: { family: FamilyId }) => <svg className="seal" viewBox="0 0 48 48" aria-hidden="true"><path fillRule="evenodd" d={SEALS[family]} /></svg>;
