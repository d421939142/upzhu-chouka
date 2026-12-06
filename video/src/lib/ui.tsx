// Shared look, taken from the page itself: night-sky painting, gold / brass, cream pill buttons, Noto Serif SC titles.
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useCurrentFrame, spring } from 'remotion';
import { EASE, mix, ramp } from './Polish';

export const C = {
  void: '#07080c', ink: '#f3efe7', gold: '#e9bb52', brass: '#caa45e', goldHi: '#fff1c4',
  cream0: '#fffaf0', cream1: '#f1d48e', creamInk: '#5a3a0a', live: '#ff3a6e', navy: '#0b1030',
  tier: { N: '#9fb6d9', R: '#5aa6ff', SR: '#b47cff', SSR: '#ffc93c', UR: '#ff5a6e', LR: '#ffe6fb' } as Record<string, string>,
};
export const SERIF = '"VNotoSerif", "Songti SC", serif';
export const SANS = '"VNotoSans", "PingFang SC", sans-serif';
export const CINZEL = '"VCinzel", "Times New Roman", serif';

export const FontFaces: React.FC = () => (
  <style>{`
    @font-face { font-family: VNotoSerif; font-weight: 900; src: url(${staticFile('fonts/serif-900.woff2')}) format('woff2'); }
    @font-face { font-family: VNotoSans; font-weight: 700; src: url(${staticFile('fonts/sans-700.woff2')}) format('woff2'); }
    @font-face { font-family: VNotoSans; font-weight: 500; src: url(${staticFile('fonts/sans-500.woff2')}) format('woff2'); }
    @font-face { font-family: VCinzel; font-weight: 900; src: url(${staticFile('fonts/cinzel-900.woff2')}) format('woff2'); }
  `}</style>
);

export const springAt = (frame: number, start: number, damping = 13, stiffness = 190) =>
  spring({ frame: frame - start, fps: 30, config: { damping, stiffness, mass: 1 } });

// gold title type, like the page's serif headings
export const goldText = (size: number): React.CSSProperties => ({
  fontFamily: SERIF, fontWeight: 900, fontSize: size, lineHeight: 1.05,
  background: 'linear-gradient(180deg, #fff6d8 0%, #f6d98a 38%, #e3a948 70%, #b87a2a 100%)',
  WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
  filter: 'drop-shadow(0 2px 0 rgba(60,30,0,.55)) drop-shadow(0 0 18px rgba(255,200,110,.35))',
});

