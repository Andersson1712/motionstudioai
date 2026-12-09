/**
 * Plan de video: contrato entre la IA y la composición de Remotion.
 * La IA nunca escribe JSX: elige piezas del kit, decorados y tiempos, y esto se valida antes
 * de renderizar.
 */

/** Moods del cielo: cada pack declara los suyos. */
export type PlanSky =
  | "sunset"
  | "storm"
  | "night"
  | "divine"
  | "day"
  | "dusk"
  | "room"
  | "ink"
  | "amber"
  | "ice"
  | "violet";
export type PlanTransition = "cut" | "fade" | "zoom";

/** Sujetos del kit: personajes del bíblico/cartoon y piezas de interfaz del explicativo. */
export type FigureKind =
  | "elder"
  | "jesus"
  | "noah"
  | "man"
  | "david"
  | "pedro"
  | "phone"
  | "card"
  | "pill"
  | "ring";

/** Poses disponibles para los personajes de cuerpo entero y para los sujetos de interfaz. */
export type FigurePose =
  | "idle"
  | "raise"
  | "point"
  | "cross"
  | "pray"
  | "chest"
  | "cup"
  | "plant"
  | "enter"
  | "tilt"
  | "focus"
  | "pulse"
  | "scan"
  | "confirm";

export type Figure = {
  kind?: FigureKind;
  pose?: FigurePose;
  x?: number;
  y?: number;
  scale?: number;
  look?: number;
  glow?: number;
  flip?: boolean;
  /** Titular real de la pantalla (sólo packs de interfaz, T20). Sale del guion, no se inventa. */
  title?: string;
  /** Renglones reales del mockup, hasta cuatro (T20). */
  rows?: string[];
};

/** Piezas de decorado del kit: cada tipo corresponde a un componente ya existente. */
export type SetPiece =
  | { t: "ark"; x?: number; y?: number; s?: number; lit?: number }
  | { t: "arkFrame"; x?: number; y?: number; s?: number; build?: number }
  | { t: "arkTop"; x?: number; y?: number; L?: number }
  | { t: "ship"; x?: number; y?: number; s?: number }
  | { t: "animal"; kind?: "big" | "small" | "giraffe"; x: number; y: number; s?: number }
  | { t: "building"; x: number; y: number; w?: number; h?: number; floors?: number }
  | { t: "waves"; y: number; h: number; color?: string }
  | { t: "mountain"; x: number; y: number; s?: number }
  | { t: "rainbow"; x: number; y: number; r?: number; k?: number }
  | { t: "vine"; x: number; y: number; s?: number }
  | { t: "tent"; x: number; y: number; s?: number; lit?: number }
  | { t: "scroll"; x: number; y: number; w?: number; h?: number }
  | { t: "book"; x: number; y: number; s?: number; open?: number }
  | { t: "quill"; x: number; y: number; s?: number; rot?: number }
  | { t: "tomb"; x: number; y: number; s?: number; variant?: number }
  | { t: "tower"; x: number; y: number; s?: number; build?: number }
  | { t: "temple" }
  | { t: "brick"; spot?: number; warm?: number }
  | { t: "curtain" }
  | { t: "tally"; x: number; y: number; n?: number; s?: number }
  | { t: "question"; x: number; y: number; size?: number; at?: number }
  // Props de interfaz del pack explicativo.
  | { t: "rows"; x?: number; y?: number; s?: number; n?: number }
  | { t: "dashboard"; x?: number; y?: number; s?: number }
  | { t: "tiles"; x?: number; y?: number; s?: number; n?: number }
  | { t: "ticket"; x?: number; y?: number; s?: number }
  | { t: "stars"; x?: number; y?: number; s?: number; n?: number }
  | { t: "toast"; x?: number; y?: number; s?: number }
  | { t: "badge"; x?: number; y?: number; s?: number }
  | { t: "cue"; x?: number; y?: number; s?: number; rot?: number }
  | { t: "qr"; x?: number; y?: number; s?: number }
  | { t: "bar"; x?: number; y?: number; s?: number; k?: number };

export type PlanItem =
  | { t: "name"; at?: number; text: string; sub?: string; size?: number }
  | { t: "counter"; at?: number; value: number | string; label?: string; color?: string }
  | { t: "countpill"; at?: number; to: number; from?: number; unit?: string; color?: string }
  | { t: "cite"; at?: number; text: string }
  | { t: "bignum"; at?: number; value: string; color?: string; strike?: number }
  | { t: "quote"; at?: number; lines: [string, number][][]; color?: string }
  | { t: "text"; at?: number; text: string; x?: number; y?: number; size?: number; color?: string }
  | { t: "bubble"; at?: number; text: string; x?: number; y?: number; color?: string };

export type PlanScene = {
  /** Segundos absolutos del video. */
  from: number;
  to: number;
  sky: PlanSky;
  /** Kicker de sección (solo en el pack que lo declara): "ESCANEA", "CARTA"… */
  kicker?: string;
  /** Ajustes del cielo (0..1 salvo donde se indique). */
  sun?: number;
  rain?: number;
  rays?: number;
  bolts?: number[];
  moon?: [number, number];
  dim?: number;
  hills?: boolean;
  ground?: boolean;
  /** Un personaje o varios (multitud, dos figuras enfrentadas). */
  figure?: Figure | "none";
  figures?: Figure[];
  sets?: SetPiece[];
  items?: PlanItem[];
  sfx?: string[];
  tr?: PlanTransition;
  camera?: { from?: [number, number, number]; to?: [number, number, number] };
};

export type Plan = {
  title: string;
  /** Pack visual que interpreta escenas y personajes. */
  pack?: "religion" | "cartoon" | "explainer";
  /** Duración total en segundos; la fija el audio de voz. */
  duration: number;
  /** Ruta dentro de public/, por ejemplo "videos/<slug>/voz.wav". */
  audio: string;
  captions: Caption[];
  keywords: string[];
  music?: { src: string; vol?: number } | null;
  scenes: PlanScene[];
};

export type { Caption } from "@remotion/captions";
