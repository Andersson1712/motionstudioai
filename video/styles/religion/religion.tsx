// Estilo "religión": ilustración vectorial plana con degradados suaves, personajes tipo muñeco
// con túnica, escenarios (ladrillo con foco, atardecer morado, mar nocturno, telón rojo, templo,
// rayos azules) y el motivo de las rayas de conteo en neón.
import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { clamp, easeOut, FONT, H, usePop, useUid, W } from "./kit";

export const GOLD = "#ffcf5a";
export const RED = "#ff4458";
const rad = (a: number) => (a * Math.PI) / 180;

const Stars: React.FC<{ n?: number; maxY?: number; k?: number }> = ({
  n = 90,
  maxY = H,
  k = 0.6,
}) => {
  const f = useCurrentFrame();
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(f / (18 + random(`st${i}`) * 40) + i));
        return (
          <circle
            key={i}
            cx={random(`sx${i}`) * W}
            cy={random(`sy${i}`) * maxY}
            r={1.2 + random(`sr${i}`) * 2.2}
            fill="#fff"
            opacity={k * tw}
          />
        );
      })}
    </g>
  );
};

const Rays: React.FC<{
  cx: number;
  cy: number;
  n?: number;
  k?: number;
  color?: string;
  spin?: number;
  w?: number;
}> = ({ cx, cy, n = 16, k = 0.08, color = "#fff", spin = 0.08, w = 3.6 }) => {
  const f = useCurrentFrame();
  return (
    <g opacity={k}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 360 + f * spin;
        const p = (b: number) => `${cx + Math.cos(rad(b)) * 2600},${cy + Math.sin(rad(b)) * 2600}`;
        return <polygon key={i} points={`${cx},${cy} ${p(a - w)} ${p(a + w)}`} fill={color} />;
      })}
    </g>
  );
};

// ---------- Escenarios (todos en coordenadas 1080x1920, se dibujan dentro de <Cam>) ----------
export const FLOOR = { brick: 1500, sunset: 1430, temple: 1470, rays: 1500, night: 1400 };

export const Brick: React.FC<{ spot?: number; warm?: number; redGlow?: number }> = ({
  spot = 1,
  warm = 0,
  redGlow = 0,
}) => {
  const id = useUid("br");
  const bh = 60;
  const bw = 150;
  return (
    <g>
      <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="#24180f" />
      {Array.from({ length: 36 }, (_, r) =>
        Array.from({ length: 11 }, (_, c) => {
          const t = random(`b${r}-${c}`);
          return (
            <rect
              key={`${r}-${c}`}
              x={c * bw - (r % 2 ? bw / 2 : 0) - 150 + 3}
              y={r * bh - 120 + 3}
              width={bw - 6}
              height={bh - 6}
              rx={3}
              fill={`rgb(${72 + t * 24},${50 + t * 16},${40 + t * 12})`}
            />
          );
        }),
      )}
      <defs>
        <radialGradient id={`${id}v`} cx={540} cy={1050} r={1050} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#000" stopOpacity={0.12 - 0.1 * spot + 0.1} />
          <stop offset="0.45" stopColor="#000" stopOpacity={0.5} />
          <stop offset="1" stopColor="#000" stopOpacity={0.92} />
        </radialGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe6b0" stopOpacity={0.32} />
          <stop offset="1" stopColor="#ffe6b0" stopOpacity={0.06} />
        </linearGradient>
        <radialGradient id={`${id}r`} cx={540} cy={1100} r={700} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={RED} stopOpacity={0.35} />
          <stop offset="1" stopColor={RED} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={-200} y={-200} width={W + 400} height={H + 400} fill={`url(#${id}v)`} />
      <polygon points="440,-200 640,-200 840,1520 240,1520" fill={`url(#${id}c)`} opacity={spot} />
      {redGlow > 0 && (
        <rect
          x={-200}
          y={-200}
          width={W + 400}
          height={H + 400}
          fill={`url(#${id}r)`}
          opacity={redGlow}
        />
      )}
      <rect x={-200} y={FLOOR.brick} width={W + 400} height={700} fill="#0d0907" opacity={0.82} />
      <ellipse
        cx={540}
        cy={FLOOR.brick + 8}
        rx={310}
        ry={46}
        fill="#ffe6b0"
        opacity={0.13 * spot}
      />
      {warm > 0 && (
        <rect
          x={-200}
          y={-200}
          width={W + 400}
          height={H + 400}
          fill="#ffb347"
          opacity={0.1 * warm}
        />
      )}
    </g>
  );
};

