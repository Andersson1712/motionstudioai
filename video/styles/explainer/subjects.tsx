/**
 * Sujetos del pack explicativo: este estilo no dibuja personas, así que el papel de protagonista
 * lo juega la interfaz. Hay cuatro sujetos y cada pose se interpreta en los cuatro:
 *
 *   phone → el celular con la app abierta (el sujeto principal: es lo que el video muestra)
 *   card  → una tarjeta de producto o de pedido (primer plano de una sola pieza de UI)
 *   pill  → una píldora de estado (el cambio de estado de un pedido)
 *   ring  → un anillo de progreso o de tiempo (lo que se mide: mesa, espera, cuenta)
 *
 * Todos son SVG y deterministas: el mismo frame da siempre el mismo dibujo, así el MP4 coincide
 * con la vista previa. Los textos de la interfaz son barras, no palabras inventadas: lo que se lee
 * en pantalla lo aportan los elementos del plan, que salen del guion.
 */
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Bar, C, Check, easeOut, FONT, Halo, Thumb, usePop, useUid } from "./kit";
import { ROW, fitRow, subjectInitials } from "./layout.mjs";

export type SubjectKind = "phone" | "card" | "pill" | "ring";
export type SubjectPose =
  | "idle"
  | "enter"
  | "tilt"
  | "focus"
  | "pulse"
  | "scan"
  | "confirm";

type Pose = SubjectPose;

// ---------- Celular ----------

const PW = 470;
const PH = 880;

const PhoneRows: React.FC<{ pose: Pose; f: number; words: string[] }> = ({ pose, f, words }) => {
  const rows = [0, 1, 2, 3];
  return (
    <g>
      {rows.map((i) => {
        const top = -676 + i * 116;
        const has = i < (pose === "confirm" || pose === "scan" ? 0 : pose === "focus" ? 3 : 4);
        if (!has) return null;
        const enter = pose === "enter" ? interpolate(f, [i * 4, i * 4 + 12], [0, 1], easeOut) : 1;
        const dim = pose === "focus" && i !== 0 ? 0.4 : 1;
        const active = pose === "focus" && i === 0;
        return (
          <g
            key={i}
            transform={`translate(${(1 - enter) * 90},0)`}
            opacity={enter * dim}
          >
            <rect
              x={-198}
              y={top}
              width={396}
              height={100}
              rx={26}
              fill={active ? C.panelHi : "rgba(255,255,255,0.045)"}
              stroke={active ? C.orange : "transparent"}
              strokeWidth={3}
            />
            <Thumb cx={-142} cy={top + 50} r={34} label={subjectInitials(fitRow(words[i]))} />
            {words[i] ? (
              <text
                x={-92}
                y={top + 58}
                fontFamily={FONT}
                fontSize={ROW.font}
                fontWeight={600}
                fill="#eaf1fb"
              >
                {fitRow(words[i])}
              </text>
            ) : (
              <>
                <Bar x={-92} y={top + 30} w={150} />
                <Bar x={-92} y={top + 58} w={92} h={12} opacity={0.3} />
              </>
            )}
            <Bar x={112} y={top + 42} w={64} h={16} fill={C.orange} opacity={0.95} />
          </g>
        );
      })}
    </g>
  );
};

