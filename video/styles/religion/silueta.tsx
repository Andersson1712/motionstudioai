// Estilo "religión · Matusalén": paisaje plano con atardecer morado, siluetas oscuras con borde dorado,
// cápsulas de conteo "N años", nombres en serif dorado, píldoras de cita.
import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/Cinzel";
import { clamp, easeOut, FONT, H, usePop, useUid, W } from "./kit";

export const { fontFamily: SERIF } = loadFont("normal", {
  weights: ["700"],
  subsets: ["latin", "latin-ext"],
});

export const HZ = 1290; // línea del horizonte
export const RIM = "#f0b85a";
export const SIL = "#2a2019";
export const SIL2 = "#3a2c21";
export const YEL = "#ffcf5a";
export const ORA = "#ff9a45";
export const BLU = "#6ab8ff";

const R = (s: string) => random(s);

// ---------------- Cielo + suelo ----------------
type Mood = "sunset" | "storm" | "night" | "divine";
const SKY: Record<Mood, [number, string][]> = {
  sunset: [
    [0, "#17122e"],
    [0.3, "#33235a"],
    [0.5, "#6e3f74"],
    [0.6, "#c0606a"],
    [0.67, "#f3a25a"],
  ],
  divine: [
    [0, "#1d1636"],
    [0.3, "#3d2a62"],
    [0.5, "#7a4a7a"],
    [0.6, "#d07468"],
    [0.67, "#ffbb6a"],
  ],
  storm: [
    [0, "#0d1020"],
    [0.32, "#1b2036"],
    [0.52, "#33324c"],
    [0.62, "#6a4c62"],
    [0.67, "#b0704e"],
  ],
  night: [
    [0, "#050818"],
    [0.35, "#0c1640"],
    [0.58, "#1a2a6a"],
    [0.67, "#2a3a80"],
  ],
};

