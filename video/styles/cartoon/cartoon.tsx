/**
 * Pack visual 2D cartoon: vector plano con contornos gruesos, colores claros y personajes
 * de cabeza grande. Es el estilo de la referencia "dos personajes animados" y sirve para
 * explicativos y situaciones cotidianas.
 */
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { clamp, easeOut, FONT } from "../religion/kit";

const INK = "#22303a";
const SKY = {
  day: ["#8fd3ff", "#d8f3ff"],
  dusk: ["#ffb27a", "#ffe3b8"],
  night: ["#1b2450", "#33406e"],
  room: ["#f6e8d2", "#e6d3b6"],
};
const GROUND = {
  day: "#7ecb6f",
  dusk: "#c98a5e",
  night: "#2a3556",
  room: "#cbb08a",
};
const ACCENT = {
  coral: "#ff7a59",
  sun: "#ffd166",
  blue: "#4a7dff",
  mint: "#3ddc97",
  plum: "#b06ab3",
};

export const CARTOON = { INK, SKY, GROUND, ACCENT };

let seq = 0;
const useUid = (p) => {
  const id = React.useMemo(() => `${p}${seq++}`, [p]);
  return id;
};

/** Fondo: cielo degradado, sol o luna, nubes y suelo. */
export const Backdrop: React.FC<{
  mood?: keyof typeof SKY;
  sun?: number;
  clouds?: number;
  hills?: boolean;
}> = ({ mood = "day", sun = 1, clouds = 1, hills = true }) => {
  const id = useUid("bg");
  const [top, bottom] = SKY[mood] ?? SKY.day;
  const night = mood === "night";
  const room = mood === "room";
  return (
    <g>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect x={-900} y={-900} width={2880} height={3720} fill={`url(#${id}s)`} />
      {sun > 0 && !room ? (
        <circle
          cx={790}
          cy={400}
          r={86 * sun}
          fill={night ? "#f4f2e0" : ACCENT.sun}
          opacity={0.95}
        />
      ) : null}
      {!room &&
        Array.from({ length: Math.round(clouds * 3) }, (_, i) => (
          <g key={i} opacity={0.9}>
            <ellipse
              cx={180 + i * 340}
              cy={240 + (i % 2) * 150}
              rx={74}
              ry={30}
              fill="#ffffff"
              opacity={night ? 0.22 : 0.8}
            />
            <ellipse
              cx={222 + i * 340}
              cy={226 + (i % 2) * 150}
              rx={48}
              ry={24}
              fill="#ffffff"
              opacity={night ? 0.18 : 0.7}
            />
          </g>
        ))}
      {room ? (
        <>
          <rect x={-200} y={1180} width={1480} height={1000} fill="#b98f63" />
          <rect x={-200} y={1150} width={1480} height={40} fill={INK} opacity={0.25} />
        </>
      ) : (
        <>
          {hills ? (
            <>
              <path
                d="M-200,1330 Q160,1180 520,1320 T1480,1300 L1480,2400 L-200,2400Z"
                fill={GROUND[mood] ?? GROUND.day}
                opacity={0.85}
              />
              <path
                d="M-200,1400 Q300,1290 760,1400 T1480,1380 L1480,2400 L-200,2400Z"
                fill={GROUND[mood] ?? GROUND.day}
              />
            </>
          ) : (
            <rect x={-200} y={1400} width={1480} height={1000} fill={GROUND[mood] ?? GROUND.day} />
          )}
        </>
      )}
    </g>
  );
};

