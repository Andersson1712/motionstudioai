/**
 * Elementos gráficos del pack explicativo: el texto y los números que acompañan a la interfaz.
 *
 * Todos viven en la banda segura de `layout.mjs` (arriba de los subtítulos, que en este pack van
 * abajo) y usan la misma tipografía y el mismo naranja de acento que los sujetos y los props.
 */
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import type { PlanItem } from "../../plan";
import { C, clamp, easeOut, FONT, usePop } from "./kit";
import { safeItemY } from "./layout.mjs";

/** Achica el texto hasta que entra a lo ancho del cuadro. */
const fit = (text: string, size: number, maxW = 900) =>
  Math.max(30, Math.min(size, Math.floor(maxW / Math.max(1, text.length * 0.62))));

/** Nombre o título: la frase más grande de la escena, con la barra de acento naranja. */
const Headline: React.FC<{ text: string; sub?: string; y: number; size: number; at: number }> = ({
  text,
  sub,
  y,
  size,
  at,
}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at, at + 10], [0, 1], easeOut);
  const s = fit(text, size);
  return (
    <g opacity={k} transform={`translate(540,${y}) translate(0,${(1 - k) * 18})`}>
      {sub ? (
        <text
          y={-s * 0.92}
          textAnchor="middle"
          fontFamily={FONT}
          fontSize={30}
          fontWeight={700}
          letterSpacing={4}
          fill={C.orange}
        >
          {sub.toUpperCase()}
        </text>
      ) : null}
      <text
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={s}
        fontWeight={800}
        fill={C.text}
        style={{ filter: "drop-shadow(0 6px 24px rgba(0,0,0,0.55))" }}
      >
        {text}
      </text>
      <rect
        x={-(s * 0.62 * Math.min(text.length, 8)) / 2}
        y={s * 0.55}
        width={s * 0.62 * Math.min(text.length, 8)}
        height={12}
        rx={6}
        fill={C.orange}
        opacity={0.9 * k}
      />
    </g>
  );
};

/** Número con unidad: el dato que se recuerda. */
const Meter: React.FC<{ value: string | number; label?: string; y: number; at: number; color?: string }> = ({
  value,
  label,
  y,
  at,
  color,
}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at, at + 11], [0, 1], easeOut);
  const text = String(value ?? "");
  const size = fit(text, 140, 820);
  return (
    <g opacity={k} transform={`translate(540,${y}) translate(0,${(1 - k) * 22})`}>
      <text
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={size}
        fontWeight={800}
        fill={color ?? C.orange}
        style={{ filter: `drop-shadow(0 0 28px ${C.orange}44)` }}
      >
        {text}
      </text>
      {label ? (
        <text
          y={size * 0.72}
          textAnchor="middle"
          fontFamily={FONT}
          fontSize={32}
          fontWeight={600}
          letterSpacing={3}
          fill={C.dim}
        >
          {label.toUpperCase()}
        </text>
      ) : null}
    </g>
  );
};

/** Cápsula con contador que sube: "de 0 a 6". */
const StatPill: React.FC<{
  to: number;
  from: number;
  unit?: string;
  y: number;
  at: number;
  color?: string;
}> = ({ to, from, unit, y, at, color }) => {
  const f = useCurrentFrame();
  const p = usePop(at, 12);
  const k = interpolate(f, [at, at + 26], [0, 1], clamp);
  const value = Math.round(from + (to - from) * k);
  const label = `${value}${unit ? ` ${unit}` : ""}`;
  const w = Math.max(240, label.length * 40 + 120);
  return (
    <g
      transform={`translate(540,${y}) scale(${0.85 + 0.15 * p})`}
      opacity={Math.min(1, p * 2)}
    >
      <rect
        x={-w / 2}
        y={-58}
        width={w}
        height={116}
        rx={58}
        fill={color ?? C.orange}
        opacity={0.96}
      />
      <circle cx={-w / 2 + 46} cy={0} r={10} fill="#08111f" opacity={0.55} />
      <text
        textAnchor="middle"
        y={20}
        fontFamily={FONT}
        fontSize={62}
        fontWeight={800}
        fill="#08111f"
      >
        {label}
      </text>
    </g>
  );
};

/** Referencia o etiqueta chica en mayúsculas con punto naranja. */
const CiteLabel: React.FC<{ text: string; y: number; at: number }> = ({ text, y, at }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at, at + 9], [0, 1], easeOut);
  const size = fit(text, 36, 860);
  const w = text.length * size * 0.34;
  return (
    <g opacity={k} transform={`translate(540,${y})`}>
      <circle cx={-w / 2 - 26} cy={-size * 0.3} r={8} fill={C.orange} />
      <text
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={size}
        fontWeight={600}
        letterSpacing={3}
        fill={C.dim}
      >
        {text.toUpperCase()}
      </text>
    </g>
  );
};

/** Cifra protagonista, con la opción de tacharla. */
const BigNumber: React.FC<{
  value: string;
  y: number;
  at: number;
  color?: string;
  strike?: number;
}> = ({ value, y, at, color, strike }) => {
  const f = useCurrentFrame();
  const p = usePop(at, 12);
  const size = fit(value, 190, 840);
  return (
    <g transform={`translate(540,${y}) scale(${0.8 + 0.2 * p})`} opacity={Math.min(1, p * 2)}>
      <text
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={size}
        fontWeight={800}
        fill={color ?? C.orange}
        style={{ filter: `drop-shadow(0 0 34px ${C.orange}55)` }}
      >
        {value}
      </text>
      {strike ? (
        <line
          x1={-(value.length * size * 0.3) / 2}
          y1={-size * 0.18}
          x2={(value.length * size * 0.3) / 2}
          y2={-size * 0.18}
          stroke={C.red}
          strokeWidth={12}
          strokeLinecap="round"
          opacity={Math.min(1, strike) * 0.95}
        />
      ) : null}
    </g>
  );
};

