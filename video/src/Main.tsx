import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { EASE, Grain, SpeedBlur, Vignette, mix, ramp, velocity } from './lib/Polish';
import { C, CINZEL, Chip, ChapterTag, FontFaces, Phone, SANS, SCREEN_H, SCREEN_TOP, SCREEN_W, SERIF, Sky, Subtitle, goldText, springAt } from './lib/ui';
import { SFX } from './sfx';
import { DURATION, SHOTS, SUBS, VO, beatF, bgmVolumeAt, len, sec } from './timeline';

// where each shot starts inside its recorded take (s) — chosen from the takes' contact sheets and marks
export const CLIPS = {
  idle: 0.2, single: 0, tenA: 2.0, tenB: 15.6, hundredA: 2.2, hundredGrid: 5.0, rates: 0.35,
  lrFlash: 6.4, // in lr_remap.mp4 the gold flash is at this time (set by tools/remap.mjs)
  cons: 0.3, shop: 0.3, uppool: 0.3, dex: 1.2, ach: 0.4, stats: 3.1, lang: 4.35, song: 0.45,
};

const local = (k: keyof typeof SHOTS, f: number) => f - SHOTS[k].from;
// a point on the phone screen given in the page's CSS px (390×844) → video px, for a phone at rest
const onScreen = (x: number, y: number) => ({ x: 540 - SCREEN_W / 2 + (x / 390) * SCREEN_W, y: SCREEN_TOP + (y / 844) * SCREEN_H });