export const Sky: React.FC<{
  mood?: Mood;
  sun?: number;
  sunX?: number;
  rain?: number;
  bolts?: number[];
  hills?: boolean;
  rays?: number;
  moon?: [number, number];
  ground?: boolean;
  dim?: number;
}> = ({
  mood = "sunset",
  sun = 0,
  sunX = 560,
  rain = 0,
  bolts = [],
  hills = true,
  rays = 0,
  moon = [300, 560],
  ground = true,
  dim = 0,
}) => {
  const f = useCurrentFrame();
  const id = useUid("sky");
  const flash = bolts.reduce(
    (a, b) => Math.max(a, f >= b && f < b + 14 ? (1 - (f - b) / 14) * (f - b < 3 ? 1 : 0.6) : 0),
    0,
  );
  const night = mood === "night";
  return (
    <g>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          {SKY[mood].map(([o, c]) => (
            <stop key={o} offset={o} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            stopColor={night ? "#1c1c2a" : mood === "storm" ? "#2c241e" : "#4a3524"}
          />
          <stop offset="0.25" stopColor={night ? "#141420" : "#2c2017"} />
          <stop offset="1" stopColor="#120d09" />
        </linearGradient>
        <radialGradient id={`${id}sun`}>
          <stop offset="0" stopColor="#fff3d0" stopOpacity={0.9} />
          <stop offset="0.35" stopColor="#ffd890" stopOpacity={0.35} />
          <stop offset="1" stopColor="#ff9a50" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}moon`}>
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.6} />
          <stop offset="1" stopColor="#9ab0ff" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}ray`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3d8" stopOpacity={0.55} />
          <stop offset="1" stopColor="#fff3d8" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={-400} y={-400} width={W + 800} height={HZ + 500} fill={`url(#${id}s)`} />
      {night &&
        Array.from({ length: 110 }, (_, i) => (
          <circle
            key={i}
            cx={R(`sx${i}`) * W * 1.4 - 150}
            cy={R(`sy${i}`) * (HZ - 150) - 100}
            r={1 + R(`sr${i}`) * 2.2}
            fill="#fff"
            opacity={0.25 + 0.6 * Math.abs(Math.sin(f / (20 + R(`st${i}`) * 40) + i))}
          />
        ))}
      {night && (
        <g>
          <circle cx={moon[0]} cy={moon[1]} r={150} fill={`url(#${id}moon)`} />
          <circle cx={moon[0]} cy={moon[1]} r={42} fill="#f4f6ff" />
        </g>
      )}
      {sun > 0 && (
        <g opacity={sun}>
          <circle cx={sunX} cy={HZ - 180} r={420} fill={`url(#${id}sun)`} />
          <circle cx={sunX} cy={HZ - 180} r={165} fill="#ffe7b4" />
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              x={sunX - 200}
              y={HZ - 180 + 20 + i * 34}
              width={400}
              height={6 + i * 3}
              fill="#f1a868"
              opacity={0.75}
            />
          ))}
        </g>
      )}
      {/* nubes en franjas */}
      {!night &&
        Array.from({ length: 9 }, (_, i) => {
          const y = 380 + i * 95 + R(`cy${i}`) * 40;
          const w = 260 + R(`cw${i}`) * 420;
          const x = ((R(`cx${i}`) * 1500 + f * (0.25 + R(`cv${i}`) * 0.3)) % 1700) - 400;
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={w}
              height={mood === "storm" ? 34 : 7}
              rx={mood === "storm" ? 17 : 3}
              fill={mood === "storm" ? "#4a4a62" : "#ffd2c0"}
              opacity={mood === "storm" ? 0.55 : 0.32}
            />
          );
        })}
      {rays > 0 && (
        <g opacity={rays}>
          {[0, 1, 2, 3].map((i) => (
            <polygon
              key={i}
              points={`${760 + i * 110},-100 ${860 + i * 130},-100 ${560 + i * 90},${HZ} ${420 + i * 90},${HZ}`}
              fill={`url(#${id}ray)`}
              opacity={0.22 + 0.08 * Math.sin(f / 20 + i)}
            />
          ))}
        </g>
      )}
      {hills && (
        <g>
          <path
            d={`M-300,${HZ - 60} Q120,${HZ - 150} 380,${HZ - 70} T900,${HZ - 90} T1400,${HZ - 60} L1400,${HZ + 10} L-300,${HZ + 10}Z`}
            fill={night ? "#1c2350" : mood === "storm" ? "#2c2a44" : "#4d3466"}
          />
          <path
            d={`M-300,${HZ - 20} Q300,${HZ - 70} 620,${HZ - 25} T1400,${HZ - 30} L1400,${HZ + 10} L-300,${HZ + 10}Z`}
            fill={night ? "#151a3c" : mood === "storm" ? "#222034" : "#3b2752"}
          />
        </g>
      )}
      {ground && (
        <g>
          <rect x={-400} y={HZ} width={W + 800} height={H - HZ + 400} fill={`url(#${id}g)`} />
          <rect
            x={-400}
            y={HZ}
            width={W + 800}
            height={3}
            fill={night ? "#3a4a8a" : "#f0a860"}
            opacity={0.35}
          />
          {Array.from({ length: 34 }, (_, i) => {
            const gx = R(`gx${i}`) * 1300 - 110;
            const gy = HZ + 40 + R(`gy${i}`) * 560;
            const s = 0.6 + (gy - HZ) / 500;
            return (
              <g
                key={i}
                transform={`translate(${gx},${gy}) scale(${s})`}
                stroke="#120c08"
                strokeWidth={3}
                strokeLinecap="round"
                opacity={0.75}
              >
                <line x1={0} y1={0} x2={-8} y2={-26} />
                <line x1={4} y1={0} x2={6} y2={-32} />
                <line x1={8} y1={0} x2={18} y2={-22} />
              </g>
            );
          })}
          {Array.from({ length: 30 }, (_, i) => (
            <ellipse
              key={i}
              cx={R(`px${i}`) * W}
              cy={HZ + 60 + R(`py${i}`) * 600}
              rx={4 + R(`pr${i}`) * 6}
              ry={2 + R(`pr${i}`) * 2}
              fill="#0e0a07"
              opacity={0.6}
            />
          ))}
        </g>
      )}
      {rain > 0 && <Rain k={rain} />}
      {bolts.map((b) =>
        f >= b && f < b + 12 ? <Bolt key={b} x={780 + (b % 7) * 30} k={1 - (f - b) / 12} /> : null,
      )}
      {flash > 0 && (
        <rect
          x={-400}
          y={-400}
          width={W + 800}
          height={H + 800}
          fill="#dcd6ff"
          opacity={0.22 * flash}
        />
      )}
      {dim > 0 && (
        <rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#06040c" opacity={dim} />
      )}
    </g>
  );
};

