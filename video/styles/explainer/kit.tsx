/**
 * Primitivas del pack explicativo: paleta, fondo de bokeh, kicker de sección y subtítulos con una
 * palabra en naranja.
 *
 * Es el look de la referencia "menú 4D": azul noche casi negro, círculos de bokeh y una grilla de
 * puntos tenue abajo; la interfaz es la protagonista y el naranja es el único acento. Reusa las
 * piezas de encuadre y acabado del kit bíblico (cámara, grano, viñeta) en vez de duplicarlas.
 */
import React from "react";
import { interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import type { Caption } from "@remotion/captions";
import {
  Cam,
  clamp,
  easeOut,
  FONT,
  Grain,
  H,
  Pop,
  Rise,
  S,
  usePop,
  useUid,
  Vignette,
  W,
} from "../religion/kit";
import { toChunks, toWords } from "../religion/captions";
import { activeChunkIndex, keywordFlags, kickerLabel } from "./layout.mjs";

export { Cam, clamp, easeOut, FONT, Grain, H, Pop, Rise, S, usePop, useUid, Vignette, W };

/**
 * Paleta del pack. `orange` es el único acento fuerte; el resto son grises azulados de interfaz
 * sobre un fondo casi negro.
 */
export const C = {
  ink: "#04060c", // fondo más oscuro
  navy: "#0a1730", // centro del degradado
  panel: "#0e1729", // panel de interfaz
  panelHi: "#17253d", // panel elevado / fila activa
  line: "rgba(255,255,255,0.12)",
  lineSoft: "rgba(255,255,255,0.07)",
  text: "#ffffff",
  dim: "rgba(255,255,255,0.62)",
  faint: "rgba(255,255,255,0.30)",
  orange: "#ff8a1e",
  orangeHi: "#ffb15c",
  amber: "#ffd7a1",
  blue: "#7cb8ff",
  bluePill: "#8fc3f5",
  green: "#38d67f",
  red: "#ff5f57",
};

export type Mood = "night" | "ink" | "amber" | "ice" | "violet";

/** Cada mood: degradado del fondo, tinte del bokeh y color del resplandor bajo el sujeto. */
const MOODS: Record<Mood, { stops: [string, string, string]; bokeh: string; bloom: string }> = {
  night: { stops: ["#0b1b38", "#081226", "#03060d"], bokeh: "#7fb2ff", bloom: "rgba(255,138,30,0.16)" },
  ink: { stops: ["#0c121d", "#070b13", "#02040a"], bokeh: "#8fa8c8", bloom: "rgba(255,138,30,0.08)" },
  amber: { stops: ["#0d1b31", "#0a1326", "#04070f"], bokeh: "#ffb46b", bloom: "rgba(255,138,30,0.42)" },
  ice: { stops: ["#0f2340", "#0a172b", "#040b16"], bokeh: "#a8d8ff", bloom: "rgba(120,180,255,0.22)" },
  violet: { stops: ["#151636", "#0b0d22", "#04050d"], bokeh: "#a99bff", bloom: "rgba(255,138,30,0.12)" },
};

/** Fondo: degradado radial, resplandor cálido, bokeh flotante y grilla de puntos abajo. */
export const Bokeh: React.FC<{
  mood?: Mood;
  bokeh?: number;
  grid?: number;
  bloom?: number;
}> = ({ mood = "night", bokeh = 1, grid = 1, bloom = 1 }) => {
  const f = useCurrentFrame();
  const id = useUid("exbg");
  const { stops, bokeh: tint, bloom: glow } = MOODS[mood] ?? MOODS.night;
  return (
    <g>
      <defs>
        <radialGradient id={`${id}g`} cx="0.5" cy="0.44" r="0.8">
          <stop offset="0" stopColor={stops[0]} />
          <stop offset="0.55" stopColor={stops[1]} />
          <stop offset="1" stopColor={stops[2]} />
        </radialGradient>
        <radialGradient id={`${id}b`}>
          <stop offset="0" stopColor={glow} stopOpacity={0.95} />
          <stop offset="0.55" stopColor={glow} stopOpacity={0.4} />
          <stop offset="1" stopColor={glow} stopOpacity={0} />
        </radialGradient>
        <filter id={`${id}blur`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="18" />
        </filter>
        <filter id={`${id}big`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="46" />
        </filter>
        <pattern id={`${id}dots`} width="58" height="58" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="2.1" fill="#9dc2ff" />
        </pattern>
        <linearGradient id={`${id}fade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000000" />
          <stop offset="0.5" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <mask id={`${id}mask`}>
          <rect x={-1200} y={900} width={3480} height={1600} fill={`url(#${id}fade)`} />
        </mask>
      </defs>
      <rect x={-1200} y={-1200} width={3480} height={4320} fill={`url(#${id}g)`} />
      {bloom > 0 ? (
        <g opacity={bloom} filter={`url(#${id}big)`}>
          <ellipse cx={760} cy={1500} rx={520} ry={360} fill={`url(#${id}b)`} />
          <ellipse cx={300} cy={1180} rx={300} ry={240} fill={`url(#${id}b)`} opacity={0.55} />
        </g>
      ) : null}
      {bokeh > 0 ? (
        <g filter={`url(#${id}blur)`}>
          {Array.from({ length: 34 }, (_, i) => {
            const speed = 0.25 + random(`sp${i}`) * 0.55;
            const x = -420 + random(`bx${i}`) * 1920;
            const y0 = -240 + random(`by${i}`) * 2400;
            const y = ((y0 - f * speed * 0.6) % 2400 + 2400) % 2400 - 240;
            const r = 26 + random(`br${i}`) * 128;
            const tw = 0.55 + 0.45 * Math.abs(Math.sin(f / (26 + random(`bt${i}`) * 44) + i));
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={r}
                fill={tint}
                opacity={0.16 * tw * bokeh}
              />
            );
          })}
          {Array.from({ length: 10 }, (_, i) => (
            <circle
              key={`s${i}`}
              cx={-300 + random(`sx${i}`) * 1680}
              cy={-160 + random(`sy${i}`) * 2100}
              r={5 + random(`sr${i}`) * 9}
              fill="#ffffff"
              opacity={0.32 * bokeh}
            />
          ))}
        </g>
      ) : null}
      {grid > 0 ? (
        <rect
          x={-1200}
          y={900}
          width={3480}
          height={1600}
          fill={`url(#${id}dots)`}
          opacity={0.12 * grid}
          mask={`url(#${id}mask)`}
        />
      ) : null}
    </g>
  );
};

/**
 * Kicker de sección: punto naranja, número que pone el código y etiqueta en mayúsculas arriba a la
 * izquierda. Reemplaza a la tarjeta de capítulo: es una etiqueta chica, nunca tapa la escena.
 */
export const Kicker: React.FC<{ index: number; text: string }> = ({ index, text }) => {
  const f = useCurrentFrame();
  const { num, text: label } = kickerLabel(index, text);
  if (!label) return null;
  const k = interpolate(f, [0, 9], [0, 1], clamp);
  return (
    <div
      style={{
        position: "absolute",
        left: 62,
        top: 92,
        display: "flex",
        alignItems: "center",
        gap: 14,
        fontFamily: FONT,
        opacity: k,
        transform: `translateY(${(1 - k) * 8}px)`,
      }}
    >
      <span
        style={{
          width: 9,
          height: 9,
          borderRadius: 5,
          background: C.orange,
          boxShadow: `0 0 14px ${C.orange}`,
        }}
      />
      <span style={{ fontSize: 29, fontWeight: 600, letterSpacing: 3, color: C.dim }}>
        {num}
      </span>
      <span style={{ fontSize: 29, fontWeight: 700, letterSpacing: 3, color: C.text }}>
        {label}
      </span>
    </div>
  );
};

/**
 * Subtítulos bajos y centrados: sans-serif, blanco, con una palabra clave en naranja y el resto en
 * blanco. Nada de cajas: el texto aparece palabra por palabra con un desenfoque que se cierra.
 */
export const Captions: React.FC<{
  captions: Caption[];
  keywords: string[];
  bottom?: number;
  max?: number;
}> = ({ captions, keywords, bottom = 210, max = 4 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (f / fps) * 1000;
  const chunks = React.useMemo(() => toChunks(toWords(captions), max), [captions, max]);
  const idx = activeChunkIndex(chunks, ms);
  if (idx < 0) return null;
  const words = chunks[idx].words;
  const hot = keywordFlags(words, keywords);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: -bottom,
          height: bottom + 460,
          background:
            "linear-gradient(rgba(2,4,10,0) 0%, rgba(2,4,10,0.42) 46%, rgba(2,4,10,0.72) 100%)",
        }}
      />
      <div
        style={{
          position: "relative",
          width: 920,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          columnGap: 14,
          rowGap: 2,
          fontFamily: FONT,
          fontSize: 56,
          lineHeight: 1.24,
          letterSpacing: -0.4,
          textAlign: "center",
        }}
      >
        {words.map((w, i) => {
          if (ms < w.start - 60) return null;
          const k = interpolate(ms, [w.start - 60, w.start + 120], [0, 1], clamp);
          const next = words[i + 1];
          const current = !next || ms < next.start - 60;
          const isKey = hot[i];
          return (
            <span
              key={i}
              style={{
                opacity: k,
                filter: `blur(${(1 - k) * 7}px)`,
                transform: `translateY(${(1 - k) * 10}px)`,
                fontWeight: isKey ? 800 : current ? 700 : 600,
                color: isKey ? C.orange : current ? C.text : "rgba(255,255,255,0.74)",
                textShadow: "0 3px 10px rgba(0,0,0,0.75), 0 0 26px rgba(0,0,0,0.5)",
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** Cápsula oscura reutilizable por los gráficos del pack (fondo de etiquetas y contadores). */
export const Panel: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  fill?: string;
  stroke?: string;
  opacity?: number;
}> = ({ x, y, w, h, r = 28, fill = "rgba(10,17,30,0.86)", stroke = C.lineSoft, opacity = 1 }) => (
  <rect
    x={x}
    y={y}
    width={w}
    height={h}
    rx={r}
    fill={fill}
    stroke={stroke}
    strokeWidth={2}
    opacity={opacity}
  />
);

// ---------- Átomos de interfaz ----------

/** Halo cálido detrás del sujeto: `pulse` y el campo `glow` de la figura. */
export const Halo: React.FC<{ r?: number; k?: number; color?: string }> = ({
  r = 420,
  k = 1,
  color = C.orange,
}) => {
  const f = useCurrentFrame();
  const id = useUid("halo");
  const b = 0.82 + 0.18 * Math.sin(f / 6);
  return (
    <g style={{ mixBlendMode: "screen" }} opacity={k}>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor={color} stopOpacity={0.5 * b} />
          <stop offset="0.5" stopColor={color} stopOpacity={0.16 * b} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={0} cy={-r * 0.42} r={r} fill={`url(#${id})`} />
    </g>
  );
};

/** Tilde verde: cierre de un estado (pedido confirmado, pago aprobado). */
export const Check: React.FC<{ r?: number; color?: string }> = ({ r = 12, color = C.green }) => (
  <g>
    <circle r={r} fill={color} />
    <path
      d={`M${-r * 0.42},${r * 0.02} L${-r * 0.1},${r * 0.34} L${r * 0.44},${-r * 0.32}`}
      fill="none"
      stroke="#04120a"
      strokeWidth={r * 0.24}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </g>
);

/** Barra de "texto" de interfaz: lo que en un mockup sería una palabra. */
export const Bar: React.FC<{
  x: number;
  y: number;
  w: number;
  h?: number;
  fill?: string;
  opacity?: number;
  r?: number;
}> = ({ x, y, w, h = 16, fill = "#ffffff", opacity = 0.82, r }) => (
  <rect x={x} y={y} width={w} height={h} rx={r ?? h / 2} fill={fill} opacity={opacity} />
);

/**
 * Miniatura circular de producto. Con `label` muestra las iniciales de la palabra que etiqueta (T21):
 * un degradado ámbar no dice nada, y el sujeto tiene que significar algo según el guion.
 */
export const Thumb: React.FC<{ cx: number; cy: number; r: number; label?: string }> = ({
  cx,
  cy,
  r,
  label,
}) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="rgba(255,255,255,0.08)" />
    <circle cx={cx} cy={cy} r={r * 0.78} fill={C.orange} opacity={0.55} />
    {label ? (
      <text
        x={cx}
        y={cy + r * 0.24}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={r * 0.82}
        fontWeight={800}
        fill="#241203"
      >
        {label}
      </text>
    ) : (
      <>
        <circle cx={cx - r * 0.22} cy={cy - r * 0.26} r={r * 0.34} fill={C.amber} opacity={0.7} />
        <circle cx={cx + r * 0.26} cy={cy + r * 0.18} r={r * 0.22} fill="#8a4a12" opacity={0.6} />
      </>
    )}
  </g>
);