export const Sunset: React.FC<{ dark?: number; rays?: number; sun?: number }> = ({
  dark = 0,
  rays = 1,
  sun = 1,
}) => {
  const id = useUid("ss");
  const sx = 540;
  const sy = 1065;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#150e34" />
          <stop offset="0.4" stopColor="#3a2370" />
          <stop offset="0.72" stopColor="#8d3a86" />
          <stop offset="0.86" stopColor="#e2626e" />
          <stop offset="1" stopColor="#ffb25a" />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#fff2c4" stopOpacity={1} />
          <stop offset="0.3" stopColor="#ffd27a" stopOpacity={0.6} />
          <stop offset="1" stopColor="#ff9a4a" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6c3f90" />
          <stop offset="1" stopColor="#3a2462" />
        </linearGradient>
        <linearGradient id={`${id}sand`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b07a4c" />
          <stop offset="0.45" stopColor="#6e4628" />
          <stop offset="1" stopColor="#22140b" />
        </linearGradient>
      </defs>
      <rect x={-300} y={-300} width={W + 600} height={1400} fill={`url(#${id}s)`} />
      <Rays cx={sx} cy={sy} k={0.09 * rays} />
      <circle cx={sx} cy={sy} r={380 * sun} fill={`url(#${id}g)`} />
      <circle cx={sx} cy={sy} r={60} fill="#fff4d0" />
      <path
        d="M-300,1040 Q180,975 360,1030 T720,1020 T1380,1000 L1380,1100 L-300,1100Z"
        fill="#4a2a74"
      />
      <path d="M-300,1072 Q260,1030 520,1076 T1380,1060 L1380,1100 L-300,1100Z" fill="#3a2160" />
      <rect x={-300} y={1094} width={W + 600} height={130} fill={`url(#${id}sea)`} />
      {Array.from({ length: 7 }, (_, i) => (
        <rect
          key={i}
          x={sx - (150 - i * 16)}
          y={1104 + i * 16}
          width={(150 - i * 16) * 2}
          height={4}
          rx={2}
          fill="#ffd9a0"
          opacity={0.55 - i * 0.06}
        />
      ))}
      <path
        d="M-300,1218 Q270,1196 540,1212 T1380,1206 L1380,2200 L-300,2200Z"
        fill={`url(#${id}sand)`}
      />
      {Array.from({ length: 70 }, (_, i) => (
        <circle
          key={i}
          cx={random(`sd${i}`) * W}
          cy={1240 + random(`sdy${i}`) * 650}
          r={1.5 + random(`sdr${i}`) * 2}
          fill="#2a180c"
          opacity={0.35}
        />
      ))}
      {dark > 0 && (
        <rect x={-300} y={-300} width={W + 600} height={H + 600} fill="#08061c" opacity={dark} />
      )}
    </g>
  );
};

// Noche: mar con luna (sea) o desierto con dunas (dunes) o colina (hill)
export const Night: React.FC<{ ground?: "sea" | "dunes" | "hill"; moon?: [number, number] }> = ({
  ground = "sea",
  moon = [780, 620],
}) => {
  const id = useUid("nt");
  const f = useCurrentFrame();
  const hz = ground === "sea" ? 1250 : 1300;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#04061a" />
          <stop offset="0.6" stopColor="#0e1a48" />
          <stop offset="1" stopColor="#1f306e" />
        </linearGradient>
        <radialGradient id={`${id}m`}>
          <stop offset="0" stopColor="#eaf2ff" stopOpacity={0.55} />
          <stop offset="1" stopColor="#eaf2ff" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a5aa0" />
          <stop offset="1" stopColor="#0a1a40" />
        </linearGradient>
      </defs>
      <rect x={-300} y={-300} width={W + 600} height={hz + 300} fill={`url(#${id}s)`} />
      <Stars maxY={hz} />
      <circle cx={moon[0]} cy={moon[1]} r={170} fill={`url(#${id}m)`} />
      <circle cx={moon[0]} cy={moon[1]} r={42} fill="#f4f7ff" />
      {ground === "sea" && (
        <>
          <rect x={-300} y={hz} width={W + 600} height={1000} fill={`url(#${id}w)`} />
          <path
            d={`M-300,${hz} Q-150,${hz - 8} 0,${hz} T300,${hz} T600,${hz} T900,${hz} T1200,${hz} T1500,${hz}`}
            stroke="#5d8fd6"
            strokeWidth={5}
            fill="none"
            transform={`translate(${((f * 1.2) % 300) - 300},0)`}
          />
          {Array.from({ length: 8 }, (_, i) => (
            <rect
              key={i}
              x={moon[0] - (110 - i * 11)}
              y={hz - 150 + i * 18}
              width={(110 - i * 11) * 2}
              height={4}
              rx={2}
              fill="#cfe0ff"
              opacity={0.4 - i * 0.04}
            />
          ))}
          {Array.from({ length: 30 }, (_, i) => (
            <circle
              key={i}
              cx={random(`bx${i}`) * W}
              cy={
                hz +
                100 +
                ((((random(`by${i}`) * 700 - f * (0.6 + random(`bv${i}`))) % 700) + 700) % 700)
              }
              r={3 + random(`br${i}`) * 5}
              fill="none"
              stroke="#8fb6f0"
              strokeWidth={1.5}
              opacity={0.35}
            />
          ))}
        </>
      )}
      {ground === "dunes" && (
        <>
          <path
            d={`M-300,${hz} Q200,${hz - 80} 500,${hz - 10} T1380,${hz - 30} L1380,2300 L-300,2300Z`}
            fill="#3a2f52"
          />
          <path
            d={`M-300,${hz + 80} Q300,${hz + 20} 640,${hz + 90} T1380,${hz + 60} L1380,2300 L-300,2300Z`}
            fill="#2a2140"
          />
          <path
            d={`M-300,${hz + 230} Q400,${hz + 180} 800,${hz + 240} T1380,${hz + 220} L1380,2300 L-300,2300Z`}
            fill="#1b152c"
          />
        </>
      )}
      {ground === "hill" && (
        <>
          <path
            d={`M-300,${hz} Q300,${hz - 90} 700,${hz - 20} T1380,${hz - 40} L1380,2300 L-300,2300Z`}
            fill="#1d2f3a"
          />
          <path
            d={`M-300,${hz + 140} Q350,${hz + 70} 760,${hz + 130} T1380,${hz + 110} L1380,2300 L-300,2300Z`}
            fill="#13222b"
          />
        </>
      )}
    </g>
  );
};

export const BlueRays: React.FC<{ glow?: number; ground?: boolean }> = ({
  glow = 1,
  ground = true,
}) => {
  const id = useUid("blr");
  return (
    <g>
      <defs>
        <radialGradient id={`${id}`} cx={540} cy={820} r={1300} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3550a8" />
          <stop offset="0.45" stopColor="#1a2766" />
          <stop offset="1" stopColor="#070b26" />
        </radialGradient>
      </defs>
      <rect x={-300} y={-300} width={W + 600} height={H + 600} fill={`url(#${id})`} />
      <Rays cx={540} cy={820} n={18} k={0.07 * glow} spin={0.05} />
      <Stars n={70} k={0.5} />
      {ground && <path d="M-300,1500 Q540,1460 1380,1500 L1380,2300 L-300,2300Z" fill="#060918" />}
    </g>
  );
};

