/**
 * Plan de video: contrato entre la IA y la composición de Remotion.
 * La IA nunca escribe JSX: elige piezas del kit y tiempos, y esto se valida antes de renderizar.
 */

export type PlanSky = "sunset" | "storm" | "night" | "divine";
export type PlanTransition = "cut" | "fade" | "zoom";

export type PlanItem =
  | { t: "name"; at?: number; text: string; sub?: string; size?: number }
  | { t: "counter"; at?: number; value: number | string; label?: string; color?: string }
  | { t: "countpill"; at?: number; to: number; from?: number; unit?: string; color?: string }
  | { t: "cite"; at?: number; text: string }
  | { t: "bignum"; at?: number; value: string; color?: string; strike?: number }
  | { t: "quote"; at?: number; lines: [string, number][][]; color?: string }
  | { t: "text"; at?: number; text: string; x?: number; y?: number; size?: number; color?: string };

export type PlanScene = {
  /** Segundos absolutos del video. */
  from: number;
  to: number;
  sky: PlanSky;
  /** Ajustes del cielo (0..1 salvo donde se indique). */
  sun?: number;
  rain?: number;
  rays?: number;
  bolts?: number[];
  moon?: [number, number];
  dim?: number;
  hills?: boolean;
  ground?: boolean;
  figure?: "elder" | "none";
  figureX?: number;
  figureY?: number;
  figureScale?: number;
  figureLook?: number;
  figureGlow?: number;
  ark?: boolean | { x?: number; y?: number; s?: number; lit?: number };
  animals?: { kind?: "big" | "small" | "giraffe"; x: number; y: number; s?: number }[];
  items?: PlanItem[];
  sfx?: string[];
  tr?: PlanTransition;
  camera?: { from?: [number, number, number]; to?: [number, number, number] };
};

export type Plan = {
  title: string;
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
