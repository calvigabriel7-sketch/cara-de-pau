import type { Clock } from './types';

export const newClock = (seconds: number): Clock | null =>
  seconds > 0 ? { total: seconds * 1000, endsAt: null, left: seconds * 1000 } : null;

export const remaining = (c: Clock, now: number) => (c.endsAt === null ? c.left : Math.max(0, c.endsAt - now));

export const startClock = (c: Clock, now: number): Clock =>
  c.endsAt !== null || c.left <= 0 ? c : { ...c, endsAt: now + c.left };

export const pauseClock = (c: Clock, now: number): Clock =>
  c.endsAt === null ? c : { ...c, left: remaining(c, now), endsAt: null };

export const extendClock = (c: Clock, seconds: number, now: number): Clock => {
  const left = remaining(c, now) + seconds * 1000;
  return { total: Math.max(c.total, left), left, endsAt: c.endsAt === null ? null : now + left };
};

export function formatClock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
