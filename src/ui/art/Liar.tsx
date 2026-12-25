import { motion } from 'motion/react';

/**
 * O mascote: um boneco de madeira de perfil. `nose` é o tamanho do nariz (0 a 1);
 * `broken` mostra o nariz partido, para quando a farsa cai.
 */
export function Liar({ nose, broken = false, className = '' }: { nose: number; broken?: boolean; className?: string }) {
  const len = 34 + nose * 168;
  const tip = 160 + len;
  return (
    <svg className={`liar p-amarelo ${className}`} viewBox="0 0 380 236" aria-hidden="true">
      {/* cabelo entalhado */}
      <path className="top ink" d="M150 30 L142 6 L126 22 L112 0 L98 18 L78 2 L70 24 L46 16 L46 40 L20 42 L32 62 L8 76 L26 90 L6 110 L26 118 L14 140 L36 142 L34 164 L56 158 L70 60Z" />
      <path className="wood" d="M154 30 C164 46 166 62 163 78 L160 122 L166 132 L160 139 L168 147 L159 155 C164 172 158 190 138 198 L112 202 L116 234 L46 234 L52 188 C34 168 30 138 34 108 C38 62 70 26 112 20 C130 18 146 20 154 30Z" />
      {/* veios da madeira */}
      <path className="ink" d="M58 96 C62 70 82 48 108 42 L109 45 C86 52 68 72 62 97Z M50 122 C50 132 52 142 57 152 L60 150 C56 142 54 132 54 122Z M70 176 C80 186 94 190 108 188 L108 191 C92 194 78 190 67 179Z M62 210 h42 v3 h-42Z M60 220 h46 v3 h-46Z M118 30 C126 28 136 30 142 36 L140 39 C134 34 126 32 118 34Z" />
      {/* orelha */}
      <path className="ink" d="M74 98 C86 88 98 98 94 112 C92 122 82 128 76 120 C82 118 86 112 84 106 C82 102 78 100 74 104Z" />
      {/* olho de quem está tramando */}
      <path className="ink" d="M112 74 C126 64 144 66 156 78 L154 82 C142 74 128 72 114 80Z M118 90 L154 88 C152 104 126 108 118 90Z" />
      <circle className="cut" cx="144" cy="93" r="3.600" />
      {/* sorriso */}
      <path className="ink" d="M164 141 C150 148 134 146 122 134 L118 138 C128 154 148 158 160 150Z M112 128 C106 134 106 142 112 148 L115 145 C111 141 111 135 115 131Z" />
      {broken ? (
        <>
          <path className="wood" d="M160 92 L188 95 L182 101 L190 106 L183 112 L158 122Z" />
          <motion.g initial={{ rotate: 0, x: 0, y: 0 }} animate={{ rotate: 74, x: 26, y: 92 }} transition={{ delay: 0.35, duration: 0.55, ease: [0.5, 0, 0.9, 0.6] }} style={{ transformOrigin: '240px 106px' }}>
            <path className="wood" d="M200 96 L300 102 L304 108 L300 114 L198 118 L204 111 L196 106 L204 101Z" />
            <path className="ink" d="M214 104 L276 107 L276 109 L214 107Z" />
          </motion.g>
        </>
      ) : (
        <>
          <motion.path className="wood" initial={false} animate={{ d: `M160 92 L${tip} 101 L${tip + 5} 108 L${tip} 115 L158 122Z` }} transition={{ type: 'spring', stiffness: 170, damping: 15 }} />
          <motion.path className="ink" initial={false} animate={{ d: `M170 102 L${tip - 12} 106 L${tip - 12} 108.500 L170 105Z M168 113 L${160 + len * 0.6} 112 L${160 + len * 0.6} 114.500 L168 116Z` }} transition={{ type: 'spring', stiffness: 170, damping: 15 }} />
          {/* o galho ainda está vivo */}
          <motion.g initial={false} animate={{ x: 160 + len * 0.72, opacity: nose > 0.25 ? 1 : 0 }} transition={{ type: 'spring', stiffness: 170, damping: 15 }}>
            <path className="top ink" d="M0 101 C1 92 4 86 9 82 L12 84 C8 88 5 94 4 101Z M10 84 C12 70 26 64 38 68 C36 80 22 88 10 84Z M4 92 C-6 92 -12 84 -12 76 C-2 76 4 82 4 92Z" />
          </motion.g>
        </>
      )}
    </svg>
  );
}