export const Curtain: React.FC = () => {
  const id = useUid("ct");
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2e050a" />
          <stop offset="0.5" stopColor="#7a1520" />
          <stop offset="1" stopColor="#2e050a" />
        </linearGradient>
        <radialGradient id={`${id}v`} cx={540} cy={1000} r={1100} gradientUnits="userSpaceOnUse">
          <stop offset="0.3" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.85} />
        </radialGradient>
      </defs>
      <rect x={-300} y={-300} width={W + 600} height={H + 600} fill="#2a0408" />
      {Array.from({ length: 24 }, (_, i) => (
        <rect key={i} x={-300 + i * 72} y={-300} width={74} height={H + 600} fill={`url(#${id})`} />
      ))}
      <rect x={-300} y={-300} width={W + 600} height={H + 600} fill={`url(#${id}v)`} />
    </g>
  );
};

export const Temple: React.FC = () => {
  const f = useCurrentFrame();
  const id = useUid("tp");
  const fl = 1 + 0.08 * Math.sin(f / 3) + 0.05 * Math.sin(f / 1.7);
  const Col = ({ x }: { x: number }) => (
    <g>
      <rect x={x - 40} y={620} width={80} height={860} fill="#6a4426" />
      <rect x={x - 40} y={620} width={22} height={860} fill="#87593a" />
      <rect x={x - 58} y={600} width={116} height={34} rx={6} fill="#7a5030" />
      <rect x={x - 58} y={1460} width={116} height={30} rx={6} fill="#5a381e" />
    </g>
  );
  return (
    <g>
      <defs>
        <radialGradient id={id} cx={540} cy={760} r={1200} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#6b4a2c" />
          <stop offset="0.5" stopColor="#3a2414" />
          <stop offset="1" stopColor="#120a05" />
        </radialGradient>
        <radialGradient id={`${id}l`}>
          <stop offset="0" stopColor="#ffd27a" stopOpacity={0.55} />
          <stop offset="1" stopColor="#ffd27a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={-300} y={-300} width={W + 600} height={H + 600} fill={`url(#${id})`} />
      <path d="M300,1470 L300,900 Q540,640 780,900 L780,1470Z" fill="#141c3e" />
      <g clipPath="none">
        {Array.from({ length: 30 }, (_, i) => (
          <circle
            key={i}
            cx={320 + random(`ts${i}`) * 440}
            cy={850 + random(`tsy${i}`) * 600}
            r={1.5 + random(`tsr${i}`) * 1.5}
            fill="#fff"
            opacity={0.4}
          />
        ))}
      </g>
      <Col x={200} />
      <Col x={880} />
      <circle cx={540} cy={640} r={260 * fl} fill={`url(#${id}l)`} />
      <line x1={540} y1={400} x2={540} y2={620} stroke="#3a2414" strokeWidth={4} />
      <path d="M505,622 Q540,660 575,622Z" fill="#8a5a2a" />
      <path
        d={`M540,${618 - 34 * fl} Q558,600 540,618 Q522,600 540,${618 - 34 * fl}Z`}
        fill="#ffcf6a"
      />
      <rect x={-300} y={1470} width={W + 600} height={800} fill="#22150b" />
    </g>
  );
};

// ---------- Personajes ----------
export type Kind = "noah" | "man" | "jesus" | "david" | "pedro" | "shadow" | "crowd1" | "crowd2";
export type Pose = "idle" | "raise" | "point" | "cross" | "pray" | "chest" | "cup" | "plant";
type Look = {
  robe: string;
  robe2: string;
  sash: string;
  skin: string;
  hair: string;
  beard?: string;
  halo?: boolean;
  crown?: boolean;
  bald?: boolean;
};
const LOOK: Record<Kind, Look> = {
  noah: {
    robe: "#8b5a36",
    robe2: "#6c4226",
    sash: "#3f6fd8",
    skin: "#e8b48c",
    hair: "#f1eee8",
    beard: "#f1eee8",
    bald: true,
  },
  man: { robe: "#f0e8dd", robe2: "#d6ccbf", sash: "#3f6fd8", skin: "#e8b48c", hair: "#5a3a22" },
  jesus: {
    robe: "#f7f4ee",
    robe2: "#dcd8cf",
    sash: "#c8323a",
    skin: "#d9a27a",
    hair: "#4a2c18",
    beard: "#4a2c18",
    halo: true,
  },
  david: {
    robe: "#6a3fa0",
    robe2: "#52307f",
    sash: "#e0b040",
    skin: "#d9a27a",
    hair: "#6a3a1a",
    beard: "#6a3a1a",
    crown: true,
  },
  pedro: {
    robe: "#2f7f66",
    robe2: "#235f4c",
    sash: "#d8b34a",
    skin: "#e0aa80",
    hair: "#a8a8a8",
    beard: "#bdbdbd",
    bald: true,
  },
  shadow: { robe: "#262438", robe2: "#1b1a2a", sash: "#262438", skin: "#3a3650", hair: "#1a1828" },
  crowd1: { robe: "#b46a3c", robe2: "#94542e", sash: "#e6d2a8", skin: "#d9a27a", hair: "#3a2414" },
  crowd2: { robe: "#5a6fa8", robe2: "#465788", sash: "#e6d2a8", skin: "#c99068", hair: "#2a1a10" },
};

const ARMS: Record<Pose, [number, number, number, number]> = {
  // [ángulo izq, largo izq, ángulo der, largo der] (0 = hacia abajo; der negativo = hacia afuera)
  idle: [9, 195, -9, 195],
  raise: [9, 195, -150, 190],
  point: [9, 195, -86, 200],
  cross: [-62, 150, 62, 150],
  pray: [-30, 135, 30, 135],
  chest: [9, 195, 46, 105],
  cup: [9, 195, -128, 150],
  plant: [-20, 200, 22, 200],
};

