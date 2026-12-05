import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  Box,
  Calculator,
  CheckCircle2,
  Cpu,
  Crosshair,
  Gauge,
  Layers,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { RobotFrameState, PICK_PLACE_STEPS } from '../choreography';
import { TIMELINE } from '../timeline';

interface SceneOverlayProps {
  state: RobotFrameState;
  fontSans: string;
  fontMono: string;
}

const cardStyle: React.CSSProperties = {
  backgroundColor: 'rgba(15, 23, 42, 0.86)',
  backdropFilter: 'blur(12px)',
  borderColor: 'rgba(51, 65, 85, 0.9)',
};

const SolidRedAlertIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6 shrink-0' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
      fill="#ef4444"
    />
    <rect x="11.15" y="8.5" width="1.7" height="5.5" rx="0.85" fill="#ffffff" />
    <circle cx="12" cy="16.75" r="1.05" fill="#ffffff" />
  </svg>
);

export const Scene1Overlay: React.FC<SceneOverlayProps> = ({ fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleEnter = spring({ frame, fps, delay: 12, config: { damping: 200 } });
  const badgeEnter = spring({ frame, fps, delay: 26, config: { damping: 20, stiffness: 180 } });
  const lineWidth = interpolate(frame, [18, 55], [0, 340], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <div
      style={{ fontFamily: fontSans }}
      className="absolute inset-0 pointer-events-none flex flex-col justify-between p-14"
    >
      {/* Top left minimalist badge */}
      <div
        style={{
          opacity: badgeEnter,
          transform: `translateY(${interpolate(badgeEnter, [0, 1], [-18, 0])}px)`,
        }}
        className="flex items-center gap-3 self-start px-4 py-2 rounded-lg border bg-[#182234]/85 border-[#334155] text-[#f8fafc]"
      >
        <div className="w-7 h-7 rounded bg-[#ea580c] flex items-center justify-center">
          <Box className="w-4 h-4 text-white" />
        </div>
        <span style={{ fontFamily: fontMono }} className="text-sm font-semibold tracking-wide text-[#cbd5e1]">
          SIMULADOR ROBÓTICO 3 DOF · EN NAVEGADOR
        </span>
      </div>

      {/* Hero Title bottom-left */}
      <div
        style={{
          opacity: titleEnter,
          transform: `translateY(${interpolate(titleEnter, [0, 1], [32, 0])}px)`,
        }}
        className="max-w-2xl space-y-4"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#ea580c]/20 border border-[#ea580c]/50 text-[#fb923c] text-xs font-bold tracking-widest uppercase">
          Presentación del Proyecto
        </div>
        <h1 className="text-7xl font-extrabold tracking-tight text-[#f8fafc] leading-none">
          Robo<span className="text-[#ea580c]">Kinetic</span> 3D
        </h1>
        <div style={{ width: lineWidth }} className="h-1 rounded-full bg-[#ea580c]" />
        <p className="text-2xl text-[#cbd5e1] font-medium leading-snug">
          Cinemática en tiempo real, automatización Pick & Place y seguridad física sin hardware costoso.
        </p>
      </div>
    </div>
  );
};

export const Scene2Overlay: React.FC<SceneOverlayProps> = ({ state, fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = TIMELINE.scenes.scene2.durationInFrames;

  const enter = spring({ frame, fps, config: { damping: 200 } });
  const activeJoint =
    frame < d * 0.30 ? 'J1' : frame < d * 0.58 ? 'J2' : frame < d * 0.82 ? 'J3' : 'ALL';

  const { direct } = state.telemetry;

  return (
    <div style={{ fontFamily: fontSans }} className="absolute inset-0 pointer-events-none p-12 flex justify-between items-start">
      {/* Left panel: 3 DOF Joints */}
      <div
        style={{
          ...cardStyle,
          opacity: enter,
          transform: `translateX(${interpolate(enter, [0, 1], [-40, 0])}px)`,
        }}
        className="w-[410px] rounded-xl border p-6 text-[#f8fafc] space-y-5 shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-[#334155] pb-3.5">
          <div className="w-8 h-8 rounded-lg bg-[#ea580c] flex items-center justify-center">
            <Cpu className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#ea580c]">Arquitectura 3 DOF</div>
            <div className="text-lg font-bold">Articulaciones en Vivo</div>
          </div>
        </div>

        <div className="space-y-3" style={{ fontFamily: fontMono }}>
          {[
            { id: 'J1', name: 'Base (Giro Mesa)', val: `${state.theta1Deg.toFixed(1)}°`, color: '#38bdf8' },
            { id: 'J2', name: 'Hombro (Elevación)', val: `${state.theta2Deg.toFixed(1)}°`, color: '#34d399' },
            { id: 'J3', name: 'Codo (Extensión)', val: `${state.theta3Deg.toFixed(1)}°`, color: '#fbbf24' },
          ].map((j) => {
            const highlighted = activeJoint === j.id || activeJoint === 'ALL';
            return (
              <div
                key={j.id}
                style={{
                  borderColor: highlighted ? j.color : '#334155',
                  backgroundColor: highlighted ? 'rgba(30, 41, 59, 0.95)' : 'rgba(15, 23, 42, 0.65)',
                }}
                className="flex items-center justify-between px-4 py-3 rounded-lg border-2"
              >
                <div>
                  <span className="text-xs font-bold block" style={{ color: j.color }}>
                    {j.id}
                  </span>
                  <span className="text-sm text-[#e2e8f0]" style={{ fontFamily: fontSans }}>
                    {j.name}
                  </span>
                </div>
                <span className="text-2xl font-bold" style={{ color: j.color }}>
                  {j.val}
                </span>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-[#334155] flex justify-between text-xs text-[#94a3b8]" style={{ fontFamily: fontMono }}>
          <span>Brazo L₁: {state.l1.toFixed(2)} m</span>
          <span>Antebrazo L₂: {state.l2.toFixed(2)} m</span>
        </div>
      </div>

      {/* Right panel: Live TCP Coordinates */}
      <div
        style={{
          ...cardStyle,
          opacity: enter,
          transform: `translateX(${interpolate(enter, [0, 1], [40, 0])}px)`,
        }}
        className="w-[380px] rounded-xl border p-6 text-[#f8fafc] space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#334155] pb-3">
          <div className="flex items-center gap-2.5">
            <Calculator className="w-5 h-5 text-[#60a5fa]" />
            <span className="text-base font-bold">Posición Real de la Pinza</span>
          </div>
          <span style={{ fontFamily: fontMono }} className="text-xs text-[#60a5fa] font-bold">
            r = {direct.resultRGround} m
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center" style={{ fontFamily: fontMono }}>
          <div className="p-3 rounded-lg bg-[#0f172a] border border-[#334155]">
            <div className="text-xs font-bold text-[#34d399]" style={{ fontFamily: fontSans }}>
              EJE X
            </div>
            <div className="text-xl font-bold text-[#34d399] mt-1">{direct.resultX}</div>
            <div className="text-[11px] text-[#64748b]">metros</div>
          </div>
          <div className="p-3 rounded-lg bg-[#0f172a] border border-[#334155]">
            <div className="text-xs font-bold text-[#818cf8]" style={{ fontFamily: fontSans }}>
              EJE Y
            </div>
            <div className="text-xl font-bold text-[#818cf8] mt-1">{direct.resultY}</div>
            <div className="text-[11px] text-[#64748b]">metros</div>
          </div>
          <div className="p-3 rounded-lg bg-[#0f172a] border border-[#334155]">
            <div className="text-xs font-bold text-[#fbbf24]" style={{ fontFamily: fontSans }}>
              ALTURA Z
            </div>
            <div className="text-xl font-bold text-[#fbbf24] mt-1">{direct.resultZ}</div>
            <div className="text-[11px] text-[#64748b]">metros</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const Scene3Overlay: React.FC<SceneOverlayProps> = ({ state, fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = TIMELINE.scenes.scene3.durationInFrames;

  const enter = spring({ frame, fps, config: { damping: 200 } });
  const isOutOfReach = frame >= d * 0.72;

  return (
    <div style={{ fontFamily: fontSans }} className="absolute inset-0 pointer-events-none p-12 flex flex-col justify-between">
      <div
        style={{
          ...cardStyle,
          opacity: enter,
          transform: `translateX(${interpolate(enter, [0, 1], [-40, 0])}px)`,
        }}
        className="w-[430px] rounded-xl border p-6 text-[#f8fafc] space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#334155] pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#2563eb] flex items-center justify-center">
              <Crosshair className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#60a5fa]">Cinemática Inversa</div>
              <div className="text-lg font-bold">Control por Coordenadas (X, Y, Z)</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center" style={{ fontFamily: fontMono }}>
          <div className="p-2.5 rounded-lg bg-[#0f172a] border border-[#334155]">
            <span className="text-[11px] font-bold text-[#34d399] block">Objetivo X</span>
            <span className="text-xl font-bold text-[#34d399]">{state.targetReticlePos[0].toFixed(2)} m</span>
          </div>
          <div className="p-2.5 rounded-lg bg-[#0f172a] border border-[#334155]">
            <span className="text-[11px] font-bold text-[#818cf8] block">Objetivo Y</span>
            <span className="text-xl font-bold text-[#818cf8]">{state.targetReticlePos[1].toFixed(2)} m</span>
          </div>
          <div className="p-2.5 rounded-lg bg-[#0f172a] border border-[#334155]">
            <span className="text-[11px] font-bold text-[#fbbf24] block">Objetivo Z</span>
            <span className="text-xl font-bold text-[#fbbf24]">{state.targetReticlePos[2].toFixed(2)} m</span>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#0f172a]/90 border border-[#334155] flex items-center justify-between text-xs">
          <span className="text-[#94a3b8]">Postura priorizada:</span>
          <span style={{ fontFamily: fontMono }} className="font-bold text-[#38bdf8]">
            Codo Arriba (θ₃ = {state.theta3Deg.toFixed(1)}°)
          </span>
        </div>

        {isOutOfReach ? (
          <div className="p-3 rounded-lg bg-[#7f1d1d]/80 border border-[#ef4444] text-[#fecaca] text-xs font-semibold flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-[#ef4444] shrink-0" />
            <span>Punto fuera de alcance (&gt; 3.20 m): rechazado de forma segura sin errores matemáticos.</span>
          </div>
        ) : (
          <div className="p-3 rounded-lg bg-[#064e3b]/60 border border-[#10b981]/60 text-[#a7f3d0] text-xs font-semibold flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#10b981] shrink-0" />
            <span>Destino válido dentro de la envolvente de trabajo.</span>
          </div>
        )}
      </div>
    </div>
  );
};

export const Scene4Overlay: React.FC<SceneOverlayProps> = ({ state, fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 200 } });
  const pct = Math.round(((state.pickPlaceStepIndex + 1) / PICK_PLACE_STEPS.length) * 100);

  return (
    <div style={{ fontFamily: fontSans }} className="absolute inset-0 pointer-events-none p-12 flex justify-between items-start">
      <div
        style={{
          ...cardStyle,
          opacity: enter,
          transform: `translateY(${interpolate(enter, [0, 1], [-24, 0])}px)`,
        }}
        className="w-[460px] rounded-xl border p-6 text-[#f8fafc] space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#334155] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#ea580c] flex items-center justify-center">
              <Box className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#fb923c]">Automatización</div>
              <div className="text-lg font-bold">Rutina Pick & Place (10 Pasos)</div>
            </div>
          </div>
          <span
            style={{ fontFamily: fontMono }}
            className="px-2.5 py-1 rounded bg-[#ea580c] text-white text-xs font-bold"
          >
            {state.pickPlaceStepIndex + 1} / {PICK_PLACE_STEPS.length}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center text-sm font-semibold">
            <span className="text-[#60a5fa]">{state.pickPlaceStepName}</span>
            <span style={{ fontFamily: fontMono }} className="text-[#94a3b8]">
              {pct}%
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#1e293b] overflow-hidden">
            <div style={{ width: `${pct}%` }} className="h-full bg-[#2563eb] rounded-full" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs pt-1" style={{ fontFamily: fontMono }}>
          <div className="p-2.5 rounded-lg bg-[#0f172a] border border-[#334155] flex justify-between">
            <span className="text-[#94a3b8]" style={{ fontFamily: fontSans }}>Pinza:</span>
            <span className="font-bold text-[#84cc16]">{state.gripperAperture.toFixed(1)} mm</span>
          </div>
          <div className="p-2.5 rounded-lg bg-[#0f172a] border border-[#334155] flex justify-between">
            <span className="text-[#94a3b8]" style={{ fontFamily: fontSans }}>Pieza:</span>
            <span className="font-bold text-[#fbbf24] uppercase">
              {state.cubeLocation === 'gripped' ? 'Sujeta' : state.cubeLocation === 'place' ? 'Zona Place' : 'Zona Pick'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const Scene5Overlay: React.FC<SceneOverlayProps> = ({ state, fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 200 } });
  const torque = state.telemetry.torque;
  const torquePct = Math.min(100, Math.round((torque?.torqueRatio || 0) * 100));

  const levelColor =
    torque?.level === 'red' ? '#ef4444' : torque?.level === 'amber' ? '#f59e0b' : '#10b981';

  return (
    <div style={{ fontFamily: fontSans }} className="absolute inset-0 pointer-events-none p-12 flex flex-col justify-between">
      <div className="flex justify-between items-start">
        {/* Torque Telemetry Card */}
        <div
          style={{
            ...cardStyle,
            opacity: enter,
            transform: `translateX(${interpolate(enter, [0, 1], [-36, 0])}px)`,
          }}
          className="w-[450px] rounded-xl border p-6 text-[#f8fafc] space-y-4 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#334155] pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {torque?.isOverloaded ? (
                <SolidRedAlertIcon className="w-6 h-6 shrink-0" />
              ) : (
                <Gauge className="w-5 h-5 text-[#ea580c] shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#94a3b8]">Seguridad & Física</div>
                <div className="text-lg font-bold leading-tight">Torque Realista en Hombro (J2)</div>
              </div>
            </div>
            <span
              style={{
                fontFamily: fontMono,
                backgroundColor: torque?.isOverloaded ? '#ef4444' : 'rgba(15, 23, 42, 0.9)',
                color: torque?.isOverloaded ? '#ffffff' : levelColor,
                borderColor: torque?.isOverloaded ? 'transparent' : levelColor,
              }}
              className={`px-3 py-1 rounded text-sm font-bold whitespace-nowrap shrink-0 ${torque?.isOverloaded ? 'border-0' : 'border'}`}
            >
              {torque ? `${torque.torqueNm.toFixed(1)} N·m` : '0.0 N·m'}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span style={{ color: levelColor }}>{torque?.statusLabel}</span>
              <span style={{ fontFamily: fontMono, color: levelColor }}>{torquePct}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-[#1e293b] overflow-hidden">
              <div
                style={{ width: `${torquePct}%`, backgroundColor: levelColor }}
                className="h-full rounded-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs text-center" style={{ fontFamily: fontMono }}>
            <div className="p-2 rounded bg-[#0f172a] border border-[#334155]">
              <span className="text-[#94a3b8] block text-[10px]" style={{ fontFamily: fontSans }}>Brazos</span>
              <span className="font-bold">{torque ? (torque.link1MassKg + torque.link2MassKg).toFixed(2) : '3.76'} kg</span>
            </div>
            <div className="p-2 rounded bg-[#0f172a] border border-[#334155]">
              <span className="text-[#94a3b8] block text-[10px]" style={{ fontFamily: fontSans }}>Pinza + Cubo</span>
              <span className="font-bold">{torque ? torque.tcpMassKg.toFixed(2) : '0.30'} kg</span>
            </div>
            <div className="p-2 rounded bg-[#0f172a] border border-[#334155]">
              <span className="text-[#94a3b8] block text-[10px]" style={{ fontFamily: fontSans }}>Palanca r</span>
              <span className="font-bold">{torque ? torque.leverArmM.toFixed(2) : '0.00'} m</span>
            </div>
          </div>
        </div>

        {/* Safety Alert Toast (Borderless solid red for overload!) */}
        {state.safetyBanner && (
          <div
            className={`max-w-md px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 text-sm font-semibold ${
              state.safetyBanner.type === 'overload'
                ? 'border-0 bg-[#450a0a]/95 text-[#fecaca]'
                : 'border border-[#f59e0b] bg-[#78350f]/90 text-[#fde68a]'
            }`}
          >
            {state.safetyBanner.type === 'overload' ? (
              <SolidRedAlertIcon className="w-6 h-6 shrink-0" />
            ) : (
              <ShieldAlert className="w-6 h-6 text-[#f59e0b] shrink-0" />
            )}
            <span>{state.safetyBanner.message}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export const Scene6Overlay: React.FC<SceneOverlayProps> = ({ fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 200 } });
  const items = [
    { icon: Layers, title: 'Interfaz CAD Web', desc: 'React + Vite + Three.js en tiempo real', color: '#ea580c' },
    { icon: Crosshair, title: 'Cinemática Directa e Inversa', desc: 'Resolución precisa y manejo de singularidades', color: '#38bdf8' },
    { icon: ShieldCheck, title: 'Validación Física y Pruebas', desc: 'Límites de colisión, torque real y 144 pruebas IK/FK', color: '#10b981' },
  ];

  return (
    <div style={{ fontFamily: fontSans }} className="absolute inset-0 pointer-events-none p-14 flex flex-col justify-between">
      <div
        style={{
          opacity: enter,
          transform: `translateY(${interpolate(enter, [0, 1], [-24, 0])}px)`,
        }}
        className="space-y-2"
      >
        <div style={{ fontFamily: fontMono }} className="text-xs font-bold uppercase tracking-widest text-[#ea580c]">
          Proyecto Completado
        </div>
        <h2 className="text-5xl font-extrabold text-[#f8fafc]">
          Robo<span className="text-[#ea580c]">Kinetic</span> 3D
        </h2>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {items.map((item, idx) => {
          const itemSpring = spring({ frame, fps, delay: 14 + idx * 10, config: { damping: 20, stiffness: 160 } });
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              style={{
                ...cardStyle,
                opacity: itemSpring,
                transform: `translateY(${interpolate(itemSpring, [0, 1], [30, 0])}px)`,
              }}
              className="rounded-xl border p-6 text-[#f8fafc] space-y-2.5 shadow-2xl"
            >
              <div
                style={{ backgroundColor: `${item.color}22`, borderColor: `${item.color}66` }}
                className="w-10 h-10 rounded-lg border flex items-center justify-center"
              >
                <Icon className="w-5 h-5" style={{ color: item.color }} />
              </div>
              <div className="text-lg font-bold">{item.title}</div>
              <div className="text-sm text-[#cbd5e1] leading-snug">{item.desc}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