export const Rain: React.FC<{ k?: number }> = ({ k = 1 }) => {
  const f = useCurrentFrame();
  return (
    <g opacity={0.45 * k} stroke="#c8cce8" strokeWidth={2}>
      {Array.from({ length: 140 }, (_, i) => {
        const x0 = R(`rx${i}`) * 1500 - 200;
        const sp = 38 + R(`rv${i}`) * 20;
        const y = ((R(`ry${i}`) * 2300 + f * sp) % 2300) - 250;
        const x = x0 - ((f * sp) % 2300) * 0.12;
        return <line key={i} x1={x} y1={y} x2={x - 8} y2={y + 55} />;
      })}
    </g>
  );
};

const Bolt: React.FC<{ x: number; k: number }> = ({ x, k }) => {
  const pts = [
    [0, 0],
    [-40, 140],
    [10, 150],
    [-50, 330],
    [0, 340],
    [-60, 560],
  ]
    .map(([a, b]) => `${x + a},${180 + b}`)
    .join(" ");
  return (
    <g opacity={k}>
      <polyline
        points={pts}
        fill="none"
        stroke="#b9a8ff"
        strokeWidth={16}
        opacity={0.35}
        strokeLinejoin="round"
      />
      <polyline points={pts} fill="none" stroke="#ffffff" strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
};

// ---------------- Personajes en silueta ----------------
// Anciano con capucha y bastón (Noé). Pies en (x, y). Alto ≈ 600 con s=1. Mira a la derecha.
export const Elder: React.FC<{
  x: number;
  y: number;
  s?: number;
  staff?: boolean;
  hammer?: number;
  glow?: number;
  look?: number;
  flip?: boolean;
  rim?: number;
}> = ({ x, y, s = 1, staff = true, hammer, glow = 0, look = 0, flip, rim = 1 }) => {
  const f = useCurrentFrame();
  const id = useUid("el");
  const br = 1 + 0.008 * Math.sin(f / 16);
  const robe =
    "M-40,-560 Q40,-600 92,-520 Q110,-470 100,-420 Q120,-200 140,0 L-130,0 Q-118,-260 -110,-400 Q-104,-520 -40,-560Z";
  const sw = hammer !== undefined ? -70 + 85 * Math.abs(Math.sin(hammer)) : 0;
  return (
    <g transform={`translate(${x},${y}) scale(${(flip ? -1 : 1) * s},${s * br})`}>
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#ffe1a0" stopOpacity={0.9} />
          <stop offset="1" stopColor="#ffb860" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={4} rx={170} ry={16} fill="#000" opacity={0.35} />
      {glow > 0 && (
        <ellipse cx={20} cy={-330} rx={260} ry={360} fill={`url(#${id}g)`} opacity={glow} />
      )}
      {/* bastón */}
      {staff && (
        <g>
          <path
            d="M150,0 L150,-640 Q150,-700 195,-700 Q235,-698 232,-655"
            fill="none"
            stroke={RIM}
            strokeWidth={8}
            strokeLinecap="round"
            opacity={rim}
          />
          <path
            d="M146,0 L146,-640 Q146,-694 192,-694 Q228,-692 226,-655"
            fill="none"
            stroke="#5a3e22"
            strokeWidth={6}
            strokeLinecap="round"
          />
        </g>
      )}
      {/* borde de luz */}
      <path d={robe} fill={RIM} transform="translate(5,-2)" opacity={rim} />
      <path d={robe} fill={SIL} />
      {[-70, -30, 10, 50, 90].map((px) => (
        <path key={px} d={`M${px * 0.6},-380 L${px},-8`} stroke={SIL2} strokeWidth={4} />
      ))}
      {/* cara: hueco oscuro de la capucha + barba */}
      <g transform={`rotate(${-look * 12},40,-470)`}>
        <path
          d="M58,-520 Q92,-512 96,-470 Q96,-440 82,-424 L56,-430 Q48,-480 58,-520Z"
          fill="#100b08"
        />
        <path d="M64,-470 Q86,-470 92,-440 Q90,-380 70,-340 Q58,-380 56,-440Z" fill="#efe9de" />
      </g>
      {/* brazo hacia adelante */}
      {hammer === undefined ? (
        <g>
          <path d="M10,-400 Q70,-380 140,-372 L142,-338 Q70,-338 4,-356Z" fill={SIL2} />
          <path
            d="M10,-402 Q70,-382 140,-374"
            stroke={RIM}
            strokeWidth={3}
            fill="none"
            opacity={0.7 * rim}
          />
          <circle
            cx={148}
            cy={-356}
            r={20}
            fill={SIL}
            stroke={RIM}
            strokeWidth={3}
            strokeOpacity={0.6 * rim}
          />
        </g>
      ) : (
        <g transform={`translate(30,-390) rotate(${sw})`}>
          <path
            d="M0,-14 L140,-12 L140,14 L0,16Z"
            fill={SIL2}
            stroke={RIM}
            strokeWidth={3}
            strokeOpacity={0.6}
          />
          <rect x={130} y={-6} width={90} height={12} fill="#5a3e22" />
          <rect
            x={205}
            y={-30}
            width={34}
            height={60}
            rx={4}
            fill="#4a4a52"
            stroke="#c9c9d6"
            strokeWidth={2}
          />
        </g>
      )}
    </g>
  );
};

// Jesús en silueta, de frente-perfil, con halo cálido.
export const JesusSil: React.FC<{
  x: number;
  y: number;
  s?: number;
  arm?: number;
  glow?: number;
}> = ({ x, y, s = 1, arm = 0, glow = 1 }) => {
  const f = useCurrentFrame();
  const id = useUid("js");
  const body =
    "M-30,-470 Q-70,-440 -76,-380 Q-104,-180 -118,0 L118,0 Q104,-180 76,-380 Q70,-440 30,-470Z";
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <defs>
        <radialGradient id={`${id}h`}>
          <stop offset="0" stopColor="#fff1c8" stopOpacity={0.85} />
          <stop offset="1" stopColor="#ffc060" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={4} rx={150} ry={14} fill="#000" opacity={0.35} />
      <circle
        cx={0}
        cy={-520}
        r={150 + 8 * Math.sin(f / 12)}
        fill={`url(#${id}h)`}
        opacity={glow}
      />
      <path d={body} fill={RIM} transform="translate(4,-2)" />
      <path d={body} fill={SIL} />
      {[-40, 0, 40].map((px) => (
        <path key={px} d={`M${px * 0.5},-300 L${px * 1.3},-8`} stroke={SIL2} strokeWidth={4} />
      ))}
      <rect x={-78} y={-250} width={156} height={12} rx={6} fill="#4a3424" />
      {/* cabeza con pelo largo */}
      <path
        d="M-46,-520 Q-50,-590 0,-594 Q50,-590 46,-520 L52,-450 Q30,-436 0,-440 Q-30,-436 -52,-450Z"
        fill={RIM}
        transform="translate(3,-2)"
      />
      <path
        d="M-46,-520 Q-50,-590 0,-594 Q50,-590 46,-520 L52,-450 Q30,-436 0,-440 Q-30,-436 -52,-450Z"
        fill="#1c1510"
      />
      <g transform={`translate(60,-380) rotate(${-10 - arm * 18})`}>
        <path
          d="M0,-14 L150,-10 L150,14 L0,18Z"
          fill={SIL2}
          stroke={RIM}
          strokeWidth={3}
          strokeOpacity={0.7}
        />
        <circle cx={160} cy={2} r={16} fill={SIL} />
      </g>
    </g>
  );
};

