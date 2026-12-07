// The one source of truth for time. BGM = "Golden Legend (English Cover)" from 0s; the beat grid comes from
// analysis/grid_drift.json (150.00 BPM, phase stable ±2 ms across the song). Shot edges are beat numbers.
import SUBS_RAW from './subs.json';

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const SOURCE_BEAT0 = 0.26667; // s, analysis truth — never mixed with render offsets
export const BEAT_INT = 0.4; // s
export const OUTPUT_AUDIO_OFFSET_SEC = 0.0423; // measured: Remotion 4.0.484 + AAC 48 kHz mp4, 4 SFX probes all +42.3 ms (AAC priming)
export const beatT = (n: number) => SOURCE_BEAT0 + OUTPUT_AUDIO_OFFSET_SEC + n * BEAT_INT;
export const beatF = (n: number) => Math.round(beatT(n) * FPS);
export const sec = (s: number) => Math.round(s * FPS);

export const DURATION = sec(69.5);

export const SHOTS = {
  open: { from: 0, to: beatF(15) - 6 },
  title: { from: beatF(15) - 6, to: beatF(31) }, // starts 6f early: the wordmark's 6f drop lands on b15; holds until line B is over
  mascot: { from: beatF(31), to: beatF(47) },
  single: { from: beatF(47), to: beatF(62) },
  multi: { from: beatF(62), to: beatF(81) },
  rates: { from: beatF(81), to: beatF(93) },
  build: { from: beatF(93), to: beatF(109) },
  reveal: { from: beatF(109), to: beatF(118) },
  cons: { from: beatF(118), to: beatF(133) },
  economy: { from: beatF(133), to: beatF(145) },
  montage: { from: beatF(145), to: beatF(156) },
  outro: { from: beatF(156), to: DURATION },
} as const;
export type ShotKey = keyof typeof SHOTS;
export const len = (k: ShotKey) => SHOTS[k].to - SHOTS[k].from;

// the three whole-frame hits (R4): title slam, the gold reveal on the chorus, the closing stamp
export const SLAMS = { title: beatF(15), reveal: beatF(109), stamp: beatF(157) };

// narration: where each line's file starts (s). Files carry ~0.18 s of silence before the voice.
export const VO: { id: string; at: number }[] = [
  { id: 'A', at: 0.5 }, { id: 'B', at: 6.5 }, { id: 'D1', at: 12.8 }, { id: 'D2', at: 19.2 }, { id: 'E', at: 25.1 },
  { id: 'F', at: 32.7 }, { id: 'G', at: 37.5 }, { id: 'I', at: 47.6 }, { id: 'J', at: 53.4 }, { id: 'K', at: 58.2 }, { id: 'L', at: 62.6 },
];
export const VO_LEN: Record<string, number> = { A: 4.29, B: 5.24, D1: 5.79, D2: 3.53, E: 6.84, F: 4.38, G: 5.19, I: 5.4, J: 4.67, K: 4.29, L: 4.68 }; // voice end inside each file (s)

type Sub = { from: number; to: number; text: string };
// absolute subtitle cues (frames); the closing line L is set as the outro's own type, not as a subtitle
const SUBS_ALL = VO.filter((v) => v.id !== 'L').flatMap((v) =>
  (SUBS_RAW as Record<string, Sub[]>)[v.id].map((s, i, arr) => ({
    from: sec(v.at + s.from + 0.08),
    to: sec(v.at + (i === arr.length - 1 ? VO_LEN[v.id] + 0.25 : arr[i + 1].from + 0.08)),
    text: s.text,
  })),
);
export const SUBS: { from: number; to: number; text: string }[] = SUBS_ALL.map((s, i) => ({ ...s, to: Math.min(s.to, SUBS_ALL[i + 1]?.from ?? s.to) }));

// BGM level: full between lines, sunk under the voice (6f ramps), faded out at the end
export const BGM_FULL = 0.62;
export const BGM_UNDER = 0.24;
export const voActiveAt = (f: number) =>
  VO.some((v) => f >= sec(v.at + 0.05) && f <= sec(v.at + VO_LEN[v.id] + 0.15));
export const bgmVolumeAt = (f: number) => {
  let near = Infinity; // frames to the nearest voice edge, to ramp instead of switching
  for (const v of VO) {
    const a = sec(v.at + 0.05), b = sec(v.at + VO_LEN[v.id] + 0.15);
    if (f >= a && f <= b) { near = 0; break; }
    near = Math.min(near, f < a ? a - f : f - b);
  }
  const k = f >= sec(62.6) ? 0 : Math.min(1, near / 6); // the outro stays under the last line and then fades
  const level = BGM_UNDER + (BGM_FULL - BGM_UNDER) * k;
  const fade = f < sec(66.3) ? 1 : Math.max(0, 1 - (f - sec(66.3)) / (DURATION - 2 - sec(66.3)));
  return level * fade;
};
