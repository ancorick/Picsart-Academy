// When the small scenes go on, as numbers: two people standing together talk now and then, a teacher at their lesson
// writes now and then. Each by the person's own number (sim/talkers.ts seedOf), so everybody has a time of their own.
// t: seconds. No three.js; how they look is in SmallScenes.tsx.

const part = (v: number): number => v - Math.floor(v);

/** On for a part of every period, 0 off .. 1 on: about .9 s to come, .9 s to go. */
export function onNow(t: number, seed: number, period: number, share: number): number {
  const p = part(t / period + seed);
  if (p > share) return 0;
  const edge = 0.9 / period;
  return Math.min(1, p / edge, (share - p) / edge);
}

/** seconds one speaks before the other does */
const TURN = 3.2;
/** of that, for the bubble to come, and to go */
const EDGE = 0.15;
/** How much of the bubble is seen; over 0: by the first of the two, under 0: by the second. seed: the first one's. */
export function talkNow(t: number, seed: number): number {
  const on = onNow(t, seed, 14, 0.5);
  if (on <= 0) return 0;
  const q = (t + seed * 20) / TURN,
    p = part(q),
    a = on * Math.min(1, p / EDGE, (1 - p) / EDGE);
  return Math.floor(q) % 2 === 0 ? a : -a;
}

/** How much of the teacher's card is seen. */
export const writingNow = (t: number, seed: number): number => onNow(t, seed, 16, 0.55);
/** 0..1: three lines written one after another, a while with all of them, then the card is clean again */
export const writingCycle = (t: number, seed: number): number => part((t + seed * 30) / 6);
