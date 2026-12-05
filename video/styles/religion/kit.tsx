import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Poppins";

export const { fontFamily: FONT } = loadFont("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin", "latin-ext"],
});

export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const S = (sec: number) => Math.round(sec * FPS);
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = { ...clamp, easing: Easing.bezier(0.22, 1, 0.36, 1) };
export const easeInOut = { ...clamp, easing: Easing.inOut(Easing.cubic) };

// Paleta base del estilo
export const C = {
  ice: "#9fd3ff", // etiquetas frías / datos
  gold: "#f5c46b", // nervios, rutas, etiquetas cálidas
  cream: "#f3e3c3", // etiquetas neutras
  pink: "#ff7fa6", // números "malos" / tejido
  red: "#ff4d5e", // dolor, alerta
  blue: "#4a7dff", // caja de palabra clave
  green: "#5fe0a0", // positivo, solución
  pill: "rgba(14,14,26,0.82)",
  white: "#ffffff",
};

let uid = 0;
export const useUid = (p: string) => React.useMemo(() => `${p}${uid++}`, [p]);

export const usePop = (delay = 0, damping = 13) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - delay, fps, config: { damping, stiffness: 170, mass: 0.7 } });
};

// ---------- Fondos ----------
export type Mood = "night" | "body" | "warm" | "ice" | "clinic" | "green";
const MOODS: Record<Mood, [string, string, string]> = {
  night: ["#27378e", "#121b4e", "#05081c"], // por defecto: azul noche con estrellas
  body: ["#3d1532", "#1e0a1b", "#0a040a"], // dentro del cuerpo / del producto
  warm: ["#4d2e15", "#2a170a", "#0c0604"], // analogías, cocina, madera
  ice: ["#dce9f7", "#8fb0d8", "#3d5f94"], // frío, mito "congelado"
  clinic: ["#1f6273", "#123b4b", "#061820"], // consultorio, laboratorio
  green: ["#1f5e3a", "#113522", "#04140b"], // naturaleza, deporte, campo
};

export const Bg: React.FC<{ mood?: Mood; stars?: boolean; drift?: number }> = ({
  mood = "night",
  stars = true,
  drift = 1,
}) => {
  const f = useCurrentFrame();
  const [a, b, c] = MOODS[mood];
  const light = mood === "ice";
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 85% 60% at 50% 52%, ${a} 0%, ${b} 48%, ${c} 100%)`,
      }}
    >
      {stars && (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute" }}>
          {Array.from({ length: 140 }, (_, i) => {
            const x = random(`sx${i}`) * W;
            const y =
              (((random(`sy${i}`) * H - f * 0.25 * drift * (0.4 + random(`sv${i}`))) % H) + H) % H;
            const r = 1.2 + random(`sr${i}`) * 2.6;
            const tw = 0.35 + 0.65 * Math.abs(Math.sin(f / (20 + random(`st${i}`) * 40) + i));
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={r}
                fill={light ? "#ffffff" : "#ffffff"}
                opacity={(light ? 0.7 : 0.55) * tw}
              />
            );
          })}
        </svg>
      )}
    </AbsoluteFill>
  );
};

// Escarcha (ramas blancas y copos) para el "mito congelado"
export const Frost: React.FC<{ k?: number }> = ({ k = 1 }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 12], [0, 1], easeOut) * k;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      height="100%"
      style={{ position: "absolute", opacity: p }}
    >
      {Array.from({ length: 70 }, (_, i) => {
        const top = i % 2 === 0;
        const x0 = random(`fx${i}`) * W;
        const y0 = top ? -20 : H + 20;
        const len = 200 + random(`fl${i}`) * 420;
        const ang = (top ? 90 : -90) + (random(`fa${i}`) - 0.5) * 70;
        const x1 = x0 + Math.cos((ang * Math.PI) / 180) * len;
        const y1 = y0 + Math.sin((ang * Math.PI) / 180) * len;
        return (
          <line
            key={i}
            x1={x0}
            y1={y0}
            x2={x1}
            y2={y1}
            stroke="#ffffff"
            strokeWidth={1.5 + random(`fw${i}`) * 2.5}
            opacity={0.55}
            strokeLinecap="round"
          />
        );
      })}
      {Array.from({ length: 26 }, (_, i) => (
        <Flake
          key={i}
          x={random(`kx${i}`) * W}
          y={(random(`ky${i}`) * H + f * 1.2) % H}
          s={0.5 + random(`ks${i}`)}
        />
      ))}
    </svg>
  );
};

export const Flake: React.FC<{ x: number; y: number; s?: number; color?: string }> = ({
  x,
  y,
  s = 1,
  color = "#ffffff",
}) => (
  <g
    transform={`translate(${x},${y}) scale(${s})`}
    stroke={color}
    strokeWidth={3}
    strokeLinecap="round"
    opacity={0.75}
  >
    {[0, 60, 120].map((a) => (
      <g key={a} transform={`rotate(${a})`}>
        <line x1={-18} y1={0} x2={18} y2={0} />
        <line x1={10} y1={0} x2={16} y2={-6} />
        <line x1={10} y1={0} x2={16} y2={6} />
        <line x1={-10} y1={0} x2={-16} y2={-6} />
        <line x1={-10} y1={0} x2={-16} y2={6} />
      </g>
    ))}
  </g>
);

// Grano fino encima de todo (da el acabado "pintado")
export const Grain: React.FC<{ k?: number }> = ({ k = 0.07 }) => {
  const f = useCurrentFrame();
  const id = useUid("grain");
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      height="100%"
      style={{ position: "absolute", pointerEvents: "none", mixBlendMode: "overlay", opacity: k }}
    >
      <filter id={id}>
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.9"
          numOctaves={2}
          seed={Math.floor(f / 2) % 7}
        />
      </filter>
      <rect width={W} height={H} filter={`url(#${id})`} />
    </svg>
  );
};

