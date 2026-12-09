/**
 * Props de interfaz del pack explicativo: son los "decorados" de este estilo. No hay paisajes ni
 * objetos dibujados; el contexto de cada escena lo dan piezas de UI que acompañan al sujeto.
 *
 * Igual que en los sujetos, el contenido de la interfaz son barras y bloques, no palabras
 * inventadas: lo que se lee sale del guion a través de los elementos del plan.
 */
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Bar, C, Check, clamp, easeOut, Thumb, usePop } from "./kit";

const PanelBox: React.FC<{
  w: number;
  h: number;
  r?: number;
  fill?: string;
  stroke?: string;
}> = ({ w, h, r = 40, fill = "rgba(12,20,35,0.9)", stroke = C.lineSoft }) => (
  <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} fill={fill} stroke={stroke} strokeWidth={2} />
);

/** Lista de platos: el panel que en la referencia dice "Se abre la carta completa". */
const Rows: React.FC<{ n: number }> = ({ n }) => {
  const f = useCurrentFrame();
  const count = Math.max(2, Math.min(5, n || 4));
  const h = 118 + count * 100;
  return (
    <g>
      <PanelBox w={600} h={h} />
      <Bar x={-250} y={-h / 2 + 34} w={168} h={20} opacity={0.9} />
      <Bar x={120} y={-h / 2 + 34} w={64} h={18} fill={C.orange} opacity={0.9} />
      {Array.from({ length: count }, (_, i) => {
        const top = -h / 2 + 86 + i * 100;
        const k = interpolate(f, [i * 3, i * 3 + 12], [0, 1], easeOut);
        return (
          <g key={i} transform={`translate(${(1 - k) * 60},0)`} opacity={k}>
            <rect
              x={-252}
              y={top}
              width={504}
              height={88}
              rx={24}
              fill="rgba(255,255,255,0.045)"
            />
            <Thumb cx={-200} cy={top + 44} r={30} />
            <Bar x={-156} y={top + 26} w={150} />
            <Bar x={-156} y={top + 52} w={90} h={11} opacity={0.3} />
            <Bar x={116} y={top + 36} w={76} h={16} fill={C.orange} opacity={0.95} />
          </g>
        );
      })}
    </g>
  );
};

/** Panel de cocina: tres pedidos en curso con su tiempo, como "cada orden con su tiempo". */
const Dashboard: React.FC = () => {
  const f = useCurrentFrame();
  const columns = [0, 1, 2];
  return (
    <g>
      <PanelBox w={700} h={400} />
      <Bar x={-300} y={-172} w={196} h={18} opacity={0.85} />
      <Bar x={140} y={-172} w={92} h={16} fill={C.orange} opacity={0.85} />
      {columns.map((i) => {
        const x = -240 + i * 240;
        const tick = 0.62 + 0.06 * Math.sin(f / 10 + i);
        const hot = i === 0;
        return (
          <g key={i}>
            <rect x={x - 100} y={-124} width={200} height={300} rx={26} fill="rgba(255,255,255,0.045)" />
            <Bar x={x - 78} y={-100} w={34} h={18} fill={C.orange} opacity={0.95} />
            <Bar x={x - 34} y={-100} w={96} h={18} opacity={0.75} />
            <Bar x={x - 78} y={-68} w={120} h={10} opacity={0.28} />
            <Bar x={x - 78} y={-44} w={150} h={10} opacity={0.28} />
            <Bar
              x={x - 78}
              y={-8}
              w={156}
              h={30}
              fill={C.orange}
              opacity={hot ? 0.95 : 0.7}
            />
            <rect x={x - 78} y={40} width={156} height={8} rx={4} fill="rgba(255,255,255,0.12)" />
            <rect
              x={x - 78}
              y={40}
              width={156 * (hot ? tick : 0.35)}
              height={8}
              rx={4}
              fill={C.orange}
              opacity={0.9}
            />
            <rect
              x={x - 78}
              y={86}
              width={104}
              height={38}
              rx={19}
              fill={C.bluePill}
              opacity={0.85}
            />
            <Bar x={x - 62} y={98} w={72} h={14} fill="#08131f" opacity={0.8} />
          </g>
        );
      })}
    </g>
  );
};