// ---------------- El arca ----------------
// Vista lateral (como en el reel: casco largo oscuro con cabina y ventana encendida). Ancho 600 con s=1, base en y.
export const ArkSide: React.FC<{
  x: number;
  y: number;
  s?: number;
  lit?: number;
  door?: number;
  doorLight?: number;
  tilt?: number;
  rimK?: number;
}> = ({ x, y, s = 1, lit = 1, door = 0, doorLight = 0, tilt = 0, rimK = 1 }) => {
  const id = useUid("ak");
  const hull = "M-300,-62 L300,-62 L282,-6 Q270,8 250,8 L-250,8 Q-270,8 -282,-6Z";
  return (
    <g transform={`translate(${x},${y}) scale(${s}) rotate(${tilt})`}>
      <defs>
        <radialGradient id={`${id}d`}>
          <stop offset="0" stopColor="#ffe4a0" stopOpacity={0.9} />
          <stop offset="1" stopColor="#ffb050" stopOpacity={0} />
        </radialGradient>
      </defs>
      <path d={hull} fill="#1a120c" />
      <path d="M-300,-62 L300,-62" stroke={RIM} strokeWidth={3} opacity={0.55 * rimK} />
      {[-40, -22].map((yy) => (
        <line key={yy} x1={-290} y1={yy} x2={290} y2={yy} stroke="#2a1d14" strokeWidth={3} />
      ))}
      <rect x={-190} y={-118} width={330} height={56} fill="#22170f" />
      <path d="M-206,-118 L156,-118 L140,-136 L-190,-136Z" fill="#2c1f15" />
      <path d="M-206,-118 L156,-118" stroke={RIM} strokeWidth={2.5} opacity={0.5 * rimK} />
      <rect
        x={-40}
        y={-104}
        width={30}
        height={20}
        rx={2}
        fill={lit ? "#ffd27a" : "#3a2410"}
        opacity={0.4 + 0.6 * lit}
      />
      {lit > 0 && <ellipse cx={-25} cy={-94} rx={46} ry={26} fill="#ffd27a" opacity={0.18 * lit} />}
      {/* puerta lateral */}
      {(door > 0 || doorLight > 0) && (
        <g>
          {doorLight > 0 && (
            <ellipse
              cx={170}
              cy={-30}
              rx={150}
              ry={110}
              fill={`url(#${id}d)`}
              opacity={doorLight}
            />
          )}
          <rect
            x={150}
            y={-56}
            width={42}
            height={58}
            fill="#ffd88a"
            opacity={Math.max(door, doorLight) * 0.95}
          />
        </g>
      )}
    </g>
  );
};