/** Cita o frase de varios renglones. */
const QuoteStack: React.FC<{ lines: [string, number][][]; y: number; at: number }> = ({
  lines,
  y,
  at,
}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at, at + 10], [0, 1], easeOut);
  return (
    <g opacity={k} transform={`translate(540,${y}) translate(0,${(1 - k) * 20})`}>
      {lines.slice(0, 4).map((line, i) => {
        const text = line.map(([w]) => w).join(" ");
        const size = i === 0 ? fit(text, 60, 880) : fit(text, 44, 880);
        return (
          <text
            key={i}
            y={i * (size + 18)}
            textAnchor="middle"
            fontFamily={FONT}
            fontSize={size}
            fontWeight={i === 0 ? 800 : 600}
            fill={i === 0 ? C.text : C.dim}
            style={{ filter: "drop-shadow(0 6px 20px rgba(0,0,0,0.5))" }}
          >
            {text}
          </text>
        );
      })}
    </g>
  );
};

/** Texto corto de interfaz: el equivalente a una etiqueta de la app. */
const UiText: React.FC<{ text: string; y: number; at: number; color?: string }> = ({
  text,
  y,
  at,
  color,
}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at, at + 9], [0, 1], easeOut);
  const size = fit(text, 40, 880);
  return (
    <g opacity={k} transform={`translate(540,${y})`}>
      <text
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={size}
        fontWeight={700}
        letterSpacing={2}
        fill={color ?? C.text}
        style={{ filter: "drop-shadow(0 4px 18px rgba(0,0,0,0.6))" }}
      >
        {text}
      </text>
    </g>
  );
};

/** Globo de chat de la asistente, como el de la referencia. */
const ChatBubble: React.FC<{ text: string; y: number; at: number; color?: string }> = ({
  text,
  y,
  at,
  color,
}) => {
  const f = useCurrentFrame();
  const p = usePop(at, 12);
  const wrap = (s: string, max = 22) => {
    const words = s.split(/\s+/).filter(Boolean);
    const out: string[] = [];
    let line = "";
    for (const w of words) {
      if ((line + " " + w).trim().length > max) {
        if (line) out.push(line.trim());
        line = w;
      } else {
        line = `${line} ${w}`;
      }
    }
    if (line.trim()) out.push(line.trim());
    return out.slice(0, 3);
  };
  const rows = wrap(text);
  const h = 54 + rows.length * 48;
  const w = Math.min(600, Math.max(260, ...rows.map((r) => r.length)) * 24 + 90);
  return (
    <g
      transform={`translate(320,${y}) scale(${0.9 + 0.1 * p})`}
      opacity={Math.min(1, p * 2)}
    >
      <rect
        x={0}
        y={-h}
        width={w}
        height={h}
        rx={28}
        fill={color ?? "#2f6fd0"}
        style={{ filter: "drop-shadow(0 10px 26px rgba(0,0,0,0.45))" }}
      />
      <path d={`M28,${-2} L20,34 L66,${-2} Z`} fill={color ?? "#2f6fd0"} />
      {rows.map((line, i) => (
        <text
          key={i}
          x={30}
          y={-h + 52 + i * 48}
          fontFamily={FONT}
          fontSize={38}
          fontWeight={600}
          fill="#ffffff"
        >
          {line}
        </text>
      ))}
    </g>
  );
};

/** Un elemento del plan, resuelto con las piezas de este pack. */
export const Item: React.FC<{ item: PlanItem; band?: { top: number; bottom: number } }> = ({
  item,
  band,
}) => {
  const delay = Math.round((item.at ?? 0) * 30);
  switch (item.t) {
    case "name":
      return (
        <Headline
          text={item.text}
          sub={item.sub}
          y={safeItemY(undefined, 760, band)}
          size={item.size ?? 84}
          at={delay}
        />
      );
    case "counter":
      return (
        <Meter
          value={item.value ?? ""}
          label={item.label}
          y={safeItemY(undefined, 960, band)}
          at={delay}
          color={item.color}
        />
      );
    case "countpill":
      return (
        <StatPill
          to={item.to}
          from={item.from ?? 0}
          unit={item.unit}
          y={safeItemY(undefined, 860, band)}
          at={delay}
          color={item.color}
        />
      );
    case "cite":
      return <CiteLabel text={item.text} y={safeItemY(undefined, 1200, band)} at={delay} />;
    case "bignum":
      return (
        <BigNumber
          value={item.value}
          y={safeItemY(undefined, 880, band)}
          at={delay}
          color={item.color}
          strike={item.strike}
        />
      );
    case "quote":
      return item.lines?.length ? (
        <QuoteStack lines={item.lines} y={safeItemY(undefined, 640, band)} at={delay} />
      ) : null;
    case "text":
      return (
        <UiText
          text={item.text}
          y={safeItemY(item.y, 1200, band)}
          at={delay}
          color={item.color}
        />
      );
    case "bubble":
      return (
        <ChatBubble
          text={item.text}
          y={safeItemY(item.y, 900, band)}
          at={delay}
          color={item.color}
        />
      );
    default:
      return null;
  }
};
