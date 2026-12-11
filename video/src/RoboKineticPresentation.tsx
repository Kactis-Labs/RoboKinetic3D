import React from 'react';
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Audio } from '@remotion/media';
import { TransitionPresentation, TransitionSeries, springTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { wipe } from '@remotion/transitions/wipe';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadJetBrainsMono } from '@remotion/google-fonts/JetBrainsMono';
import { getRobotChoreographyAtFrame } from './choreography';
import { SceneWindow, TIMELINE, TRANSITION_FRAMES } from './timeline';
import { RobotStage3D } from './components/RobotStage3D';
import {
  Scene1Overlay,
  Scene2Overlay,
  Scene3Overlay,
  Scene4Overlay,
  Scene5Overlay,
  Scene6Overlay,
  Scene7Overlay,
  Scene8Overlay,
} from './components/SceneOverlays';

const { fontFamily: fontSans } = loadInter('normal', {
  weights: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
});

const { fontFamily: fontMono } = loadJetBrainsMono('normal', {
  weights: ['500', '600', '700'],
  subsets: ['latin'],
});

const getSceneTransition = (index: number): TransitionPresentation<Record<string, unknown>> => {
  switch (index) {
    case 0:
      return wipe({ direction: 'from-left' }) as unknown as TransitionPresentation<Record<string, unknown>>;
    case 1:
      return slide({ direction: 'from-right' }) as unknown as TransitionPresentation<Record<string, unknown>>;
    case 2:
      return wipe({ direction: 'from-bottom' }) as unknown as TransitionPresentation<Record<string, unknown>>;
    case 3:
      return slide({ direction: 'from-left' }) as unknown as TransitionPresentation<Record<string, unknown>>;
    case 4:
      return wipe({ direction: 'from-right' }) as unknown as TransitionPresentation<Record<string, unknown>>;
    case 5:
      return slide({ direction: 'from-right' }) as unknown as TransitionPresentation<Record<string, unknown>>;
    default:
      return fade() as unknown as TransitionPresentation<Record<string, unknown>>;
  }
};

// Isolated frame-subscriber so <TransitionSeries> and <Audio> never re-render on every frame
const PersistentRobotStage: React.FC = () => {
  const frame = useCurrentFrame();
  const state = getRobotChoreographyAtFrame(frame);
  return <RobotStage3D state={state} />;
};

const GlobalProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const progressPct = Math.min(100, Math.max(0, (frame / TIMELINE.totalFrames) * 100));
  return (
    <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#1e293b]/80 pointer-events-none">
      <div style={{ width: `${progressPct}%` }} className="h-full bg-[#ea580c]" />
    </div>
  );
};

const renderSceneOverlay = (win: SceneWindow) => {
  switch (win.id) {
    case 'scene1':
      return <Scene1Overlay startFrame={win.startFrame} fontSans={fontSans} fontMono={fontMono} />;
    case 'scene2':
      return <Scene2Overlay startFrame={win.startFrame} fontSans={fontSans} fontMono={fontMono} />;
    case 'scene3':
      return <Scene3Overlay startFrame={win.startFrame} fontSans={fontSans} fontMono={fontMono} />;
    case 'scene4':
      return <Scene4Overlay startFrame={win.startFrame} fontSans={fontSans} fontMono={fontMono} />;
    case 'scene5':
      return <Scene5Overlay startFrame={win.startFrame} fontSans={fontSans} fontMono={fontMono} />;
    case 'scene6':
      return <Scene6Overlay startFrame={win.startFrame} fontSans={fontSans} fontMono={fontMono} />;
    case 'scene7':
      return <Scene7Overlay startFrame={win.startFrame} fontSans={fontSans} fontMono={fontMono} />;
    case 'scene8':
      return <Scene8Overlay startFrame={win.startFrame} fontSans={fontSans} fontMono={fontMono} />;
    default:
      return null;
  }
};