// Arca vista desde arriba (proporción 6:1). Centro en (x, y), largo L.
export const ArkTop: React.FC<{
  x: number;
  y: number;
  L?: number;
  k?: number;
  stroke?: string;
  fill?: string;
}> = ({ x, y, L = 840, k = 1, stroke = RIM, fill = "#2a1c12" }) => {
  const w = L / 6;
  return (
    <g transform={`translate(${x},${y})`} opacity={k}>
      <rect
        x={-L / 2}
        y={-w / 2}
        width={L}
        height={w}
        rx={10}
        fill={fill}
        stroke={stroke}
        strokeWidth={4}
      />
      {Array.from({ length: 11 }, (_, i) => (
        <line
          key={i}
          x1={-L / 2 + ((i + 1) * L) / 12}
          y1={-w / 2 + 6}
          x2={-L / 2 + ((i + 1) * L) / 12}
          y2={w / 2 - 6}
          stroke="#3a2a1c"
          strokeWidth={3}
        />
      ))}
    </g>
  );
};

// Barco de carga moderno en silueta (lateral). Ancho 600 con s=1, línea de agua en y.
export const ShipSide: React.FC<{
  x: number;
  y: number;
  s?: number;
  color?: string;
  k?: number;
  outline?: boolean;
}> = ({ x, y, s = 1, color = "#1d2438", k = 1, outline }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={k}>
    <path
      d="M-300,-70 L330,-70 L290,8 L-282,8 Q-300,-20 -300,-70Z"
      fill={outline ? "none" : color}
      stroke={outline ? BLU : "#6a7aa8"}
      strokeWidth={outline ? 4 : 2}
      strokeDasharray={outline ? "14 10" : undefined}
    />
    {!outline &&
      Array.from({ length: 10 }, (_, i) => (
        <rect
          key={i}
          x={-230 + i * 46}
          y={-112}
          width={42}
          height={40}
          fill={["#a2453a", "#3f6a8a", "#c9893a", "#5a7a4a"][i % 4]}
          opacity={0.85}
        />
      ))}
    <rect
      x={-290}
      y={-170}
      width={60}
      height={100}
      fill={outline ? "none" : "#e6e6ee"}
      stroke={outline ? BLU : "none"}
      strokeWidth={4}
      strokeDasharray={outline ? "14 10" : undefined}
    />
    {!outline && <rect x={-280} y={-155} width={40} height={10} fill="#ffd27a" />}
  </g>
);

