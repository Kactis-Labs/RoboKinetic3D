import React from 'react';
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Audio } from '@remotion/media';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadJetBrainsMono } from '@remotion/google-fonts/JetBrainsMono';
import { getRobotChoreographyAtFrame } from './choreography';
import { TIMELINE, TRANSITION_FRAMES } from './timeline';
import { RobotStage3D } from './components/RobotStage3D';
import {
  Scene1Overlay,
  Scene2Overlay,
  Scene3Overlay,
  Scene4Overlay,
  Scene5Overlay,
  Scene6Overlay,
} from './components/SceneOverlays';

const { fontFamily: fontSans } = loadInter('normal', {
  weights: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
});

const { fontFamily: fontMono } = loadJetBrainsMono('normal', {
  weights: ['500', '600', '700'],
  subsets: ['latin'],
});

export const RoboKineticPresentation: React.FC = () => {
  const frame = useCurrentFrame();
  const state = getRobotChoreographyAtFrame(frame);

  const progressPct = Math.min(100, Math.max(0, (frame / TIMELINE.totalFrames) * 100));

  const renderOverlay = (sceneId: string) => {
    switch (sceneId) {
      case 'scene1':
        return <Scene1Overlay state={state} fontSans={fontSans} fontMono={fontMono} />;
      case 'scene2':
        return <Scene2Overlay state={state} fontSans={fontSans} fontMono={fontMono} />;
      case 'scene3':
        return <Scene3Overlay state={state} fontSans={fontSans} fontMono={fontMono} />;
      case 'scene4':
        return <Scene4Overlay state={state} fontSans={fontSans} fontMono={fontMono} />;
      case 'scene5':
        return <Scene5Overlay state={state} fontSans={fontSans} fontMono={fontMono} />;
      case 'scene6':
        return <Scene6Overlay state={state} fontSans={fontSans} fontMono={fontMono} />;
      default:
        return null;
    }
  };

  return (
    <AbsoluteFill className="bg-[#0f172a] overflow-hidden">
      {/* Escena 3D persistente controlada frame a frame por useCurrentFrame() */}
      <AbsoluteFill>
        <RobotStage3D state={state} />
      </AbsoluteFill>

      {/* Capas de overlays HUD y pistas de narración sincronizadas */}
      <AbsoluteFill>
        <TransitionSeries>
          {TIMELINE.order.map((win, idx) => (
            <React.Fragment key={win.id}>
              <TransitionSeries.Sequence durationInFrames={win.durationInFrames}>
                <Sequence from={win.leadInFrames} layout="none">
                  <Audio src={staticFile(win.audioFile)} />
                </Sequence>
                {renderOverlay(win.id)}
              </TransitionSeries.Sequence>
              {idx < TIMELINE.order.length - 1 && (
                <TransitionSeries.Transition
                  presentation={fade()}
                  timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
                />
              )}
            </React.Fragment>
          ))}
        </TransitionSeries>
      </AbsoluteFill>

      {/* Barra sutil de progreso global */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#1e293b]/80 pointer-events-none">
        <div style={{ width: `${progressPct}%` }} className="h-full bg-[#ea580c]" />
      </div>
    </AbsoluteFill>
  );
};
