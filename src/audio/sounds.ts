import { useSettings } from '../store/settings';

/**
 * Efeitos sonoros gerados na hora com Web Audio, sem nenhum arquivo. O timbre imita
 * percussão de madeira e metal: bloco sonoro, agogô e tambor.
 */
let ctx: AudioContext | null = null;
let out: GainNode | null = null;

function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (!useSettings.getState().sound) return null;
  try {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' });
      out = ctx.createGain();
      out.gain.value = 0.5;
      const limiter = ctx.createDynamicsCompressor();
      out.connect(limiter).connect(ctx.destination);
    }
    // O iOS suspende o áudio ao trocar de app.
    if (ctx.state !== 'running') void ctx.resume();
    return { ctx, out: out! };
  } catch {
    return null;
  }
}

interface Note {
  /** Atraso em segundos. */
  at?: number;
  freq: number;
  to?: number;
  dur: number;
  gain?: number;
  type?: OscillatorType;
}

function tone({ at = 0, freq, to, dur, gain = 0.3, type = 'sine' }: Note) {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime + at;
  const osc = a.ctx.createOscillator();
  const env = a.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(gain, t + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(a.out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(at: number, dur: number, freq: number, gain: number, q = 1) {
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime + at;
  const buf = a.ctx.createBuffer(1, Math.ceil(a.ctx.sampleRate * dur), a.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = a.ctx.createBufferSource();
  src.buffer = buf;
  const filter = a.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const env = a.ctx.createGain();
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(env).connect(a.out);
  src.start(t);
}

const wood = (freq: number, at = 0, gain = 0.35) => {
  tone({ at, freq, to: freq * 0.8, dur: 0.07, gain, type: 'triangle' });
  noise(at, 0.025, freq * 2.4, gain * 0.5, 2);
};
const bell = (freq: number, at = 0, gain = 0.2) => {
  tone({ at, freq, dur: 0.28, gain, type: 'square' });
  tone({ at, freq: freq * 1.51, dur: 0.2, gain: gain * 0.5 });
};
const drum = (at = 0, gain = 0.6) => {
  tone({ at, freq: 130, to: 52, dur: 0.24, gain });
  noise(at, 0.05, 240, gain * 0.35);
};

export const sfx = {
  /** Escolhas e botões. */
  tap: () => wood(820),
  toggle: (on: boolean) => wood(on ? 980 : 620),
  /** Troca de tela. */
  page: () => noise(0, 0.12, 1500, 0.12, 0.7),
  /** Abrir e fechar o folheto. Igual para todos os papéis. */
  open: () => noise(0, 0.1, 900, 0.16, 0.8),
  close: () => wood(380, 0, 0.22),
  start: () => [0, 0.12, 0.24, 0.42].forEach((t, i) => (i === 3 ? bell(880, t) : wood(560 + i * 120, t))),
  tick: () => wood(1250, 0, 0.18),
  timeUp: () => [0, 0.18, 0.36].forEach((t) => bell(660, t, 0.22)),
  /** Acertou e próximo, para quem joga com o celular na testa: um sobe, o outro desce. */
  hit: () => { bell(784, 0, 0.26); bell(1175, 0.09, 0.26); },
  next: () => { wood(520, 0, 0.32); wood(340, 0.09, 0.32); },
  /** Perguntas: escolheu, acertou, errou, e o prêmio das jogadas grandes. */
  lock: () => { wood(720, 0, 0.26); wood(1080, 0.05, 0.2); },
  right: () => { bell(659, 0, 0.2); bell(988, 0.08, 0.24); },
  wrong: () => { tone({ freq: 196, to: 139, dur: 0.26, gain: 0.26, type: 'sawtooth' }); wood(260, 0.02, 0.34); },
  jackpot: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => bell(f, i * 0.07, 0.22)); [0, 0.14, 0.28, 0.35].forEach((t) => drum(t, 0.5)); },
  spin: () => wood(700 + Math.random() * 500, 0, 0.2),
  /** Alguém duvidou: pancada seca e metal. */
  doubt: () => {
    drum(0, 0.7);
    drum(0.09, 0.6);
    bell(330, 0.1, 0.24);
  },
  /** Cidade: a noite desce, o dia sobe. */
  night: () => [440, 330, 247, 165].forEach((f, i) => tone({ at: i * 0.22, freq: f, dur: 0.5, gain: 0.16 })),
  dawn: () => [262, 330, 392, 523].forEach((f, i) => tone({ at: i * 0.14, freq: f, dur: 0.4, gain: 0.18, type: 'triangle' })),
  /** Suspense antes da apuração. */
  roll: () => {
    for (let i = 0; i < 9; i++) drum(i * (0.13 - i * 0.006), 0.18 + i * 0.045);
  },
  win: () => {
    [523, 659, 784, 1047].forEach((f, i) => bell(f, i * 0.11));
    [0, 0.22, 0.44, 0.55].forEach((t) => drum(t, 0.45));
  },
  lose: () => {
    [392, 370, 349, 262].forEach((f, i) => tone({ at: i * 0.19, freq: f, to: f * 0.94, dur: i === 3 ? 0.5 : 0.18, gain: 0.22, type: 'sawtooth' }));
    drum(0.57, 0.5);
  },
};

/** Vibrações curtas. Sem efeito onde o navegador não oferece (caso do iPhone). */
export const buzz = (pattern: number | number[]) => {
  if (useSettings.getState().haptics) navigator.vibrate?.(pattern);
};