export const Person: React.FC<{
  x: number;
  y: number;
  s?: number;
  kind?: Kind;
  pose?: Pose;
  eyes?: "open" | "closed" | "half";
  flip?: boolean;
  tilt?: number;
  back?: boolean;
  glow?: number;
  walk?: number;
  cup?: boolean;
  op?: number;
}> = ({
  x,
  y,
  s = 1,
  kind = "man",
  pose = "idle",
  eyes = "open",
  flip,
  tilt = 0,
  back,
  glow = 0,
  walk = 0,
  cup,
  op = 1,
}) => {
  const f = useCurrentFrame();
  const L = LOOK[kind];
  const id = useUid("ps");
  const br = 1 + 0.006 * Math.sin(f / 14 + x);
  const bob = walk ? Math.abs(Math.sin(f / 5)) * -10 * walk : 0;
  const [al, ll, ar, lr] = ARMS[pose];
  const arm = (side: -1 | 1, a: number, len: number, key: string, front: boolean) => (
    <g
      key={key}
      transform={`translate(${side * 60},-372) rotate(${a + (walk ? Math.sin(f / 5) * 10 * side * walk : 0)})`}
    >
      <path
        d={`M-19,0 Q-23,${len / 2} -16,${len - 8} L16,${len - 8} Q23,${len / 2} 19,0 Z`}
        fill={front ? L.robe2 : L.robe2}
      />
      {!back && <circle cx={0} cy={len} r={17} fill={L.skin} />}
      {cup && side === 1 && (
        <g transform={`translate(0,${len + 6}) rotate(${-a})`}>
          <path d="M-24,-40 L24,-40 L18,8 Q0,16 -18,8Z" fill="#a8603a" />
          <ellipse cx={0} cy={-40} rx={24} ry={7} fill="#6a0f22" />
          <rect x={-6} y={8} width={12} height={16} fill="#8a4a2a" />
          <rect x={-18} y={22} width={36} height={8} rx={3} fill="#8a4a2a" />
        </g>
      )}
    </g>
  );
  const eye = (ex: number) =>
    eyes === "closed" ? (
      <path
        key={ex}
        d={`M${ex - 9},-458 Q${ex},-450 ${ex + 9},-458`}
        stroke="#2a1a12"
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
    ) : eyes === "half" ? (
      <g key={ex}>
        <ellipse cx={ex} cy={-456} rx={7} ry={3.5} fill="#2a1a12" />
        <line
          x1={ex - 10}
          y1={-460}
          x2={ex + 10}
          y2={-460}
          stroke="#c98a64"
          strokeWidth={4}
          strokeLinecap="round"
        />
      </g>
    ) : (
      <g key={ex}>
        <circle cx={ex} cy={-457} r={7} fill="#2a1a12" />
        <circle cx={ex + 2} cy={-459} r={2.2} fill="#fff" />
      </g>
    );
  const shadowKind = kind === "shadow";
  return (
    <g
      transform={`translate(${x},${y + bob}) scale(${(flip ? -1 : 1) * s},${s}) rotate(${tilt})`}
      opacity={op}
    >
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor={GOLD} stopOpacity={0.55} />
          <stop offset="1" stopColor={GOLD} stopOpacity={0} />
        </radialGradient>
      </defs>
      {glow > 0 && (
        <ellipse cx={0} cy={-280} rx={260} ry={380} fill={`url(#${id})`} opacity={glow} />
      )}
      <ellipse cx={0} cy={4} rx={110} ry={18} fill="#000" opacity={0.3} />
      {L.halo && (
        <g>
          <circle cx={0} cy={-470} r={95} fill={GOLD} opacity={0.16 + 0.05 * Math.sin(f / 9)} />
          <circle cx={0} cy={-470} r={80} fill="none" stroke={GOLD} strokeWidth={6} opacity={0.9} />
        </g>
      )}
      {/* brazo de atrás para poses cruzadas */}
      {(pose === "cross" || pose === "pray") && arm(-1, al, ll, "la", false)}
      <g transform={`scale(1,${br}) translate(0,${-(br - 1) * 0})`}>
        <path
          d="M-64,-385 Q-96,-190 -108,0 L108,0 Q96,-190 64,-385 Q0,-404 -64,-385Z"
          fill={L.robe}
        />
        {[-34, 0, 34].map((fx) => (
          <path
            key={fx}
            d={`M${fx * 0.8},-200 L${fx * 1.25},-6`}
            stroke={L.robe2}
            strokeWidth={4}
            opacity={0.7}
          />
        ))}
        {!back && !shadowKind && <path d="M-60,-386 L-28,-388 L74,-206 L44,-194 Z" fill={L.sash} />}
        {!shadowKind && (
          <rect
            x={-82}
            y={-216}
            width={164}
            height={16}
            rx={7}
            fill={kind === "jesus" ? "#d9a640" : "#5e3a20"}
          />
        )}
        <rect x={-16} y={-414} width={32} height={34} fill={L.skin} />
      </g>
      {pose !== "cross" && pose !== "pray" && arm(-1, al, ll, "la", true)}
      {arm(1, ar, lr, "ra", true)}
      {pose === "cross" && arm(-1, al, ll, "la2", true)}
      {/* cabeza */}
      {kind === "jesus" && !back && (
        <path
          d="M-64,-462 Q-74,-372 -56,-360 L56,-360 Q74,-372 64,-462 Q62,-528 0,-528 Q-62,-528 -64,-462Z"
          fill={L.hair}
        />
      )}
      {shadowKind ? (
        <g>
          <path d="M-72,-400 Q-80,-540 0,-545 Q80,-540 72,-400 Z" fill="#1a1828" />
          <ellipse cx={0} cy={-450} rx={42} ry={50} fill="#0a0912" />
          <circle cx={-15} cy={-455} r={4} fill="#d8d0ff" opacity={0.5} />
          <circle cx={15} cy={-455} r={4} fill="#d8d0ff" opacity={0.5} />
        </g>
      ) : (
        <g>
          <circle cx={0} cy={-455} r={57} fill={back ? L.hair : L.skin} />
          {!back && (
            <>
              <circle cx={-57} cy={-452} r={11} fill={L.skin} />
              <circle cx={57} cy={-452} r={11} fill={L.skin} />
            </>
          )}
          {L.bald && !back && (
            <>
              <ellipse cx={-50} cy={-448} rx={14} ry={28} fill={L.hair} />
              <ellipse cx={50} cy={-448} rx={14} ry={28} fill={L.hair} />
            </>
          )}
          {!L.bald && kind !== "jesus" && !back && (
            <path
              d="M-59,-460 Q-57,-522 0,-524 Q57,-522 59,-460 Q42,-494 0,-492 Q-42,-494 -59,-460Z"
              fill={L.hair}
            />
          )}
          {kind === "jesus" && !back && (
            <path
              d="M-58,-462 Q-50,-520 0,-522 Q50,-520 58,-462 Q30,-500 0,-500 Q-30,-500 -58,-462Z"
              fill={L.hair}
            />
          )}
          {L.crown && (
            <path
              d="M-46,-500 L-46,-540 L-24,-516 L0,-548 L24,-516 L46,-540 L46,-500Z"
              fill="#f2c040"
              stroke="#b98a1a"
              strokeWidth={3}
            />
          )}
          {!back && (
            <>
              {eye(-21)}
              {eye(21)}
              <path
                d="M-31,-476 L-12,-479"
                stroke="#4a2e1c"
                strokeWidth={4}
                strokeLinecap="round"
                opacity={0.8}
              />
              <path
                d="M12,-479 L31,-476"
                stroke="#4a2e1c"
                strokeWidth={4}
                strokeLinecap="round"
                opacity={0.8}
              />
              <path d="M-4,-445 Q0,-436 4,-445" stroke="#b97a56" strokeWidth={3} fill="none" />
              {L.beard ? (
                <>
                  <path
                    d={
                      kind === "noah"
                        ? "M-50,-448 Q-58,-360 0,-318 Q58,-360 50,-448 Q32,-410 0,-410 Q-32,-410 -50,-448Z"
                        : "M-48,-448 Q-50,-392 0,-382 Q50,-392 48,-448 Q30,-418 0,-416 Q-30,-418 -48,-448Z"
                    }
                    fill={L.beard}
                  />
                  <path
                    d="M-22,-424 Q0,-434 22,-424"
                    stroke={kind === "noah" ? "#d8d2c8" : "#2e1a0e"}
                    strokeWidth={6}
                    fill="none"
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <path
                  d="M-12,-426 Q0,-418 12,-426"
                  stroke="#8a4a3a"
                  strokeWidth={4}
                  fill="none"
                  strokeLinecap="round"
                />
              )}
            </>
          )}
        </g>
      )}
    </g>
  );
};