// the page's night-sky painting, slowly drifting, with a navy scrim and rising gold dust (all deterministic)
const DUST = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 397 + 113) % 1080, y0: (i * 769 + 311) % 1920, rise: 0.35 + (i % 5) * 0.12, sway: 8 + (i % 4) * 5,
  fq: 0.02 + (i % 3) * 0.008, ph: (i * 0.83) % 6.28, size: 2.6 + (i % 3) * 1.1, op: 0.3 + ((i * 7) % 5) * 0.08,
}));
export const Sky: React.FC<{ dim?: number; zoom?: number; blur?: number; dust?: number }> = ({ dim = 0.35, zoom = 1.08, blur = 0, dust = 1 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.void, overflow: 'hidden' }}>
      <Img src={staticFile('img/bg.jpg')} style={{
        position: 'absolute', left: '50%', top: '50%', width: 1080 * zoom, height: (1080 * 1376 / 768) * zoom,
        transform: `translate(-50%, -50%) translateY(${(-20 + f * 0.04).toFixed(2)}px)`, filter: blur ? `blur(${blur}px)` : undefined,
      }} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(7,9,30,${dim + 0.15}) 0%, rgba(7,9,30,${dim}) 45%, rgba(7,9,30,${dim + 0.25}) 100%)` }} />
      {dust > 0 && DUST.map((d, i) => {
        const y = (((d.y0 - f * d.rise) % 1920) + 1920) % 1920;
        const x = d.x + Math.sin(f * d.fq + d.ph) * d.sway;
        const tw = 0.7 + 0.3 * Math.sin(f * 0.21 + d.ph * 3);
        return <div key={i} style={{ position: 'absolute', left: x, top: y, width: d.size, height: d.size, borderRadius: '50%',
          background: '#ffe3a0', opacity: d.op * tw * dust, boxShadow: `0 0 ${d.size * 2.5}px ${d.size * 0.6}px rgba(255,214,140,.55)` }} />;
      })}
    </AbsoluteFill>
  );
};

// phone: black glass with a thin brass rim; the screen plays one of the recorded takes
export const SCREEN_W = 560;
export const SCREEN_H = Math.round(SCREEN_W * 2532 / 1170); // 1212
export const SCREEN_TOP = 250;
const BEZEL = 14;
export const Phone: React.FC<{
  clip: string; from: number; rate?: number; cx?: number; cy?: number; scale?: number; children?: React.ReactNode; shadow?: number; still?: boolean;
}> = ({ clip, from, rate = 1, cx = 540, cy = SCREEN_TOP + SCREEN_H / 2, scale = 1, children, shadow = 1 }) => (
  <div style={{ position: 'absolute', left: cx - (SCREEN_W / 2 + BEZEL), top: cy - (SCREEN_H / 2 + BEZEL), width: SCREEN_W + 2 * BEZEL, height: SCREEN_H + 2 * BEZEL,
    transform: `scale(${scale})`, transformOrigin: '50% 50%' }}>
    <div style={{ position: 'absolute', inset: 0, borderRadius: 74, boxShadow: `0 6px 14px rgba(0,0,0,${0.35 * shadow}), 0 50px 90px -20px rgba(0,0,0,${0.6 * shadow}), 0 0 60px rgba(120,140,255,${0.18 * shadow})` }} />
    <div style={{ position: 'absolute', inset: 0, borderRadius: 74, padding: 3, background: 'linear-gradient(150deg, #f6dc9c 0%, #8c6a2c 30%, #e9c77a 55%, #6d5020 80%, #d9b56a 100%)' }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 71, background: '#05060b', padding: BEZEL - 3, boxSizing: 'border-box' }}>
        <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 58, overflow: 'hidden', background: '#070a24' }}>
          <OffthreadVideo src={staticFile(`clips/${clip}.mp4`)} startFrom={Math.max(0, Math.round(from * 30))} playbackRate={rate} muted
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
          {children}
        </div>
      </div>
    </div>
  </div>
);

// narration subtitle: white bold sans with a dark outline, sitting under the phone
export const Subtitle: React.FC<{ text: string; local: number; dur: number; y?: number }> = ({ text, local, dur, y = 1548 }) => {
  const inn = ramp(local, 0, 5, EASE.out), out = 1 - ramp(local, dur - 4, 4, EASE.out);
  return (
    <div style={{ position: 'absolute', left: 40, right: 40, top: y - 50, height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center',
      opacity: Math.min(inn, out), transform: `translateY(${mix(10, 0, inn).toFixed(1)}px)` }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 60, color: '#fff', letterSpacing: '0.02em', whiteSpace: 'nowrap',
        textShadow: '0 0 2px #0a0820, 0 0 2px #0a0820, 0 3px 0 rgba(10,8,32,.9), 0 0 22px rgba(10,8,32,.8)', WebkitTextStroke: '2px rgba(10,8,32,.85)', paintOrder: 'stroke fill' }}>
        {text}
      </div>
    </div>
  );
};

// chapter tag above the phone: "01 · 单抽演出"
export const ChapterTag: React.FC<{ no: string; label: string; local: number; dur: number }> = ({ no, label, local, dur }) => {
  const inn = ramp(local, 2, 14, EASE.snappy), out = 1 - ramp(local, dur - 6, 6, EASE.exit);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 118, display: 'flex', justifyContent: 'center', opacity: Math.min(inn, out) }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, transform: `translateY(${mix(-18, 0, inn).toFixed(1)}px)` }}>
        <span style={{ fontFamily: CINZEL, fontWeight: 900, fontSize: 40, color: C.brass, letterSpacing: '0.12em' }}>{no}</span>
        <span style={{ ...goldText(68), letterSpacing: '0.08em' }}>{label}</span>
      </div>
    </div>
  );
};

// cream pill chip, like the page's buttons
export const Chip: React.FC<{ children: React.ReactNode; size?: number; style?: React.CSSProperties }> = ({ children, size = 40, style }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, padding: `${size * 0.32}px ${size * 0.7}px`, borderRadius: 999,
    background: `linear-gradient(180deg, ${C.cream0}, ${C.cream1})`, color: C.creamInk, fontFamily: SANS, fontWeight: 700, fontSize: size,
    letterSpacing: '0.04em', whiteSpace: 'nowrap', boxShadow: '0 0 22px rgba(255,214,140,.55), inset 0 0 0 2px #fff, 0 14px 30px -10px rgba(0,0,0,.6)', ...style }}>
    {children}
  </div>
);