/** Código QR con esquinas y barrido: el gesto de "escaneá la mesa". */
const PhoneQr: React.FC<{ f: number }> = ({ f }) => {
  const t = (f * 5) % 300;
  return (
    <g>
      <rect x={-150} y={-690} width={300} height={300} rx={30} fill="#f4f7fb" />
      {Array.from({ length: 36 }, (_, i) => {
        const gx = i % 6;
        const gy = Math.floor(i / 6);
        const on = (i * 7 + 3) % 5 > 1;
        if (!on) return null;
        return (
          <rect
            key={i}
            x={-126 + gx * 44}
            y={-666 + gy * 44}
            width={28}
            height={28}
            rx={4}
            fill="#0a1220"
          />
        );
      })}
      <rect x={-150} y={-690 + 120} width={300} height={3} fill={C.green} opacity={0.5} />
      <line
        x1={-150}
        y1={-690 + t}
        x2={150}
        y2={-690 + t}
        stroke={C.green}
        strokeWidth={5}
        opacity={0.85}
      />
      {[
        { x: -186, y: -726, sx: 1, sy: 1 },
        { x: 186, y: -726, sx: -1, sy: 1 },
        { x: -186, y: -354, sx: 1, sy: -1 },
        { x: 186, y: -354, sx: -1, sy: -1 },
      ].map((p, i) => (
        <path
          key={i}
          d={`M${p.x + p.sx * 34},${p.y} L${p.x},${p.y} L${p.x},${p.y + p.sy * 34}`}
          fill="none"
          stroke={C.green}
          strokeWidth={9}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
};

const PhoneConfirm: React.FC<{ f: number }> = ({ f }) => {
  const p = usePop(2, 12);
  return (
    <g transform={`translate(0,-520) scale(${0.7 + 0.3 * p})`} opacity={Math.min(1, p * 2)}>
      <circle r={96} fill={C.green} opacity={0.16} />
      <Check r={78} />
      <Bar x={-90} y={118} w={180} h={18} opacity={0.8} />
      <Bar x={-56} y={146} w={112} h={12} opacity={0.3} />
      <circle r={96} fill="none" stroke={C.green} strokeWidth={4} opacity={0.35 + 0.2 * Math.sin(f / 8)} />
    </g>
  );
};

const Phone: React.FC<{ pose: Pose; title?: string; rows?: string[] }> = ({ pose, title, rows }) => {
  const f = useCurrentFrame();
  const id = useUid("phone");
  const p = usePop(0, 13);
  const tilt = pose === "tilt" ? interpolate(f, [0, 14], [0, 1], easeOut) : 0;
  const list = pose === "confirm" || pose === "scan";
  const words = rows ?? [];
  return (
    <g>
      {(pose === "pulse" || pose === "focus") && <Halo r={520} k={pose === "pulse" ? 1 : 0.45} />}
      <g
        transform={`rotate(${-5 * tilt}) translate(0,${-tilt * 10}) scale(${1 + tilt * 0.03})`}
        opacity={Math.min(1, p * 2)}
      >
        <defs>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#101c31" />
            <stop offset="1" stopColor="#070c16" />
          </linearGradient>
        </defs>
        <rect
          x={-PW / 2}
          y={-PH}
          width={PW}
          height={PH}
          rx={68}
          fill="#090e18"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth={3}
        />
        <rect x={-PW / 2 + 11} y={-PH + 11} width={PW - 22} height={PH - 22} rx={58} fill={`url(#${id}s)`} />
        <rect x={-78} y={-PH + 22} width={156} height={28} rx={14} fill="#04070d" />
        {/* barra de estado */}
        <Bar x={-186} y={-800} w={46} h={14} opacity={0.6} />
        <Bar x={120} y={-800} w={68} h={12} opacity={0.5} />
        {/* encabezado de la app */}
        {title ? (
          <text x={-186} y={-748} fontFamily={FONT} fontSize={32} fontWeight={700} fill="#f2f7ff">
            {title}
          </text>
        ) : (
          <Bar x={-186} y={-756} w={152} h={22} opacity={0.9} />
        )}
        <Bar x={-186} y={-720} w={86} h={12} opacity={0.32} />
        <rect x={104} y={-770} width={82} height={34} rx={17} fill={C.orange} opacity={0.92} />
        <Bar x={-186} y={-690} w={372} h={2} opacity={0.08} />
        {pose === "scan" ? <PhoneQr f={f} /> : null}
        {pose === "confirm" ? <PhoneConfirm f={f} /> : null}
        {!list ? <PhoneRows pose={pose} f={f} words={words} /> : null}
        {/* botón de acción */}
        <rect
          x={-150}
          y={-118}
          width={300}
          height={72}
          rx={36}
          fill={pose === "confirm" ? C.green : C.orange}
          opacity={0.95}
        />
        <Bar x={-46} y={-90} w={92} h={16} fill="#08111f" opacity={0.85} />
      </g>
    </g>
  );
};

// ---------- Tarjeta ----------

const CW = 420;
const CH = 540;

const Card: React.FC<{ pose: Pose }> = ({ pose }) => {
  const f = useCurrentFrame();
  const id = useUid("card");
  const p = usePop(0, 13);
  const tilt = pose === "tilt" ? interpolate(f, [0, 14], [0, 1], easeOut) : 0;
  const enter = pose === "enter" ? interpolate(f, [0, 14], [0, 1], easeOut) : 1;
  const scan = pose === "scan" ? (f * 4) % 200 : -1;
  return (
    <g>
      {pose === "pulse" ? <Halo r={420} /> : null}
      <g
        transform={`translate(0,${(1 - enter) * 70 + (1 - p) * 40}) rotate(${-4 * tilt}) scale(${1 + 0.02 * tilt})`}
        opacity={Math.min(1, p * 2) * enter}
      >
        <defs>
          <radialGradient id={`${id}p`}>
            <stop offset="0" stopColor={C.amber} stopOpacity={0.9} />
            <stop offset="0.65" stopColor={C.orange} stopOpacity={0.55} />
            <stop offset="1" stopColor="#3a1c07" stopOpacity={0.8} />
          </radialGradient>
        </defs>
        <rect
          x={-CW / 2}
          y={-CH}
          width={CW}
          height={CH}
          rx={40}
          fill="rgba(12,20,35,0.94)"
          stroke={pose === "focus" ? C.orange : C.line}
          strokeWidth={pose === "focus" ? 4 : 2}
        />
        <circle cx={0} cy={-372} r={104} fill={`url(#${id}p)`} />
        <circle cx={0} cy={-372} r={104} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth={3} />
        {pose === "scan" ? (
          <>
            <line
              x1={-104}
              y1={-372 - 104 + scan}
              x2={104}
              y2={-372 - 104 + scan}
              stroke={C.green}
              strokeWidth={4}
              opacity={0.8}
            />
            <circle cx={0} cy={-372} r={116} fill="none" stroke={C.green} strokeWidth={4} opacity={0.5} />
          </>
        ) : null}
        <Bar x={-150} y={-232} w={216} h={22} opacity={0.9} />
        <Bar x={-150} y={-196} w={128} h={13} opacity={0.3} />
        <Bar x={-150} y={-152} w={104} h={20} fill={C.orange} opacity={0.95} />
        <rect
          x={-150}
          y={-96}
          width={300}
          height={68}
          rx={34}
          fill={pose === "confirm" ? C.green : C.orange}
          opacity={0.95}
        />
        <Bar x={-48} y={-70} w={96} h={15} fill="#08111f" opacity={0.85} />
        {pose === "confirm" ? (
          <g transform="translate(150,-470)">
            <Check r={40} />
          </g>
        ) : null}
        {pose === "pulse" ? (
          <rect
            x={-CW / 2}
            y={-CH}
            width={CW}
            height={CH}
            rx={40}
            fill="none"
            stroke={C.orange}
            strokeWidth={3}
            opacity={0.25 + 0.25 * Math.sin(f / 6)}
          />
        ) : null}
      </g>
    </g>
  );
};

// ---------- Píldora de estado ----------

const Pill: React.FC<{ pose: Pose }> = ({ pose }) => {
  const f = useCurrentFrame();
  const p = usePop(0, 13);
  const enter = pose === "enter" ? interpolate(f, [0, 13], [0, 1], easeOut) : 1;
  const tilt = pose === "tilt" ? interpolate(f, [0, 12], [0, 1], easeOut) : 0;
  const blink = pose === "pulse" ? 0.55 + 0.45 * Math.sin(f / 4) : 1;
  const ok = pose === "confirm";
  return (
    <g>
      {pose === "pulse" ? <Halo r={280} k={0.8} /> : null}
      <g
        transform={`translate(${(1 - enter) * -80},0) rotate(${-7 * tilt}) scale(${1 + 0.04 * tilt})`}
        opacity={Math.min(1, p * 2) * enter}
      >
        <rect
          x={-214}
          y={-98}
          width={428}
          height={98}
          rx={49}
          fill={ok ? "rgba(56,214,127,0.14)" : "rgba(18,28,46,0.94)"}
          stroke={ok ? C.green : pose === "focus" ? C.orange : C.line}
          strokeWidth={pose === "focus" || ok ? 3 : 2}
        />
        {pose === "scan" ? (
          <g transform="translate(-124,-49)">
            <circle r={15} fill="none" stroke={C.orange} strokeWidth={5} opacity={0.25} />
            <path
              d="M0,-15 A15,15 0 0 1 15,0"
              fill="none"
              stroke={C.orange}
              strokeWidth={5}
              strokeLinecap="round"
              transform={`rotate(${f * 9})`}
            />
          </g>
        ) : (
          <circle cx={-124} cy={-49} r={13} fill={ok ? C.green : C.orange} opacity={blink} />
        )}
        <Bar x={-92} y={-62} w={168} h={20} opacity={0.86} />
        <Bar x={-92} y={-32} w={104} h={12} opacity={0.3} />
        {ok ? (
          <g transform="translate(150,-49)">
            <Check r={30} />
          </g>
        ) : (
          <rect x={104} y={-68} width={82} height={38} rx={19} fill={C.orange} opacity={0.9} />
        )}
      </g>
    </g>
  );
};

// ---------- Anillo ----------

const Ring: React.FC<{ pose: Pose }> = ({ pose }) => {
  const f = useCurrentFrame();
  const cy = -210;
  const draw = interpolate(f, [0, 20], [0, 1], easeOut);
  const base = pose === "enter" ? 0 : 0.68;
  const progress = base * (pose === "enter" ? draw : 1);
  const ok = pose === "confirm";
  const color = ok ? C.green : C.orange;
  const width = pose === "focus" ? 30 : 22;
  const rings = pose === "pulse" ? [0, 1, 2] : [];
  return (
    <g>
      {pose === "pulse" ? <Halo r={430} /> : null}
      <g
        transform={`translate(0,${cy}) scale(${pose === "tilt" ? 1.0 : 1},${pose === "tilt" ? 0.86 : 1}) rotate(${-4 * (pose === "tilt" ? 1 : 0)})`}
      >
        {rings.map((i) => {
          const t = ((f + i * 16) % 48) / 48;
          return (
            <circle
              key={i}
              r={150 + t * 130}
              fill="none"
              stroke={C.orange}
              strokeWidth={5}
              opacity={(1 - t) * 0.45}
            />
          );
        })}
        <circle r={150} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth={width} />
        <circle
          r={150}
          pathLength={1}
          fill="none"
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
          strokeDasharray={`${progress} 1`}
          transform="rotate(-90)"
          style={{ filter: `drop-shadow(0 0 10px ${color}66)` }}
        />
        {pose === "scan" ? (
          <circle
            r={150}
            pathLength={1}
            fill="none"
            stroke="#ffffff"
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray="0.16 1"
            transform={`rotate(${-90 + f * 7})`}
            opacity={0.85}
          />
        ) : null}
        <rect
          x={-58}
          y={-58}
          width={116}
          height={116}
          rx={32}
          fill="rgba(16,26,44,0.96)"
          stroke={ok ? C.green : C.line}
          strokeWidth={2}
        />
        {ok ? (
          <Check r={34} />
        ) : (
          <g>
            <Bar x={-30} y={-28} w={60} h={9} fill={C.orange} opacity={0.95} />
            <Bar x={-30} y={-11} w={60} h={9} fill={C.orange} opacity={0.7} />
            <Bar x={-30} y={6} w={38} h={9} fill="#ffffff" opacity={0.85} />
          </g>
        )}
      </g>
    </g>
  );
};

/**
 * Sujeto del plan posicionado como las figuras de los otros packs: x/y son el punto de apoyo
 * (el pie del celular o de la tarjeta) y `s` la escala.
 */
export const Subject: React.FC<{
  x: number;
  y: number;
  s?: number;
  kind?: SubjectKind;
  pose?: SubjectPose;
  flip?: boolean;
  glow?: number;
  title?: string;
  rows?: string[];
}> = ({ x, y, s = 1, kind = "phone", pose = "idle", flip, glow = 0, title, rows }) => (
  <g transform={`translate(${x},${y}) scale(${(flip ? -s : s)},${s})`}>
    {glow > 0 ? <Halo r={460} k={Math.min(1, glow)} /> : null}
    {kind === "card" ? (
      <Card pose={pose} />
    ) : kind === "pill" ? (
      <Pill pose={pose} />
    ) : kind === "ring" ? (
      <Ring pose={pose} />
    ) : (
      <Phone pose={pose} title={title} rows={rows} />
    )}
  </g>
);