/** Personaje chibi: cabeza grande, cuerpo redondeado, ojos y boca simples. */
export const Chibi: React.FC<{
  x: number;
  y: number;
  s?: number;
  kind?: "hero" | "sidekick" | "kid" | "adult" | "cat";
  pose?: "idle" | "wave" | "point" | "think" | "surprise" | "walk";
  flip?: boolean;
  shirt?: string;
  skin?: string;
  hair?: string;
}> = ({
  x,
  y,
  s = 1,
  kind = "hero",
  pose = "idle",
  flip,
  shirt = ACCENT.coral,
  skin = "#f6c9a0",
  hair = "#3a2b21",
}) => {
  const isCat = kind === "cat";
  const headR = isCat ? 74 : 88;
  const bodyH = isCat ? 120 : 150;
  const headY = -bodyH - headR * 0.55;
  const armUp = pose === "wave" || pose === "surprise";
  const armPoint = pose === "point";
  return (
    <g
      transform={`translate(${x},${y}) scale(${(flip ? -s : s) * (kind === "kid" ? 0.8 : 1)},${(kind === "kid" ? 0.8 : 1) * s})`}
    >
      {/* cuerpo */}
      <path
        d={`M${-52},0 L${-46},${-bodyH + 10} Q0,${-bodyH - 18} ${46},${-bodyH + 10} L${52},0 Z`}
        fill={isCat ? "#9aa7b3" : shirt}
        stroke={INK}
        strokeWidth={7}
        strokeLinejoin="round"
      />
      {/* piernas */}
      <rect x={-40} y={-8} width={30} height={30} rx={12} fill={INK} />
      <rect x={10} y={-8} width={30} height={30} rx={12} fill={INK} />
      {/* brazos */}
      <path
        d={`M-46,${-bodyH + 34} q-34,${armUp ? -70 : 46} -14,${armUp ? -96 : 74}`}
        fill="none"
        stroke={isCat ? "#9aa7b3" : shirt}
        strokeWidth={22}
        strokeLinecap="round"
      />
      <path
        d={
          armPoint
            ? `M46,${-bodyH + 34} q58,-6 92,-40`
            : `M46,${-bodyH + 34} q34,${armUp ? -70 : 46} 14,${armUp ? -96 : 74}`
        }
        fill="none"
        stroke={isCat ? "#9aa7b3" : shirt}
        strokeWidth={22}
        strokeLinecap="round"
      />
      {/* manos */}
      <circle
        cx={armPoint ? 138 : 60}
        cy={armPoint ? -bodyH - 6 : -bodyH + (armUp ? -60 : 108)}
        r={13}
        fill={skin}
        stroke={INK}
        strokeWidth={5}
      />
      <circle
        cx={-60}
        cy={-bodyH + (armUp ? -60 : 108)}
        r={13}
        fill={skin}
        stroke={INK}
        strokeWidth={5}
      />
      {/* cabeza */}
      <circle
        cx={0}
        cy={headY}
        r={headR}
        fill={isCat ? "#a8b4bf" : skin}
        stroke={INK}
        strokeWidth={7}
      />
      {isCat ? (
        <>
          <path
            d={`M${-headR * 0.7},${headY - headR * 0.7} l-18,-40 l44,16 Z`}
            fill="#a8b4bf"
            stroke={INK}
            strokeWidth={6}
            strokeLinejoin="round"
          />
          <path
            d={`M${headR * 0.7},${headY - headR * 0.7} l18,-40 l-44,16 Z`}
            fill="#a8b4bf"
            stroke={INK}
            strokeWidth={6}
            strokeLinejoin="round"
          />
        </>
      ) : (
        <path
          d={`M${-headR * 0.95},${headY - 18} q18,-${headR * 0.95} ${headR * 1.9},-6 q-16,-${headR * 0.5} ${-headR * 0.4},${-headR * 0.42} q-${headR * 1.2},0 ${-headR * 1.5},${headR * 0.5} Z`}
          fill={hair}
          stroke={INK}
          strokeWidth={6}
          strokeLinejoin="round"
        />
      )}
      {/* ojos */}
      {pose === "surprise" ? (
        <>
          <circle cx={-30} cy={headY} r={16} fill="#ffffff" stroke={INK} strokeWidth={5} />
          <circle cx={30} cy={headY} r={16} fill="#ffffff" stroke={INK} strokeWidth={5} />
          <circle cx={-30} cy={headY} r={7} fill={INK} />
          <circle cx={30} cy={headY} r={7} fill={INK} />
        </>
      ) : (
        <>
          <ellipse cx={-30} cy={headY} rx={10} ry={13} fill={INK} />
          <ellipse cx={30} cy={headY} rx={10} ry={13} fill={INK} />
        </>
      )}
      {/* boca */}
      <path
        d={
          pose === "surprise" ? `M-16,${headY + 40} q16,20 32,0` : `M-18,${headY + 38} q18,16 36,0`
        }
        fill="none"
        stroke={INK}
        strokeWidth={6}
        strokeLinecap="round"
      />
      {pose === "think" ? (
        <circle
          cx={headR * 0.9}
          cy={headY - 40}
          r={10}
          fill={ACCENT.sun}
          stroke={INK}
          strokeWidth={5}
        />
      ) : null}
    </g>
  );
};

