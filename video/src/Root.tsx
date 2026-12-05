import React from 'react';
import { Composition } from 'remotion';
import './index.css';
import { RoboKineticPresentation } from './RoboKineticPresentation';
import { TIMELINE, VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="RoboKineticPresentation"
      component={RoboKineticPresentation}
      durationInFrames={TIMELINE.totalFrames}
      fps={VIDEO_FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
    />
  );
};
