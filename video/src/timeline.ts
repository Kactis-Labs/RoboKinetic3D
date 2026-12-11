import timingData from './narrationTiming.json';

export const VIDEO_FPS = timingData.fps;
export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const TRANSITION_FRAMES = 18; // 0.6s transición limpia entre escenas

export type SceneId =
  | 'scene1'
  | 'scene2'
  | 'scene3'
  | 'scene4'
  | 'scene5'
  | 'scene6'
  | 'scene7'
  | 'scene8';

export interface SceneWindow {
  id: SceneId;
  title: string;
  audioFile: string;
  leadInFrames: number;
  durationInFrames: number;
  startFrame: number;
  endFrame: number;
}

const orderedIds: SceneId[] = [
  'scene1',
  'scene2',
  'scene3',
  'scene4',
  'scene5',
  'scene6',
  'scene7',
  'scene8',
];

function buildTimeline(): { scenes: Record<SceneId, SceneWindow>; order: SceneWindow[]; totalFrames: number } {
  const scenes = {} as Record<SceneId, SceneWindow>;
  const order: SceneWindow[] = [];
  let cursor = 0;

  orderedIds.forEach((id, index) => {
    const raw = timingData.scenes[id];
    const startFrame = cursor;
    const endFrame = startFrame + raw.durationInFrames;
    const win: SceneWindow = {
      id,
      title: raw.title,
      audioFile: raw.audioFile,
      leadInFrames: raw.leadInFrames,
      durationInFrames: raw.durationInFrames,
      startFrame,
      endFrame,
    };
    scenes[id] = win;
    order.push(win);
    cursor = index < orderedIds.length - 1 ? endFrame - TRANSITION_FRAMES : endFrame;
  });

  return { scenes, order, totalFrames: cursor };
}

export const TIMELINE = buildTimeline();