// ---------- Rayas de conteo en neón (el motivo del estilo) ----------
export const Neon: React.FC<{
  color?: string;
  children: React.ReactNode;
  k?: number;
  w?: number;
}> = ({ color = RED, children, k = 1, w = 7 }) => {
  const id = useUid("neon");
  return (
    <g opacity={k} fill="none">
      <defs>
        <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>
      <g
        stroke={color}
        strokeWidth={w * 2.6}
        strokeLinecap="round"
        filter={`url(#${id})`}
        opacity={0.85}
      >
        {children}
      </g>
      <g stroke={color} strokeWidth={w} strokeLinecap="round">
        {children}
      </g>
      <g stroke="#fff" strokeWidth={w * 0.32} strokeLinecap="round" opacity={0.75}>
        {children}
      </g>
    </g>
  );
};

export const Tally: React.FC<{ x: number; y: number; n?: number; s?: number; rot?: number }> = ({
  x,
  y,
  n = 5,
  s = 1,
  rot = 0,
}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    {Array.from({ length: Math.min(n, 4) }, (_, i) => (
      <line key={i} x1={-27 + i * 18} y1={-36} x2={-27 + i * 18} y2={36} />
    ))}
    {n >= 5 && <line x1={-42} y1={26} x2={42} y2={-26} />}
  </g>
);

// Campo de rayas que se va llenando (p de 0 a 1). hi = índice de un grupo destacado en otro color.
export const TallyField: React.FC<{
  x0: number;
  y0: number;
  w: number;
  h: number;
  n: number;
  p: number;
  color?: string;
  seed?: string;
  k?: number;
  s?: number;
  hi?: number;
  hiColor?: string;
  hiK?: number;
  dim?: number;
}> = ({
  x0,
  y0,
  w,
  h,
  n,
  p,
  color = GOLD,
  seed = "tf",
  k = 1,
  s = 0.8,
  hi,
  hiColor = RED,
  hiK = 1,
  dim = 1,
}) => {
  const cols = Math.max(1, Math.round(w / (100 * s)));
  const rows = Math.ceil(n / cols);
  const shown = Math.floor(p * n);
  const pos = (i: number) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    return {
      x: x0 + ((c + 0.5) * w) / cols + (random(`${seed}x${i}`) - 0.5) * 30 * s,
      y: y0 + ((r + 0.5) * h) / rows + (random(`${seed}y${i}`) - 0.5) * 24 * s,
      rot: (random(`${seed}r${i}`) - 0.5) * 16,
    };
  };
  return (
    <g>
      <Neon color={color} k={k * dim} w={6 * s}>
        {Array.from({ length: shown }, (_, i) =>
          i === hi ? null : <Tally key={i} {...pos(i)} s={s} />,
        )}
      </Neon>
      {hi !== undefined && hi < shown && (
        <Neon color={hiColor} k={k * hiK} w={7 * s}>
          <Tally {...pos(hi)} s={s * 1.25} />
        </Neon>
      )}
    </g>
  );
};