export const Vignette: React.FC<{ k?: number }> = ({ k = 0.45 }) => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: `radial-gradient(ellipse 90% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,${k}) 100%)`,
    }}
  />
);

// Nombre del negocio arriba, pequeño y espaciado (como "sovera")
export const Watermark: React.FC<{ text: string }> = ({ text }) => (
  <div
    style={{
      position: "absolute",
      top: 112,
      width: "100%",
      textAlign: "center",
      fontFamily: FONT,
      fontWeight: 600,
      fontSize: 24,
      letterSpacing: 9,
      color: "rgba(255,255,255,0.5)",
      textTransform: "lowercase",
    }}
  >
    {text}
  </div>
);

// ---------- Cámara ----------
// Una ilustración "ancla" se reencuadra: punto de foco (x, y) y zoom z en coordenadas 1080x1920.
export type View = { x: number; y: number; z: number };
export const FULL: View = { x: W / 2, y: H / 2, z: 1 };

export const Cam: React.FC<{
  d: number;
  from?: View;
  to?: View;
  children: React.ReactNode;
  ease?: "out" | "inOut";
  shakeAt?: number;
}> = ({ d, from = FULL, to, children, ease = "out", shakeAt }) => {
  const f = useCurrentFrame();
  const end = to ?? { ...from, z: from.z * 1.04 }; // siempre hay un empuje lento
  const t = interpolate(f, [0, Math.max(1, d)], [0, 1], ease === "out" ? easeOut : easeInOut);
  const z = from.z + (end.z - from.z) * t;
  let x = from.x + (end.x - from.x) * t;
  let y = from.y + (end.y - from.y) * t;
  if (shakeAt !== undefined && f >= shakeAt && f < shakeAt + 10) {
    const k = 1 - (f - shakeAt) / 10;
    x += (random(`cx${f}`) - 0.5) * 30 * k;
    y += (random(`cy${f}`) - 0.5) * 30 * k;
  }
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      height="100%"
      style={{ position: "absolute", inset: 0, overflow: "hidden" }}
    >
      <g transform={`translate(${W / 2 - x * z},${H / 2 - y * z}) scale(${z})`}>{children}</g>
    </svg>
  );
};

// ---------- Luz y energía ----------
export const Glow: React.FC<{
  x: number;
  y: number;
  r?: number;
  color?: string;
  k?: number;
  pulse?: boolean;
}> = ({ x, y, r = 120, color = "#ffffff", k = 1, pulse }) => {
  const f = useCurrentFrame();
  const id = useUid("glow");
  const b = pulse ? 0.75 + 0.25 * Math.sin(f / 5) : 1;
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor={color} stopOpacity={0.95 * k * b} />
          <stop offset="0.25" stopColor={color} stopOpacity={0.5 * k * b} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle
        cx={x}
        cy={y}
        r={r * (pulse ? 0.92 + 0.08 * Math.sin(f / 5) : 1)}
        fill={`url(#${id})`}
      />
    </g>
  );
};

