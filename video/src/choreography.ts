import { Easing, interpolate } from 'remotion';
import {
  clampPoseToWorkspace,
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

// Precompute Pick & Place 10 waypoints once using the real IK solver
const L1_DEF = 1.75;
const L2_DEF = 1.45;
const H_BASE = 0.60;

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

// Scene 3 IK Targets
const ikCart1 = inverseKinematics3DOF({ targetX: 1.95, targetY: 0.85, targetZ: 0.85, l1: L1_DEF, l2: L2_DEF, hBase: H_BASE, elbowConfig: 'up' });
const ikCart2 = inverseKinematics3DOF({ targetX: 1.55, targetY: -1.20, targetZ: 0.55, l1: L1_DEF, l2: L2_DEF, hBase: H_BASE, elbowConfig: 'up' });

// Scene 5 Overload IK pose & table-clamped pose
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

  let t1 = 0;
  let t2 = 100;
  let t3 = -120;
  let grip = 14;
  let l1 = L1_DEF;
  let l2 = L2_DEF;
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

  if (globalFrame < s2.startFrame) {
    // ================= SCENE 1: INTRO & HERO ORBIT =================
    activeSceneId = 'scene1';
    const f = globalFrame - s1.startFrame;
    const d = s1.durationInFrames;

    t1 = interpSeg(f, 0, d * 0.45, 0, 35) + (f > d * 0.45 ? interpSeg(f, d * 0.45, d, 0, -55) : 0);
    t2 = interpSeg(f, 0, d * 0.45, 100, 52) + (f > d * 0.45 ? interpSeg(f, d * 0.45, d, 0, 10) : 0);
    t3 = interpSeg(f, 0, d * 0.45, -120, -48) + (f > d * 0.45 ? interpSeg(f, d * 0.45, d, 0, -10) : 0);
    grip = interpSeg(f, d * 0.25, d * 0.55, 14, 28);

    const orbitAngle = interpolate(f, [0, d], [0.85, 1.38], { easing: ease });
    const camR = interpSeg(f, 0, d, 8.2, 7.2);
    cameraPos = [Math.cos(orbitAngle) * camR, interpSeg(f, 0, d, 4.1, 4.5), Math.sin(orbitAngle) * camR];
    cameraTarget = [0, 1.0, 0];
  } else if (globalFrame < s3.startFrame) {
    // ================= SCENE 2: 3 DOF + FORWARD KINEMATICS =================
    activeSceneId = 'scene2';
    const f = globalFrame - s2.startFrame;
    const d = s2.durationInFrames;

    // Smooth entry from Scene 1 end pose (-20, 62, -58)
    // Phase A (0..30%): J1 Base rotation demo
    // Phase B (30..58%): J2 Shoulder elevation demo
    // Phase C (58..82%): J3 Elbow flexion demo
    // Phase D (82..100%): Settle toward Cartesian entry pose
    if (f < d * 0.30) {
      t1 = interpSeg(f, 0, d * 0.14, -20, 55) + (f > d * 0.14 ? interpSeg(f, d * 0.14, d * 0.30, 0, -40) : 0);
      t2 = interpSeg(f, 0, d * 0.12, 62, 48);
      t3 = interpSeg(f, 0, d * 0.12, -58, -42);
    } else if (f < d * 0.58) {
      t1 = 15;
      t2 = interpSeg(f, d * 0.30, d * 0.44, 48, 22) + (f > d * 0.44 ? interpSeg(f, d * 0.44, d * 0.58, 0, 48) : 0);
      t3 = -42;
    } else if (f < d * 0.82) {
      t1 = 15;
      t2 = 70;
      t3 = interpSeg(f, d * 0.58, d * 0.70, -42, -12) + (f > d * 0.70 ? interpSeg(f, d * 0.70, d * 0.82, 0, -76) : 0);
    } else {
      t1 = interpSeg(f, d * 0.82, d, 15, 32);
      t2 = interpSeg(f, d * 0.82, d, 70, 56);
      t3 = interpSeg(f, d * 0.82, d, -88, -58);
    }
    grip = 24;
    cameraPos = interpVec3(f, 0, d, [5.4, 4.4, 6.2], [6.4, 3.8, 5.2]);
    cameraTarget = [0.6, 0.9, -0.2];
  } else if (globalFrame < s4.startFrame) {
    // ================= SCENE 3: CARTESIAN IK & OUT-OF-REACH GUARD =================
    activeSceneId = 'scene3';
    const f = globalFrame - s3.startFrame;
    const d = s3.durationInFrames;

    if (f < d * 0.38) {
      // Move smoothly to Target 1 (1.95, 0.85, 0.85)
      showTargetReticle = f > d * 0.06;
      targetReticlePos = [1.95, 0.85, 0.85];
      targetReticleValid = true;
      t1 = interpSeg(f, d * 0.10, d * 0.34, 32, ikCart1.theta1Deg);
      t2 = interpSeg(f, d * 0.10, d * 0.34, 56, ikCart1.theta2Deg);
      t3 = interpSeg(f, d * 0.10, d * 0.34, -58, ikCart1.theta3Deg);
    } else if (f < d * 0.72) {
      // Move smoothly to Target 2 (1.55, -1.20, 0.55)
      showTargetReticle = true;
      targetReticlePos = [1.55, -1.20, 0.55];
      targetReticleValid = true;
      t1 = interpSeg(f, d * 0.42, d * 0.66, ikCart1.theta1Deg, ikCart2.theta1Deg);
      t2 = interpSeg(f, d * 0.42, d * 0.66, ikCart1.theta2Deg, ikCart2.theta2Deg);
      t3 = interpSeg(f, d * 0.42, d * 0.66, ikCart1.theta3Deg, ikCart2.theta3Deg);
    } else {
      // Attempt out-of-reach point (3.10, 2.20, 0.25) -> rejected cleanly!
      showTargetReticle = true;
      targetReticlePos = [2.95, 1.95, 0.35];
      targetReticleValid = false;
      t1 = ikCart2.theta1Deg;
      t2 = ikCart2.theta2Deg;
      t3 = ikCart2.theta3Deg;
      if (f > d * 0.75) {
        safetyBanner = {
          type: 'error',
          message: 'Punto fuera de alcance (ρ > 3.20 m) — Movimiento rechazado sin NaN',
        };
      }
    }
    grip = 32;
    cameraPos = interpVec3(f, 0, d, [6.2, 4.2, 5.4], [5.8, 4.5, 6.2]);
    cameraTarget = [0.9, 0.6, 0.1];
  } else if (globalFrame < s5.startFrame) {
    // ================= SCENE 4: PICK & PLACE 10-STEP AUTONOMOUS ROUTINE =================
    activeSceneId = 'scene4';
    const f = globalFrame - s4.startFrame;
    const d = s4.durationInFrames;

    // Brief blend from Scene 3 end pose (ikCart2) into step 0
    const blendFrames = 32;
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

    // Dynamic camera gently tracking Zona Pick -> Overview -> Zona Place
    if (f < d * 0.45) {
      cameraPos = interpVec3(f, 0, d * 0.45, [5.8, 4.4, 6.0], [4.4, 3.2, 2.2]);
      cameraTarget = interpVec3(f, 0, d * 0.45, [0.8, 0.6, 0.0], [1.1, 0.45, -1.2]);
    } else if (f < d * 0.85) {
      cameraPos = interpVec3(f, d * 0.45, d * 0.85, [4.4, 3.2, 2.2], [4.8, 3.4, 4.6]);
      cameraTarget = interpVec3(f, d * 0.45, d * 0.85, [1.1, 0.45, -1.2], [1.1, 0.45, 1.1]);
    } else {
      cameraPos = interpVec3(f, d * 0.85, d, [4.8, 3.4, 4.6], [5.8, 4.2, 6.2]);
      cameraTarget = interpVec3(f, d * 0.85, d, [1.1, 0.45, 1.1], [0.5, 0.9, 0.0]);
    }
  } else if (globalFrame < s6.startFrame) {
    // ================= SCENE 5: PHYSICAL BOUNDARIES + REALISTIC TORQUE & OVERLOAD =================
    activeSceneId = 'scene5';
    const f = globalFrame - s5.startFrame;
    const d = s5.durationInFrames;
    cubeLocation = 'place';

    if (f < d * 0.36) {
      // Part A: Table boundary collision clamping demo
      // Try lowering J2 toward -20° at J3=-45° -> clampPoseToWorkspace stops it safely at table Z=0.12m!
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
      cameraPos = interpVec3(f, 0, d * 0.36, [5.8, 4.2, 6.2], [5.4, 2.4, 4.8]);
      cameraTarget = [1.0, 0.4, -0.3];
    } else if (f < d * 0.62) {
      // Part B1: Empty extension at long reach (amber precaution, NOT overload!)
      t1 = interpSeg(f, d * 0.36, d * 0.50, clampedTableEnd.theta1Deg, 10);
      t2 = interpSeg(f, d * 0.36, d * 0.50, clampedTableEnd.theta2Deg, 11);
      t3 = interpSeg(f, d * 0.36, d * 0.50, clampedTableEnd.theta3Deg, -9.5);
      grip = 14;
      payloadMass = 2.0;
      cubeLocation = 'place';
      cameraPos = interpVec3(f, d * 0.36, d * 0.62, [5.4, 2.4, 4.8], [5.6, 3.3, 5.6]);
      cameraTarget = [1.2, 0.8, 0];
    } else {
      // Part B2: Heavy cube (2kg -> 10kg) gripped at extended reach -> REAL OVERLOAD + 3D RED J2 GLOW!
      t1 = interpSeg(f, d * 0.62, d * 0.74, 10, ikOverloadPose.theta1Deg);
      t2 = interpSeg(f, d * 0.62, d * 0.74, 11, ikOverloadPose.theta2Deg);
      t3 = interpSeg(f, d * 0.62, d * 0.74, -9.5, ikOverloadPose.theta3Deg);
      grip = 29;
      cubeLocation = 'gripped';
      payloadMass = interpSeg(f, d * 0.68, d * 0.86, 2.0, 10.0);
      cameraPos = interpVec3(f, d * 0.62, d * 0.92, [5.6, 3.3, 5.6], [3.5, 2.2, 3.8]);
      cameraTarget = interpVec3(f, d * 0.62, d * 0.92, [1.2, 0.8, 0], [0.2, 0.75, -0.1]);
    }
  } else {
    // ================= SCENE 6: COMPLETED PROJECT & OUTRO =================
    activeSceneId = 'scene6';
    const f = globalFrame - s6.startFrame;
    const d = s6.durationInFrames;

    // Return gracefully from Scene 5 overload pose to dignified showcase pose
    t1 = interpSeg(f, 0, d * 0.45, ikOverloadPose.theta1Deg, 22);
    t2 = interpSeg(f, 0, d * 0.45, ikOverloadPose.theta2Deg, 58);
    t3 = interpSeg(f, 0, d * 0.45, ikOverloadPose.theta3Deg, -62);
    grip = 14;
    payloadMass = 2.0;
    cubeLocation = 'place';

    const orbit = interpolate(f, [0, d], [0.78, 1.25], { easing: ease });
    const camR = interpSeg(f, 0, d, 5.2, 7.6);
    cameraPos = [Math.cos(orbit) * camR, interpSeg(f, 0, d, 2.6, 4.4), Math.sin(orbit) * camR];
    cameraTarget = [0, 0.95, 0];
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
    telemetry,
  };
}