// ---------- Etiquetas del estilo ----------
export const Cite: React.FC<{
  x: number;
  y: number;
  text: string;
  delay?: number;
  size?: number;
}> = ({ x, y, text, delay = 0, size = 26 }) => {
  const p = usePop(delay, 15);
  const w = text.length * size * 0.56 + size * 1.4;
  const h = size * 1.6;
  return (
    <g transform={`translate(${x},${y}) scale(${0.7 + 0.3 * p})`} opacity={Math.min(1, p * 1.5)}>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={h / 2}
        fill="#1a1208"
        stroke="#c99a3a"
        strokeWidth={2.5}
      />
      <text
        x={0}
        y={size * 0.36}
        textAnchor="middle"
        fontFamily={FONT}
        fontWeight={700}
        fontSize={size}
        fill="#f3d58a"
      >
        {text}
      </text>
    </g>
  );
};

export const Counter: React.FC<{
  x: number;
  y: number;
  label: string;
  value: string | number;
  delay?: number;
  color?: string;
}> = ({ x, y, label, value, delay = 0, color = "#fff" }) => {
  const p = usePop(delay, 14);
  const v = String(value);
  const w = 110 + v.length * 30 + label.length * 13;
  return (
    <g transform={`translate(${x},${y}) scale(${0.7 + 0.3 * p})`} opacity={Math.min(1, p * 1.5)}>
      <rect
        x={-w / 2}
        y={-34}
        width={w}
        height={68}
        rx={34}
        fill="#120d0c"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth={2}
      />
      <text
        x={-w / 2 + 28}
        y={10}
        fontFamily={FONT}
        fontWeight={600}
        fontSize={24}
        fill="rgba(255,255,255,0.65)"
      >
        {label}
      </text>
      <text
        x={w / 2 - 28}
        y={14}
        textAnchor="end"
        fontFamily={FONT}
        fontWeight={800}
        fontSize={44}
        fill={color}
      >
        {v}
      </text>
    </g>
  );
};

export const Question: React.FC<{ x: number; y: number; delay?: number; size?: number }> = ({
  x,
  y,
  delay = 0,
  size = 96,
}) => {
  const f = useCurrentFrame();
  const p = usePop(delay, 9);
  return (
    <g transform={`translate(${x},${y + Math.sin(f / 7) * 6}) scale(${p})`}>
      <text
        x={0}
        y={size * 0.35}
        textAnchor="middle"
        fontFamily={FONT}
        fontWeight={800}
        fontSize={size}
        fill="#ffc83a"
        stroke="#7a4a00"
        strokeWidth={3}
        paintOrder="stroke"
      >
        ?
      </text>
    </g>
  );
};

// Número grande dorado (como el "490" del reel)
export const BigNum: React.FC<{
  x: number;
  y: number;
  value: string;
  delay?: number;
  size?: number;
  color?: string;
  strike?: number;
}> = ({ x, y, value, delay = 0, size = 200, color = GOLD, strike = 0 }) => {
  const p = usePop(delay, 12);
  const id = useUid("bn");
  return (
    <g transform={`translate(${x},${y}) scale(${0.6 + 0.4 * p})`} opacity={Math.min(1, p * 1.4)}>
      <defs>
        <filter id={id} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
      <text
        x={0}
        y={size * 0.35}
        textAnchor="middle"
        fontFamily={FONT}
        fontWeight={800}
        fontSize={size}
        fill={color}
        filter={`url(#${id})`}
        opacity={0.7}
      >
        {value}
      </text>
      <text
        x={0}
        y={size * 0.35}
        textAnchor="middle"
        fontFamily={FONT}
        fontWeight={800}
        fontSize={size}
        fill={color}
        stroke="#7a4a00"
        strokeWidth={4}
        paintOrder="stroke"
      >
        {value}
      </text>
      {strike > 0 && (
        <Neon color={RED} w={8}>
          <line
            x1={-size * 1.1}
            y1={size * 0.25}
            x2={-size * 1.1 + size * 2.2 * strike}
            y2={size * 0.25 - size * 0.5 * strike}
          />
        </Neon>
      )}
    </g>
  );
};

// Texto dorado en cursiva que aparece palabra por palabra (la oración del cierre)
export const GoldQuote: React.FC<{
  x: number;
  y: number;
  lines: [string, number][][];
  size?: number;
  k?: number;
  color?: string;
  stroke?: string;
}> = ({ x, y, lines, size = 44, k = 1, color = "#f6c95a", stroke = "#3a2200" }) => {
  const f = useCurrentFrame();
  return (
    <g opacity={k}>
      {lines.map((ln, li) => (
        <text
          key={li}
          x={x}
          y={y + li * size * 1.35}
          textAnchor="middle"
          fontFamily={FONT}
          fontStyle="italic"
          fontWeight={700}
          fontSize={size}
          fill={color}
          stroke={stroke}
          strokeWidth={3}
          paintOrder="stroke"
        >
          {ln.map(([w, at], wi) => (
            <tspan key={wi} opacity={interpolate(f, [at, at + 6], [0, 1], clamp)}>
              {(wi ? " " : "") + w}
            </tspan>
          ))}
        </text>
      ))}
    </g>
  );
};