// ───────────────────────── 1 · open: the phone rises into the night sky, the live screen already running ─────────────────────────
export const Open: React.FC = () => {
  const f = useCurrentFrame();
  const rise = ramp(f, 8, 26, EASE.snappy);
  const push = ramp(f, 30, len('open') - 30, EASE.smooth);
  const pre = ramp(f, len('open') - 8, 8, EASE.out); // a breath back before the drop
  const fadeIn = 0.45 + 0.55 * ramp(f, 0, 18, EASE.out);
  return (
    <AbsoluteFill style={{ opacity: fadeIn }}>
      <Sky dim={0.42} />
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${((1 - rise) * 160).toFixed(1)}px)`, opacity: Math.min(1, rise * 2) }}>
        <Phone clip="idle" from={CLIPS.idle} scale={0.94 + 0.05 * push - 0.03 * pre} shadow={rise} />
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── 2 · title: the wordmark slams in on the drop, 6544 rolls up ─────────────────────────
const DigitRoll: React.FC<{ value: number; start: number; dur: number; size: number }> = ({ value, start, dur, size }) => {
  const f = useCurrentFrame();
  const digits = String(value).split('');
  return (
    <div style={{ display: 'flex', height: size * 1.1, overflow: 'hidden' }}>
      {digits.map((d, i) => {
        const p = ramp(f, start + i * 3, dur - i * 2, EASE.snappy);
        const turns = 2 + i; // each digit spins a few times before landing
        const pos = (turns * 10 + +d) * p;
        return (
          <div key={i} style={{ position: 'relative', width: size * 0.62, height: size * 1.1 }}>
            <div style={{ position: 'absolute', left: 0, top: -(pos % 10) * size * 1.1, ...goldText(size), lineHeight: `${size * 1.1}px` }}>
              {Array.from({ length: 11 }, (_, k) => <div key={k} style={{ height: size * 1.1, textAlign: 'center' }}>{k % 10}</div>)}
            </div>
          </div>
        );
      })}
    </div>
  );
};
export const Title: React.FC = () => {
  const f = useCurrentFrame();
  const slam = ramp(f, 0, 6, EASE.exit); // the mark drops in hard (ease-in), lands at f6
  const flash = f >= 6 ? Math.exp(-(f - 6) / 5) : 0;
  const settle = f < 6 ? 0 : Math.sin((f - 6) / 4) * Math.exp(-(f - 6) / 5) * 0.03; // one small rebound, no shake
  const out = ramp(f, len('title') - 8, 8, EASE.exit);
  const sub = ramp(f, beatF(18) - SHOTS.title.from, 12, EASE.out); // 6544 rolls in three beats after the slam
  return (
    <AbsoluteFill>
      <Sky dim={0.5} blur={2} zoom={1.12} />
      <div style={{ position: 'absolute', inset: 0, opacity: 0.35, filter: 'blur(14px)' }}>
        <Phone clip="idle" from={CLIPS.idle + 6.2} scale={1.18} shadow={0} />
      </div>
      <AbsoluteFill style={{ background: 'radial-gradient(700px 520px at 50% 44%, rgba(255,220,150,.22), rgba(255,220,150,0) 70%)' }} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: `translateY(${(-60 - out * 80).toFixed(1)}px)`, opacity: 1 - out }}>
        <div style={{ fontFamily: CINZEL, fontWeight: 900, fontSize: 44, letterSpacing: '0.5em', color: C.brass, opacity: ramp(f, 8, 10, EASE.out), marginBottom: 18, marginLeft: '0.5em' }}>UP · GACHA</div>
        <div style={{ ...goldText(212), letterSpacing: '0.04em', transform: `scale(${(mix(2.1, 1, slam) * (1 + settle)).toFixed(4)})`, opacity: Math.min(1, slam * 3) }}>UP主抽卡</div>
        <div style={{ marginTop: 56, display: 'flex', alignItems: 'baseline', gap: 18, opacity: sub, transform: `translateY(${mix(24, 0, sub).toFixed(1)}px)` }}>
          <DigitRoll value={6544} start={beatF(18) - SHOTS.title.from} dur={40} size={120} />
          <span style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 64, color: C.ink, textShadow: '0 3px 0 rgba(0,0,0,.5)' }}>位 B站UP主</span>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: '#fff4d6', opacity: 0.85 * flash, mixBlendMode: 'screen' }} />
    </AbsoluteFill>
  );
};

// ───────────────────────── 3 · 鲸喜: comic-panel-split — one mascot, three reactions, cut on the narration ─────────────────────────
const FACE = { happy: 0, smug: 1, angry: 4, laugh: 5, proud: 7, faint: 9 } as const;
export const Mascot: React.FC<{ face: keyof typeof FACE; h: number; style?: React.CSSProperties }> = ({ face, h, style }) => {
  const s = h / 400;
  return (
    <div style={{ width: 312 * s, height: 400 * s, overflow: 'hidden', position: 'relative', ...style }}>
      <Img src={staticFile('img/mascot.webp')} style={{ position: 'absolute', left: -FACE[face] * 312 * s, top: 0, width: 3744 * s, height: 400 * s, maxWidth: 'none' }} />
    </div>
  );
};
const SLANT = 120; // vertical video: near-horizontal seams, 6.3° (tan ≈ 120/1080)
const S1 = 600, S2 = 1150; // seam heights at the left edge
const HALF = 9;
const Bubble: React.FC<{ f: number; at: number; text: string; x: number; y: number; mad?: boolean }> = ({ f, at, text, x, y, mad }) => {
  if (f < at) return null;
  const p = ramp(f, at, 9, EASE.overshoot);
  return (
    <div style={{ position: 'absolute', left: x, top: y, maxWidth: 520, padding: '22px 30px', borderRadius: 30, background: '#fffaf0', border: `5px solid #1a1228`,
      boxShadow: '8px 8px 0 #1a1228', fontFamily: SANS, fontWeight: 700, fontSize: 44, lineHeight: 1.3, color: mad ? '#c0233a' : '#2a1c10',
      transform: `scale(${mix(0.6, 1, p).toFixed(3)}) rotate(${mad ? -2 : 1.5}deg)`, transformOrigin: '0% 50%', opacity: Math.min(1, ramp(f, at, 3, EASE.linear)) }}>
      {text}
    </div>
  );
};
const Stamp: React.FC<{ f: number; at: number; text: string; x: number; y: number; color: string }> = ({ f, at, text, x, y, color }) => {
  if (f < at) return null;
  const p = ramp(f, at, 9, EASE.overshoot);
  return <div style={{ position: 'absolute', left: x, top: y, padding: '10px 26px 12px', background: '#fffaf0', border: '5px solid #1a1228', boxShadow: '7px 7px 0 #1a1228',
    fontFamily: SERIF, fontWeight: 900, fontSize: 60, color, letterSpacing: '0.1em', transform: `rotate(-3deg) scale(${mix(1.4, 1, p).toFixed(3)})`, transformOrigin: '0 0',
    opacity: Math.min(1, ramp(f, at, 3, EASE.linear)) }}>{text}</div>;
};
// speed lines: one comic "impact" burst as the last panel slams in, fading in 12f (from the comic-panel-split demo)
const SpeedLines: React.FC<{ f: number; at: number; cx: number; cy: number }> = ({ f, at, cx, cy }) => {
  const t = (f - at) / 12;
  if (t < 0 || t > 1) return null;
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, opacity: 1 - EASE.out(t) }}>
      {Array.from({ length: 40 }, (_, i) => {
        const h = Math.sin(i * 91.7) * 43758.5, r = h - Math.floor(h), a = (i / 40) * Math.PI * 2 + r * 0.1, r0 = 300 + r * 140 + t * 120;
        return <line key={i} x1={cx + Math.cos(a) * r0} y1={cy + Math.sin(a) * r0} x2={cx + Math.cos(a) * 1500} y2={cy + Math.sin(a) * 1500}
          stroke={i % 3 ? '#fff1c9' : '#c98cff'} strokeWidth={2 + r * 4} strokeOpacity={0.55} />;
      })}
    </svg>
  );
};
const PanelBg: React.FC<{ tint: string; lx: number; ly: number }> = ({ tint, lx, ly }) => (
  <AbsoluteFill>
    <Sky dim={0.5} dust={0.6} />
    <AbsoluteFill style={{ background: `radial-gradient(700px 520px at ${lx}px ${ly}px, ${tint}, rgba(0,0,0,0) 70%)`, mixBlendMode: 'screen' }} />
  </AbsoluteFill>
);
export const MascotScene: React.FC = () => {
  const f = useCurrentFrame();
  const L = (b: number) => beatF(b) - SHOTS.mascot.from;
  const cut = [L(36), L(41), L(43)];
  const EAT0 = L(45); // eat at b45 so the full-frame panel holds ~0.4 s before the cut
  // intro: she pops in on the break, then introduces herself
  if (f < cut[0]) {
    const pop = springAt(f, 4, 12, 170);
    const tag = ramp(f, 10, 12, EASE.snappy);
    return (
      <AbsoluteFill>
        <PanelBg tint="rgba(120,170,255,.45)" lx={540} ly={900} />
        <div style={{ position: 'absolute', left: 540 - 0.5 * 312 * 1.1, top: 640, transform: `translateY(${mix(260, 0, pop).toFixed(1)}px) scale(${mix(0.7, 1, pop).toFixed(3)})`, transformOrigin: '50% 100%' }}>
          <Mascot face="happy" h={440} />
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1150, display: 'flex', justifyContent: 'center', opacity: tag, transform: `translateY(${mix(30, 0, tag).toFixed(1)}px)` }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: CINZEL, fontWeight: 900, fontSize: 36, letterSpacing: '0.4em', color: C.brass }}>MASCOT</div>
            <div style={{ ...goldText(110), letterSpacing: '0.12em' }}>看板娘 · 鲸喜</div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }
  // the last panel eats the screen (2f wind-up, 14f sweep): its top seam runs from S2 up past the top
  const eatP = f < EAT0 ? 0 : -0.03 * ramp(f, EAT0, 2, EASE.out) * (1 - ramp(f, EAT0 + 2, 14, EASE.snappy)) + ramp(f, EAT0 + 2, 14, EASE.snappy);
  const edge = (fr: number) => {
    const e = fr < EAT0 ? 0 : -0.03 * ramp(fr, EAT0, 2, EASE.out) * (1 - ramp(fr, EAT0 + 2, 14, EASE.snappy)) + ramp(fr, EAT0 + 2, 14, EASE.snappy);
    return mix(S2, -SLANT - 40, e);
  };
  const e = edge(f);
  const panels = [
    { clip: `polygon(0 0, 1080px 0, 1080px ${S1 - SLANT - HALF}px, 0 ${S1 - HALF}px)`, oy: 300, face: 'smug' as const, tint: 'rgba(120,170,255,.5)', mx: 600, my: 90,
      bubble: { text: '光看不抽，你是来白嫖弹幕的吧？', x: 50, y: 130 }, stamp: { text: '吐槽', x: 70, y: 400, color: '#3a6fd8' } },
    { clip: `polygon(0 ${S1 + HALF}px, 1080px ${S1 - SLANT + HALF}px, 1080px ${S2 - SLANT - HALF}px, 0 ${S2 - HALF}px)`, oy: 870, face: 'angry' as const, tint: 'rgba(255,80,110,.55)', mx: 70, my: 600,
      bubble: { text: '喂！我生气了哦！', x: 500, y: 680, mad: true }, stamp: { text: '被戳', x: 600, y: 900, color: '#d8233f' } },
    { clip: `polygon(0 ${e + HALF}px, 1080px ${e - SLANT + HALF}px, 1080px 1920px, 0 1920px)`, oy: 1500, face: 'faint' as const, tint: 'rgba(190,120,255,.55)', mx: 690, my: 1140,
      bubble: { text: '不行了……要十连才能治好……', x: 40, y: 1190 - 30 * eatP }, stamp: { text: '碰瓷', x: 70, y: 1400, color: '#8a3ad8' } },
  ];
  const seam = (yLeft: number, at: number, key: string) => {
    const d = ramp(f, at - 1, 3, EASE.out);
    if (d <= 0) return null;
    const x2 = -20 + 1120 * d; // drawn left → right in 3f
    const y2 = yLeft - SLANT * ((x2 + 20) / 1080);
    return (
      <g key={key}>
        <line x1={-20} y1={yLeft + 4} x2={x2} y2={y2 + 4} stroke="rgba(0,0,0,.55)" strokeWidth={34} filter="url(#seamSoft)" />
        <line x1={-20} y1={yLeft} x2={x2} y2={y2} stroke="#140d1e" strokeWidth={2 * HALF + 2} />
        <line x1={-20} y1={yLeft} x2={x2} y2={y2} stroke="#fff1c9" strokeWidth={2 * HALF - 7} />
      </g>
    );
  };
  const seamV = velocity(edge, f);
  return (
    <AbsoluteFill style={{ background: '#140d1e', overflow: 'hidden' }}>
      {f < cut[2] + 2 && (
        <AbsoluteFill>
          <PanelBg tint="rgba(120,170,255,.45)" lx={540} ly={900} />
          <div style={{ position: 'absolute', left: 540 - 0.5 * 312 * 1.1, top: 640, filter: 'blur(6px)' }}><Mascot face="happy" h={440} /></div>
          <AbsoluteFill style={{ background: '#140d1e', opacity: 0.86 }} />
        </AbsoluteFill>
      )}
      {panels.map((p, i) => {
        if (f < cut[i]) return null;
        const pop = ramp(f, cut[i], 5, EASE.snappy);
        const flash = 1 - ramp(f, cut[i], 4, EASE.out);
        const keep = ramp(f, cut[i] + 5, 40, EASE.smooth); // she keeps moving inside her panel (no dead frame)
        const capOut = i === 2 ? 1 : 1;
        return (
          <div key={i} style={{ position: 'absolute', inset: 0, overflow: 'hidden', clipPath: p.clip, zIndex: i === 2 ? 3 : 1,
            transform: `scale(${mix(1.07, 1, pop).toFixed(4)})`, transformOrigin: `540px ${p.oy}px` }}>
            <PanelBg tint={p.tint} lx={p.mx + 230} ly={p.my + 260} />
            <div style={{ position: 'absolute', left: p.mx, top: p.my, transform: `translateY(${(i === 2 ? 10 * keep : -14 * keep).toFixed(1)}px) rotate(${(i === 1 ? -3 * keep : 0).toFixed(2)}deg)` }}>
              <Mascot face={p.face} h={420} />
            </div>
            {i === 2 && <SpeedLines f={f} at={cut[2]} cx={p.mx + 160} cy={p.my + 220} />}
            {flash > 0.01 && <AbsoluteFill style={{ background: '#fff4dc', opacity: 0.55 * flash }} />}
            <div style={{ opacity: capOut }}>
              <Bubble f={f} at={cut[i] + 6} {...p.bubble} />
              <Stamp f={f} at={cut[i] + 9} {...p.stamp} />
            </div>
          </div>
        );
      })}
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, zIndex: 5 }}>
        <defs><filter id="seamSoft" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="8" /></filter></defs>
        {e > S1 + HALF && seam(S1, cut[0], 's1')}
      </svg>
      <div style={{ position: 'absolute', inset: 0, zIndex: 5 }}>
        <SpeedBlur vx={0} vy={seamV} amount={0.1} max={18}>
          <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>{seam(f < EAT0 ? S2 : e, cut[1], 's2')}</svg>
        </SpeedBlur>
      </div>
      <Vignette strength={0.45} inner={0.5} color="#08050f" style={{ zIndex: 7 }} />
    </AbsoluteFill>
  );
};