// Ondas de dolor / alerta que salen de un punto
export const PulseRings: React.FC<{
  x: number;
  y: number;
  color?: string;
  dir?: number;
  size?: number;
}> = ({ x, y, color = C.red, dir = 180, size = 1 }) => {
  const f = useCurrentFrame();
  return (
    <g transform={`translate(${x},${y}) rotate(${dir}) scale(${size})`}>
      <Glow x={0} y={0} r={130} color={color} k={0.9} pulse />
      {[0, 1, 2].map((i) => {
        const t = ((f + i * 12) % 36) / 36;
        const r = 70 + t * 170;
        const a = 50;
        const p = (ang: number) =>
          `${Math.cos((ang * Math.PI) / 180) * r},${Math.sin((ang * Math.PI) / 180) * r}`;
        return (
          <path
            key={i}
            d={`M ${p(-a)} A ${r} ${r} 0 0 1 ${p(a)}`}
            fill="none"
            stroke={color}
            strokeWidth={9}
            strokeLinecap="round"
            opacity={(1 - t) * 0.85}
          />
        );
      })}
    </g>
  );
};

// Ruta que se dibuja sola con brillo (nervios, cables, flujo de un proceso)
export const GlowPath: React.FC<{
  d: string;
  progress: number;
  color?: string;
  width?: number;
  spark?: boolean;
}> = ({ d, progress, color = C.gold, width = 10, spark = true }) => {
  const f = useCurrentFrame();
  const off = 1 - Math.max(0, Math.min(1, progress));
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path
        d={d}
        pathLength={1}
        stroke={color}
        strokeWidth={width * 3.2}
        strokeDasharray="1 1"
        strokeDashoffset={off}
        opacity={0.35}
        style={{ filter: "blur(10px)" }}
      />
      <path
        d={d}
        pathLength={1}
        stroke={color}
        strokeWidth={width}
        strokeDasharray="1 1"
        strokeDashoffset={off}
      />
      <path
        d={d}
        pathLength={1}
        stroke="#fffbe8"
        strokeWidth={width * 0.4}
        strokeDasharray="1 1"
        strokeDashoffset={off}
        opacity={0.9}
      />
      {spark && progress > 0.98 && (
        <path
          d={d}
          pathLength={1}
          stroke="#ffffff"
          strokeWidth={width * 1.3}
          strokeDasharray="0.05 1"
          strokeDashoffset={-((f % 40) / 40)}
          style={{ filter: "blur(2px)" }}
        />
      )}
    </g>
  );
};

// Partículas que salen disparadas (mordida, chispa, polvo)
export const Burst: React.FC<{
  x: number;
  y: number;
  color?: string;
  n?: number;
  at?: number;
  spread?: number;
  seed?: string;
}> = ({ x, y, color = C.pink, n = 14, at = 0, spread = 220, seed = "b" }) => {
  const f = useCurrentFrame() - at;
  if (f < 0) return null;
  const t = Math.min(1, f / 24);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const a = random(`${seed}a${i}`) * Math.PI * 2;
        const dist = spread * (0.4 + random(`${seed}d${i}`) * 0.6) * Easing.out(Easing.cubic)(t);
        return (
          <circle
            key={i}
            cx={x + Math.cos(a) * dist}
            cy={y + Math.sin(a) * dist - t * 40}
            r={(6 + random(`${seed}r${i}`) * 12) * (1 - t * 0.5)}
            fill={color}
            opacity={(1 - t) * 0.9}
          />
        );
      })}
    </g>
  );
};

// Flechas que indican expansión / contracción
export const Arrows: React.FC<{
  x: number;
  y: number;
  w: number;
  gap: number;
  out?: boolean;
  rot?: number;
  k?: number;
}> = ({ x, y, w, gap, out = true, rot = 0, k = 1 }) => {
  const f = useCurrentFrame();
  const m = Math.sin(f / 6) * 8 * (out ? 1 : -1);
  const arrow = (ax: number, ay: number, up: boolean) => (
    <path
      d={`M ${ax},${ay + (up ? 30 : -30)} L ${ax},${ay + (up ? -30 : 30)} M ${ax - 16},${ay + (up ? -12 : 12)} L ${ax},${ay + (up ? -30 : 30)} L ${ax + 16},${ay + (up ? -12 : 12)}`}
    />
  );
  return (
    <g
      transform={`translate(${x},${y}) rotate(${rot})`}
      stroke="#ffffff"
      strokeWidth={5}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={0.7 * k}
    >
      {[-1, 0, 1].map((i) => (
        <g key={i}>
          <g transform={`translate(0,${-m})`}>{arrow(i * (w / 3), -gap / 2, out)}</g>
          <g transform={`translate(0,${m})`}>{arrow(i * (w / 3), gap / 2, !out)}</g>
        </g>
      ))}
    </g>
  );
};

