import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  ArrowRight,
  Box,
  Calculator,
  CheckCircle2,
  Code2,
  Cpu,
  Crosshair,
  Gauge,
  Globe,
  GraduationCap,
  Layers,
  Lock,
  ShieldAlert,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { PICK_PLACE_STEPS, getRobotChoreographyAtFrame } from '../choreography';
import { TIMELINE } from '../timeline';
import qrData from '../qrMatrix.json';

interface SceneOverlayProps {
  startFrame: number;
  fontSans: string;
  fontMono: string;
}

const cardStyle: React.CSSProperties = {
  backgroundColor: 'rgba(15, 23, 42, 0.96)',
  borderColor: 'rgba(51, 65, 85, 0.95)',
  boxShadow: '0 24px 48px rgba(2, 6, 23, 0.65)',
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

const VisualSlider: React.FC<{
  value: number;
  min: number;
  max: number;
  color: string;
  active?: boolean;
}> = ({ value, min, max, color, active = false }) => {
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  return (
    <div className="relative w-full h-3 flex items-center mt-2">
      <div className="w-full h-2 rounded-full bg-[#0f172a] border border-[#334155] overflow-hidden">
        <div style={{ width: `${pct}%`, backgroundColor: color }} className="h-full rounded-full" />
      </div>
      <div
        style={{
          left: `calc(${pct}% - 10px)`,
          borderColor: color,
          scale: active ? '1.18' : '1',
        }}
        className="absolute w-5 h-5 rounded-full bg-[#f8fafc] border-[3px] shadow-md"
      />
    </div>
  );
};

export const Scene1Overlay: React.FC<SceneOverlayProps> = ({ fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = TIMELINE.scenes.scene1.durationInFrames;

  const titleEnter = spring({ frame, fps, delay: 12, config: { damping: 200 } });
  const badgeEnter = spring({ frame, fps, delay: 24, config: { damping: 20, stiffness: 180 } });
  const teamEnter = spring({ frame, fps, delay: Math.floor(d * 0.24), config: { damping: 22, stiffness: 160 } });
  const lineWidth = interpolate(frame, [16, 55], [0, 440], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const leakAlpha = interpolate(frame, [0, 45, 110], [0.32, 0.22, 0.08], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const authors = [
    { name: 'Sebastian Aguilar Alvarado', delay: Math.floor(d * 0.34), color: '#ea580c' },
    { name: 'Harry Campos Morillas', delay: Math.floor(d * 0.42), color: '#38bdf8' },
    { name: 'Adrián Melendez Gennell', delay: Math.floor(d * 0.50), color: '#10b981' },
  ];

  return (
    <div
      style={{ fontFamily: fontSans }}
      className="absolute inset-0 pointer-events-none flex flex-col justify-between p-16"
    >
      <div
        style={{
          opacity: leakAlpha,
          background:
            'radial-gradient(ellipse 65% 55% at 15% 15%, rgba(234, 88, 12, 0.45), rgba(37, 99, 235, 0.14) 55%, transparent 80%)',
        }}
        className="absolute inset-0 pointer-events-none"
      />

      <div className="relative flex items-start justify-between gap-8">
        <div
          style={{
            opacity: badgeEnter,
            translate: `0px ${interpolate(badgeEnter, [0, 1], [-18, 0])}px`,
          }}
          className="relative flex items-center gap-3 px-5 py-2.5 rounded-xl border bg-[#0f172a]/95 border-[#334155] text-[#f8fafc] shadow-xl"
        >
          <div className="w-8 h-8 rounded-lg bg-[#ea580c] flex items-center justify-center">
            <Box className="w-5 h-5 text-white" />
          </div>
          <span style={{ fontFamily: fontMono }} className="text-base font-semibold tracking-wide text-[#cbd5e1]">
            SIMULADOR ROBÓTICO 3 DOF · EN NAVEGADOR
          </span>
        </div>

        {/* Tarjeta de Autores y Contexto Académico UPAO */}
        <div
          style={{
            ...cardStyle,
            opacity: teamEnter,
            borderColor: 'rgba(234, 88, 12, 0.55)',
            translate: `${interpolate(teamEnter, [0, 1], [48, 0])}px 0px`,
          }}
          className="w-[495px] rounded-2xl border-2 p-6 text-[#f8fafc] space-y-4"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#334155] pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#ea580c] flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#fb923c]">
                  Autores del Proyecto
                </div>
                <div className="text-lg font-extrabold leading-tight">
                  Universidad Privada Antenor Orrego (UPAO)
                </div>
              </div>
            </div>
          </div>

          <div
            style={{ fontFamily: fontMono }}
            className="px-3.5 py-2 rounded-xl bg-[#1e293b]/90 border border-[#334155] text-xs font-bold text-[#93c5fd] flex items-center justify-between"
          >
            <span>Ing. Electrónica y Mecatrónica</span>
            <span className="px-2 py-0.5 rounded bg-[#2563eb]/25 text-[#60a5fa]">2.º Ciclo</span>
          </div>

          <div className="space-y-2.5">
            {authors.map((author, idx) => {
              const pop = spring({
                frame,
                fps,
                delay: author.delay,
                config: { damping: 20, stiffness: 170 },
              });
              return (
                <div
                  key={author.name}
                  style={{
                    opacity: pop,
                    translate: `${interpolate(pop, [0, 1], [24, 0])}px 0px`,
                    borderLeftColor: author.color,
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#0b1220]/95 border border-[#334155] border-l-4 flex items-center justify-between"
                >
                  <span className="text-lg font-bold text-[#f8fafc]">{author.name}</span>
                  <span style={{ fontFamily: fontMono, color: author.color }} className="text-xs font-bold">
                    0{idx + 1}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div
        style={{
          opacity: titleEnter,
          translate: `0px ${interpolate(titleEnter, [0, 1], [32, 0])}px`,
        }}
        className="relative max-w-3xl space-y-5"
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#ea580c]/20 border border-[#ea580c]/50 text-[#fb923c] text-sm font-bold tracking-widest uppercase">
          Presentación del Proyecto
        </div>
        <h1 className="text-[92px] font-extrabold tracking-tight text-[#f8fafc] leading-none">
          Robo<span className="text-[#ea580c]">Kinetic</span> 3D
        </h1>
        <div style={{ width: lineWidth }} className="h-1.5 rounded-full bg-[#ea580c]" />
        <p className="text-3xl text-[#cbd5e1] font-medium leading-snug">
          Cinemática en tiempo real, automatización Pick & Place y seguridad física sin hardware costoso.
        </p>
      </div>
    </div>
  );
};

export const Scene2Overlay: React.FC<SceneOverlayProps> = ({ startFrame, fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const state = getRobotChoreographyAtFrame(startFrame + frame);
  const d = TIMELINE.scenes.scene2.durationInFrames;

  const enter = spring({ frame, fps, config: { damping: 200 } });
  const activeMode =
    frame < d * 0.34 ? 'J1' : frame < d * 0.56 ? 'J2' : frame < d * 0.78 ? 'J3' : 'XYZ';

  const xyzFocusSpring = spring({
    frame: Math.max(0, frame - Math.floor(d * 0.78)),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const { direct } = state.telemetry;
  const joints = [
    { id: 'J1', name: 'Base (Giro Mesa)', val: state.theta1Deg, min: -180, max: 180, color: '#38bdf8' },
    { id: 'J2', name: 'Hombro (Elevación)', val: state.theta2Deg, min: -20, max: 100, color: '#34d399' },
    { id: 'J3', name: 'Codo (Extensión)', val: state.theta3Deg, min: -120, max: 60, color: '#fbbf24' },
  ];

  const slidersScale = activeMode === 'XYZ' ? interpolate(xyzFocusSpring, [0, 1], [1.05, 0.88]) : 1.06;
  const xyzScale = activeMode === 'XYZ' ? interpolate(xyzFocusSpring, [0, 1], [0.92, 1.15]) : 0.9;

  return (
    <div style={{ fontFamily: fontSans }} className="absolute inset-0 pointer-events-none p-16 flex justify-between items-start">
      <div
        style={{
          ...cardStyle,
          opacity: activeMode === 'XYZ' ? interpolate(xyzFocusSpring, [0, 1], [1, 0.65]) : enter,
          translate: `${interpolate(enter, [0, 1], [-44, 0])}px 0px`,
          scale: `${slidersScale}`,
          transformOrigin: 'top left',
        }}
        className="w-[540px] rounded-2xl border-2 p-7 text-[#f8fafc] space-y-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#334155] pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#ea580c] flex items-center justify-center">
              <Cpu className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#ea580c]">Control Articular 3 DOF</div>
              <div className="text-2xl font-bold">Sliders en Tiempo Real</div>
            </div>
          </div>
          <span style={{ fontFamily: fontMono }} className="text-xs px-3 py-1 rounded-lg bg-[#1e293b] text-[#94a3b8] border border-[#334155] whitespace-nowrap">
            L₁ {state.l1.toFixed(2)}m · L₂ {state.l2.toFixed(2)}m
          </span>
        </div>

        <div className="space-y-4">
          {joints.map((j) => {
            const isFocused = activeMode === j.id;
            const jointFrameOffset =
              j.id === 'J1' ? 0 : j.id === 'J2' ? Math.floor(d * 0.34) : Math.floor(d * 0.56);
            const pop = isFocused
              ? spring({ frame: Math.max(0, frame - jointFrameOffset), fps, config: { damping: 16, stiffness: 180 } })
              : 0;
            const itemScale = isFocused ? interpolate(pop, [0, 1], [1, 1.05]) : 0.96;

            return (
              <div
                key={j.id}
                style={{
                  borderColor: isFocused ? j.color : '#334155',
                  backgroundColor: isFocused ? 'rgba(30, 41, 59, 0.98)' : 'rgba(15, 23, 42, 0.55)',
                  opacity: activeMode !== 'XYZ' && !isFocused ? 0.55 : 1,
                  scale: `${itemScale}`,
                }}
                className="px-5 py-4 rounded-xl border-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      style={{ backgroundColor: `${j.color}22`, color: j.color, fontFamily: fontMono }}
                      className="px-2.5 py-0.5 rounded text-sm font-extrabold"
                    >
                      {j.id}
                    </span>
                    <span className="text-lg font-semibold text-[#f1f5f9]">{j.name}</span>
                  </div>
                  <span style={{ fontFamily: fontMono, color: j.color }} className="text-3xl font-extrabold">
                    {j.val.toFixed(1)}°
                  </span>
                </div>
                <VisualSlider value={j.val} min={j.min} max={j.max} color={j.color} active={isFocused} />
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{
          ...cardStyle,
          opacity: activeMode === 'XYZ' ? 1 : interpolate(enter, [0, 1], [0, 0.78]),
          borderColor: activeMode === 'XYZ' ? '#60a5fa' : 'rgba(51, 65, 85, 0.95)',
          translate: `${interpolate(enter, [0, 1], [44, 0])}px 0px`,
          scale: `${xyzScale}`,
          transformOrigin: 'top right',
        }}
        className="w-[490px] rounded-2xl border-2 p-7 text-[#f8fafc] space-y-5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#334155] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2563eb]/20 border border-[#2563eb]/50 flex items-center justify-center shrink-0">
              <Calculator className="w-5 h-5 text-[#60a5fa]" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#60a5fa]">Cinemática Directa</div>
              <span className="text-2xl font-bold block leading-tight">Posición Real de la Pinza</span>
            </div>
          </div>
          <span style={{ fontFamily: fontMono }} className="text-sm px-3 py-1 rounded bg-[#2563eb]/20 text-[#60a5fa] font-bold whitespace-nowrap shrink-0">
            r = {direct.resultRGround} m
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3.5 text-center" style={{ fontFamily: fontMono }}>
          <div className="p-4 rounded-xl bg-[#0f172a] border border-[#334155]">
            <div className="text-xs font-bold text-[#34d399]" style={{ fontFamily: fontSans }}>EJE X</div>
            <div className="text-3xl font-extrabold text-[#34d399] mt-1">{direct.resultX}</div>
            <div className="text-xs text-[#64748b] mt-0.5">metros</div>
          </div>
          <div className="p-4 rounded-xl bg-[#0f172a] border border-[#334155]">
            <div className="text-xs font-bold text-[#818cf8]" style={{ fontFamily: fontSans }}>EJE Y</div>
            <div className="text-3xl font-extrabold text-[#818cf8] mt-1">{direct.resultY}</div>
            <div className="text-xs text-[#64748b] mt-0.5">metros</div>
          </div>
          <div className="p-4 rounded-xl bg-[#0f172a] border border-[#334155]">
            <div className="text-xs font-bold text-[#fbbf24]" style={{ fontFamily: fontSans }}>ALTURA Z</div>
            <div className="text-3xl font-extrabold text-[#fbbf24] mt-1">{direct.resultZ}</div>
            <div className="text-xs text-[#64748b] mt-0.5">metros</div>
          </div>
        </div>

        <div className="text-sm text-[#cbd5e1] bg-[#0f172a]/80 border border-[#334155] rounded-xl px-4 py-3">
          Líneas guía proyectadas en vivo sobre la mesa de trabajo.
        </div>
      </div>
    </div>
  );
};

export const Scene3Overlay: React.FC<SceneOverlayProps> = ({ startFrame, fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const state = getRobotChoreographyAtFrame(startFrame + frame);
  const d = TIMELINE.scenes.scene3.durationInFrames;

  const enter = spring({ frame, fps, config: { damping: 200 } });
  const isOutOfReach = frame >= d * 0.72;
  const isClick1 = frame >= d * 0.08 && frame <= d * 0.16;
  const isClick2 = frame >= d * 0.40 && frame <= d * 0.48;
  const isClick3 = frame >= d * 0.72 && frame <= d * 0.80;
  const buttonActive = isClick1 || isClick2 || isClick3;

  const rejectPop = isOutOfReach
    ? spring({ frame: Math.max(0, frame - Math.floor(d * 0.72)), fps, config: { damping: 16, stiffness: 180 } })
    : 0;

  return (
    <div style={{ fontFamily: fontSans }} className="absolute inset-0 pointer-events-none p-16 flex flex-col justify-between">
      <div
        style={{
          ...cardStyle,
          opacity: enter,
          borderColor: isOutOfReach ? '#ef4444' : '#2563eb',
          translate: `${interpolate(enter, [0, 1], [-44, 0], { easing: Easing.bezier(0.16, 1, 0.3, 1) })}px 0px`,
          scale: `${isOutOfReach ? interpolate(rejectPop, [0, 1], [1, 1.05]) : 1.04}`,
          transformOrigin: 'top left',
        }}
        className="w-[560px] rounded-2xl border-2 p-7 text-[#f8fafc] space-y-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#334155] pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#2563eb] flex items-center justify-center">
              <Crosshair className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#60a5fa]">Cinemática Inversa</div>
              <div className="text-2xl font-bold">Control por Coordenadas (X, Y, Z)</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3.5 text-center" style={{ fontFamily: fontMono }}>
          <div className="p-3.5 rounded-xl bg-[#0f172a] border-2 border-[#334155]">
            <span className="text-xs font-bold text-[#34d399] block" style={{ fontFamily: fontSans }}>Objetivo X</span>
            <span className="text-3xl font-extrabold text-[#34d399] mt-1 block">
              {state.targetReticlePos[0].toFixed(2)}
            </span>
            <span className="text-xs text-[#64748b]">metros</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0f172a] border-2 border-[#334155]">
            <span className="text-xs font-bold text-[#818cf8] block" style={{ fontFamily: fontSans }}>Objetivo Y</span>
            <span className="text-3xl font-extrabold text-[#818cf8] mt-1 block">
              {state.targetReticlePos[1].toFixed(2)}
            </span>
            <span className="text-xs text-[#64748b]">metros</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0f172a] border-2 border-[#334155]">
            <span className="text-xs font-bold text-[#fbbf24] block" style={{ fontFamily: fontSans }}>Objetivo Z</span>
            <span className="text-3xl font-extrabold text-[#fbbf24] mt-1 block">
              {state.targetReticlePos[2].toFixed(2)}
            </span>
            <span className="text-xs text-[#64748b]">metros</span>
          </div>
        </div>

        <div
          style={{
            scale: buttonActive ? '0.97' : '1',
            backgroundColor: isOutOfReach ? '#dc2626' : buttonActive ? '#1d4ed8' : '#2563eb',
          }}
          className="w-full py-3.5 px-5 rounded-xl text-white font-bold text-lg flex items-center justify-center gap-2.5 shadow-lg"
        >
          <Crosshair className="w-5 h-5" />
          <span>{isOutOfReach ? 'Validando Alcance (ρ > 3.20 m)...' : 'Mover a Coordenada'}</span>
        </div>

        <div className="p-3.5 rounded-xl bg-[#0f172a]/90 border border-[#334155] flex items-center justify-between text-sm">
          <span className="text-[#94a3b8]">Postura segura automática:</span>
          <span style={{ fontFamily: fontMono }} className="font-bold text-[#38bdf8]">
            Codo Arriba (θ₃ = {state.theta3Deg.toFixed(1)}°)
          </span>
        </div>

        {isOutOfReach ? (
          <div className="p-4 rounded-xl bg-[#7f1d1d]/90 border-2 border-[#ef4444] text-[#fecaca] text-base font-bold flex items-center gap-3">
            <ShieldAlert className="w-6 h-6 text-[#ef4444] shrink-0" />
            <span>Punto fuera de alcance: rechazado al instante sin fallos ni NaN.</span>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-[#064e3b]/65 border border-[#10b981]/60 text-[#a7f3d0] text-sm font-semibold flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#10b981] shrink-0" />
            <span>Destino válido dentro de la envolvente física de trabajo.</span>
          </div>
        )}
      </div>
    </div>
  );
};

export const Scene4Overlay: React.FC<SceneOverlayProps> = ({ startFrame, fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const state = getRobotChoreographyAtFrame(startFrame + frame);

  const enter = spring({ frame, fps, config: { damping: 200 } });
  const pct = Math.round(((state.pickPlaceStepIndex + 1) / PICK_PLACE_STEPS.length) * 100);

  const phases = [
    { label: '1. Aproximar', range: [0, 1] },
    { label: '2. Sujetar Cubo', range: [2, 3] },
    { label: '3. Transportar', range: [4, 5] },
    { label: '4. Depositar', range: [6, 7] },
    { label: '5. Retornar', range: [8, 9] },
  ];

  return (
    <div style={{ fontFamily: fontSans }} className="absolute inset-0 pointer-events-none p-16 flex justify-between items-start">
      <div
        style={{
          ...cardStyle,
          opacity: enter,
          translate: `0px ${interpolate(enter, [0, 1], [-28, 0])}px`,
        }}
        className="w-[570px] rounded-2xl border-2 border-[#ea580c]/60 p-7 text-[#f8fafc] space-y-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#334155] pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#ea580c] flex items-center justify-center">
              <Box className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#fb923c]">Automatización Industrial</div>
              <div className="text-2xl font-bold">Rutina Pick & Place (10 Pasos)</div>
            </div>
          </div>
          <span
            style={{ fontFamily: fontMono }}
            className="px-3.5 py-1.5 rounded-lg bg-[#ea580c] text-white text-sm font-extrabold whitespace-nowrap"
          >
            Paso {state.pickPlaceStepIndex + 1} / {PICK_PLACE_STEPS.length}
          </span>
        </div>

        <div className="flex gap-2 flex-wrap">
          {phases.map((p) => {
            const active =
              state.pickPlaceStepIndex >= p.range[0] && state.pickPlaceStepIndex <= p.range[1];
            const done = state.pickPlaceStepIndex > p.range[1];
            return (
              <div
                key={p.label}
                style={{
                  backgroundColor: active
                    ? '#2563eb'
                    : done
                    ? 'rgba(16, 185, 129, 0.2)'
                    : 'rgba(15, 23, 42, 0.8)',
                  borderColor: active ? '#60a5fa' : done ? '#10b981' : '#334155',
                  color: active ? '#ffffff' : done ? '#34d399' : '#94a3b8',
                  scale: active ? '1.06' : '1',
                }}
                className="px-3 py-1.5 rounded-lg border text-xs font-bold"
              >
                {p.label}
              </div>
            );
          })}
        </div>

        <div className="space-y-2.5">
          <div className="flex justify-between items-center text-lg font-bold">
            <span className="text-[#60a5fa]">{state.pickPlaceStepName}</span>
            <span style={{ fontFamily: fontMono }} className="text-[#cbd5e1]">
              {pct}%
            </span>
          </div>
          <div className="w-full h-3.5 rounded-full bg-[#1e293b] overflow-hidden">
            <div style={{ width: `${pct}%` }} className="h-full bg-[#2563eb] rounded-full" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm pt-1" style={{ fontFamily: fontMono }}>
          <div className="p-3.5 rounded-xl bg-[#0f172a] border border-[#334155] flex justify-between items-center">
            <span className="text-[#94a3b8]" style={{ fontFamily: fontSans }}>Apertura Pinza:</span>
            <span className="font-extrabold text-lg text-[#84cc16]">{state.gripperAperture.toFixed(1)} mm</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0f172a] border border-[#334155] flex justify-between items-center">
            <span className="text-[#94a3b8]" style={{ fontFamily: fontSans }}>Estado Pieza:</span>
            <span className="font-extrabold text-lg text-[#fbbf24] uppercase">
              {state.cubeLocation === 'gripped' ? 'Sujeta' : state.cubeLocation === 'place' ? 'En Destino' : 'En Carga'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const Scene5Overlay: React.FC<SceneOverlayProps> = ({ startFrame, fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const state = getRobotChoreographyAtFrame(startFrame + frame);
  const d = TIMELINE.scenes.scene5.durationInFrames;

  const enter = spring({ frame, fps, config: { damping: 200 } });
  const torque = state.telemetry.torque;
  const torquePct = Math.min(100, Math.round((torque?.torqueRatio || 0) * 100));
  const isTorquePhase = frame >= d * 0.36;

  const focusSpring = isTorquePhase
    ? spring({ frame: Math.max(0, frame - Math.floor(d * 0.36)), fps, config: { damping: 18, stiffness: 150 } })
    : 0;

  const levelColor =
    torque?.level === 'red' ? '#ef4444' : torque?.level === 'amber' ? '#f59e0b' : '#10b981';

  const cardScale = isTorquePhase ? interpolate(focusSpring, [0, 1], [0.95, 1.08]) : 0.92;

  return (
    <div style={{ fontFamily: fontSans }} className="absolute inset-0 pointer-events-none p-16 flex flex-col justify-between">
      <div className="flex justify-between items-start gap-6">
        <div
          style={{
            ...cardStyle,
            opacity: enter,
            borderColor: torque?.isOverloaded ? '#ef4444' : isTorquePhase ? levelColor : 'rgba(51, 65, 85, 0.95)',
            translate: `${interpolate(enter, [0, 1], [-40, 0])}px 0px`,
            scale: `${cardScale}`,
            transformOrigin: 'top left',
          }}
          className="w-[540px] rounded-2xl border-2 p-7 text-[#f8fafc] space-y-5 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#334155] pb-4">
            <div className="flex items-center gap-3 min-w-0">
              {torque?.isOverloaded ? (
                <SolidRedAlertIcon className="w-8 h-8 shrink-0" />
              ) : (
                <Gauge className="w-7 h-7 text-[#ea580c] shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#94a3b8]">Seguridad & Física</div>
                <div className="text-2xl font-bold leading-tight">Torque Realista en Hombro (J2)</div>
              </div>
            </div>
            <span
              style={{
                fontFamily: fontMono,
                backgroundColor: torque?.isOverloaded ? '#ef4444' : 'rgba(15, 23, 42, 0.9)',
                color: torque?.isOverloaded ? '#ffffff' : levelColor,
                borderColor: torque?.isOverloaded ? 'transparent' : levelColor,
              }}
              className={`px-3.5 py-1.5 rounded-lg text-lg font-extrabold whitespace-nowrap shrink-0 ${
                torque?.isOverloaded ? 'border-0' : 'border-2'
              }`}
            >
              {torque ? `${torque.torqueNm.toFixed(1)} N·m` : '0.0 N·m'}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm font-bold">
              <span style={{ color: levelColor }}>{torque?.statusLabel}</span>
              <span style={{ fontFamily: fontMono, color: levelColor }}>{torquePct}%</span>
            </div>
            <div className="w-full h-3.5 rounded-full bg-[#1e293b] overflow-hidden">
              <div
                style={{ width: `${torquePct}%`, backgroundColor: levelColor }}
                className="h-full rounded-full"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#0f172a] border border-[#334155] space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[#cbd5e1]">
                Masa del Cubo ({torque?.isGripped ? 'Sujeto en pinza' : 'En reposo · 0 kg en pinza'}):
              </span>
              <span style={{ fontFamily: fontMono }} className="text-xl font-extrabold text-[#f8fafc]">
                {state.payloadMass.toFixed(1)} kg
              </span>
            </div>
            <VisualSlider
              value={state.payloadMass}
              min={0.5}
              max={10.0}
              color={torque?.isOverloaded ? '#ef4444' : '#ea580c'}
              active={frame >= d * 0.65}
            />
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs text-center" style={{ fontFamily: fontMono }}>
            <div className="p-3 rounded-xl bg-[#0f172a] border border-[#334155]">
              <span className="text-[#94a3b8] block text-[11px]" style={{ fontFamily: fontSans }}>Brazos</span>
              <span className="font-bold text-base">{torque ? (torque.link1MassKg + torque.link2MassKg).toFixed(2) : '3.76'} kg</span>
            </div>
            <div className="p-3 rounded-xl bg-[#0f172a] border border-[#334155]">
              <span className="text-[#94a3b8] block text-[11px]" style={{ fontFamily: fontSans }}>Pinza + Cubo</span>
              <span className="font-bold text-base">{torque ? torque.tcpMassKg.toFixed(2) : '0.30'} kg</span>
            </div>
            <div className="p-3 rounded-xl bg-[#0f172a] border border-[#334155]">
              <span className="text-[#94a3b8] block text-[11px]" style={{ fontFamily: fontSans }}>Palanca r</span>
              <span className="font-bold text-base">{torque ? torque.leverArmM.toFixed(2) : '0.00'} m</span>
            </div>
          </div>
        </div>

        {state.safetyBanner && (
          <div
            className={`max-w-lg px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3.5 text-lg font-bold ${
              state.safetyBanner.type === 'overload'
                ? 'border-0 bg-[#450a0a]/95 text-[#fecaca]'
                : 'border-2 border-[#f59e0b] bg-[#78350f]/95 text-[#fde68a]'
            }`}
          >
            {state.safetyBanner.type === 'overload' ? (
              <SolidRedAlertIcon className="w-8 h-8 shrink-0" />
            ) : (
              <ShieldAlert className="w-8 h-8 text-[#f59e0b] shrink-0" />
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
  const d = TIMELINE.scenes.scene6.durationInFrames;

  const enter = spring({ frame, fps, config: { damping: 200 } });
  const activeStage = frame < d * 0.38 ? 0 : frame < d * 0.68 ? 1 : 2;

  const pillars = [
    {
      idx: 0,
      badge: '01 · ENTORNO DE INGENIERÍA',
      title: 'Antigravity IDE',
      subtitle: 'Orquestación completa asistida por IA',
      desc: 'Permitió diseñar y refinar pieza por pieza la geometría CAD del brazo, validar la matemática, corregir límites físicos y construir esta presentación.',
      tags: ['Arquitectura modular', 'Rediseño CAD 3D', 'Verificación continua'],
      color: '#ea580c',
      icon: Sparkles,
      enterDelay: 8,
    },
    {
      idx: 1,
      badge: '02 · VISUALIZACIÓN EN NAVEGADOR',
      title: 'React + Three.js',
      subtitle: 'Escena 3D interactiva sin instalaciones',
      desc: 'Renderizado en tiempo real con iluminación de estudio CAD, sombras suaves, malla metálica articulada y controles responsivos.',
      tags: ['React 19 + Tailwind', 'Three.js / R3F', '60 FPS en WebGL'],
      color: '#38bdf8',
      icon: Layers,
      enterDelay: 16,
    },
    {
      idx: 2,
      badge: '03 · LÓGICA Y DETERMINISMO',
      title: 'Núcleo Matemático',
      subtitle: 'Cinemática FK/IK y Física en JavaScript',
      desc: 'Un motor aislado en kinematics.js calcula cada ángulo, trayectoria Pick & Place, colisiones contra mesa y torque dinámico J2 sin servidores externos.',
      tags: ['kinematics.js puro', 'Cero errores NaN', 'Pruebas deterministas'],
      color: '#10b981',
      icon: Code2,
      enterDelay: 24,
    },
  ];

  return (
    <div
      style={{ fontFamily: fontSans }}
      className="absolute inset-0 bg-[#0b1220] text-[#f8fafc] p-16 flex flex-col justify-between overflow-hidden"
    >
      {/* Fondo técnico CAD 2D sutil */}
      <svg className="absolute inset-0 w-full h-full opacity-25 pointer-events-none" aria-hidden="true">
        <defs>
          <pattern id="cad-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#1e293b" strokeWidth="1.2" />
            <circle cx="0" cy="0" r="1.5" fill="#334155" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#cad-grid)" />
      </svg>
      <div
        style={{
          background:
            'radial-gradient(ellipse 55% 45% at 20% 25%, rgba(234, 88, 12, 0.14), transparent 70%), radial-gradient(ellipse 50% 45% at 85% 75%, rgba(56, 189, 248, 0.12), transparent 70%)',
        }}
        className="absolute inset-0 pointer-events-none"
      />

      {/* Encabezado */}
      <div
        style={{
          opacity: enter,
          translate: `0px ${interpolate(enter, [0, 1], [-20, 0])}px`,
        }}
        className="relative flex items-end justify-between border-b border-[#1e293b] pb-7"
      >
        <div className="space-y-3">
          <div
            style={{ fontFamily: fontMono }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#ea580c]/15 border border-[#ea580c]/40 text-[#fb923c] text-sm font-bold tracking-widest uppercase"
          >
            <Sparkles className="w-4 h-4" />
            Detrás de Escena · Cómo se Construyó
          </div>
          <h2 className="text-[64px] font-extrabold tracking-tight leading-none text-[#f8fafc]">
            Ingeniería <span className="text-[#ea580c]">en Código</span> con Antigravity IDE
          </h2>
        </div>

        <div
          style={{ fontFamily: fontMono }}
          className="px-5 py-3 rounded-xl bg-[#0f172a] border border-[#334155] text-base text-[#cbd5e1] flex items-center gap-3"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" />
          <span>100% Ejecutable en Navegador · Sin Backend Pesado</span>
        </div>
      </div>

      {/* Pipeline de 3 Pilares con foco secuencial */}
      <div className="relative grid grid-cols-3 gap-12 items-stretch my-auto py-8">
        {pillars.map((pillar, i) => {
          const cardEnter = spring({
            frame,
            fps,
            delay: pillar.enterDelay,
            config: { damping: 20, stiffness: 160 },
          });
          const isFocused = activeStage === pillar.idx;
          const focusStart = pillar.idx === 0 ? 0 : pillar.idx === 1 ? Math.floor(d * 0.38) : Math.floor(d * 0.68);
          const pop = isFocused
            ? spring({ frame: Math.max(0, frame - focusStart), fps, config: { damping: 18, stiffness: 170 } })
            : 0;
          const cardScale = isFocused ? interpolate(pop, [0, 1], [1.0, 1.045]) : 0.96;
          const Icon = pillar.icon;

          return (
            <div key={pillar.title} className="relative flex items-stretch">
              <div
                style={{
                  backgroundColor: isFocused ? '#111c33' : '#0f172a',
                  borderColor: isFocused ? pillar.color : '#334155',
                  boxShadow: isFocused
                    ? `0 24px 56px rgba(2, 6, 23, 0.8), 0 0 0 1px ${pillar.color}44`
                    : '0 16px 32px rgba(2, 6, 23, 0.45)',
                  opacity: interpolate(cardEnter, [0, 1], [0, isFocused ? 1 : 0.68]),
                  translate: `0px ${interpolate(cardEnter, [0, 1], [32, 0])}px`,
                  scale: `${cardScale}`,
                }}
                className="w-full rounded-3xl border-2 p-8 flex flex-col justify-between space-y-6"
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      style={{
                        fontFamily: fontMono,
                        color: pillar.color,
                        backgroundColor: `${pillar.color}1a`,
                        borderColor: `${pillar.color}55`,
                      }}
                      className="px-3 py-1 rounded-lg border text-xs font-extrabold tracking-wider"
                    >
                      {pillar.badge}
                    </span>
                    <div
                      style={{
                        backgroundColor: `${pillar.color}22`,
                        borderColor: `${pillar.color}66`,
                      }}
                      className="w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0"
                    >
                      <Icon className="w-6 h-6" style={{ color: pillar.color }} />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-4xl font-extrabold text-[#f8fafc] tracking-tight">{pillar.title}</h3>
                    <div style={{ color: pillar.color }} className="text-lg font-bold mt-1.5">
                      {pillar.subtitle}
                    </div>
                  </div>

                  <p className="text-xl text-[#cbd5e1] leading-relaxed">{pillar.desc}</p>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2 border-t border-[#1e293b]">
                  {pillar.tags.map((tag) => (
                    <span
                      key={tag}
                      style={{ fontFamily: fontMono }}
                      className="px-3 py-1.5 rounded-lg bg-[#0b1220] border border-[#334155] text-sm font-semibold text-[#e2e8f0]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {i < pillars.length - 1 && (
                <div className="absolute -right-9 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-[#1e293b] border border-[#475569] flex items-center justify-center">
                  <ArrowRight className="w-4 h-4 text-[#94a3b8]" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Barra inferior de síntesis */}
      <div
        style={{
          opacity: enter,
          backgroundColor: '#0f172a',
          borderColor: '#334155',
        }}
        className="relative rounded-2xl border px-8 py-5 flex items-center justify-between"
      >
        <div className="flex items-center gap-4">
          <CheckCircle2 className="w-7 h-7 text-[#10b981] shrink-0" />
          <span className="text-xl font-semibold text-[#e2e8f0]">
            Desde el modelo CAD hasta este video de presentación: todo construido de extremo a extremo con código verificable.
          </span>
        </div>
        <span style={{ fontFamily: fontMono }} className="text-base font-bold text-[#fb923c] whitespace-nowrap">
          Antigravity IDE + React + Three.js
        </span>
      </div>
    </div>
  );
};

const QrCodeSvg: React.FC<{ sizePx?: number }> = ({ sizePx = 280 }) => {
  const n = qrData.size;
  const pad = 2;
  const vb = n + pad * 2;
  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox={`0 0 ${vb} ${vb}`}
      shapeRendering="crispEdges"
      aria-label={`Código QR para ${qrData.url}`}
    >
      <rect x={0} y={0} width={vb} height={vb} fill="#ffffff" />
      {qrData.rows.map((row: number[], r: number) =>
        row.map((cell: number, c: number) =>
          cell === 1 ? (
            <rect key={`${r}-${c}`} x={c + pad} y={r + pad} width={1} height={1} fill="#0f172a" />
          ) : null
        )
      )}
    </svg>
  );
};

export const Scene7Overlay: React.FC<SceneOverlayProps> = ({ fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = TIMELINE.scenes.scene7.durationInFrames;

  const enter = spring({ frame, fps, config: { damping: 200 } });

  const b1 = Math.floor(d * 0.28);
  const b2 = Math.floor(d * 0.52);
  const b3 = Math.floor(d * 0.76);

  const stageIdx = frame < b1 ? 0 : frame < b2 ? 1 : frame < b3 ? 2 : 3;

  // Smooth zoom & pan across real Light Mode captures without abrupt cuts
  const zoomScale =
    frame < b1
      ? interpolate(frame, [0, b1], [1.0, 1.03], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : frame < b2
      ? interpolate(frame, [b1, b1 + 24], [1.03, 1.46], {
          easing: Easing.inOut(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : frame < b3
      ? interpolate(frame, [b2, b2 + 24], [1.46, 1.24], {
          easing: Easing.inOut(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : interpolate(frame, [b3, b3 + 24], [1.24, 1.44], {
          easing: Easing.inOut(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  const panX =
    frame < b1
      ? 0
      : frame < b2
      ? interpolate(frame, [b1, b1 + 24], [0, 320], {
          easing: Easing.inOut(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : frame < b3
      ? interpolate(frame, [b2, b2 + 24], [320, 40], {
          easing: Easing.inOut(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : interpolate(frame, [b3, b3 + 24], [40, -310], {
          easing: Easing.inOut(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  const panY =
    frame < b1
      ? 0
      : frame < b2
      ? interpolate(frame, [b1, b1 + 24], [0, 35], {
          easing: Easing.inOut(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : frame < b3
      ? interpolate(frame, [b2, b2 + 24], [35, 30], {
          easing: Easing.inOut(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : interpolate(frame, [b3, b3 + 24], [30, -10], {
          easing: Easing.inOut(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  // Cross-dissolve stacked light-mode UI captures cleanly
  const overviewOpacity =
    frame < b2 - 8 ? 1 : interpolate(frame, [b2 - 8, b2 + 8], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const pickOpacity =
    frame < b2 - 8
      ? 0
      : frame < b3 - 8
      ? interpolate(frame, [b2 - 8, b2 + 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : interpolate(frame, [b3 - 8, b3 + 8], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const reportOpacity =
    frame < b3 - 8 ? 0 : interpolate(frame, [b3 - 8, b3 + 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const callouts = [
    { tag: 'INTERFAZ WEB EN VISTA CLARA', label: 'Accesible al instante desde cualquier navegador', color: '#ea580c' },
    { tag: 'PANEL IZQUIERDO EN VIVO', label: 'Sliders J1–J3, Pinza Industrial y Cinemática Inversa', color: '#2563eb' },
    { tag: 'AUTOMATIZACIÓN PICK & PLACE', label: 'Ejecución autónoma de 10 pasos con seguimiento visual', color: '#ea580c' },
    { tag: 'PANEL DERECHO DE CÁLCULOS', label: 'Ecuaciones en tiempo real, Torque J2 y Ley de Cosenos', color: '#10b981' },
  ];
  const activeCallout = callouts[stageIdx];

  return (
    <div
      style={{ fontFamily: fontSans }}
      className="absolute inset-0 bg-[#0b1220] text-[#f8fafc] px-14 py-10 flex flex-col justify-between gap-6 overflow-hidden"
    >
      {/* Top Bar Header */}
      <div
        style={{
          opacity: enter,
          translate: `0px ${interpolate(enter, [0, 1], [-18, 0])}px`,
        }}
        className="flex items-center justify-between gap-6 shrink-0"
      >
        <div className="space-y-1">
          <div style={{ fontFamily: fontMono }} className="text-xs font-bold uppercase tracking-widest text-[#38bdf8]">
            Plataforma Abierta al Público · Vista Clara
          </div>
          <h2 className="text-4xl font-extrabold tracking-tight text-[#f8fafc]">
            Pruébalo Online en <span className="text-[#ea580c]">robokinetic3d.vercel.app</span>
          </h2>
        </div>

        <div
          style={{
            borderColor: activeCallout.color,
            backgroundColor: '#0f172a',
          }}
          className="px-5 py-3 rounded-2xl border-2 flex items-center gap-3.5 shadow-xl"
        >
          <span style={{ backgroundColor: activeCallout.color }} className="w-3 h-3 rounded-full shrink-0" />
          <div>
            <div style={{ fontFamily: fontMono, color: activeCallout.color }} className="text-xs font-extrabold uppercase tracking-wider">
              {activeCallout.tag}
            </div>
            <div className="text-lg font-bold text-[#f8fafc]">{activeCallout.label}</div>
          </div>
        </div>
      </div>

      {/* Browser Window Showcase (Light Mode) */}
      <div
        style={{
          opacity: enter,
          scale: `${interpolate(enter, [0, 1], [0.96, 1])}`,
        }}
        className="flex-1 min-h-0 rounded-2xl border-2 border-[#334155] bg-[#f8fafc] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Browser Chrome */}
        <div className="h-12 px-5 bg-[#e2e8f0] border-b border-[#cbd5e1] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full bg-[#ef4444]" />
            <span className="w-3.5 h-3.5 rounded-full bg-[#f59e0b]" />
            <span className="w-3.5 h-3.5 rounded-full bg-[#10b981]" />
          </div>

          <div
            style={{ fontFamily: fontMono }}
            className="px-6 py-1.5 rounded-lg bg-[#ffffff] border border-[#cbd5e1] text-sm font-semibold text-[#0f172a] flex items-center gap-2 shadow-xs"
          >
            <Lock className="w-3.5 h-3.5 text-[#10b981]" />
            <span>https://robokinetic3d.vercel.app/</span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-[#ffffff] border border-[#cbd5e1] text-xs font-bold text-[#0f172a]">
            <Sun className="w-4 h-4 text-[#ea580c]" />
            <span>Vista Clara</span>
          </div>
        </div>

        {/* Light Mode Real UI Viewport */}
        <div className="relative flex-1 overflow-hidden bg-[#f8fafc]">
          <div
            style={{
              scale: `${zoomScale}`,
              translate: `${panX}px ${panY}px`,
            }}
            className="w-full h-full relative flex items-center justify-center"
          >
            <Img
              src={staticFile('web/web-light-overview.png')}
              style={{ opacity: overviewOpacity }}
              className="absolute inset-0 w-full h-full object-contain"
            />
            <Img
              src={staticFile('web/web-light-pickplace.png')}
              style={{ opacity: pickOpacity }}
              className="absolute inset-0 w-full h-full object-contain"
            />
            <Img
              src={staticFile('web/web-light-report.png')}
              style={{ opacity: reportOpacity }}
              className="absolute inset-0 w-full h-full object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export const Scene8Overlay: React.FC<SceneOverlayProps> = ({ fontSans, fontMono }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 200 } });
  const qrSpring = spring({ frame, fps, delay: 14, config: { damping: 20, stiffness: 160 } });
  const leakAlpha = interpolate(frame, [0, 60, 140], [0.26, 0.16, 0.08], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{ fontFamily: fontSans }} className="absolute inset-0 pointer-events-none p-16 flex justify-between items-stretch gap-12">
      <div
        style={{
          opacity: leakAlpha,
          background:
            'radial-gradient(ellipse 65% 55% at 85% 20%, rgba(234, 88, 12, 0.32), rgba(56, 189, 248, 0.14) 55%, transparent 80%)',
        }}
        className="absolute inset-0 pointer-events-none"
      />

      {/* Columna izquierda: Título Hero + UPAO + Autores */}
      <div className="relative flex flex-col justify-between max-w-2xl">
        <div
          style={{
            opacity: enter,
            translate: `0px ${interpolate(enter, [0, 1], [-24, 0])}px`,
          }}
          className="space-y-3"
        >
          <div style={{ fontFamily: fontMono }} className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#ea580c]/20 border border-[#ea580c]/50 text-[#fb923c] text-sm font-bold uppercase tracking-widest">
            Proyecto Terminado · Acceso Público
          </div>
          <h2 className="text-[84px] font-extrabold text-[#f8fafc] leading-none">
            Robo<span className="text-[#ea580c]">Kinetic</span> 3D
          </h2>
          <p className="text-2xl text-[#cbd5e1] leading-snug">
            Simulador robótico 3 DOF abierto para estudiantes, docentes y entusiastas de la automatización.
          </p>
        </div>

        <div
          style={{
            ...cardStyle,
            opacity: enter,
            translate: `0px ${interpolate(enter, [0, 1], [28, 0])}px`,
          }}
          className="rounded-2xl border-2 p-6 space-y-4"
        >
          <div className="flex items-center gap-3 border-b border-[#334155] pb-3.5">
            <GraduationCap className="w-6 h-6 text-[#ea580c] shrink-0" />
            <div>
              <div className="text-lg font-extrabold text-[#f8fafc]">
                Universidad Privada Antenor Orrego (UPAO)
              </div>
              <div style={{ fontFamily: fontMono }} className="text-xs font-bold text-[#60a5fa]">
                2.º Ciclo · Ingeniería Electrónica y Mecatrónica
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-sm text-[#cbd5e1]">
            <Users className="w-5 h-5 text-[#38bdf8] shrink-0" />
            <span className="font-semibold">
              Sebastian Aguilar Alvarado · Harry Campos Morillas · Adrián Melendez Gennell
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#94a3b8]" style={{ fontFamily: fontMono }}>
            <Sparkles className="w-4 h-4 text-[#10b981] shrink-0" />
            <span>Construido con Antigravity IDE + React + Three.js</span>
          </div>
        </div>
      </div>

      {/* Columna derecha: Tarjeta QR Escaneable hacia robokinetic3d.vercel.app */}
      <div
        style={{
          ...cardStyle,
          opacity: qrSpring,
          borderColor: '#ea580c',
          scale: `${interpolate(qrSpring, [0, 1], [0.9, 1])}`,
          translate: `${interpolate(qrSpring, [0, 1], [40, 0])}px 0px`,
        }}
        className="relative self-center w-[470px] rounded-3xl border-2 p-8 text-[#f8fafc] flex flex-col items-center text-center space-y-5"
      >
        <div
          style={{ fontFamily: fontMono }}
          className="px-4 py-1.5 rounded-full bg-[#ea580c]/20 border border-[#ea580c]/60 text-[#fb923c] text-xs font-extrabold uppercase tracking-widest"
        >
          Prueba la Web en Vivo
        </div>

        <h3 className="text-3xl font-extrabold leading-tight">
          Escanea para Abrir RoboKinetic 3D
        </h3>

        <div className="p-4 rounded-2xl bg-[#ffffff] border-4 border-[#e2e8f0] shadow-2xl">
          <QrCodeSvg sizePx={276} />
        </div>

        <div className="w-full space-y-2.5 pt-1">
          <div
            style={{ fontFamily: fontMono }}
            className="w-full py-3 px-4 rounded-xl bg-[#0b1220] border border-[#334155] text-[#38bdf8] text-lg font-extrabold flex items-center justify-center gap-2.5"
          >
            <Globe className="w-5 h-5 text-[#ea580c] shrink-0" />
            <span>robokinetic3d.vercel.app</span>
          </div>
          <p className="text-sm text-[#94a3b8] font-medium">
            Disponible sin descargas ni registros · Vista Clara y Oscura
          </p>
        </div>
      </div>
    </div>
  );
};