// ───────────────────────── phone shots ─────────────────────────
const TapRing: React.FC<{ f: number; at: number; x: number; y: number }> = ({ f, at, x, y }) => {
  const t = (f - at) / 14;
  if (t < 0 || t > 1) return null;
  const s = onScreen(x, y);
  return <div style={{ position: 'absolute', left: s.x - 60, top: s.y - 60, width: 120, height: 120, borderRadius: '50%', border: '6px solid rgba(255,244,214,.95)',
    transform: `scale(${mix(0.4, 1.4, EASE.out(t)).toFixed(3)})`, opacity: 1 - EASE.out(t), boxShadow: '0 0 24px rgba(255,220,150,.9)' }} />;
};
const CallChip: React.FC<{ f: number; at: number; children: React.ReactNode; side?: 'left' | 'right'; top: number; size?: number }> = ({ f, at, children, side = 'right', top, size = 40 }) => {
  if (f < at) return null;
  const sp = springAt(f, at, 12, 200), slide = ramp(f, at, 18, EASE.snappy), fl = Math.sin((f - at) / 16) * 5 * ramp(f, at + 18, 20, EASE.smooth);
  return (
    <div style={{ position: 'absolute', [side]: 30, top, transform: `translateX(${((side === 'right' ? 1 : -1) * (1 - slide) * 40).toFixed(1)}px) translateY(${fl.toFixed(1)}px) scale(${(0.7 + 0.3 * sp).toFixed(4)})`,
      transformOrigin: side === 'right' ? 'right center' : 'left center', opacity: Math.min(1, (f - at) / 4), zIndex: 4 }}>
      <Chip size={size}>{children}</Chip>
    </div>
  );
};
export const Single: React.FC = () => {
  const f = useCurrentFrame();
  const push = ramp(f, 0, len('single'), EASE.smooth);
  return (
    <AbsoluteFill>
      <Sky dim={0.45} />
      <Phone clip="single_remap" from={CLIPS.single} scale={1 + 0.07 * push} />
      <TapRing f={f} at={sec(0.5) - 2} x={88} y={786} />
      <ChapterTag no="01" label="单抽演出" local={f} dur={len('single')} />
    </AbsoluteFill>
  );
};
export const Multi: React.FC = () => {
  const f = useCurrentFrame();
  const cutB = sec(27.5) - SHOTS.multi.from; // the ten-pull's spread
  const cutC = sec(28.67) - SHOTS.multi.from; // the hundred
  const L = (b: number) => beatF(b) - SHOTS.multi.from;
  const chips = [{ t: '×20', at: L(71) }, { t: '×50', at: L(73) }, { t: '×100', at: L(75) }];
  return (
    <AbsoluteFill>
      <Sky dim={0.45} />
      <Sequence durationInFrames={cutB}><Phone clip="ten" from={CLIPS.tenA} /></Sequence>
      <Sequence from={cutB} durationInFrames={cutC - cutB}><Phone clip="ten" from={CLIPS.tenB} /></Sequence>
      <Sequence from={cutC}><Phone clip="hundred" from={CLIPS.hundredA} /></Sequence>
      {chips.map((c, i) => {
        if (f < c.at) return null;
        const s = springAt(f, c.at, 12, 200);
        return (
          <div key={c.t} style={{ position: 'absolute', right: 34, top: 560 + i * 150, transform: `translateX(${((1 - ramp(f, c.at, 18, EASE.snappy)) * 40).toFixed(1)}px) scale(${(0.7 + 0.3 * s).toFixed(4)})`,
            transformOrigin: 'right center', opacity: Math.min(1, (f - c.at) / 4) }}>
            <Chip size={54} style={{ fontFamily: CINZEL, fontWeight: 900 }}>{c.t}</Chip>
          </div>
        );
      })}
      <ChapterTag no="02" label="十连 · 百连" local={f} dur={len('multi')} />
    </AbsoluteFill>
  );
};
const TIERS: [string, string][] = [['LR', '0.5%'], ['UR', '1.5%'], ['SSR', '6%'], ['SR', '12%'], ['R', '30%'], ['N', '50%']];
export const Rates: React.FC = () => {
  const f = useCurrentFrame();
  const push = ramp(f, 20, len('rates') - 20, EASE.smooth);
  const L = (b: number) => beatF(b) - SHOTS.rates.from;
  return (
    <AbsoluteFill>
      <Sky dim={0.5} />
      <Phone clip="rates" from={CLIPS.rates} scale={1 + 0.05 * push} />
      <div style={{ position: 'absolute', left: 26, top: 470, display: 'flex', flexDirection: 'column', gap: 18 }}>
        {TIERS.map(([t, p], i) => {
          const at = L(83) + (TIERS.length - 1 - i) * 6; // one rung every 1/2 beat, N first (the line says 从N到LR)
          if (f < at) return null;
          const s = springAt(f, at, 14, 210);
          return (
            <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 18px 8px 12px', borderRadius: 999, background: 'rgba(10,12,36,.82)',
              border: `2px solid ${C.tier[t]}`, boxShadow: `0 0 18px ${C.tier[t]}66`, transform: `translateX(${((1 - s) * -40).toFixed(1)}px)`, opacity: Math.min(1, (f - at) / 4) }}>
              <span style={{ fontFamily: CINZEL, fontWeight: 900, fontSize: 36, color: C.tier[t], minWidth: 78 }}>{t}</span>
              <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 34, color: C.ink }}>{p}</span>
            </div>
          );
        })}
      </div>
      <ChapterTag no="03" label="概率公示" local={f} dur={len('rates')} />
    </AbsoluteFill>
  );
};
// 4 · the build into the chorus: slowed meteor, slow push, the sky dims; then the crash-zoom as the LR 彩卡 (top tier) flashes in
export const BuildReveal: React.FC = () => {
  const f = useCurrentFrame(); // local to the build start; the reveal starts at R
  const R = SHOTS.reveal.from - SHOTS.build.from;
  const push = ramp(f, 0, R, (t) => t * t);
  const pre = (fr: number) => 1 + 0.16 * ramp(fr, 0, R, (t) => t * t);
  const zoomAt = (fr: number) => {
    if (fr < R - 6) return pre(fr);
    const go = ramp(fr, R - 6, 6, EASE.exit); // 6f crash in, landing on the downbeat (inside the flash)
    const back = ramp(fr, R + 1, 14, EASE.snappy); // then back out: the card is shown at page size, not as a close-up
    return mix(mix(pre(R - 6), 1.5, go), 1.05, back) + 0.015 * ramp(fr, R + 15, 80, EASE.smooth);
  };
  const z = zoomAt(f);
  const flash = f >= R ? Math.exp(-(f - R) / 7) : 0;
  const zv = velocity(zoomAt, f);
  const lrFrom = CLIPS.lrFlash - (R / 30); // so the clip's flash sits on the chorus downbeat
  return (
    <AbsoluteFill>
      <Sky dim={0.45 + 0.35 * push} />
      <SpeedBlur vx={0} vy={zv * 900} amount={0.3} max={26}>
        <Phone clip="lr_remap" from={lrFrom} scale={z} cy={SCREEN_TOP + SCREEN_H / 2 + 60 * ramp(f, R - 6, 6, EASE.exit) * (1 - ramp(f, R + 1, 14, EASE.snappy))} shadow={1 - 0.6 * ramp(f, R - 6, 6, EASE.linear)} />
      </SpeedBlur>
      {f < R && <ChapterTag no="04" label="神话彩卡 · LR" local={f} dur={130} />}
      {/* LR (神话彩卡) light: iridescent white with a rainbow rim, like the page's LR glow — not gold (gold is SSR) */}
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, #ffffff 0%, #ffe6fb 30%, rgba(255,230,251,0) 72%)', opacity: 0.95 * flash, mixBlendMode: 'screen' }} />
      <AbsoluteFill style={{ background: 'conic-gradient(from 0deg at 50% 45%, #ff7a9c, #ffd36b, #8dff9e, #7ad7ff, #b48cff, #ff7a9c)', opacity: 0.35 * flash,
        mixBlendMode: 'screen', maskImage: 'radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 22%, #000 48%, rgba(0,0,0,0) 78%)', WebkitMaskImage: 'radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 22%, #000 48%, rgba(0,0,0,0) 78%)' }} />
    </AbsoluteFill>
  );
};
export const Cons: React.FC = () => {
  const f = useCurrentFrame();
  const push = ramp(f, 0, len('cons'), EASE.smooth);
  const cutA = beatF(123) - SHOTS.cons.from; // cons_remap flashes 1.0 s after this cut, on "六命满命"
  return (
    <AbsoluteFill>
      <Sky dim={0.45} />
      <Sequence durationInFrames={cutA}><Phone clip="hundred" from={CLIPS.hundredGrid} scale={1 + 0.06 * push} /></Sequence>
      <Sequence from={cutA}><Phone clip="cons_remap" from={0} scale={1 + 0.06 * push} /></Sequence>
      <CallChip f={f} at={10} side="left" top={760} size={40}>重复的卡 → 命座 +1</CallChip>
      {f >= cutA && <CallChip f={f} at={cutA + 36} side="left" top={1150} size={44}>命之座 6/6 · 满命</CallChip>}
      <ChapterTag no="05" label="命座 · 满命" local={f} dur={len('cons')} />
    </AbsoluteFill>
  );
};
export const Economy: React.FC = () => {
  const f = useCurrentFrame();
  const cut = beatF(139) - SHOTS.economy.from; // "开UP池"
  return (
    <AbsoluteFill>
      <Sky dim={0.45} />
      <Sequence durationInFrames={cut}><Phone clip="shop" from={CLIPS.shop} scale={1 + 0.05 * ramp(f, 0, cut, EASE.smooth)} /></Sequence>
      <Sequence from={cut}><Phone clip="uppool" from={CLIPS.uppool} scale={1 + 0.05 * ramp(f, cut, len('economy') - cut, EASE.smooth)} /></Sequence>
      {f < cut && <CallChip f={f} at={sec(53.75) - SHOTS.economy.from} top={600}>保底 · SR 以上确定</CallChip>}
      {f < cut && <CallChip f={f} at={sec(54.85) - SHOTS.economy.from} top={760}>点名 · 指定 UP 主</CallChip>}
      {f >= cut && <CallChip f={f} at={cut + 2} top={680}>UP池 · 心仪 UP 主出率提升</CallChip>}
      <ChapterTag no="06" label="积分商店 · UP池" local={f} dur={len('economy')} />
    </AbsoluteFill>
  );
};
export const Montage: React.FC = () => {
  const f = useCurrentFrame();
  const L = (b: number) => beatF(b) - SHOTS.montage.from;
  const cuts = [
    { at: 0, clip: 'dex', from: CLIPS.dex },
    { at: L(147), clip: 'ach', from: CLIPS.ach },
    { at: L(149), clip: 'lang', from: CLIPS.lang },
    { at: L(152), clip: 'lang', from: CLIPS.song },
  ];
  return (
    <AbsoluteFill>
      <Sky dim={0.45} />
      {cuts.map((c, i) => {
        const end = i + 1 < cuts.length ? cuts[i + 1].at : len('montage');
        const pop = ramp(f, c.at, 5, EASE.snappy);
        return <Sequence key={i} from={c.at} durationInFrames={end - c.at}><Phone clip={c.clip} from={c.from} scale={mix(1.03, 1, pop)} /></Sequence>;
      })}
      <TapRing f={f} at={L(152) + sec(0.75 - CLIPS.song) - 2} x={306} y={150} />
      {f >= L(152) && <CallChip f={f} at={L(152) + sec(0.75 - CLIPS.song)} top={420} size={44}>♪ 站长原创 BGM</CallChip>}
      <ChapterTag no="07" label="图鉴 · 成就 · 四种语言" local={f} dur={len('montage')} />
    </AbsoluteFill>
  );
};

