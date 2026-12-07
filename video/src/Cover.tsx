// Video cover: 鲸喜 as the hero (no single uploader card made the subject), the hook question, the wordmark.
import React from 'react';
import { AbsoluteFill, Img, staticFile, useVideoConfig } from 'remotion';
import { Mascot } from './Main';
import { C, CINZEL, Chip, FontFaces, SANS, Sky, goldText } from './lib/ui';

const Card: React.FC<{ src: string; w: number; x: number; y: number; rot: number }> = ({ src, w, x, y, rot }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, borderRadius: 20, overflow: 'hidden', transform: `rotate(${rot}deg)`,
    boxShadow: '0 24px 48px -12px rgba(0,0,0,.75), 0 0 0 3px rgba(255,230,170,.75), 0 0 40px rgba(255,214,140,.35)' }}>
    <Img src={staticFile(`img/${src}`)} style={{ display: 'block', width: '100%' }} />
  </div>
);

export const Cover: React.FC = () => {
  const { height } = useVideoConfig();
  const k = height / 1920; // 1920 (9:16) or 1440 (3:4)
  const y = (v: number) => v * k;
  return (
    <AbsoluteFill style={{ background: C.void }}>
      <FontFaces />
      <Sky dim={0.4} zoom={1.12} dust={1} />
      <AbsoluteFill style={{ background: 'radial-gradient(760px 620px at 50% 58%, rgba(255,220,150,.28), rgba(255,220,150,0) 70%)' }} />
      {/* the hook */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: y(110), textAlign: 'center' }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 96, color: '#fff', letterSpacing: '0.04em', lineHeight: 1.15,
          textShadow: '0 4px 0 rgba(10,8,32,.9), 0 0 24px rgba(10,8,32,.8)' }}>如果把B站UP主</div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 112, color: '#fff', letterSpacing: '0.04em', marginTop: 4, lineHeight: 1.15,
          textShadow: '0 4px 0 rgba(10,8,32,.9), 0 0 24px rgba(10,8,32,.8)' }}>做成<span style={{ color: '#ffd98a' }}>卡牌游戏</span>？</div>
      </div>
      {/* cards behind the mascot */}
      <Card src="card-ur.jpg" w={230 * k} x={50} y={y(520)} rot={-10} />
      <Card src="card-lr.jpg" w={230 * k} x={1080 - 50 - 230 * k} y={y(500)} rot={9} />
      <Card src="grid-100.jpg" w={250 * k} x={1080 - 40 - 250 * k} y={y(900)} rot={-5} />
      <div style={{ position: 'absolute', left: 540 - 0.5 * 312 * (520 * k) / 400, top: y(650) }}><Mascot face="smug" h={520 * k} /></div>
      {/* wordmark */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: y(1250), textAlign: 'center' }}>
        <div style={{ fontFamily: CINZEL, fontWeight: 900, fontSize: 40, letterSpacing: '0.5em', marginLeft: '0.5em', color: C.brass }}>UP · GACHA</div>
        <div style={{ ...goldText(210), letterSpacing: '0.04em', marginTop: 6 }}>UP主抽卡</div>
        <div style={{ marginTop: y(30), display: 'flex', justifyContent: 'center', gap: 18 }}>
          <Chip size={40}>6544 位 UP 主</Chip><Chip size={40}>免费 · 打开就抽</Chip>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// Landscape covers (16:9 1920×1080, 4:3 1440×1080): words on the left, 鲸喜 and the cards on the right.
export const CoverWide: React.FC = () => {
  const { width } = useVideoConfig();
  const x = (v: number) => v * (width / 1920); // horizontal positions scale with the width; heights stay 1080
  const s = width / 1920 < 0.8 ? 0.86 : 1; // 4:3 is narrower: everything a bit smaller
  return (
    <AbsoluteFill style={{ background: C.void }}>
      <FontFaces />
      <Sky dim={0.4} zoom={2.1} dust={1} />
      <AbsoluteFill style={{ background: `radial-gradient(${x(760)}px 620px at ${x(1400)}px 560px, rgba(255,220,150,.3), rgba(255,220,150,0) 70%)` }} />
      <div style={{ position: 'absolute', left: x(110), top: 150, width: x(1000) }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 92 * s, color: '#fff', letterSpacing: '0.04em', lineHeight: 1.18, textShadow: '0 4px 0 rgba(10,8,32,.9), 0 0 24px rgba(10,8,32,.8)' }}>如果把B站UP主</div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 108 * s, color: '#fff', letterSpacing: '0.04em', lineHeight: 1.18, textShadow: '0 4px 0 rgba(10,8,32,.9), 0 0 24px rgba(10,8,32,.8)' }}>
          做成<span style={{ color: '#ffd98a' }}>卡牌游戏</span>？
        </div>
        <div style={{ fontFamily: CINZEL, fontWeight: 900, fontSize: 36 * s, letterSpacing: '0.5em', color: C.brass, marginTop: 70 }}>UP · GACHA</div>
        <div style={{ ...goldText(s < 1 ? 150 : 200), letterSpacing: '0.04em', marginTop: 4, whiteSpace: 'nowrap' }}>UP主抽卡</div>
        <div style={{ marginTop: 34, display: 'flex', gap: 18 }}>
          <Chip size={38 * s}>6544 位 UP 主</Chip><Chip size={38 * s}>免费 · 打开就抽</Chip>
        </div>
      </div>
      <Card src="card-ur.jpg" w={220 * s} x={x(1150)} y={140} rot={-9} />
      <Card src="card-lr.jpg" w={220 * s} x={x(1640)} y={120} rot={8} />
      <Card src="grid-100.jpg" w={240 * s} x={x(1620)} y={560} rot={-5} />
      <div style={{ position: 'absolute', left: x(1400) - 0.5 * 312 * (560 * s) / 400, top: 400 }}><Mascot face="smug" h={560 * s} /></div>
    </AbsoluteFill>
  );
};
