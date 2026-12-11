import { Easing, interpolate } from 'remotion';
import {
  clampPoseToWorkspace,
  forwardKinematics3DOF,
  getKinematicsTelemetry,
  inverseKinematics3DOF,
} from '../../src/kinematics.js';
import { TIMELINE } from './timeline';

export const PICK_ZONE = {
  x: 1.45,
  y: 1.55,
  zApproach: 0.75,
  zGrip: 0.18,
};

export const PLACE_ZONE = {
  x: 1.45,
  y: -1.55,
  zApproach: 0.75,
  zPlace: 0.18,
};

export interface TorqueTelemetry {
  massKg: number;
  activeCubeMassKg: number;
  gripperMassKg: number;
  tcpMassKg: number;
  link1MassKg: number;
  link2MassKg: number;
  totalSuspendedMassKg: number;
  isGripped: boolean;
  gravity: number;
  forceN: number;
  totalForceN: number;
  leverArmM: number;
  torqueLink1Nm: number;
  torqueLink2Nm: number;
  torqueTcpNm: number;
  torqueNm: number;
  maxReachM: number;
  safeTorqueLimitNm: number;
  reachRatio: number;
  torqueRatio: number;
  riskRatio: number;
  level: 'green' | 'amber' | 'red';
  isOverloaded: boolean;
  statusLabel: string;
}

export interface KinematicsTelemetry {
  direct: {
    resultX: string;
    resultY: string;
    resultZ: string;
    resultRGround: string;
    xRaw: number;
    yRaw: number;
    zRaw: number;
    rGroundRaw: number;
  };
  torque: TorqueTelemetry;
}

export interface RobotFrameState {
  theta1Deg: number;
  theta2Deg: number;
  theta3Deg: number;
  gripperAperture: number;
  l1: number;
  l2: number;
  hBase: number;
  payloadMass: number;
  cubeLocation: 'pick' | 'gripped' | 'place';
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  showTargetReticle: boolean;
  targetReticlePos: [number, number, number]; // [X_math, Y_math, Z_math]
  targetReticleValid: boolean;
  safetyBanner: null | { type: 'warning' | 'error' | 'overload'; message: string };
  pickPlaceStepIndex: number;
  pickPlaceStepName: string;
  activeSceneId: string;
  sceneLocalFrame: number;
  sceneDurationFrames: number;
  telemetry: KinematicsTelemetry;
}