// ───────────────────────── 12 · outro: the wordmark stamps on "legend", the cast flies in around it ─────────────────────────
type Cast = { key: string; node: React.ReactNode; cx: number; cy: number; rot: number; dx: number; dy: number; cue: number; scale: number };
const CardImg: React.FC<{ src: string; w: number }> = ({ src, w }) => (
  <div style={{ width: w, borderRadius: 22, overflow: 'hidden', boxShadow: '0 20px 40px -12px rgba(0,0,0,.7), 0 0 0 3px rgba(255,230,170,.7)' }}>
    <Img src={staticFile(`img/${src}`)} style={{ display: 'block', width: '100%' }} />
  </div>
);
export const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const STAMP = beatF(157) - SHOTS.outro.from;
  const D = len('outro');
  const slam = ramp(f, STAMP - 6, 6, EASE.exit);
  const flash = f >= STAMP ? Math.exp(-(f - STAMP) / 6) : 0;
  const crane = ramp(f, 0, 40, EASE.swift);
  const pushT = ramp(f, 36, D - 36, EASE.smooth);
  const cam = `perspective(1400px) rotateX(${(4 * (1 - crane)).toFixed(2)}deg) scale(${(1.06 - 0.06 * crane + 0.03 * pushT).toFixed(4)})`;
  const fadeOut = 1 - ramp(f, D - 12, 11, EASE.exit);
  const C0 = STAMP + 8;
  const cast: Cast[] = [
    { key: 'lr', node: <CardImg src="card-lr.jpg" w={230} />, cx: 200, cy: 330, rot: -6, dx: -480, dy: -60, cue: C0, scale: 1 },
    { key: 'ur', node: <CardImg src="card-ur.jpg" w={220} />, cx: 880, cy: 330, rot: 5, dx: 480, dy: -60, cue: C0 + 3, scale: 1 },
    { key: 'rates', node: <Chip size={38}>卡池公示 ›</Chip>, cx: 540, cy: 250, rot: -3, dx: 0, dy: -340, cue: C0 + 6, scale: 1 },
    { key: 'shop', node: <Chip size={38}>积分商店 · UP池</Chip>, cx: 540, cy: 420, rot: 3, dx: 0, dy: -380, cue: C0 + 9, scale: 1 },
    { key: 'mascot', node: <Mascot face="proud" h={380} />, cx: 210, cy: 1500, rot: -3, dx: -440, dy: 260, cue: C0 + 12, scale: 1 },
    { key: 'grid', node: <CardImg src="grid-100.jpg" w={300} />, cx: 870, cy: 1500, rot: 4, dx: 440, dy: 260, cue: C0 + 15, scale: 1 },
    { key: 'cons', node: <Chip size={34}>命之座 6/6</Chip>, cx: 540, cy: 1400, rot: -3, dx: 0, dy: 380, cue: C0 + 18, scale: 1 },
    { key: 'dex', node: <Chip size={34}>图鉴 · 成就 · 四种语言</Chip>, cx: 540, cy: 1525, rot: 2, dx: 0, dy: 400, cue: C0 + 21, scale: 1 },
    { key: 'song', node: <Chip size={34}>♪ 站长原创 BGM</Chip>, cx: 540, cy: 1650, rot: -2, dx: 0, dy: 420, cue: C0 + 24, scale: 1 },
  ];
  const recede = ramp(f, C0 + 27, 8, EASE.linear);
  const tag1 = ramp(f, STAMP + 4, 10, EASE.out); // the tagline comes with the stamp, so the outro never opens on empty sky
  const tag2 = ramp(f, sec(65.85) - SHOTS.outro.from, 10, EASE.out);
  const url = ramp(f, sec(64.6) - SHOTS.outro.from, 14, EASE.snappy);
  return (
    <AbsoluteFill style={{ background: C.void }}>
      <AbsoluteFill style={{ opacity: fadeOut }}>
        <Sky dim={0.55} blur={6} zoom={1.14} />
        <AbsoluteFill style={{ transform: cam, transformOrigin: '50% 45%' }}>
          {cast.map((el) => {
            if (f < el.cue) return null;
            const tAt = (fr: number) => interpolate(fr, [el.cue, el.cue + 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (x) => EASE.overshoot(x) });
            const t = tAt(f);
            const vx = velocity((fr) => el.dx * (1 - tAt(fr)), f), vy = velocity((fr) => el.dy * (1 - tAt(fr)), f);
            const land = interpolate(f, [el.cue + 9, el.cue + 12, el.cue + 16], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <SpeedBlur key={el.key} vx={vx} vy={vy} amount={0.3} max={22}>
                <div style={{ position: 'absolute', left: el.cx, top: el.cy, transform: `translate(-50%,-50%) translate(${(el.dx * (1 - t)).toFixed(1)}px, ${(el.dy * (1 - t)).toFixed(1)}px) rotate(${(el.rot * (2 - t)).toFixed(2)}deg) scale(${(el.scale * (1.12 - 0.12 * t) * (1 - 0.015 * land)).toFixed(4)})`,
                  opacity: Math.min(1, (f - el.cue) / 3) * (1 - 0.15 * recede), filter: `saturate(${(1 - 0.1 * recede).toFixed(3)})` }}>
                  {el.node}
                </div>
              </SpeedBlur>
            );
          })}
        </AbsoluteFill>
        <AbsoluteFill style={{ background: 'radial-gradient(620px 420px at 50% 40%, rgba(255,236,190,.32), rgba(255,236,190,0) 75%)', opacity: ramp(f, STAMP, 10, EASE.out) }} />
        <AbsoluteFill style={{ alignItems: 'center', top: 560, height: 'auto', position: 'absolute', left: 0, right: 0 }}>
          <div style={{ fontFamily: CINZEL, fontWeight: 900, fontSize: 40, letterSpacing: '0.5em', marginLeft: '0.5em', color: C.brass, opacity: ramp(f, STAMP + 4, 10, EASE.out) }}>UP · GACHA</div>
          <div style={{ ...goldText(200), letterSpacing: '0.04em', marginTop: 10, transform: `scale(${mix(2, 1, slam).toFixed(4)})`, opacity: Math.min(1, slam * 3) }}>UP主抽卡</div>
          <div style={{ marginTop: 30, fontFamily: SANS, fontWeight: 700, fontSize: 50, color: C.ink, letterSpacing: '0.06em', opacity: tag1, transform: `translateY(${mix(20, 0, tag1).toFixed(1)}px)`, textShadow: '0 3px 10px rgba(0,0,0,.6)' }}>
            不用下载 · 不用登录 · 打开就能抽
          </div>
          <div style={{ marginTop: 36, opacity: url, transform: `translateY(${mix(26, 0, url).toFixed(1)}px) scale(${mix(0.9, 1, url).toFixed(3)})` }}>
            <Chip size={56}>upzhu-chouka.pages.dev</Chip>
          </div>
          <div style={{ marginTop: 34, ...goldText(72), opacity: tag2, transform: `translateY(${mix(20, 0, tag2).toFixed(1)}px)` }}>今天的欧皇，会是你吗？</div>
          <div style={{ marginTop: 26, fontFamily: SANS, fontWeight: 500, fontSize: 34, color: 'rgba(243,239,231,.78)', letterSpacing: '0.06em', opacity: url, textShadow: '0 2px 8px rgba(0,0,0,.7)' }}>
            非官方粉丝作品 · 与 B站及 UP 主无官方关联
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ background: '#fff4d6', opacity: 0.8 * flash, mixBlendMode: 'screen' }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ───────────────────────── assembly ─────────────────────────
const SCENES: [keyof typeof SHOTS, React.FC][] = [
  ['open', Open], ['title', Title], ['mascot', MascotScene], ['single', Single], ['multi', Multi], ['rates', Rates], ['cons', Cons], ['economy', Economy], ['montage', Montage], ['outro', Outro],
];
export const Main: React.FC<{ bgm: boolean }> = ({ bgm }) => (
  <AbsoluteFill style={{ background: C.void }}>
    <FontFaces />
    {SCENES.map(([k, S]) => (
      <Sequence key={k} from={SHOTS[k].from} durationInFrames={SHOTS[k].to - SHOTS[k].from} name={k}><S /></Sequence>
    ))}
    <Sequence from={SHOTS.build.from} durationInFrames={SHOTS.reveal.to - SHOTS.build.from} name="build+reveal"><BuildReveal /></Sequence>
    {SUBS.map((s, i) => (
      <Sequence key={`s${i}`} from={s.from} durationInFrames={s.to - s.from} name={`sub ${s.text}`} style={{ zIndex: 20 }}>
        <SubLayer text={s.text} dur={s.to - s.from} y={s.from >= SHOTS.mascot.from && s.from < SHOTS.mascot.to ? 1660 : 1548} />
      </Sequence>
    ))}
    <Grain opacity={0.05} blend="soft-light" />
    {bgm && <Audio src={staticFile('audio/bgm.mp3')} volume={(f) => bgmVolumeAt(f)} />}
    {VO.map((v) => (
      <Sequence key={v.id} from={sec(v.at)} name={`VO ${v.id}`}><Audio src={staticFile(`vo/norm/${v.id}.wav`)} volume={1} /></Sequence>
    ))}
    {SFX.map((s, i) => (
      <Sequence key={`fx${i}`} from={Math.max(0, s.from)} durationInFrames={s.dur ?? 150} name={`sfx ${s.src}`}><Audio src={staticFile(`audio/sfx/${s.src}`)} volume={s.volume} /></Sequence>
    ))}
  </AbsoluteFill>
);
export const SubLayer: React.FC<{ text: string; dur: number; y: number }> = ({ text, dur, y }) => {
  const f = useCurrentFrame();
  return <Subtitle text={text} local={f} dur={dur} y={y} />;
};
export { DURATION };
