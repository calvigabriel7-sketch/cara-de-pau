import { motion } from 'motion/react';

/** A cidade em xilogravura: de noite a lua sobe e as janelas acendem; de dia é o sol. */
export function Sky({ night = false }: { night?: boolean }) {
  const houses: [x: number, w: number, h: number, roof: number][] = [[6, 44, 46, 18], [52, 34, 70, 0], [90, 50, 40, 22], [144, 36, 62, 16], [184, 52, 48, 20], [240, 34, 78, 0], [278, 40, 44, 18]];
  return (
    <svg className={`sky ${night ? 'night' : 'p-amarelo'}`} viewBox="0 0 324 190" preserveAspectRatio="xMidYMax meet" role="img" aria-label={night ? 'A lua sobe sobre a cidade' : 'O sol nasce sobre a cidade'}>
      <motion.g initial={{ y: 110 }} animate={{ y: 0 }} transition={{ duration: 0.9, ease: 'easeOut' }}>
        {night ? (
          <path d="M232 28a30 30 0 1 0 22 50 36 36 0 0 1-22-50z" fill="var(--branco)" />
        ) : (
          <g fill="var(--ink)">
            <circle cx="236" cy="56" r="21" />
            {Array.from({ length: 12 }, (_, i) => <path key={i} d="M233 28l3-15 3 15z" transform={`rotate(${i * 30} 236 56)`} />)}
          </g>
        )}
      </motion.g>
      {night && [[40, 30], [84, 52], [128, 24], [170, 60], [292, 34], [62, 78]].map(([x, y], i) => <motion.path key={i} d={`M${x} ${y! - 6}l2 4 4 2-4 2-2 4-2-4-4-2 4-2z`} fill="var(--branco)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 + i * 0.1, duration: 0.2 }} />)}
      <g fill={night ? 'var(--azul)' : 'var(--ink)'}>
        <path d="M0 180l324-3v13H0z" />
        {houses.map(([x, w, h, roof], i) => <path key={i} d={roof ? `M${x} 182V${182 - h}l${w / 2}-${roof} ${w / 2} ${roof}V182z` : `M${x} 182V${182 - h}h${w}V182z`} />)}
      </g>
      <g fill="var(--amarelo)">
        {houses.map(([x, w, h], i) => <motion.path key={i} d={`M${x + w / 2 - 6} ${182 - h + 10}h12v13h-12z`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 + i * 0.08, duration: 0.15 }} />)}
      </g>
    </svg>
  );
}
