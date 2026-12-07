// Manifest for the video-shotcraft workbench: the same tables Main.tsx renders from (SHOTS / SUBS / SFX / VO).
import { Main, Open, Title, MascotScene, Single, Multi, Rates, BuildReveal, Cons, Economy, Montage, Outro, SubLayer } from './Main';
import { SFX } from './sfx';
import { DURATION, SHOTS, SUBS, VO, sec } from './timeline';

const shot = (id: keyof typeof SHOTS, label: string, component: React.FC) =>
  ({ id, label, from: SHOTS[id].from, duration: SHOTS[id].to - SHOTS[id].from, component });

export const WORKBENCH = {
  name: 'UP主抽卡 · 宣传片', fps: 30, width: 1080, height: 1920, total: DURATION, background: '#07080c',
  shots: [
    shot('open', '01 开场 · 公屏', Open), shot('title', '02 标题砸落', Title), shot('mascot', '03 鲸喜漫画格', MascotScene),
    shot('single', '04 单抽', Single), shot('multi', '05 十连百连', Multi), shot('rates', '06 概率公示', Rates),
    { id: 'build', label: '07 出金蓄力 + LR', from: SHOTS.build.from, duration: SHOTS.reveal.to - SHOTS.build.from, component: BuildReveal },
    shot('cons', '08 命座满命', Cons), shot('economy', '09 积分商店 · UP池', Economy), shot('montage', '10 图鉴成就', Montage), shot('outro', '11 收尾', Outro),
  ],
  transitions: [],
  captions: SUBS.map((s, i) => ({
    id: `sub${i}`, label: s.text, from: s.from, duration: s.to - s.from, component: SubLayer, cardId: 'subtitle',
    props: { text: s.text, dur: s.to - s.from, y: s.from >= SHOTS.mascot.from && s.from < SHOTS.mascot.to ? 1660 : 1548 },
    schema: [{ type: 'text', key: 'text', label: '字幕', default: '' }, { type: 'number', key: 'y', label: '高度', default: 1548, min: 900, max: 1880, step: 4, unit: 'px' }],
    durationProp: 'dur',
  })),
  overlays: [],
  sfx: [
    ...SFX.map((s) => ({ from: s.from, duration: s.dur ?? 90, src: `audio/sfx/${s.src}`, volume: s.volume })),
    ...VO.map((v) => ({ from: sec(v.at), duration: sec(7), src: `vo/norm/${v.id}.wav`, volume: 1 })),
  ],
  bgm: [{ from: 0, duration: DURATION, src: 'audio/bgm.mp3', volume: 0.62 }],
  original: Main,
};