export const ShipTop: React.FC<{ x: number; y: number; L?: number; k?: number }> = ({
  x,
  y,
  L = 840,
  k = 1,
}) => {
  const w = L / 6.5;
  return (
    <g transform={`translate(${x},${y})`} opacity={k}>
      <path
        d={`M${-L / 2},${-w / 2} L${L / 2 - w},${-w / 2} Q${L / 2},0 ${L / 2 - w},${w / 2} L${-L / 2},${w / 2}Z`}
        fill="#1d2438"
        stroke={BLU}
        strokeWidth={4}
      />
      {Array.from({ length: 9 }, (_, i) =>
        [0, 1].map((r) => (
          <rect
            key={`${i}${r}`}
            x={-L / 2 + 120 + i * ((L - 260) / 9)}
            y={-w / 2 + 10 + r * (w / 2 - 6)}
            width={(L - 260) / 9 - 8}
            height={w / 2 - 16}
            fill={["#a2453a", "#3f6a8a", "#c9893a", "#5a7a4a"][(i + r) % 4]}
            opacity={0.85}
          />
        )),
      )}
      <rect x={-L / 2 + 20} y={-w / 2 + 12} width={70} height={w - 24} fill="#e6e6ee" />
    </g>
  );
};

// Arca en construcción: costillas de madera + tablas que suben (build 0..1)
export const ArkFrame: React.FC<{ x: number; y: number; s?: number; build?: number }> = ({
  x,
  y,
  s = 1,
  build = 0.4,
}) => {
  const ribs = 14;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-40,0 Q-90,-40 -110,-180" fill="none" stroke="#3a2618" strokeWidth={10} />
      {Array.from({ length: Math.round(8 * build) }, (_, i) => (
        <rect
          key={i}
          x={-20}
          y={-24 - i * 22}
          width={760}
          height={18}
          fill={i % 2 ? "#5e3e24" : "#6e4a2a"}
        />
      ))}
      {Array.from({ length: ribs }, (_, i) => (
        <rect key={i} x={i * 56} y={-250} width={9} height={250} fill="#2a1a10" />
      ))}
      <rect x={-20} y={-256} width={780} height={9} fill="#2a1a10" />
      <path d="M-20,-247 L760,-247" stroke={RIM} strokeWidth={2} opacity={0.5} />
    </g>
  );
};

// Animal en silueta (cuadrúpedo genérico o jirafa)
export const Animal: React.FC<{
  x: number;
  y: number;
  s?: number;
  kind?: "big" | "small" | "giraffe";
  walk?: number;
}> = ({ x, y, s = 1, kind = "big", walk = 0 }) => {
  const f = useCurrentFrame();
  const sw = Math.sin(f / 4) * 10 * walk;
  const c = "#140e0a";
  if (kind === "giraffe")
    return (
      <g transform={`translate(${x},${y}) scale(${s})`} fill={c}>
        <ellipse cx={0} cy={-90} rx={55} ry={30} />
        <path d="M30,-105 L80,-250 L100,-245 L58,-90Z" />
        <ellipse cx={98} cy={-252} rx={24} ry={11} />
        {[-35, -15, 20, 40].map((lx, i) => (
          <rect
            key={lx}
            x={lx}
            y={-70}
            width={9}
            height={70}
            transform={`rotate(${i % 2 ? sw : -sw},${lx},-70)`}
          />
        ))}
      </g>
    );
  const big = kind === "big";
  return (
    <g transform={`translate(${x},${y}) scale(${s * (big ? 1 : 0.55)})`} fill={c}>
      <ellipse cx={0} cy={-80} rx={80} ry={45} />
      <ellipse cx={82} cy={-92} rx={32} ry={28} />
      {big && (
        <path
          d="M108,-86 Q130,-40 116,-10"
          stroke={c}
          strokeWidth={14}
          fill="none"
          strokeLinecap="round"
        />
      )}
      {[-55, -30, 30, 55].map((lx, i) => (
        <rect
          key={lx}
          x={lx - 9}
          y={-50}
          width={18}
          height={50}
          transform={`rotate(${i % 2 ? sw : -sw},${lx},-50)`}
        />
      ))}
    </g>
  );
};