/** Globo de diálogo con cola. */
export const Bubble: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  text: string;
  at?: number;
  color?: string;
}> = ({ x, y, w = 420, h = 170, text, at = 0, color = "#ffffff" }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at, at + 8], [0, 1], clamp);
  return (
    <g opacity={k} transform={`translate(${x},${y}) scale(${0.85 + 0.15 * k})`}>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={36}
        fill={color}
        stroke={INK}
        strokeWidth={7}
      />
      <path
        d={`M${-w / 2 + 60},${h / 2 - 4} l-20,52 l64,-24 Z`}
        fill={color}
        stroke={INK}
        strokeWidth={7}
        strokeLinejoin="round"
      />
      <text
        x={0}
        y={8}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={44}
        fontWeight={700}
        fill={INK}
      >
        {text}
      </text>
    </g>
  );
};

/** Objetos del escenario. */
export const Prop: React.FC<{ t: string; x: number; y: number; s?: number }> = ({
  t,
  x,
  y,
  s = 1,
}) => {
  const g = (children: React.ReactNode) => (
    <g transform={`translate(${x},${y}) scale(${s})`}>{children}</g>
  );
  switch (t) {
    case "house":
      return g(
        <>
          <rect
            x={-90}
            y={-140}
            width={180}
            height={140}
            fill="#fff1dd"
            stroke={INK}
            strokeWidth={7}
          />
          <path
            d="M-110,-140 L0,-230 L110,-140 Z"
            fill={ACCENT.coral}
            stroke={INK}
            strokeWidth={7}
            strokeLinejoin="round"
          />
          <rect
            x={-30}
            y={-80}
            width={60}
            height={80}
            fill={ACCENT.sun}
            stroke={INK}
            strokeWidth={6}
          />
        </>,
      );
    case "tree":
      return g(
        <>
          <rect
            x={-16}
            y={-120}
            width={32}
            height={120}
            fill="#8c6239"
            stroke={INK}
            strokeWidth={6}
          />
          <circle cx={0} cy={-170} r={78} fill={ACCENT.mint} stroke={INK} strokeWidth={7} />
        </>,
      );
    case "bench":
      return g(
        <>
          <rect
            x={-90}
            y={-60}
            width={180}
            height={22}
            rx={8}
            fill="#c98a5e"
            stroke={INK}
            strokeWidth={6}
          />
          <rect
            x={-70}
            y={-40}
            width={16}
            height={46}
            fill="#8c6239"
            stroke={INK}
            strokeWidth={5}
          />
          <rect x={54} y={-40} width={16} height={46} fill="#8c6239" stroke={INK} strokeWidth={5} />
        </>,
      );
    case "lamp":
      return g(
        <>
          <rect x={-8} y={-220} width={16} height={220} fill={INK} />
          <circle cx={0} cy={-236} r={34} fill={ACCENT.sun} stroke={INK} strokeWidth={6} />
        </>,
      );
    case "box":
      return g(
        <>
          <rect
            x={-60}
            y={-100}
            width={120}
            height={100}
            rx={10}
            fill="#e7b27a"
            stroke={INK}
            strokeWidth={7}
          />
          <path d="M-60,-70 h120" stroke={INK} strokeWidth={5} />
        </>,
      );
    case "grass":
      return g(
        <>
          {Array.from({ length: 5 }, (_, i) => (
            <path
              key={i}
              d={`M${i * 22 - 44},0 q6,-30 14,-46 q4,26 6,46`}
              fill={ACCENT.mint}
              stroke={INK}
              strokeWidth={5}
            />
          ))}
        </>,
      );
    case "sun":
      return g(<circle cx={0} cy={0} r={70} fill={ACCENT.sun} stroke={INK} strokeWidth={7} />);
    case "rainbow":
      return g(
        <>
          <path
            d="M-140,0 a140,140 0 0 1 280,0"
            fill="none"
            stroke={ACCENT.coral}
            strokeWidth={22}
          />
          <path d="M-110,0 a110,110 0 0 1 220,0" fill="none" stroke={ACCENT.sun} strokeWidth={22} />
          <path d="M-80,0 a80,80 0 0 1 160,0" fill="none" stroke={ACCENT.mint} strokeWidth={22} />
        </>,
      );
    default:
      return null;
  }
};