// ---------- Objetos ----------
export const Ark: React.FC<{ x: number; y: number; s?: number; lit?: number }> = ({
  x,
  y,
  s = 1,
  lit = 0,
}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {lit > 0 && <ellipse cx={0} cy={-80} rx={380} ry={220} fill={GOLD} opacity={0.18 * lit} />}
    <path d="M-280,-70 L280,-70 L225,40 Q0,74 -225,40 Z" fill="#7a4a26" />
    {[-40, -10, 20].map((yy) => (
      <path
        key={yy}
        d={`M${-270 + (yy + 70) * 0.45},${yy} L${270 - (yy + 70) * 0.45},${yy}`}
        stroke="#5a3418"
        strokeWidth={5}
      />
    ))}
    <rect x={-160} y={-165} width={320} height={95} fill="#9a6234" />
    {[-110, -40, 30, 100].map((wx) => (
      <rect
        key={wx}
        x={wx}
        y={-140}
        width={34}
        height={28}
        rx={4}
        fill={lit > 0 ? "#ffd27a" : "#3a2410"}
      />
    ))}
    <path d="M-190,-165 L0,-235 L190,-165Z" fill="#5e3818" />
  </g>
);

export const Mountain: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-420,0 L-120,-300 L-40,-250 L60,-360 L420,0Z" fill="#3e2a5e" />
    <path
      d="M-120,-300 L-80,-262 L-40,-250 L20,-310 L60,-360 L100,-310 L60,-300 L20,-280 L-40,-235 L-100,-270Z"
      fill="#cfc4e8"
      opacity={0.7}
    />
  </g>
);

export const Rainbow: React.FC<{ x: number; y: number; r?: number; k?: number }> = ({
  x,
  y,
  r = 520,
  k = 0.55,
}) => (
  <g opacity={k} fill="none">
    {["#ff5a5a", "#ffa04a", "#ffe066", "#6ad48a", "#5aa0ff", "#9a7aff"].map((c, i) => (
      <path
        key={c}
        d={`M${x - r + i * 22},${y} A${r - i * 22},${r - i * 22} 0 0 1 ${x + r - i * 22},${y}`}
        stroke={c}
        strokeWidth={22}
      />
    ))}
  </g>
);

export const Vine: React.FC<{ x: number; y: number; g?: number; s?: number }> = ({
  x,
  y,
  g = 1,
  s = 1,
}) => (
  <g transform={`translate(${x},${y}) scale(${s * g})`}>
    <rect x={-8} y={-360} width={16} height={360} fill="#6a4426" />
    <rect x={-150} y={-330} width={300} height={12} rx={6} fill="#6a4426" />
    <path
      d="M0,-40 Q-60,-160 -20,-260 Q40,-330 120,-320"
      stroke="#4a6a22"
      strokeWidth={10}
      fill="none"
    />
    {[
      [-110, -320],
      [-60, -300],
      [20, -330],
      [90, -305],
      [140, -330],
      [-140, -290],
      [60, -270],
    ].map(([lx, ly], i) => (
      <path
        key={i}
        d={`M${lx},${ly} q-30,-30 0,-60 q30,30 0,60Z`}
        fill={i % 2 ? "#5d9a34" : "#4c8a2a"}
        transform={`rotate(${(i - 3) * 20},${lx},${ly})`}
      />
    ))}
    {[
      [-80, -280],
      [40, -285],
      [120, -290],
    ].map(([gx, gy], i) => (
      <g key={i}>
        {[
          [0, 0],
          [-14, 18],
          [14, 18],
          [0, 36],
          [-14, 52],
          [14, 52],
          [0, 68],
        ].map(([dx, dy], j) => (
          <circle key={j} cx={gx + dx} cy={gy + dy} r={12} fill={j % 2 ? "#6a2a7a" : "#7e3590"} />
        ))}
      </g>
    ))}
  </g>
);

export const Tent: React.FC<{
  x: number;
  y: number;
  s?: number;
  lit?: number;
  inside?: boolean;
}> = ({ x, y, s = 1, lit = 1, inside = true }) => {
  const id = useUid("tn");
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor="#ffc06a" stopOpacity={0.6} />
          <stop offset="1" stopColor="#ffc06a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={-60} rx={420} ry={220} fill={`url(#${id})`} opacity={lit} />
      <path d="M-300,0 L0,-330 L300,0Z" fill="#b8956a" />
      {[-200, -100, 100, 200].map((sx) => (
        <path key={sx} d={`M0,-330 L${sx},0`} stroke="#9a7a52" strokeWidth={6} />
      ))}
      <path
        d="M-110,0 L0,-200 L110,0Z"
        fill={lit > 0.05 ? "#ffb34a" : "#1a1208"}
        opacity={0.35 + 0.65 * lit}
      />
      {inside && lit > 0.05 && (
        <path
          d="M-80,-6 Q-60,-40 -20,-38 Q30,-36 70,-20 L74,-6Z"
          fill="#2a1608"
          opacity={0.85 * lit}
        />
      )}
      <path d="M-110,0 L0,-200 L-40,0Z" fill="#a07c50" />
      <line x1={0} y1={-330} x2={0} y2={-380} stroke="#6a4426" strokeWidth={10} />
    </g>
  );
};

export const Scroll: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  open?: number;
  children?: React.ReactNode;
}> = ({ x, y, w = 560, h = 760, open = 1, children }) => {
  const id = useUid("sc");
  const hh = h * open;
  return (
    <g transform={`translate(${x},${y})`}>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor="#fbecc8" />
          <stop offset="1" stopColor="#e2c48e" />
        </radialGradient>
        <clipPath id={`${id}c`}>
          <rect x={-w / 2} y={-hh / 2} width={w} height={hh} />
        </clipPath>
      </defs>
      <rect x={-w / 2} y={-hh / 2} width={w} height={hh} fill={`url(#${id})`} />
      <g clipPath={`url(#${id}c)`}>{children}</g>
      <rect x={-w / 2 - 30} y={-hh / 2 - 18} width={w + 60} height={22} rx={11} fill="#7a4a26" />
      <rect x={-w / 2 - 30} y={hh / 2 - 4} width={w + 60} height={22} rx={11} fill="#7a4a26" />
    </g>
  );
};