// Edificio de 4 pisos y campo de fútbol (para comparar tamaños)
export const Building: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  floors?: number;
  k?: number;
}> = ({ x, y, w = 70, h = 96, floors = 4, k = 1 }) => (
  <g transform={`translate(${x},${y})`} opacity={k}>
    <rect x={-w / 2} y={-h} width={w} height={h} fill="#1f1e36" stroke={BLU} strokeWidth={2} />
    {Array.from({ length: floors }, (_, r) =>
      [0, 1, 2].map((c) => (
        <rect
          key={`${r}${c}`}
          x={-w / 2 + 8 + c * ((w - 16) / 3)}
          y={-h + 6 + r * (h / floors)}
          width={(w - 16) / 3 - 5}
          height={h / floors - 10}
          fill="#ffd27a"
          opacity={0.8}
        />
      )),
    )}
  </g>
);

export const Field: React.FC<{ x: number; y: number; L: number; k?: number }> = ({
  x,
  y,
  L,
  k = 1,
}) => {
  const d = L * 0.13;
  return (
    <g transform={`translate(${x},${y})`} opacity={k}>
      <path
        d={`M0,0 L${L},0 L${L + d * 0.4},${d} L${-d * 0.4},${d}Z`}
        fill="#2f6a3a"
        stroke="#e8f2e8"
        strokeWidth={3}
      />
      <line x1={L / 2} y1={0} x2={L / 2} y2={d} stroke="#e8f2e8" strokeWidth={3} />
      <ellipse
        cx={L / 2}
        cy={d / 2}
        rx={d * 0.45}
        ry={d * 0.3}
        fill="none"
        stroke="#e8f2e8"
        strokeWidth={3}
      />
    </g>
  );
};

// Olas grandes (h = altura de ola en px, phase anima)
export const Waves: React.FC<{
  y: number;
  h: number;
  k?: number;
  color?: string;
  speed?: number;
  seed?: number;
}> = ({ y, h, k = 1, color = "#1b2a52", speed = 1, seed = 0 }) => {
  const f = useCurrentFrame();
  const pts: string[] = [];
  for (let x = -300; x <= 1400; x += 30) {
    const yy = y - h * (0.5 + 0.5 * Math.sin(x / 170 + (f / 14) * speed + seed));
    pts.push(`${x},${yy}`);
  }
  return (
    <g opacity={k}>
      <path d={`M-300,2300 L${pts.join(" L")} L1400,2300Z`} fill={color} />
      <path d={`M${pts.join(" L")}`} fill="none" stroke="#a8c4ff" strokeWidth={3} opacity={0.35} />
    </g>
  );
};

// ---------------- Gráficos ----------------
// Cápsula "N años" que cuenta hacia arriba
export const CountPill: React.FC<{
  x: number;
  y: number;
  to: number;
  from?: number;
  unit?: string;
  color?: string;
  delay?: number;
  dur?: number;
  size?: number;
  fmt?: (n: number) => string;
}> = ({ x, y, to, from = 0, unit = "", color = YEL, delay = 0, dur = 22, size = 84, fmt }) => {
  const f = useCurrentFrame();
  const p = usePop(delay, 13);
  const n = Math.round(interpolate(f, [delay, delay + dur], [from, to], easeOut));
  const txt = fmt ? fmt(n) : String(n);
  const w = txt.length * size * 0.62 + unit.length * size * 0.3 + size * 0.9;
  const h = size * 1.3;
  return (
    <g transform={`translate(${x},${y}) scale(${0.7 + 0.3 * p})`} opacity={Math.min(1, p * 1.5)}>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={h * 0.26}
        fill="rgba(26,18,22,0.9)"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth={2}
      />
      <text
        x={-w / 2 + size * 0.42}
        y={size * 0.34}
        fontFamily={FONT}
        fontWeight={800}
        fontSize={size}
        fill={color}
      >
        {txt}
        {unit && (
          <tspan dx={size * 0.12} fontSize={size * 0.36} fontWeight={700} fill="#f3e6d0">
            {unit}
          </tspan>
        )}
      </text>
    </g>
  );
};

