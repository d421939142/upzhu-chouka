import React from 'react';
import { Composition } from 'remotion';
import { Main } from './Main';
import { Cover, CoverWide } from './Cover';
import { DURATION, FPS, H, W } from './timeline';

export const RemotionRoot: React.FC = () => (
  <>
  <Composition id="Cover916" component={Cover} durationInFrames={1} fps={FPS} width={1080} height={1920} />
  <Composition id="Cover34" component={Cover} durationInFrames={1} fps={FPS} width={1080} height={1440} />
  <Composition id="Cover169" component={CoverWide} durationInFrames={1} fps={FPS} width={1920} height={1080} />
  <Composition id="Cover43" component={CoverWide} durationInFrames={1} fps={FPS} width={1440} height={1080} />
  <Composition id="GachaPromo" component={Main} durationInFrames={DURATION} fps={FPS} width={W} height={H} defaultProps={{ bgm: true }} />
  </>
);