// ---------- Etiquetas ----------
// Etiqueta pegada a un objeto (dentro de la cámara, en coordenadas SVG)
export const Label: React.FC<{
  x: number;
  y: number;
  text: string;
  color?: string;
  size?: number;
  delay?: number;
  fade?: number;
}> = ({ x, y, text, color = C.ice, size = 42, delay = 0, fade = 1 }) => {
  const p = usePop(delay, 14);
  const w = text.length * size * 0.6 + size * 1.1;
  const h = size * 1.6;
  return (
    <g
      transform={`translate(${x},${y}) scale(${0.6 + 0.4 * p})`}
      opacity={Math.min(1, p * 1.6) * fade}
    >
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={h * 0.28}
        fill={C.pill}
        stroke="rgba(255,255,255,0.14)"
        strokeWidth={2}
      />
      <text
        x={0}
        y={size * 0.36}
        textAnchor="middle"
        fontFamily={FONT}
        fontWeight={700}
        fontSize={size}
        fill={color}
      >
        {text}
      </text>
    </g>
  );
};

// Dato grande en cápsula: "2012", "< 1 min", "×2", "5 s"
export const Stat: React.FC<{
  x: number;
  y: number;
  value: string;
  unit?: string;
  color?: string;
  size?: number;
  delay?: number;
}> = ({ x, y, value, unit, color = C.ice, size = 120, delay = 0 }) => {
  const p = usePop(delay, 12);
  const w =
    value.length * size * 0.62 + (unit ? unit.length * size * 0.32 + size * 0.2 : 0) + size * 0.8;
  const h = size * 1.45;
  return (
    <g transform={`translate(${x},${y}) scale(${p})`}>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={h * 0.24}
        fill={C.pill}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth={2}
      />
      <text
        x={unit ? -(unit.length * size * 0.16) : 0}
        y={size * 0.36}
        textAnchor="middle"
        fontFamily={FONT}
        fontWeight={800}
        fontSize={size}
        fill={color}
      >
        {value}
        {unit && (
          <tspan fontSize={size * 0.42} fontWeight={700} dx={size * 0.08}>
            {unit}
          </tspan>
        )}
      </text>
    </g>
  );
};

// ---------- Objetos genéricos ----------
export const Stopwatch: React.FC<{
  x: number;
  y: number;
  r?: number;
  progress: number;
  fill?: string;
  label?: string;
  labelDelay?: number;
}> = ({ x, y, r = 300, progress, fill = "rgba(255,170,150,0.45)", label, labelDelay = 0 }) => {
  const a = progress * 360;
  const end = {
    x: Math.sin((a * Math.PI) / 180) * (r - 30),
    y: -Math.cos((a * Math.PI) / 180) * (r - 30),
  };
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-34} y={-r - 70} width={68} height={60} rx={12} fill="#c9ced6" />
      <rect x={-22} y={-r - 90} width={44} height={30} rx={8} fill="#aeb4bd" />
      <circle r={r + 26} fill="#b8bec7" />
      <circle r={r + 14} fill="#e4e8ee" />
      <circle r={r} fill="#f7f8fb" />
      {progress > 0 && (
        <path
          d={`M 0,0 L 0,${-(r - 30)} A ${r - 30} ${r - 30} 0 ${a > 180 ? 1 : 0} 1 ${end.x},${end.y} Z`}
          fill={fill}
        />
      )}
      {Array.from({ length: 60 }, (_, i) => (
        <line
          key={i}
          x1={0}
          y1={-r + 14}
          x2={0}
          y2={-r + (i % 5 ? 30 : 50)}
          stroke="#2a2a33"
          strokeWidth={i % 5 ? 3 : 7}
          transform={`rotate(${i * 6})`}
        />
      ))}
      {[
        ["60", 0, -r + 95],
        ["15", r - 95, 18],
        ["30", 0, r - 75],
        ["45", -r + 95, 18],
      ].map(([t, tx, ty]) => (
        <text
          key={t as string}
          x={tx as number}
          y={ty as number}
          textAnchor="middle"
          fontFamily={FONT}
          fontWeight={700}
          fontSize={r * 0.17}
          fill="#3a3a46"
        >
          {t}
        </text>
      ))}
      <line
        x1={0}
        y1={30}
        x2={0}
        y2={-(r - 40)}
        stroke={C.red}
        strokeWidth={9}
        strokeLinecap="round"
        transform={`rotate(${a})`}
      />
      <circle r={22} fill="#1a1a22" />
      {label && (
        <Stat x={0} y={r * 0.42} value={label} size={r * 0.3} color={C.blue} delay={labelDelay} />
      )}
    </g>
  );
};