// Nombre en serif dorado que se escribe letra a letra
export const NameTitle: React.FC<{
  x?: number;
  y?: number;
  text: string;
  sub?: string;
  delay?: number;
  size?: number;
}> = ({ x = 540, y = 580, text, sub, delay = 0, size = 92 }) => {
  const f = useCurrentFrame();
  const id = useUid("nm");
  const n = Math.floor(interpolate(f, [delay, delay + text.length * 2.5], [0, text.length], clamp));
  return (
    <g>
      <defs>
        <filter id={id} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>
      {[true, false].map((blur) => (
        <text
          key={String(blur)}
          x={x}
          y={y}
          textAnchor="middle"
          fontFamily={SERIF}
          fontWeight={700}
          fontSize={size}
          letterSpacing={6}
          fill="#f4c66a"
          filter={blur ? `url(#${id})` : undefined}
          opacity={blur ? 0.55 : 1}
        >
          {text.split("").map((ch, i) => (
            <tspan key={i} opacity={i < n ? 1 : i === n ? 0.4 : 0}>
              {ch}
            </tspan>
          ))}
        </text>
      ))}
      {sub && (
        <text
          x={x}
          y={y + 54}
          textAnchor="middle"
          fontFamily={FONT}
          fontWeight={600}
          fontSize={28}
          fill="#fff"
          opacity={0.75 * interpolate(f, [delay + 10, delay + 20], [0, 1], clamp)}
        >
          {sub}
        </text>
      )}
    </g>
  );
};

// Línea de medida (cota) dorada con extremos, que se dibuja
export const Dim: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  p: number;
  color?: string;
}> = ({ x1, y1, x2, y2, p, color = YEL }) => {
  const vert = Math.abs(x2 - x1) < Math.abs(y2 - y1);
  const mx = x1 + (x2 - x1) * p;
  const my = y1 + (y2 - y1) * p;
  const tick = (x: number, y: number) =>
    vert ? (
      <line x1={x - 16} y1={y} x2={x + 16} y2={y} />
    ) : (
      <line x1={x} y1={y - 16} x2={x} y2={y + 16} />
    );
  return (
    <g stroke={color} strokeWidth={4} strokeLinecap="round" opacity={p > 0 ? 1 : 0}>
      {tick(x1, y1)}
      <line x1={x1} y1={y1} x2={mx} y2={my} strokeDasharray="2 0" />
      {p > 0.98 && tick(x2, y2)}
      <circle cx={mx} cy={my} r={7} fill="#fff6d8" stroke="none" />
    </g>
  );
};

// Panel translúcido redondeado (como el de la barra de suma)
export const Panel: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  k?: number;
  children?: React.ReactNode;
}> = ({ x, y, w, h, k = 1, children }) => (
  <g opacity={k}>
    <rect
      x={x - w / 2}
      y={y - h / 2}
      width={w}
      height={h}
      rx={28}
      fill="rgba(20,14,26,0.55)"
      stroke="rgba(255,255,255,0.1)"
      strokeWidth={2}
    />
    {children}
  </g>
);

export const Txt: React.FC<{
  x: number;
  y: number;
  t: string;
  size?: number;
  color?: string;
  w?: number;
  k?: number;
  anchor?: "start" | "middle" | "end";
}> = ({ x, y, t, size = 30, color = "#fff", w = 700, k = 1, anchor = "middle" }) => (
  <text
    x={x}
    y={y}
    textAnchor={anchor}
    fontFamily={FONT}
    fontWeight={w}
    fontSize={size}
    fill={color}
    opacity={k}
  >
    {t}
  </text>
);

export const rampT = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], easeOut);