/** Título grande redondeado, con entrada por escala. */
export const CartoonTitle: React.FC<{
  text: string;
  x?: number;
  y?: number;
  delay?: number;
  color?: string;
  size?: number;
}> = ({ text, x = 540, y = 620, delay = 0, color = "#ffffff", size = 96 }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [delay, delay + 10], [0, 1], easeOut);
  return (
    <g opacity={k} transform={`translate(${x},${y}) scale(${0.9 + 0.1 * k})`}>
      <text
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={size}
        fontWeight={800}
        fill={color}
        stroke={INK}
        strokeWidth={14}
        paintOrder="stroke"
      >
        {text}
      </text>
    </g>
  );
};

/** Cita con estilo cartoon: tarjeta redondeada con el texto en tinta. */
export const CartoonQuote: React.FC<{ lines: [string, number][][]; y?: number; at?: number }> = ({
  lines,
  y = 560,
  at = 0,
}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at, at + 10], [0, 1], easeOut);
  const text = lines.map((l) => l.map(([w]) => w).join(" ")).join(" ");
  return (
    <g opacity={k} transform={`translate(540,${y}) scale(${0.9 + 0.1 * k})`}>
      <rect
        x={-430}
        y={-90}
        width={860}
        height={180}
        rx={40}
        fill="#ffffff"
        stroke={INK}
        strokeWidth={7}
      />
      <text textAnchor="middle" y={12} fontFamily={FONT} fontSize={40} fontWeight={700} fill={INK}>
        {text.length > 46 ? text.slice(0, 44) + "…" : text}
      </text>
    </g>
  );
};

/** Contador con estilo cartoon: tarjeta blanca, número en tinta. */
export const CartoonStat: React.FC<{
  value: string | number;
  label?: string;
  y?: number;
  at?: number;
  color?: string;
}> = ({ value, label, y = 1560, at = 0, color = "#ffffff" }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at, at + 10], [0, 1], easeOut);
  return (
    <g opacity={k} transform={`translate(540,${y}) scale(${0.9 + 0.1 * k})`}>
      <rect
        x={-220}
        y={-70}
        width={440}
        height={140}
        rx={40}
        fill={color}
        stroke={INK}
        strokeWidth={7}
      />
      <text
        textAnchor="middle"
        y={label ? 6 : 22}
        fontFamily={FONT}
        fontSize={label ? 62 : 76}
        fontWeight={800}
        fill={INK}
      >
        {value}
      </text>
      {label ? (
        <text
          textAnchor="middle"
          y={52}
          fontFamily={FONT}
          fontSize={32}
          fontWeight={700}
          fill={INK}
          opacity={0.7}
        >
          {label}
        </text>
      ) : null}
    </g>
  );
};

/** Etiqueta chica tipo referencia: píldora blanca con borde. */
export const CartoonTag: React.FC<{ text: string; y?: number; at?: number }> = ({
  text,
  y = 1700,
  at = 0,
}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at, at + 10], [0, 1], easeOut);
  const w = Math.max(260, text.length * 26 + 90);
  return (
    <g opacity={k} transform={`translate(540,${y}) scale(${0.9 + 0.1 * k})`}>
      <rect
        x={-w / 2}
        y={-44}
        width={w}
        height={88}
        rx={44}
        fill="#ffffff"
        stroke={INK}
        strokeWidth={7}
      />
      <text textAnchor="middle" y={14} fontFamily={FONT} fontSize={40} fontWeight={700} fill={INK}>
        {text}
      </text>
    </g>
  );
};
