import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useVideoConfig } from 'remotion';
import { degToRad } from '../../../src/kinematics.js';
import { PICK_ZONE, PLACE_ZONE, RobotFrameState } from '../choreography';

function CameraRig({
  position,
  target,
}: {
  position: [number, number, number];
  target: [number, number, number];
}) {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(position[0], position[1], position[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateProjectionMatrix();
  }, [camera, position, target]);
  return null;
}

function createFloorZoneCanvasTexture(zoneText: string, subText: string, accentColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  ctx.beginPath();
  ctx.arc(256, 256, 236, 0, Math.PI * 2);
  ctx.fillStyle = '#1e242d';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(256, 256, 230, 0, Math.PI * 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 256, 185, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#334155';
  ctx.stroke();

  const halfBox = 75;
  const bracketLen = 26;
  const left = 256 - halfBox;
  const right = 256 + halfBox;
  const top = 256 - halfBox;
  const bottom = 256 + halfBox;

  ctx.lineWidth = 4;
  ctx.strokeStyle = accentColor;
  ctx.lineCap = 'square';

  ctx.beginPath();
  ctx.moveTo(left, top + bracketLen);
  ctx.lineTo(left, top);
  ctx.lineTo(left + bracketLen, top);
  ctx.moveTo(right - bracketLen, top);
  ctx.lineTo(right, top);
  ctx.lineTo(right, top + bracketLen);
  ctx.moveTo(left, bottom - bracketLen);
  ctx.lineTo(left, bottom);
  ctx.lineTo(left + bracketLen, bottom);
  ctx.moveTo(right - bracketLen, bottom);
  ctx.lineTo(right, bottom);
  ctx.lineTo(right, bottom - bracketLen);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(256 - 14, 256);
  ctx.lineTo(256 + 14, 256);
  ctx.moveTo(256, 256 - 14);
  ctx.lineTo(256, 256 + 14);
  ctx.stroke();

  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(zoneText, 256, 305);

  ctx.font = '600 15px sans-serif';
  ctx.fillStyle = accentColor;
  ctx.fillText(subText, 256, 335);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

function BoltedJointCap({
  radius,
  thickness,
  position,
  rotation,
  matBody,
  matCap,
  matBolt,
}: {
  radius: number;
  thickness: number;
  position: [number, number, number];
  rotation: [number, number, number];
  matBody: THREE.Material;
  matCap: THREE.Material;
  matBolt: THREE.Material;
}) {
  const bolts = useMemo(() => {
    const arr: [number, number][] = [];
    const r = radius * 0.86;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      arr.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return arr;
  }, [radius]);

  return (
    <group position={position} rotation={rotation}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={matBody} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 1.03, thickness, 32]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={matCap} castShadow>
        <cylinderGeometry args={[radius * 0.72, radius * 0.72, thickness + 0.014, 28]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={matBody}>
        <cylinderGeometry args={[radius * 0.36, radius * 0.36, thickness + 0.022, 24]} />
      </mesh>
      {bolts.map(([bx, by], idx) => (
        <mesh key={idx} position={[bx, by, 0]} rotation={[Math.PI / 2, 0, 0]} material={matBolt}>
          <cylinderGeometry args={[radius * 0.065, radius * 0.065, thickness + 0.02, 8]} />
        </mesh>
      ))}
    </group>
  );
}

function ArticulatedFinger({
  isLeft,
  openAngle,
  matBody,
  matAccent,
  matPad,
  matCap,
  matHorn,
}: {
  isLeft: boolean;
  openAngle: number;
  matBody: THREE.Material;
  matAccent: THREE.Material;
  matPad: THREE.Material;
  matCap: THREE.Material;
  matHorn: THREE.Material;
}) {
  const zSign = isLeft ? 1 : -1;
  const teeth = useMemo(() => Array.from({ length: 7 }, (_, t) => 0.01 + (t / 6) * 0.2), []);

  return (
    <group position={[0.28, 0, zSign * 0.26]} rotation={[0, isLeft ? -openAngle : openAngle, 0]}>
      <mesh material={matHorn}>
        <cylinderGeometry args={[0.035, 0.035, 0.09, 16]} />
      </mesh>
      <mesh position={[0.08, 0.045, -zSign * 0.01]} rotation={[0, 0, 0.06]} material={matAccent} castShadow>
        <boxGeometry args={[0.18, 0.065, 0.04]} />
      </mesh>
      <mesh position={[0.07, -0.045, -zSign * 0.01]} rotation={[0, 0, -0.05]} material={matAccent} castShadow>
        <boxGeometry args={[0.17, 0.055, 0.04]} />
      </mesh>
      <mesh position={[0.16, 0, -zSign * 0.02]} material={matBody} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.08, 16]} />
      </mesh>
      <group position={[0.16, 0, -zSign * 0.02]}>
        <mesh position={[0.13, 0, 0]} material={matAccent} castShadow>
          <boxGeometry args={[0.26, 0.095, 0.045]} />
        </mesh>
        <mesh position={[0.25, 0, -zSign * 0.035]} rotation={[0, -zSign * 0.45, 0]} material={matAccent} castShadow>
          <boxGeometry args={[0.06, 0.09, 0.055]} />
        </mesh>
        <mesh position={[0.11, 0, -zSign * 0.069]} material={matPad}>
          <boxGeometry args={[0.22, 0.088, 0.022]} />
        </mesh>
        {teeth.map((tx, idx) => (
          <mesh key={idx} position={[tx, 0, -zSign * 0.078]} material={matCap}>
            <boxGeometry args={[0.014, 0.078, 0.012]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function AluminumCube({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
}) {
  const { geo, edgesGeo } = useMemo(() => {
    const g = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    const e = new THREE.EdgesGeometry(g);
    return { geo: g, edgesGeo: e };
  }, []);

  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color={0xe2e8f0} roughness={0.2} metalness={0.9} />
      </mesh>
      <lineSegments geometry={edgesGeo}>
        <lineBasicMaterial color={0x0284c7} />
      </lineSegments>
    </group>
  );
}

function DashedProjectionLines({
  x,
  yDepth,
  zHeight,
  hBase,
}: {
  x: number;
  yDepth: number;
  zHeight: number;
  hBase: number;
}) {
  const lineX = useMemo(
    () =>
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineDashedMaterial({ color: 0x34d399, dashSize: 0.14, gapSize: 0.08 })
      ),
    []
  );
  const lineY = useMemo(
    () =>
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineDashedMaterial({ color: 0x818cf8, dashSize: 0.14, gapSize: 0.08 })
      ),
    []
  );
  const lineReach = useMemo(
    () =>
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineDashedMaterial({ color: 0x60a5fa, dashSize: 0.18, gapSize: 0.1 })
      ),
    []
  );
  const lineDrop = useMemo(
    () =>
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineDashedMaterial({ color: 0x60a5fa, dashSize: 0.1, gapSize: 0.06 })
      ),
    []
  );
  const lineDirect = useMemo(
    () =>
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineDashedMaterial({
          color: 0xfbbf24,
          dashSize: 0.15,
          gapSize: 0.1,
          transparent: true,
          opacity: 0.65,
        })
      ),
    []
  );

  const triGeoRef = useRef<THREE.BufferGeometry>(null);

  useLayoutEffect(() => {
    lineX.geometry.setFromPoints([new THREE.Vector3(x, 0.005, 0), new THREE.Vector3(x, 0.005, yDepth)]);
    lineX.computeLineDistances();

    lineY.geometry.setFromPoints([new THREE.Vector3(0, 0.005, yDepth), new THREE.Vector3(x, 0.005, yDepth)]);
    lineY.computeLineDistances();

    lineReach.geometry.setFromPoints([new THREE.Vector3(0, 0.005, 0), new THREE.Vector3(x, 0.005, yDepth)]);
    lineReach.computeLineDistances();

    lineDrop.geometry.setFromPoints([
      new THREE.Vector3(x, zHeight, yDepth),
      new THREE.Vector3(x, 0.005, yDepth),
    ]);
    lineDrop.computeLineDistances();

    lineDirect.geometry.setFromPoints([
      new THREE.Vector3(0, hBase, 0),
      new THREE.Vector3(x, zHeight, yDepth),
    ]);
    lineDirect.computeLineDistances();

    if (triGeoRef.current) {
      const verts = new Float32Array([0, 0.004, 0, x, 0.004, 0, x, 0.004, yDepth]);
      triGeoRef.current.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      triGeoRef.current.computeVertexNormals();
    }
  }, [x, yDepth, zHeight, hBase, lineX, lineY, lineReach, lineDrop, lineDirect]);

  return (
    <group>
      <primitive object={lineX} />
      <primitive object={lineY} />
      <primitive object={lineReach} />
      <primitive object={lineDrop} />
      <primitive object={lineDirect} />
      <mesh position={[x, 0.005, yDepth]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.08, 0.18, 32]} />
        <meshBasicMaterial color={0x60a5fa} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.004, 0]}>
        <bufferGeometry ref={triGeoRef} />
        <meshBasicMaterial color={0x3b82f6} transparent opacity={0.15} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export const RobotStage3D: React.FC<{ state: RobotFrameState }> = ({ state }) => {
  const { width, height } = useVideoConfig();

  const t1Rad = degToRad(state.theta1Deg);
  const t2Rad = degToRad(state.theta2Deg);
  const t3Rad = degToRad(state.theta3Deg);
  const isOverloaded = Boolean(state.telemetry.torque?.isOverloaded);

  const openAngle =
    state.gripperAperture >= 29
      ? ((state.gripperAperture - 29) / 11) * 0.2
      : ((state.gripperAperture - 29) / 29) * 0.28;

  // Shared PBR Materials
  const mats = useMemo(() => {
    const matArm = new THREE.MeshStandardMaterial({ color: 0xeb5b00, roughness: 0.28, metalness: 0.35 });
    const matAccent = new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.38, metalness: 0.72 });
    const matBase = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.42, metalness: 0.68 });
    const matServoBody = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.32, metalness: 0.82 });
    const matServoCap = new THREE.MeshStandardMaterial({ color: 0x2b313d, roughness: 0.28, metalness: 0.82 });
    const matServoHorn = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.88 });
    const matGripperBody = new THREE.MeshStandardMaterial({ color: 0x1c2028, roughness: 0.35, metalness: 0.85 });
    const matGripperAccent = new THREE.MeshStandardMaterial({ color: 0x272c35, roughness: 0.35, metalness: 0.8 });
    const matGripperPad = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9, metalness: 0.1 });
    return {
      matArm,
      matAccent,
      matBase,
      matServoBody,
      matServoCap,
      matServoHorn,
      matGripperBody,
      matGripperAccent,
      matGripperPad,
    };
  }, []);

  const matServoJ2 = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: 0x161920,
        roughness: 0.32,
        metalness: 0.82,
        emissive: isOverloaded ? 0xef4444 : 0x000000,
        emissiveIntensity: isOverloaded ? 0.75 : 0,
      }),
    [isOverloaded]
  );

  // Sculpted Extrude Geometries (memoized once)
  const geos = useMemo(() => {
    // Square chamfered base plate
    const sq = new THREE.Shape();
    const hs = 0.56;
    const cr = 0.08;
    sq.moveTo(-hs + cr, -hs);
    sq.lineTo(hs - cr, -hs);
    sq.quadraticCurveTo(hs, -hs, hs, -hs + cr);
    sq.lineTo(hs, hs - cr);
    sq.quadraticCurveTo(hs, hs, hs - cr, hs);
    sq.lineTo(-hs + cr, hs);
    sq.quadraticCurveTo(-hs, hs, -hs, hs - cr);
    sq.lineTo(-hs, -hs + cr);
    sq.quadraticCurveTo(-hs, -hs, -hs + cr, -hs);
    const basePlateGeo = new THREE.ExtrudeGeometry(sq, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 2,
    });
    basePlateGeo.rotateX(Math.PI / 2);

    // Shoulder uprights
    const up = new THREE.Shape();
    up.moveTo(-0.23, 0.04);
    up.lineTo(0.23, 0.04);
    up.lineTo(0.2, 0.22);
    up.absarc(0, 0.22, 0.2, 0, Math.PI, false);
    up.lineTo(-0.23, 0.04);
    const uprightGeo = new THREE.ExtrudeGeometry(up, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    uprightGeo.translate(0, 0, -0.035);

    // Link 1 sculpted tapered arm
    const l1s = new THREE.Shape();
    l1s.moveTo(-0.02, -0.16);
    l1s.lineTo(0.18, -0.155);
    l1s.lineTo(0.86, -0.115);
    l1s.lineTo(1.02, -0.12);
    l1s.lineTo(1.02, 0.12);
    l1s.lineTo(0.86, 0.115);
    l1s.lineTo(0.18, 0.155);
    l1s.lineTo(-0.02, 0.16);
    l1s.closePath();
    const link1Geo = new THREE.ExtrudeGeometry(l1s, {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.022,
      bevelSegments: 3,
    });
    link1Geo.translate(0, 0, -0.1);

    // Link 2 sculpted tapered forearm
    const l2s = new THREE.Shape();
    l2s.moveTo(0.0, -0.135);
    l2s.lineTo(0.24, -0.125);
    l2s.lineTo(0.85, -0.088);
    l2s.lineTo(1.02, -0.085);
    l2s.lineTo(1.02, 0.085);
    l2s.lineTo(0.85, 0.088);
    l2s.lineTo(0.24, 0.125);
    l2s.lineTo(0.0, 0.135);
    l2s.closePath();
    const link2Geo = new THREE.ExtrudeGeometry(l2s, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    link2Geo.translate(0, 0, -0.08);

    return { basePlateGeo, uprightGeo, link1Geo, link2Geo };
  }, []);

  // Floor polar circles + axes + zone textures
  const floorExtras = useMemo(() => {
    const grid = new THREE.GridHelper(10, 20, 0x334155, 0x334155);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.45;
    grid.position.y = 0.001;

    const circleLines = [1.0, 2.0, 3.0, 4.0].map((r) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0.002, -Math.sin(a) * r));
      }
      return {
        r,
        line: new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({
            color: 0x2563eb,
            transparent: true,
            opacity: r === 3.0 ? 0.38 : 0.18,
          })
        ),
      };
    });

    const xAxisLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-4.5, 0.003, 0),
        new THREE.Vector3(4.5, 0.003, 0),
      ]),
      new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.85 })
    );
    const yAxisLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.003, -4.5),
        new THREE.Vector3(0, 0.003, 4.5),
      ]),
      new THREE.LineBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.85 })
    );

    const pickTex = createFloorZoneCanvasTexture('ZONA PICK', 'CARGA', '#d97706');
    const placeTex = createFloorZoneCanvasTexture('ZONA PLACE', 'DESCARGA', '#2563eb');
    return { grid, circleLines, xAxisLine, yAxisLine, pickTex, placeTex };
  }, []);

  const anchorOffsets: [number, number][] = [
    [-0.45, -0.45],
    [0.45, -0.45],
    [-0.45, 0.45],
    [0.45, 0.45],
  ];

  const turretBolts = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return [Math.cos(a) * 0.36, 0.095, Math.sin(a) * 0.36] as [number, number, number];
      }),
    []
  );

  const wristBolts = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return [0.09, Math.sin(a) * 0.13, Math.cos(a) * 0.13] as [number, number, number];
      }),
    []
  );

  const thetaPick = Math.atan2(PICK_ZONE.y, PICK_ZONE.x);
  const thetaPlace = Math.atan2(PLACE_ZONE.y, PLACE_ZONE.x);
  const link2ScaledLen = Math.max(0.2, state.l2 - 0.55);

  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      camera={{ fov: 44, near: 0.1, far: 100, position: state.cameraPos }}
      style={{ backgroundColor: '#0f172a' }}
    >
      <color attach="background" args={['#0f172a']} />
      <CameraRig position={state.cameraPos} target={state.cameraTarget} />

      {/* Iluminación de estudio CAD */}
      <ambientLight intensity={0.95} />
      <directionalLight
        position={[9, 14, 8]}
        intensity={1.35}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0001}
      />
      <directionalLight position={[-8, 8, -6]} intensity={0.65} color={0xdbeafe} />
      <directionalLight position={[0, -2, 10]} intensity={0.35} color={0x93c5fd} />

      {/* Suelo técnico CAD */}
      <primitive object={floorExtras.grid} />
      {floorExtras.circleLines.map(({ r, line }) => (
        <primitive key={r} object={line} />
      ))}
      <primitive object={floorExtras.xAxisLine} />
      <primitive object={floorExtras.yAxisLine} />

      {/* Plataformas Zona Pick y Zona Place */}
      {[
        { zone: PICK_ZONE, tex: floorExtras.pickTex },
        { zone: PLACE_ZONE, tex: floorExtras.placeTex },
      ].map(({ zone, tex }, i) => (
        <group key={i} position={[zone.x, 0.005, -zone.y]}>
          <mesh position={[0, 0.009, 0]} receiveShadow>
            <cylinderGeometry args={[0.65, 0.7, 0.018, 40]} />
            <meshStandardMaterial color={0x242b35} roughness={0.45} metalness={0.65} />
          </mesh>
          <mesh position={[0, 0.019, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.2, 1.2]} />
            <meshBasicMaterial map={tex} transparent depthWrite={false} />
          </mesh>
        </group>
      ))}

      {/* Retícula objetivo Cartesiana IK (Escena 3) */}
      {state.showTargetReticle && (
        <group
          position={[
            state.targetReticlePos[0],
            state.targetReticlePos[2],
            -state.targetReticlePos[1],
          ]}
        >
          <mesh>
            <sphereGeometry args={[0.06, 20, 20]} />
            <meshStandardMaterial
              color={state.targetReticleValid ? 0x38bdf8 : 0xef4444}
              emissive={state.targetReticleValid ? 0x0284c7 : 0xdc2626}
              emissiveIntensity={1.2}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.14, 0.19, 32]} />
            <meshBasicMaterial
              color={state.targetReticleValid ? 0x38bdf8 : 0xef4444}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* A) Base Pedestal fija al suelo */}
      <group>
        <mesh geometry={geos.basePlateGeo} position={[0, 0.085, 0]} material={mats.matBase} castShadow receiveShadow />
        {anchorOffsets.map(([ax, az], idx) => (
          <group key={idx}>
            <mesh position={[ax, 0.105, az]} material={mats.matServoCap}>
              <cylinderGeometry args={[0.052, 0.055, 0.018, 16]} />
            </mesh>
            <mesh position={[ax, 0.12, az]} material={mats.matServoHorn}>
              <cylinderGeometry args={[0.03, 0.03, 0.036, 6]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.14, 0]} material={mats.matBase} castShadow receiveShadow>
          <cylinderGeometry args={[0.47, 0.53, 0.11, 36]} />
        </mesh>
        <group position={[0, 0.28, 0]}>
          <mesh material={mats.matServoBody} castShadow receiveShadow>
            <cylinderGeometry args={[0.42, 0.42, 0.19, 32]} />
          </mesh>
          <mesh position={[0, 0.068, 0]} material={mats.matServoCap}>
            <cylinderGeometry args={[0.441, 0.441, 0.042, 32]} />
          </mesh>
        </group>
      </group>

      {/* B) Torreta giratoria J1 */}
      <group position={[0, 0.38, 0]} rotation={[0, t1Rad, 0]}>
        <mesh position={[0, 0.045, 0]} material={mats.matArm} castShadow receiveShadow>
          <cylinderGeometry args={[0.36, 0.4, 0.09, 36]} />
        </mesh>
        {turretBolts.map((pos, idx) => (
          <mesh key={idx} position={pos} material={mats.matServoHorn}>
            <cylinderGeometry args={[0.015, 0.015, 0.02, 8]} />
          </mesh>
        ))}

        {/* Horquilla bilateral */}
        <mesh geometry={geos.uprightGeo} position={[0, 0.01, 0.185]} material={mats.matArm} castShadow receiveShadow />
        <mesh geometry={geos.uprightGeo} position={[0, 0.01, -0.185]} material={mats.matArm} castShadow receiveShadow />
        <mesh position={[-0.14, 0.1, 0]} material={mats.matAccent} castShadow>
          <boxGeometry args={[0.18, 0.11, 0.27]} />
        </mesh>

        {/* Servo Hombro J2 + indicador 3D de sobrecarga */}
        <group position={[0, 0.22, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={matServoJ2} castShadow receiveShadow>
            <cylinderGeometry args={[0.21, 0.21, 0.5, 32]} />
          </mesh>
          <BoltedJointCap
            radius={0.218}
            thickness={0.036}
            position={[0.25, 0, 0]}
            rotation={[0, Math.PI / 2, 0]}
            matBody={matServoJ2}
            matCap={mats.matServoCap}
            matBolt={mats.matServoHorn}
          />
          <BoltedJointCap
            radius={0.218}
            thickness={0.036}
            position={[-0.25, 0, 0]}
            rotation={[0, -Math.PI / 2, 0]}
            matBody={matServoJ2}
            matCap={mats.matServoCap}
            matBolt={mats.matServoHorn}
          />
          {isOverloaded && (
            <>
              <mesh position={[0.25, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.225, 0.02, 12, 36]} />
                <meshStandardMaterial color={0xef4444} emissive={0xef4444} emissiveIntensity={1.2} />
              </mesh>
              <mesh position={[-0.25, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.225, 0.02, 12, 36]} />
                <meshStandardMaterial color={0xef4444} emissive={0xef4444} emissiveIntensity={1.2} />
              </mesh>
            </>
          )}
        </group>

        {/* C) Pivote del Hombro J2 */}
        <group position={[0, 0.22, 0]} rotation={[0, 0, t2Rad]}>
          {/* Eslabón 1 escalado por L1 */}
          <group scale={[state.l1, 1, 1]}>
            <mesh geometry={geos.link1Geo} material={mats.matArm} castShadow receiveShadow />
            <mesh position={[0.52, 0, 0]} material={mats.matArm} castShadow>
              <boxGeometry args={[0.58, 0.14, 0.285]} />
            </mesh>
            <mesh position={[0.5, 0.145, 0]} rotation={[0, 0, -0.06]} material={mats.matAccent}>
              <boxGeometry args={[0.54, 0.036, 0.13]} />
            </mesh>
          </group>

          {/* D) Pivote del Codo J3 */}
          <group position={[state.l1, 0, 0]} rotation={[0, 0, t3Rad]}>
            <group rotation={[0, Math.PI / 2, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]} material={mats.matServoBody} castShadow receiveShadow>
                <cylinderGeometry args={[0.19, 0.19, 0.36, 32]} />
              </mesh>
              <BoltedJointCap
                radius={0.198}
                thickness={0.036}
                position={[0.18, 0, 0]}
                rotation={[0, Math.PI / 2, 0]}
                matBody={mats.matServoBody}
                matCap={mats.matServoCap}
                matBolt={mats.matServoHorn}
              />
              <BoltedJointCap
                radius={0.198}
                thickness={0.036}
                position={[-0.18, 0, 0]}
                rotation={[0, -Math.PI / 2, 0]}
                matBody={mats.matServoBody}
                matCap={mats.matServoCap}
                matBolt={mats.matServoHorn}
              />
            </group>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.matArm} castShadow>
              <cylinderGeometry args={[0.175, 0.175, 0.27, 28]} />
            </mesh>

            {/* Eslabón 2 escalado por L2 - 0.55 */}
            <group scale={[link2ScaledLen, 1, 1]}>
              <mesh geometry={geos.link2Geo} material={mats.matArm} castShadow receiveShadow />
              <mesh position={[0.48, 0.112, 0]} rotation={[0, 0, -0.055]} material={mats.matAccent}>
                <boxGeometry args={[0.55, 0.032, 0.11]} />
              </mesh>
            </group>

            {/* E) Brida ISO + Gripper Articulado de 2 Dedos (TCP en +0.55) */}
            <group position={[link2ScaledLen, 0, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]} material={mats.matArm} castShadow>
                <cylinderGeometry args={[0.135, 0.12, 0.06, 28]} />
              </mesh>
              <mesh position={[0.055, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.matServoCap} castShadow>
                <cylinderGeometry args={[0.16, 0.18, 0.075, 32]} />
              </mesh>
              {wristBolts.map((pos, idx) => (
                <mesh key={idx} position={pos} rotation={[0, 0, Math.PI / 2]} material={mats.matServoHorn}>
                  <cylinderGeometry args={[0.014, 0.014, 0.02, 8]} />
                </mesh>
              ))}

              {/* Gripper */}
              <mesh position={[0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.matGripperBody} castShadow>
                <cylinderGeometry args={[0.14, 0.17, 0.08, 28]} />
              </mesh>
              <mesh position={[0.22, 0, 0]} material={mats.matGripperBody} castShadow>
                <boxGeometry args={[0.2, 0.24, 0.56]} />
              </mesh>
              <mesh position={[0.32, 0, 0]} material={mats.matServoCap}>
                <boxGeometry args={[0.03, 0.22, 0.52]} />
              </mesh>

              <ArticulatedFinger
                isLeft={true}
                openAngle={openAngle}
                matBody={mats.matGripperBody}
                matAccent={mats.matGripperAccent}
                matPad={mats.matGripperPad}
                matCap={mats.matServoCap}
                matHorn={mats.matServoHorn}
              />
              <ArticulatedFinger
                isLeft={false}
                openAngle={openAngle}
                matBody={mats.matGripperBody}
                matAccent={mats.matGripperAccent}
                matPad={mats.matGripperPad}
                matCap={mats.matServoCap}
                matHorn={mats.matServoHorn}
              />

              {/* Marcador TCP */}
              <mesh position={[0.55, 0, 0]}>
                <sphereGeometry args={[0.035, 16, 16]} />
                <meshStandardMaterial color={0x38bdf8} emissive={0x0284c7} emissiveIntensity={0.8} />
              </mesh>

              {/* Cubo cuando está sujeto por la pinza */}
              {state.cubeLocation === 'gripped' && <AluminumCube position={[0.55, 0, 0]} />}
            </group>
          </group>
        </group>
      </group>

      {/* Cubo en Zona Pick o Zona Place */}
      {state.cubeLocation === 'pick' && (
        <AluminumCube position={[PICK_ZONE.x, 0.18, -PICK_ZONE.y]} rotation={[0, -thetaPick, 0]} />
      )}
      {state.cubeLocation === 'place' && (
        <AluminumCube position={[PLACE_ZONE.x, 0.18, -PLACE_ZONE.y]} rotation={[0, -thetaPlace, 0]} />
      )}

      {/* Líneas de proyección ortogonal en el espacio */}
      <DashedProjectionLines
        x={state.telemetry.direct.xRaw}
        yDepth={-state.telemetry.direct.yRaw}
        zHeight={state.telemetry.direct.zRaw}
        hBase={state.hBase}
      />
    </ThreeCanvas>
  );
};