export const RoboKineticPresentation: React.FC = () => {
  const s2d = TIMELINE.scenes.scene2.durationInFrames;
  const s3d = TIMELINE.scenes.scene3.durationInFrames;
  const s4d = TIMELINE.scenes.scene4.durationInFrames;
  const s6d = TIMELINE.scenes.scene6.durationInFrames;
  const s7d = TIMELINE.scenes.scene7.durationInFrames;

  return (
    <AbsoluteFill className="bg-[#0f172a] overflow-hidden">
      {/* Escena 3D persistente aislada */}
      <AbsoluteFill>
        <PersistentRobotStage />
      </AbsoluteFill>

      {/* Capas HUD, narración, SFX y transiciones limpias GPU (sin HtmlInCanvas motionBlur para evitar parpadeos sobre WebGL) */}
      <AbsoluteFill>
        <TransitionSeries>
          {TIMELINE.order.map((win, idx) => (
            <React.Fragment key={win.id}>
              <TransitionSeries.Sequence name={win.title} durationInFrames={win.durationInFrames}>
                <Sequence name={`Voz · ${win.title}`} from={win.leadInFrames} layout="none">
                  <Audio src={staticFile(win.audioFile)} />
                </Sequence>

                {/* SFX sutil de transición de entrada en escenas 2..6 */}
                {idx > 0 && (
                  <Sequence name={`SFX Whoosh ${idx + 1}`} from={0} durationInFrames={25} layout="none">
                    <Audio src={staticFile('sfx/whoosh.wav')} volume={0.14} />
                  </Sequence>
                )}

                {/* SFX sutiles de foco de articulación en Escena 2 */}
                {win.id === 'scene2' && (
                  <>
                    <Sequence name="SFX Focus J2" from={Math.floor(s2d * 0.34)} durationInFrames={18} layout="none">
                      <Audio src={staticFile('sfx/switch.wav')} volume={0.14} />
                    </Sequence>
                    <Sequence name="SFX Focus J3" from={Math.floor(s2d * 0.56)} durationInFrames={18} layout="none">
                      <Audio src={staticFile('sfx/switch.wav')} volume={0.14} />
                    </Sequence>
                    <Sequence name="SFX Focus XYZ" from={Math.floor(s2d * 0.78)} durationInFrames={18} layout="none">
                      <Audio src={staticFile('sfx/switch.wav')} volume={0.14} />
                    </Sequence>
                  </>
                )}

                {/* SFX de clic en "Mover a Coordenada" en Escena 3 */}
                {win.id === 'scene3' && (
                  <>
                    <Sequence name="SFX Click IK 1" from={Math.floor(s3d * 0.08)} durationInFrames={15} layout="none">
                      <Audio src={staticFile('sfx/mouse-click.wav')} volume={0.18} />
                    </Sequence>
                    <Sequence name="SFX Click IK 2" from={Math.floor(s3d * 0.4)} durationInFrames={15} layout="none">
                      <Audio src={staticFile('sfx/mouse-click.wav')} volume={0.18} />
                    </Sequence>
                    <Sequence name="SFX Click IK 3" from={Math.floor(s3d * 0.72)} durationInFrames={15} layout="none">
                      <Audio src={staticFile('sfx/mouse-click.wav')} volume={0.18} />
                    </Sequence>
                  </>
                )}

                {/* SFX sutil al depositar el cubo en Zona Descarga (Escena 4) */}
                {win.id === 'scene4' && (
                  <Sequence name="SFX Place Ding" from={Math.floor(s4d * 0.75)} durationInFrames={24} layout="none">
                    <Audio src={staticFile('sfx/ding.wav')} volume={0.14} />
                  </Sequence>
                )}

                {/* SFX de cambio de pilar arquitectónico en Escena 6 */}
                {win.id === 'scene6' && (
                  <>
                    <Sequence name="SFX Stack Web" from={Math.floor(s6d * 0.38)} durationInFrames={18} layout="none">
                      <Audio src={staticFile('sfx/switch.wav')} volume={0.14} />
                    </Sequence>
                    <Sequence name="SFX Stack Math" from={Math.floor(s6d * 0.68)} durationInFrames={18} layout="none">
                      <Audio src={staticFile('sfx/switch.wav')} volume={0.14} />
                    </Sequence>
                  </>
                )}

                {/* SFX de recorrido por módulos de la web en Escena 7 */}
                {win.id === 'scene7' && (
                  <>
                    <Sequence name="SFX Web Sliders" from={Math.floor(s7d * 0.28)} durationInFrames={15} layout="none">
                      <Audio src={staticFile('sfx/mouse-click.wav')} volume={0.16} />
                    </Sequence>
                    <Sequence name="SFX Web PickPlace" from={Math.floor(s7d * 0.52)} durationInFrames={15} layout="none">
                      <Audio src={staticFile('sfx/switch.wav')} volume={0.14} />
                    </Sequence>
                    <Sequence name="SFX Web Math" from={Math.floor(s7d * 0.76)} durationInFrames={15} layout="none">
                      <Audio src={staticFile('sfx/switch.wav')} volume={0.14} />
                    </Sequence>
                  </>
                )}

                {renderSceneOverlay(win)}
              </TransitionSeries.Sequence>

              {idx < TIMELINE.order.length - 1 && (
                <TransitionSeries.Transition
                  presentation={getSceneTransition(idx)}
                  timing={springTiming({
                    config: { damping: 200 },
                    durationInFrames: TRANSITION_FRAMES,
                  })}
                />
              )}
            </React.Fragment>
          ))}
        </TransitionSeries>
      </AbsoluteFill>

      <GlobalProgressBar />
    </AbsoluteFill>
  );
};
