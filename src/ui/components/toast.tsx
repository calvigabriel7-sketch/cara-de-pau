import { AnimatePresence, motion } from 'motion/react';
import { create } from 'zustand';

const useToast = create<{ text: string | null; key: number }>()(() => ({ text: null, key: 0 }));
let timer = 0;

export function toast(text: string) {
  clearTimeout(timer);
  useToast.setState((s) => ({ text, key: s.key + 1 }));
  timer = window.setTimeout(() => useToast.setState({ text: null }), 2600);
}

export function Toaster() {
  const { text, key } = useToast();
  return (
    <div role="status" aria-live="polite">
      <AnimatePresence>
        {text && (
          <motion.div key={key} className="toast" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
            {text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