/** Grilla de productos con uno elegido: "y les elige". */
const Tiles: React.FC<{ n: number }> = ({ n }) => {
  const f = useCurrentFrame();
  const count = Math.max(2, Math.min(6, n || 6));
  const cols = count <= 2 ? count : 3;
  const gap = 26;
  const size = 152;
  const w = cols * size + (cols - 1) * gap;
  const rows = Math.ceil(count / cols);
  const h = rows * size + (rows - 1) * gap;
  return (
    <g>
      <PanelBox w={w + 84} h={h + 96} />
      <Bar x={-(w + 84) / 2 + 42} y={-(h + 96) / 2 + 34} w={150} h={18} opacity={0.85} />
      {Array.from({ length: count }, (_, i) => {
        const cx = -w / 2 + (i % cols) * (size + gap);
        const cy = -h / 2 + Math.floor(i / cols) * (size + gap);
        const selected = i === 1;
        const k = interpolate(f, [i * 2, i * 2 + 10], [0, 1], easeOut);
        return (
          <g key={i} opacity={k} transform={`translate(0,${(1 - k) * 20})`}>
            <rect
              x={cx}
              y={cy}
              width={size}
              height={size}
              rx={26}
              fill={selected ? "rgba(255,138,30,0.16)" : "rgba(255,255,255,0.045)"}
              stroke={selected ? C.orange : "transparent"}
              strokeWidth={3}
            />
            <Thumb cx={cx + size / 2} cy={cy + size / 2 - 12} r={44} />
            <Bar x={cx + 26} y={cy + size - 40} w={size - 52} h={10} opacity={0.6} />
          </g>
        );
      })}
    </g>
  );
};

/** Ticket de cuenta: líneas, divisor punteado y total. */
const Ticket: React.FC = () => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, 12], [0, 1], easeOut);
  return (
    <g>
      <PanelBox w={440} h={470} r={32} fill="rgba(12,20,35,0.94)" />
      <Bar x={-186} y={-190} w={150} h={20} opacity={0.9} />
      <Bar x={-186} y={-156} w={92} h={12} opacity={0.3} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Bar x={-186} y={-96 + i * 62} w={130} h={15} opacity={0.72} />
          <Bar x={74} y={-96 + i * 62} w={56} h={15} fill={C.orange} opacity={0.8} />
          <Bar x={146} y={-96 + i * 62} w={40} h={15} opacity={0.35} />
        </g>
      ))}
      <line
        x1={-186}
        y1={92}
        x2={186}
        y2={92}
        stroke="rgba(255,255,255,0.18)"
        strokeWidth={3}
        strokeDasharray="10 12"
      />
      <Bar x={-186} y={124} w={84} h={18} opacity={0.8} />
      <Bar x={62} y={116} w={124} h={30} fill={C.orange} opacity={k} />
      <rect x={-150} y={176} width={300} height={64} rx={32} fill={C.bluePill} opacity={0.9} />
      <Bar x={-46} y={200} w={92} h={15} fill="#08131f" opacity={0.8} />
    </g>
  );
};

/** Estrellas de reseña: las que se llenan, en naranja. */
const Stars: React.FC<{ n: number }> = ({ n }) => {
  const f = useCurrentFrame();
  const full = Math.max(0, Math.min(5, Math.round(n || 5)));
  const star = (cx: number, cy: number, r: number) => {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.46;
      return `${cx + Math.cos(a) * rad},${cy + Math.sin(a) * rad}`;
    });
    return `M${pts.join(" L")} Z`;
  };
  return (
    <g>
      {Array.from({ length: 5 }, (_, i) => {
        const pop = interpolate(f, [i * 4, i * 4 + 10], [0, 1], easeOut);
        const on = i < full;
        return (
          <g key={i} transform={`translate(${-184 + i * 92},0) scale(${0.7 + 0.3 * pop})`}>
            <path
              d={star(0, 0, 38)}
              fill={on ? C.orange : "rgba(255,255,255,0.16)"}
              opacity={pop}
              style={{
                filter: on ? `drop-shadow(0 0 12px ${C.orange}55)` : undefined,
              }}
            />
          </g>
        );
      })}
    </g>
  );
};

/** Aviso con tilde: "pedido realizado". */
const Toast: React.FC = () => {
  const p = usePop(0, 12);
  return (
    <g transform={`translate(0,${(1 - p) * 30}) scale(${0.9 + 0.1 * p})`} opacity={Math.min(1, p * 2)}>
      <PanelBox w={520} h={128} r={64} fill="rgba(14,24,40,0.96)" />
      <g transform="translate(-186,0)">
        <Check r={38} />
      </g>
      <Bar x={-118} y={-30} w={230} h={20} opacity={0.88} />
      <Bar x={-118} y={2} w={150} h={12} opacity={0.3} />
    </g>
  );
};