const ease = Easing.inOut(Easing.cubic);

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function interpSeg(localFrame: number, startF: number, endF: number, from: number, to: number): number {
  return interpolate(localFrame, [startF, endF], [from, to], {
    easing: ease,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

function interpVec3(
  localFrame: number,
  startF: number,
  endF: number,
  from: [number, number, number],
  to: [number, number, number]
): [number, number, number] {
  return [
    interpSeg(localFrame, startF, endF, from[0], to[0]),
    interpSeg(localFrame, startF, endF, from[1], to[1]),
    interpSeg(localFrame, startF, endF, from[2], to[2]),
  ];
}

const L1_DEF = 1.75;
const L2_DEF = 1.45;
const H_BASE = 0.6;

const ikPickHigh = inverseKinematics3DOF({
  targetX: PICK_ZONE.x,
  targetY: PICK_ZONE.y,
  targetZ: PICK_ZONE.zApproach,
  l1: L1_DEF,
  l2: L2_DEF,
  hBase: H_BASE,
  elbowConfig: 'up',
});
const ikPickLow = inverseKinematics3DOF({
  targetX: PICK_ZONE.x,
  targetY: PICK_ZONE.y,
  targetZ: PICK_ZONE.zGrip,
  l1: L1_DEF,
  l2: L2_DEF,
  hBase: H_BASE,
  elbowConfig: 'up',
});
const ikPlaceHigh = inverseKinematics3DOF({
  targetX: PLACE_ZONE.x,
  targetY: PLACE_ZONE.y,
  targetZ: PLACE_ZONE.zApproach,
  l1: L1_DEF,
  l2: L2_DEF,
  hBase: H_BASE,
  elbowConfig: 'up',
});
const ikPlaceLow = inverseKinematics3DOF({
  targetX: PLACE_ZONE.x,
  targetY: PLACE_ZONE.y,
  targetZ: PLACE_ZONE.zPlace,
  l1: L1_DEF,
  l2: L2_DEF,
  hBase: H_BASE,
  elbowConfig: 'up',
});

export const PICK_PLACE_STEPS = [
  { name: 'Aproximación sobre Zona Carga', t1: ikPickHigh.theta1Deg, t2: ikPickHigh.theta2Deg, t3: ikPickHigh.theta3Deg, grip: 14, cube: 'pick' as const, weight: 1.4 },
  { name: 'Apertura de Pinza', t1: ikPickHigh.theta1Deg, t2: ikPickHigh.theta2Deg, t3: ikPickHigh.theta3Deg, grip: 38, cube: 'pick' as const, weight: 0.7 },
  { name: 'Descenso hacia el Cubo', t1: ikPickLow.theta1Deg, t2: ikPickLow.theta2Deg, t3: ikPickLow.theta3Deg, grip: 38, cube: 'pick' as const, weight: 1.1 },
  { name: 'Sujeción del Cubo (29 mm)', t1: ikPickLow.theta1Deg, t2: ikPickLow.theta2Deg, t3: ikPickLow.theta3Deg, grip: 29, cube: 'gripped' as const, weight: 0.8 },
  { name: 'Elevación de Despeje', t1: ikPickHigh.theta1Deg, t2: ikPickHigh.theta2Deg, t3: ikPickHigh.theta3Deg, grip: 29, cube: 'gripped' as const, weight: 1.0 },
  { name: 'Transporte sobre Pedestal', t1: ikPlaceHigh.theta1Deg, t2: ikPlaceHigh.theta2Deg, t3: ikPlaceHigh.theta3Deg, grip: 29, cube: 'gripped' as const, weight: 1.6 },
  { name: 'Descenso en Zona Descarga', t1: ikPlaceLow.theta1Deg, t2: ikPlaceLow.theta2Deg, t3: ikPlaceLow.theta3Deg, grip: 29, cube: 'gripped' as const, weight: 1.1 },
  { name: 'Liberación de la Pieza', t1: ikPlaceLow.theta1Deg, t2: ikPlaceLow.theta2Deg, t3: ikPlaceLow.theta3Deg, grip: 38, cube: 'place' as const, weight: 0.8 },
  { name: 'Ascenso de Despeje', t1: ikPlaceHigh.theta1Deg, t2: ikPlaceHigh.theta2Deg, t3: ikPlaceHigh.theta3Deg, grip: 38, cube: 'place' as const, weight: 1.0 },
  { name: 'Retorno a Posición Home', t1: 0, t2: 100, t3: -120, grip: 14, cube: 'place' as const, weight: 1.3 },
];

const ikCart1 = inverseKinematics3DOF({ targetX: 1.95, targetY: 0.85, targetZ: 0.85, l1: L1_DEF, l2: L2_DEF, hBase: H_BASE, elbowConfig: 'up' });
const ikCart2 = inverseKinematics3DOF({ targetX: 1.55, targetY: -1.2, targetZ: 0.55, l1: L1_DEF, l2: L2_DEF, hBase: H_BASE, elbowConfig: 'up' });

const ikOverloadPose = inverseKinematics3DOF({ targetX: 2.45, targetY: 0.65, targetZ: 0.85, l1: L1_DEF, l2: L2_DEF, hBase: H_BASE, elbowConfig: 'up' });
const clampedTableEnd = clampPoseToWorkspace(
  { theta1Deg: 25, theta2Deg: -14, theta3Deg: -45, l1: L1_DEF, l2: L2_DEF, hBase: H_BASE },
  { theta2Deg: 45, theta3Deg: -45 }
);

export function getRobotChoreographyAtFrame(globalFrame: number): RobotFrameState {
  const s1 = TIMELINE.scenes.scene1;
  const s2 = TIMELINE.scenes.scene2;
  const s3 = TIMELINE.scenes.scene3;
  const s4 = TIMELINE.scenes.scene4;
  const s5 = TIMELINE.scenes.scene5;
  const s6 = TIMELINE.scenes.scene6;
  const s7 = TIMELINE.scenes.scene7;
  const s8 = TIMELINE.scenes.scene8;

  let t1 = 0;
  let t2 = 100;
  let t3 = -120;
  let grip = 14;
  const l1 = L1_DEF;
  const l2 = L2_DEF;
  let payloadMass = 2.0;
  let cubeLocation: 'pick' | 'gripped' | 'place' = 'pick';
  let cameraPos: [number, number, number] = [5.8, 4.4, 6.8];
  let cameraTarget: [number, number, number] = [0, 0.9, 0];
  let showTargetReticle = false;
  let targetReticlePos: [number, number, number] = [1.95, 0.85, 0.85];
  let targetReticleValid = true;
  let safetyBanner: RobotFrameState['safetyBanner'] = null;
  let pickPlaceStepIndex = 0;
  let pickPlaceStepName = PICK_PLACE_STEPS[0].name;
  let activeSceneId = 'scene1';
  let sceneLocalFrame = 0;
  let sceneDurationFrames = s1.durationInFrames;

  if (globalFrame < s2.startFrame) {
    // ================= SCENE 1: INTRO & HERO ZOOM =================
    activeSceneId = 'scene1';
    const f = globalFrame - s1.startFrame;
    const d = s1.durationInFrames;
    sceneLocalFrame = f;
    sceneDurationFrames = d;

    t1 = interpSeg(f, 0, d * 0.45, 0, 35) + (f > d * 0.45 ? interpSeg(f, d * 0.45, d, 0, -55) : 0);
    t2 = interpSeg(f, 0, d * 0.45, 100, 52) + (f > d * 0.45 ? interpSeg(f, d * 0.45, d, 0, 10) : 0);
    t3 = interpSeg(f, 0, d * 0.45, -120, -48) + (f > d * 0.45 ? interpSeg(f, d * 0.45, d, 0, -10) : 0);
    grip = interpSeg(f, d * 0.25, d * 0.55, 14, 28);

    const orbitAngle = interpolate(f, [0, d], [0.82, 1.32], { easing: ease });
    const camR = interpSeg(f, 0, d, 8.2, 5.8);
    cameraPos = [Math.cos(orbitAngle) * camR, interpSeg(f, 0, d, 4.1, 3.2), Math.sin(orbitAngle) * camR];
    cameraTarget = interpVec3(f, 0, d, [0, 0.95, 0], [-0.4, 0.95, 0]);
  } else if (globalFrame < s3.startFrame) {
    // ================= SCENE 2: ZOOM EN CADA ARTICULACIÓN (J1 -> J2 -> J3 -> PISO XYZ) =================
    activeSceneId = 'scene2';
    const f = globalFrame - s2.startFrame;
    const d = s2.durationInFrames;
    sceneLocalFrame = f;
    sceneDurationFrames = d;

    if (f < d * 0.34) {
      // Zoom a Base J1 girando
      t1 = interpSeg(f, 0, d * 0.16, -20, 55) + (f > d * 0.16 ? interpSeg(f, d * 0.16, d * 0.34, 0, -40) : 0);
      t2 = interpSeg(f, 0, d * 0.14, 62, 52);
      t3 = interpSeg(f, 0, d * 0.14, -58, -46);
      cameraPos = interpVec3(f, 0, d * 0.14, [4.2, 2.8, 4.4], [2.4, 1.35, 2.5]);
      cameraTarget = interpVec3(f, 0, d * 0.14, [-0.2, 0.8, 0], [-0.25, 0.36, 0]);
    } else if (f < d * 0.56) {
      // Zoom al Hombro J2 elevando el brazo
      t1 = 15;
      t2 = interpSeg(f, d * 0.34, d * 0.46, 52, 24) + (f > d * 0.46 ? interpSeg(f, d * 0.46, d * 0.56, 0, 46) : 0);
      t3 = -46;
      cameraPos = interpVec3(f, d * 0.34, d * 0.42, [2.4, 1.35, 2.5], [2.5, 1.55, 2.5]);
      cameraTarget = interpVec3(f, d * 0.34, d * 0.42, [-0.25, 0.36, 0], [-0.15, 0.68, 0]);
    } else if (f < d * 0.78) {
      // Zoom al Codo J3 extendiendo el antebrazo
      t1 = 15;
      t2 = 70;
      t3 = interpSeg(f, d * 0.56, d * 0.67, -46, -12) + (f > d * 0.67 ? interpSeg(f, d * 0.67, d * 0.78, 0, -76) : 0);
      const fkElbow = forwardKinematics3DOF({ theta1Deg: t1, theta2Deg: t2, theta3Deg: t3, l1, l2, hBase: H_BASE }) as unknown as {
        elbow: { x: number; y: number; z: number };
      };
      const ex = fkElbow.elbow.x;
      const ey = fkElbow.elbow.z;
      const ez = -fkElbow.elbow.y;
      cameraPos = interpVec3(f, d * 0.56, d * 0.63, [2.5, 1.55, 2.5], [ex + 1.55, ey + 0.65, ez + 1.85]);
      cameraTarget = interpVec3(f, d * 0.56, d * 0.63, [-0.15, 0.68, 0], [ex - 0.15, ey, ez]);
    } else {
      // Pull-back elegante hacia la mesa mostrando las líneas guía X, Y, Z en el suelo
      t1 = interpSeg(f, d * 0.78, d, 15, 32);
      t2 = interpSeg(f, d * 0.78, d, 70, 56);
      t3 = interpSeg(f, d * 0.78, d, -88, -58);
      cameraPos = interpVec3(f, d * 0.78, d * 0.88, [2.2, 2.7, 1.8], [4.6, 3.7, 4.7]);
      cameraTarget = interpVec3(f, d * 0.78, d * 0.88, [0.5, 2.0, -0.2], [0.65, 0.55, -0.35]);
    }
    grip = 24;
  } else if (globalFrame < s4.startFrame) {
    // ================= SCENE 3: CONTROL CARTESIANO IK + ZOOMS AL OBJETIVO =================
    activeSceneId = 'scene3';
    const f = globalFrame - s3.startFrame;
    const d = s3.durationInFrames;
    sceneLocalFrame = f;
    sceneDurationFrames = d;

    if (f < d * 0.40) {
      showTargetReticle = f > d * 0.06;
      targetReticlePos = [1.95, 0.85, 0.85];
      targetReticleValid = true;
      t1 = interpSeg(f, d * 0.12, d * 0.36, 32, ikCart1.theta1Deg);
      t2 = interpSeg(f, d * 0.12, d * 0.36, 56, ikCart1.theta2Deg);
      t3 = interpSeg(f, d * 0.12, d * 0.36, -58, ikCart1.theta3Deg);
      cameraPos = interpVec3(f, 0, d * 0.36, [4.6, 3.7, 4.7], [4.3, 2.5, 2.4]);
      cameraTarget = interpVec3(f, 0, d * 0.36, [0.65, 0.55, -0.35], [1.2, 0.85, -0.65]);
    } else if (f < d * 0.72) {
      showTargetReticle = true;
      targetReticlePos = [1.55, -1.2, 0.55];
      targetReticleValid = true;
      t1 = interpSeg(f, d * 0.44, d * 0.67, ikCart1.theta1Deg, ikCart2.theta1Deg);
      t2 = interpSeg(f, d * 0.44, d * 0.67, ikCart1.theta2Deg, ikCart2.theta2Deg);
      t3 = interpSeg(f, d * 0.44, d * 0.67, ikCart1.theta3Deg, ikCart2.theta3Deg);
      cameraPos = interpVec3(f, d * 0.40, d * 0.68, [4.3, 2.5, 2.4], [4.1, 2.4, 3.8]);
      cameraTarget = interpVec3(f, d * 0.40, d * 0.68, [1.2, 0.85, -0.65], [1.0, 0.65, 0.8]);
    } else {
      showTargetReticle = true;
      targetReticlePos = [2.95, 1.95, 0.35];
      targetReticleValid = false;
      t1 = ikCart2.theta1Deg;
      t2 = ikCart2.theta2Deg;
      t3 = ikCart2.theta3Deg;
      if (f > d * 0.74) {
        safetyBanner = {
          type: 'error',
          message: 'Punto fuera de alcance (ρ > 3.20 m) — Movimiento rechazado sin NaN',
        };
      }
      cameraPos = interpVec3(f, d * 0.72, d * 0.84, [4.1, 2.4, 3.8], [5.8, 4.0, 4.6]);
      cameraTarget = interpVec3(f, d * 0.72, d * 0.84, [1.0, 0.65, 0.8], [1.6, 0.45, -0.9]);
    }
    grip = 32;
  } else if (globalFrame < s5.startFrame) {
    // ================= SCENE 4: PICK & PLACE CON MACRO ZOOM AL AGARRE Y DEPÓSITO =================
    activeSceneId = 'scene4';
    const f = globalFrame - s4.startFrame;
    const d = s4.durationInFrames;
    sceneLocalFrame = f;
    sceneDurationFrames = d;

    const blendFrames = 28;
    if (f < blendFrames) {
      const p0 = PICK_PLACE_STEPS[0];
      t1 = interpSeg(f, 0, blendFrames, ikCart2.theta1Deg, p0.t1);
      t2 = interpSeg(f, 0, blendFrames, ikCart2.theta2Deg, p0.t2);
      t3 = interpSeg(f, 0, blendFrames, ikCart2.theta3Deg, p0.t3);
      grip = interpSeg(f, 0, blendFrames, 32, p0.grip);
      cubeLocation = 'pick';
      pickPlaceStepIndex = 0;
      pickPlaceStepName = p0.name;
    } else {
      const routineSpan = d - blendFrames;
      const totalWeight = PICK_PLACE_STEPS.reduce((acc, s) => acc + s.weight, 0);
      const rf = f - blendFrames;

      let acc = 0;
      let foundIdx = PICK_PLACE_STEPS.length - 1;
      let localProgress = 1;

      for (let i = 0; i < PICK_PLACE_STEPS.length; i++) {
        const stepDur = (PICK_PLACE_STEPS[i].weight / totalWeight) * routineSpan;
        if (rf <= acc + stepDur || i === PICK_PLACE_STEPS.length - 1) {
          foundIdx = i;
          localProgress = Math.min(1, Math.max(0, (rf - acc) / Math.max(1, stepDur)));
          break;
        }
        acc += stepDur;
      }

      const prevStep =
        foundIdx === 0
          ? { t1: PICK_PLACE_STEPS[0].t1, t2: PICK_PLACE_STEPS[0].t2, t3: PICK_PLACE_STEPS[0].t3, grip: PICK_PLACE_STEPS[0].grip }
          : PICK_PLACE_STEPS[foundIdx - 1];
      const curStep = PICK_PLACE_STEPS[foundIdx];
      const e = ease(localProgress);

      t1 = lerp(prevStep.t1, curStep.t1, e);
      t2 = lerp(prevStep.t2, curStep.t2, e);
      t3 = lerp(prevStep.t3, curStep.t3, e);
      grip = lerp(prevStep.grip, curStep.grip, e);
      cubeLocation = curStep.cube;
      pickPlaceStepIndex = foundIdx;
      pickPlaceStepName = curStep.name;
    }

    // Macro zoom al agarre en Zona Pick -> seguimiento sobre pedestal -> macro zoom a Zona Place
    if (f < d * 0.22) {
      cameraPos = interpVec3(f, 0, d * 0.22, [5.4, 3.8, 4.8], [3.15, 1.45, -0.35]);
      cameraTarget = interpVec3(f, 0, d * 0.22, [1.0, 0.5, -0.8], [1.35, 0.35, -1.55]);
    } else if (f < d * 0.44) {
      // Macro fijo sobre Zona Pick mientras abre pinza, baja y agarra el cubo
      cameraPos = [3.15, 1.45, -0.35];
      cameraTarget = [1.35, 0.35, -1.55];
    } else if (f < d * 0.68) {
      // Alejamiento elegante siguiendo el arco por encima del pedestal
      cameraPos = interpVec3(f, d * 0.44, d * 0.68, [3.15, 1.45, -0.35], [4.8, 3.1, 3.6]);
      cameraTarget = interpVec3(f, d * 0.44, d * 0.68, [1.35, 0.35, -1.55], [1.1, 0.65, 0.8]);
    } else if (f < d * 0.88) {
      // Macro zoom a Zona Place durante descenso y liberación
      cameraPos = interpVec3(f, d * 0.68, d * 0.78, [4.8, 3.1, 3.6], [3.15, 1.45, 2.75]);
      cameraTarget = interpVec3(f, d * 0.68, d * 0.78, [1.1, 0.65, 0.8], [1.35, 0.32, 1.55]);
    } else {
      cameraPos = interpVec3(f, d * 0.88, d, [3.15, 1.45, 2.75], [5.4, 3.4, 5.2]);
      cameraTarget = interpVec3(f, d * 0.88, d, [1.35, 0.32, 1.55], [0.6, 0.8, 0.0]);
    }
  } else if (globalFrame < s6.startFrame) {
    // ================= SCENE 5: ZOOM A FRONTERA DE MESA -> EXTENSIÓN -> ZOOM AL SERVO J2 EN SOBRECARGA =================
    activeSceneId = 'scene5';
    const f = globalFrame - s5.startFrame;
    const d = s5.durationInFrames;
    sceneLocalFrame = f;
    sceneDurationFrames = d;
    cubeLocation = 'place';

    if (f < d * 0.36) {
      // Part A: Low-angle macro zoom near the table boundary (Z = 0.12 m)
      const rawT1 = interpSeg(f, 0, d * 0.16, 0, 25);
      const rawT2 = interpSeg(f, 0, d * 0.24, 100, -14);
      const rawT3 = interpSeg(f, 0, d * 0.24, -120, -45);
      const clamped = clampPoseToWorkspace(
        { theta1Deg: rawT1, theta2Deg: rawT2, theta3Deg: rawT3, l1, l2, hBase: H_BASE },
        { theta2Deg: 45, theta3Deg: -45 }
      );
      t1 = clamped.theta1Deg;
      t2 = clamped.theta2Deg;
      t3 = clamped.theta3Deg;
      grip = 24;
      if (clamped.clamped && clamped.message) {
        safetyBanner = { type: 'warning', message: clamped.message };
      }
      cameraPos = interpVec3(f, 0, d * 0.22, [5.4, 3.4, 5.2], [3.9, 0.95, 2.0]);
      cameraTarget = interpVec3(f, 0, d * 0.22, [0.6, 0.8, 0.0], [1.65, 0.28, -0.75]);
    } else if (f < d * 0.62) {
      // Part B1: Empty extension at long reach (amber precaution, NOT overload!)
      t1 = interpSeg(f, d * 0.36, d * 0.50, clampedTableEnd.theta1Deg, 10);
      t2 = interpSeg(f, d * 0.36, d * 0.50, clampedTableEnd.theta2Deg, 11);
      t3 = interpSeg(f, d * 0.36, d * 0.50, clampedTableEnd.theta3Deg, -9.5);
      grip = 14;
      payloadMass = 2.0;
      cubeLocation = 'place';
      cameraPos = interpVec3(f, d * 0.36, d * 0.55, [3.9, 0.95, 2.0], [5.4, 2.9, 5.2]);
      cameraTarget = interpVec3(f, d * 0.36, d * 0.55, [1.65, 0.28, -0.75], [1.1, 0.8, 0]);
    } else {
      // Part B2: Heavy cube (2kg -> 10kg) gripped -> TIGHT ZOOM RIGHT ONTO J2 SHOULDER SERVO GLOWING RED!
      t1 = interpSeg(f, d * 0.62, d * 0.72, 10, ikOverloadPose.theta1Deg);
      t2 = interpSeg(f, d * 0.62, d * 0.72, 11, ikOverloadPose.theta2Deg);
      t3 = interpSeg(f, d * 0.62, d * 0.72, -9.5, ikOverloadPose.theta3Deg);
      grip = 29;
      cubeLocation = 'gripped';
      payloadMass = interpSeg(f, d * 0.68, d * 0.84, 2.0, 10.0);
      cameraPos = interpVec3(f, d * 0.64, d * 0.88, [5.4, 2.9, 5.2], [1.85, 1.15, 2.15]);
      cameraTarget = interpVec3(f, d * 0.64, d * 0.88, [1.1, 0.8, 0], [-0.1, 0.65, 0]);
    }
  } else if (globalFrame < s8.startFrame) {
    // ================= SCENE 6 & 7: PANTALLAS 2D (ANTIGRAVITY IDE + WEB VISTA CLARA) =================
    const inScene7 = globalFrame >= s7.startFrame;
    const win = inScene7 ? s7 : s6;
    activeSceneId = win.id;
    const f = globalFrame - win.startFrame;
    const d = win.durationInFrames;
    sceneLocalFrame = f;
    sceneDurationFrames = d;

    t1 = inScene7 ? 24 : interpSeg(f, 0, d * 0.35, ikOverloadPose.theta1Deg, 24);
    t2 = inScene7 ? 56 : interpSeg(f, 0, d * 0.35, ikOverloadPose.theta2Deg, 56);
    t3 = inScene7 ? -60 : interpSeg(f, 0, d * 0.35, ikOverloadPose.theta3Deg, -60);
    grip = 18;
    payloadMass = 2.0;
    cubeLocation = 'place';
    cameraPos = [4.6, 2.75, 4.4];
    cameraTarget = [1.05, 0.85, -0.35];
  } else {
    // ================= SCENE 8: CIERRE HERO 3D A LA IZQUIERDA + TARJETA QR A LA DERECHA =================
    activeSceneId = 'scene8';
    const f = globalFrame - s8.startFrame;
    const d = s8.durationInFrames;
    sceneLocalFrame = f;
    sceneDurationFrames = d;

    t1 = interpSeg(f, 0, d * 0.65, 24, 38);
    t2 = interpSeg(f, 0, d * 0.65, 56, 50);
    t3 = interpSeg(f, 0, d * 0.65, -60, -52);
    grip = interpSeg(f, d * 0.25, d * 0.65, 18, 28);
    payloadMass = 2.0;
    cubeLocation = 'place';

    const orbit = interpolate(f, [0, d], [0.76, 1.15], { easing: ease });
    const camR = interpSeg(f, 0, d, 4.9, 6.4);
    cameraPos = [Math.cos(orbit) * camR, interpSeg(f, 0, d, 2.7, 3.6), Math.sin(orbit) * camR];
    // Shift camera target slightly right so the robot sits comfortably on the left side beside the QR card
    cameraTarget = interpVec3(f, 0, d * 0.5, [1.05, 0.85, -0.35], [1.15, 0.8, -0.55]);
  }

  const telemetry = getKinematicsTelemetry({
    theta1Deg: t1,
    theta2Deg: t2,
    theta3Deg: t3,
    l1,
    l2,
    hBase: H_BASE,
    payloadMassKg: payloadMass,
    isGripped: cubeLocation === 'gripped',
  }) as unknown as KinematicsTelemetry;

  if (activeSceneId === 'scene5' && telemetry.torque?.isOverloaded) {
    safetyBanner = {
      type: 'overload',
      message: `Sobrecarga en Servo Hombro (J2): ${telemetry.torque.torqueNm.toFixed(1)} N·m`,
    };
  }

  return {
    theta1Deg: t1,
    theta2Deg: t2,
    theta3Deg: t3,
    gripperAperture: grip,
    l1,
    l2,
    hBase: H_BASE,
    payloadMass,
    cubeLocation,
    cameraPos,
    cameraTarget,
    showTargetReticle,
    targetReticlePos,
    targetReticleValid,
    safetyBanner,
    pickPlaceStepIndex,
    pickPlaceStepName,
    activeSceneId,
    sceneLocalFrame,
    sceneDurationFrames,
    telemetry,
  };
}
