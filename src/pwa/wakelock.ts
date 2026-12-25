/** Mantém a tela acesa durante a partida, onde o navegador permitir. */
export function keepAwake(): () => void {
  let lock: WakeLockSentinel | null = null;
  let active = true;
  const ask = async () => {
    if (!active || document.visibilityState !== 'visible') return;
    try {
      lock = await navigator.wakeLock?.request('screen');
      if (!active) void lock?.release();
    } catch {
      /* sem suporte ou bateria baixa */
    }
  };
  void ask();
  document.addEventListener('visibilitychange', ask);
  return () => {
    active = false;
    document.removeEventListener('visibilitychange', ask);
    void lock?.release().catch(() => {});
  };
}