/** Etiqueta corta (mesa, sector, estado) en naranja. */
const Badge: React.FC = () => {
  const p = usePop(0, 12);
  return (
    <g transform={`scale(${0.85 + 0.15 * p})`} opacity={Math.min(1, p * 2)}>
      <rect x={-118} y={-38} width={236} height={76} rx={38} fill={C.orange} opacity={0.95} />
      <circle cx={-78} cy={0} r={9} fill="#08111f" opacity={0.7} />
      <Bar x={-54} y={-12} w={140} h={24} fill="#08111f" opacity={0.85} />
    </g>
  );
};

/** Flecha que se dibuja y señala algo de la pantalla. */
const Cue: React.FC<{ rot: number }> = ({ rot }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, 16], [0, 1], clamp);
  const dash = { strokeDasharray: "1 1", strokeDashoffset: 1 - k } as const;
  return (
    <g transform={`rotate(${rot})`}>
      <path
        d="M-130,60 Q-10,60 60,-40"
        pathLength={1}
        fill="none"
        stroke={C.orange}
        strokeWidth={9}
        strokeLinecap="round"
        {...dash}
        style={{ filter: `drop-shadow(0 0 10px ${C.orange}88)` }}
      />
      <path
        d="M26,-58 L62,-42 L46,-6"
        pathLength={1}
        fill="none"
        stroke={C.orange}
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={Math.max(0, k * 1.6 - 0.6)}
      />
    </g>
  );
};

/** Código QR con esquinas: el prop del gesto de escanear. */
const Qr: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePop(0, 12);
  const t = (f * 4) % 260;
  return (
    <g transform={`scale(${0.9 + 0.1 * p})`} opacity={Math.min(1, p * 2)}>
      <rect x={-140} y={-140} width={280} height={280} rx={28} fill="#f4f7fb" />
      {Array.from({ length: 49 }, (_, i) => {
        if ((i * 11 + 5) % 5 < 2) return null;
        const gx = i % 7;
        const gy = Math.floor(i / 7);
        return (
          <rect
            key={i}
            x={-118 + gx * 36}
            y={-118 + gy * 36}
            width={22}
            height={22}
            rx={4}
            fill="#0a1220"
          />
        );
      })}
      <line x1={-118} y1={-118 + t} x2={118} y2={-118 + t} stroke={C.green} strokeWidth={5} opacity={0.85} />
      {[
        { x: -164, y: -164, sx: 1, sy: 1 },
        { x: 164, y: -164, sx: -1, sy: 1 },
        { x: -164, y: 164, sx: 1, sy: -1 },
        { x: 164, y: 164, sx: -1, sy: -1 },
      ].map((c, i) => (
        <path
          key={i}
          d={`M${c.x + c.sx * 34},${c.y} L${c.x},${c.y} L${c.x},${c.y + c.sy * 34}`}
          fill="none"
          stroke={C.green}
          strokeWidth={9}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
};

/** Barra de progreso con su etiqueta: tiempos y avance de un pedido. */
const ProgressBar: React.FC<{ k: number }> = ({ k }) => {
  const f = useCurrentFrame();
  const target = Math.max(0.05, Math.min(1, k || 0.62));
  const grow = interpolate(f, [0, 18], [0, 1], easeOut);
  return (
    <g>
      <Bar x={-300} y={-64} w={168} h={16} opacity={0.7} />
      <Bar x={168} y={-64} w={132} h={16} fill={C.orange} opacity={0.9} />
      <rect x={-300} y={-14} width={600} height={26} rx={13} fill="rgba(255,255,255,0.12)" />
      <rect
        x={-300}
        y={-14}
        width={600 * target * grow}
        height={26}
        rx={13}
        fill={C.orange}
        opacity={0.95}
        style={{ filter: `drop-shadow(0 0 12px ${C.orange}55)` }}
      />
      <circle cx={-300 + 600 * target * grow} cy={-1} r={20} fill="#ffffff" opacity={0.9} />
    </g>
  );
};

/**
 * Prop del plan. `x`/`y` son el centro de la pieza y `s` la escala.
 */
export const Prop: React.FC<{
  t: string;
  x: number;
  y: number;
  s?: number;
  n?: number;
  k?: number;
  rot?: number;
}> = ({ t, x, y, s = 1, n = 0, k = 0, rot = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {t === "rows" ? (
      <Rows n={n} />
    ) : t === "dashboard" ? (
      <Dashboard />
    ) : t === "tiles" ? (
      <Tiles n={n} />
    ) : t === "ticket" ? (
      <Ticket />
    ) : t === "stars" ? (
      <Stars n={n} />
    ) : t === "toast" ? (
      <Toast />
    ) : t === "badge" ? (
      <Badge />
    ) : t === "cue" ? (
      <Cue rot={rot} />
    ) : t === "qr" ? (
      <Qr />
    ) : t === "bar" ? (
      <ProgressBar k={k} />
    ) : null}
  </g>
);