// Burbuja de chat con tres puntos (pide comentarios)
export const ChatBubble: React.FC<{
  x: number;
  y: number;
  s?: number;
  delay?: number;
  flip?: boolean;
}> = ({ x, y, s = 1, delay = 0, flip }) => {
  const p = usePop(delay, 11);
  const f = useCurrentFrame();
  return (
    <g
      transform={`translate(${x},${y}) scale(${s * p * (flip ? -1 : 1)},${s * p})`}
      opacity={Math.min(1, p * 2)}
    >
      <rect x={-100} y={-62} width={200} height={110} rx={34} fill="#ffffff" />
      <path d="M 30,44 L 70,92 L 70,44 Z" fill="#ffffff" />
      {[-48, 0, 48].map((dx, i) => (
        <circle
          key={dx}
          cx={dx * (flip ? -1 : 1)}
          cy={-6 - Math.max(0, Math.sin(f / 4 - i)) * 8}
          r={15}
          fill={C.blue}
        />
      ))}
    </g>
  );
};

// Avión de papel que sale volando (pide compartir)
export const PaperPlane: React.FC<{
  from: [number, number];
  to: [number, number];
  d: number;
  delay?: number;
}> = ({ from, to, d, delay = 0 }) => {
  const f = useCurrentFrame() - delay;
  if (f < 0) return null;
  const t = interpolate(f, [0, d], [0, 1], easeInOut);
  const cx = (from[0] + to[0]) / 2 - 200;
  const cy = Math.min(from[1], to[1]) - 300;
  const pt = (u: number) => [
    (1 - u) ** 2 * from[0] + 2 * (1 - u) * u * cx + u * u * to[0],
    (1 - u) ** 2 * from[1] + 2 * (1 - u) * u * cy + u * u * to[1],
  ];
  const [x, y] = pt(t);
  const [x2, y2] = pt(Math.min(1, t + 0.02));
  const ang = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI;
  const trail = Array.from({ length: 30 }, (_, i) => pt((t * i) / 29));
  return (
    <g>
      <polyline
        points={trail.map((p) => p.join(",")).join(" ")}
        fill="none"
        stroke="#ffffff"
        strokeWidth={4}
        strokeDasharray="14 14"
        opacity={0.6}
      />
      <g transform={`translate(${x},${y}) rotate(${ang})`}>
        <path d="M 70,0 L -60,-50 L -30,0 Z" fill="#ffffff" />
        <path d="M 70,0 L -60,50 L -30,0 Z" fill="#d7dce6" />
        <path d="M 70,0 L -30,0 L -40,26 Z" fill="#b9c0cc" />
      </g>
    </g>
  );
};

// Cápsula grande de CTA en HTML ("link en la bio", "agenda tu cita")
export const Cta: React.FC<{ text: string; y?: number; delay?: number; out?: number }> = ({
  text,
  y = 600,
  delay = 0,
  out,
}) => {
  const f = useCurrentFrame();
  const p = usePop(delay, 12);
  const o = out !== undefined ? interpolate(f, [out, out + 10], [1, 0], clamp) : 1;
  const blur = out !== undefined ? interpolate(f, [out, out + 10], [0, 12], clamp) : 0;
  return (
    <div
      style={{
        position: "absolute",
        top: y,
        width: "100%",
        display: "flex",
        justifyContent: "center",
        opacity: Math.min(1, p * 2) * o,
        filter: `blur(${blur}px)`,
      }}
    >
      <div
        style={{
          transform: `translateY(-50%) scale(${0.7 + 0.3 * p})`,
          background: "rgba(8,8,18,0.86)",
          borderRadius: 36,
          padding: "26px 54px",
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 84,
          color: "#ffffff",
          boxShadow: "0 0 60px rgba(120,160,255,0.25)",
          textShadow: "0 0 24px rgba(255,255,255,0.35)",
          whiteSpace: "nowrap",
        }}
      >
        {text}
      </div>
    </div>
  );
};

// Entrada / salida suave de un elemento (aparece desde abajo con desenfoque)
export const Rise: React.FC<{ delay?: number; children: React.ReactNode; dy?: number }> = ({
  delay = 0,
  children,
  dy = 60,
}) => {
  const f = useCurrentFrame() - delay;
  const t = interpolate(f, [0, 14], [0, 1], easeOut);
  return (
    <g transform={`translate(0,${(1 - t) * dy})`} opacity={t}>
      {children}
    </g>
  );
};
export const Pop: React.FC<{
  delay?: number;
  x?: number;
  y?: number;
  children: React.ReactNode;
}> = ({ delay = 0, x = 0, y = 0, children }) => {
  const p = usePop(delay, 11);
  return <g transform={`translate(${x},${y}) scale(${p})`}>{children}</g>;
};
