// Central SFX table (sound-design §4): every cue = target peak frame (from SHOTS / beatF / a measured clip event)
// minus the file's own peak delay minus the output-audio offset. Files: Freesound CC0, see public/audio/sfx/.
import { SHOTS, beatF, sec } from './timeline';

export type Cue = { from: number; src: string; volume: number; dur?: number; note: string };
export const OUTPUT_AUDIO_OFFSET_F = 1.27; // measured on promo-v1: Remotion 4.0.484 + AAC 48 kHz, 4 probes +42.3 ms
const PEAK_S: Record<string, number> = { // energy peak inside each file (s), from audio-manifest.json
  'fs-755054.mp3': 0.215, 'fs-541029.mp3': 0.805, 'fs-389590.mp3': 0.095, 'fs-19307.mp3': 0.255, 'fs-859482.mp3': 2.285,
  'fs-880771.mp3': 0.105, 'fs-880771-n.wav': 0.105, 'fs-734249-n.wav': 0.035, 'fs-389590-n.wav': 0.095, 'fs-332713-n.wav': 0.035, 'fs-879797.mp3': 0.205, 'fs-579883.mp3': 0.125, 'fs-465264.mp3': 0.005, 'fs-734249.mp3': 0.035, 'fs-332713.mp3': 0.035,
};
const at = (targetF: number, src: string, volume: number, note: string, dur?: number): Cue =>
  ({ from: Math.max(0, Math.round(targetF - (PEAK_S[src] ?? 0) * 30 - OUTPUT_AUDIO_OFFSET_F)), src, volume, dur, note });

// clip events (frames on the video timeline)
const PRESS_SINGLE = SHOTS.single.from + sec(0.5); // single_remap: the 单抽 tap
const SR_LAND = SHOTS.single.from + sec(2.9); // single_remap: the SR flash (remapped to 2.9 s)
const CONS_LAND = beatF(123) + 31; // cons_remap flashes 1.0 s after its cut at b123

export const SFX: Cue[] = [
  at(15, 'fs-19307.mp3', 0.3, 'phone rises into the sky'),
  at(beatF(15), 'fs-755054.mp3', 0.55, 'title wordmark slams on the drop (slam ①)'),
  at(SHOTS.mascot.from + 8, 'fs-465264.mp3', 0.5, '鲸喜 pops in'),
  at(beatF(36), 'fs-579883.mp3', 0.85, 'comic cut 1 · 吐槽'),
  at(beatF(41), 'fs-579883.mp3', 0.78, 'comic cut 2 · 被戳'),
  at(beatF(43), 'fs-579883.mp3', 0.72, 'comic cut 3 · 碰瓷'),
  at(beatF(45) + 8, 'fs-389590-n.wav', 0.7, 'last panel eats the screen'),
  at(PRESS_SINGLE, 'fs-332713-n.wav', 0.8, 'tap 单抽'),
  at(SR_LAND, 'fs-880771-n.wav', 0.38, 'SR card lands'),
  at(beatF(71), 'fs-734249-n.wav', 0.6, 'chip ×20'),
  at(beatF(73), 'fs-465264.mp3', 0.5, 'chip ×50'),
  at(beatF(75), 'fs-734249-n.wav', 0.5, 'chip ×100'),
  at(beatF(109), 'fs-859482.mp3', 0.32, 'riser into the chorus'),
  at(beatF(109), 'fs-541029.mp3', 0.42, 'LR 彩卡 reveal on the chorus downbeat (slam ②)'),
  at(beatF(110), 'fs-880771-n.wav', 0.4, 'LR sparkle'),
  at(SHOTS.cons.from + 10, 'fs-734249-n.wav', 0.45, 'chip 重复的卡 → 命座 +1'),
  at(CONS_LAND, 'fs-879797.mp3', 0.7, '满命 card lands'),
  at(sec(53.75), 'fs-734249-n.wav', 0.45, 'chip 保底'),
  at(sec(54.85), 'fs-465264.mp3', 0.4, 'chip 点名'),
  at(beatF(139), 'fs-19307.mp3', 0.3, 'cut to UP池'),
  at(beatF(147), 'fs-734249-n.wav', 0.5, 'montage cut · 成就'),
  at(beatF(149), 'fs-734249-n.wav', 0.42, 'montage cut · 四种语言'),
  at(beatF(152) + sec(0.3), 'fs-332713-n.wav', 0.7, 'tap the music chip'),
  at(beatF(152) + sec(0.3), 'fs-879797.mp3', 0.4, 'chip ♪ 站长原创 BGM'),
  at(beatF(157), 'fs-755054.mp3', 0.42, 'closing wordmark stamp (slam ③)'),
  at(beatF(157) + 8, 'fs-389590-n.wav', 0.6, 'the cast flies in'),
  at(sec(64.6) + 6, 'fs-879797.mp3', 0.5, 'URL appears'),
];