export const Book: React.FC<{
  x: number;
  y: number;
  s?: number;
  open?: number;
  children?: React.ReactNode;
  glow?: number;
}> = ({ x, y, s = 1, open = 0, children, glow = 1 }) => {
  const id = useUid("bk");
  const o = Math.max(0, Math.min(1, open));
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor="#fff" stopOpacity={0.5} />
          <stop offset="1" stopColor="#bcd0ff" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={0} cy={0} r={360} fill={`url(#${id})`} opacity={glow} />
      {o < 0.5 ? (
        <g transform={`scale(${1 - o * 1.6},1)`}>
          <rect
            x={-120}
            y={-160}
            width={240}
            height={320}
            rx={10}
            fill="#8e1c22"
            stroke="#c8a24a"
            strokeWidth={5}
          />
          <rect
            x={-100}
            y={-140}
            width={200}
            height={280}
            rx={6}
            fill="none"
            stroke="#c8a24a"
            strokeWidth={3}
            opacity={0.7}
          />
          <rect x={-10} y={-90} width={20} height={170} fill="#e6c25a" />
          <rect x={-60} y={-40} width={120} height={20} fill="#e6c25a" />
        </g>
      ) : (
        <g transform={`scale(${(o - 0.5) * 2},1)`}>
          <rect x={-250} y={-170} width={500} height={340} rx={10} fill="#8e1c22" />
          <rect x={-238} y={-160} width={234} height={320} rx={4} fill="#f6ecd4" />
          <rect x={4} y={-160} width={234} height={320} rx={4} fill="#f6ecd4" />
          <line x1={0} y1={-160} x2={0} y2={160} stroke="#c9b48a" strokeWidth={4} />
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i} opacity={0.35}>
              <line
                x1={-215}
                y1={-120 + i * 30}
                x2={-25}
                y2={-120 + i * 30}
                stroke="#c9b48a"
                strokeWidth={3}
              />
              <line
                x1={25}
                y1={-120 + i * 30}
                x2={215}
                y2={-120 + i * 30}
                stroke="#c9b48a"
                strokeWidth={3}
              />
            </g>
          ))}
          {children}
        </g>
      )}
    </g>
  );
};

export const Quill: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({
  x,
  y,
  s = 1,
  rot = 30,
}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <path
      d="M0,0 Q-30,-120 10,-230 Q40,-120 0,0Z"
      fill="#fbfbfb"
      stroke="#d8d8d8"
      strokeWidth={3}
    />
    <line x1={0} y1={0} x2={8} y2={-220} stroke="#c8c8c8" strokeWidth={3} />
    <path d="M-4,0 L0,24 L4,0Z" fill="#3a2a1a" />
  </g>
);

export const Tomb: React.FC<{ x: number; y: number; s?: number; variant?: number }> = ({
  x,
  y,
  s = 1,
  variant = 0,
}) => {
  const stone = ["#d9ccb2", "#c9b9a0", "#e2d6c0"][variant % 3];
  const dark = ["#a8987c", "#988870", "#b2a48c"][variant % 3];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx={0} cy={4} rx={200} ry={22} fill="#000" opacity={0.35} />
      <rect x={-170} y={-40} width={340} height={40} fill={dark} />
      <rect x={-140} y={-230} width={280} height={190} fill={stone} />
      <rect x={-140} y={-230} width={60} height={190} fill="#fff" opacity={0.12} />
      {variant === 1 ? (
        <path d="M-150,-230 L0,-330 L150,-230Z" fill={dark} />
      ) : (
        <>
          <path
            d="M-110,-230 Q-110,-370 0,-380 Q110,-370 110,-230Z"
            fill={variant === 2 ? "#4a8a7a" : "#8aa6c8"}
          />
          <rect x={-6} y={-410} width={12} height={34} fill="#c8a24a" />
        </>
      )}
      <path d="M-40,-40 L-40,-140 Q0,-180 40,-140 L40,-40Z" fill="#2a2016" />
    </g>
  );
};

export const Tower: React.FC<{ x: number; y: number; s?: number; build?: number }> = ({
  x,
  y,
  s = 1,
  build = 1,
}) => {
  const tiers = 7;
  const shown = build * tiers;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {Array.from({ length: tiers }, (_, i) => {
        const k = Math.max(0, Math.min(1, shown - i));
        if (k <= 0) return null;
        const w = 520 - i * 64;
        const h = 92;
        const yy = -(i + 1) * h;
        return (
          <g key={i} opacity={k} transform={`translate(0,${(1 - k) * -40})`}>
            <rect x={-w / 2} y={yy} width={w} height={h} fill={i % 2 ? "#b77a48" : "#c88a55"} />
            <rect x={-w / 2} y={yy} width={w * 0.18} height={h} fill="#000" opacity={0.15} />
            {Array.from({ length: Math.max(1, Math.floor(w / 70)) }, (_, j) => (
              <rect
                key={j}
                x={-w / 2 + 24 + j * 70}
                y={yy + 30}
                width={22}
                height={36}
                rx={10}
                fill="#3a2010"
                opacity={0.8}
              />
            ))}
          </g>
        );
      })}
    </g>
  );
};

// Silueta oscura (gente que mira / señala)
export const Shadows: React.FC<{ k?: number }> = ({ k = 1 }) => (
  <g opacity={k}>
    <Person x={120} y={1560} s={0.95} kind="shadow" />
    <Person x={960} y={1560} s={0.95} kind="shadow" flip />
    <Person x={-20} y={1640} s={1.05} kind="shadow" pose="point" />
    <Person x={1100} y={1640} s={1.05} kind="shadow" pose="point" flip />
  </g>
);

export const useT = (t0: number) => (sec: number) => Math.round((sec - t0) * 30);
export const ramp = (f: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(f, [a, b], [from, to], easeOut);
