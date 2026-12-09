import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { Caption } from "@remotion/captions";
import { CAPTION_LAYOUT, captionHeight } from "../../lib/caption-layout.mjs";
import { C, clamp, FONT } from "./kit";

type Word = { text: string; start: number; end: number };
type Chunk = { words: Word[]; start: number; end: number };

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ]/g, "");

// Tokens de Whisper -> palabras
export const toWords = (caps: Caption[]): Word[] => {
  const w: Word[] = [];
  for (const c of caps) {
    if (!c.text.trim()) continue;
    if (!w.length || c.text.startsWith(" "))
      w.push({ text: c.text.trim(), start: c.startMs, end: c.endMs });
    else {
      w[w.length - 1].text += c.text;
      w[w.length - 1].end = c.endMs;
    }
  }
  return w;
};

// Palabras -> bloques de 1-2 renglones (corta en puntuación o a las `max` palabras)
export const toChunks = (words: Word[], max = 6): Chunk[] => {
  const out: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) out.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
    cur = [];
  };
  for (const w of words) {
    cur.push(w);
    if (/[.!?:]$/.test(w.text) || (/[,;]$/.test(w.text) && cur.length >= 3) || cur.length >= max)
      flush();
  }
  flush();
  return out;
};

// Subtítulo karaoke: lo dicho en gris, la palabra actual en blanco, las palabras clave con caja
// de selección azul (con tiradores en las esquinas). Va al centro del cuadro, un poco por debajo
// del centro (S15); la geometría vive en lib/caption-layout.mjs porque la compuerta de revisión
// usa la misma banda para detectar colisiones.
export const Captions: React.FC<{
  captions: Caption[];
  keywords: string[];
  top?: number;
  max?: number;
}> = ({ captions, keywords, top = CAPTION_LAYOUT.top, max = CAPTION_LAYOUT.maxLines }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (f / fps) * 1000;
  const chunks = React.useMemo(() => toChunks(toWords(captions), max), [captions, max]);
  const keys = React.useMemo(() => new Set(keywords.map(norm)), [keywords]);
  const idx = chunks.findIndex(
    (c, i) =>
      ms >= c.start - 60 &&
      (i + 1 >= chunks.length ? ms < c.end + 900 : ms < chunks[i + 1].start - 60),
  );
  if (idx < 0) return null;
  const chunk = chunks[idx];
  const pad = CAPTION_LAYOUT.pad;
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      {/* Fondo suave detrás del texto, no un degradado que oscurece media pantalla: con los
          subtítulos arriba el velo salía del borde superior del cuadro; en el centro eso teñiría
          el cielo y las figuras. Este se apoya solo en la zona del bloque. */}
      <div
        style={{
          position: "absolute",
          top: top - pad,
          left: 0,
          right: 0,
          height: captionHeight(max) + pad * 2,
          background:
            "radial-gradient(ellipse 62% 55% at 50% 50%, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.22) 58%, rgba(0,0,0,0) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top,
          width: CAPTION_LAYOUT.width,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          columnGap: 16,
          rowGap: 4,
          fontFamily: FONT,
          fontSize: CAPTION_LAYOUT.fontSize,
          lineHeight: CAPTION_LAYOUT.lineHeight,
        }}
      >
        {chunk.words.map((w, i) => {
          if (ms < w.start - 60) return null;
          const k = interpolate(ms, [w.start - 60, w.start + 110], [0, 1], clamp);
          const next = chunk.words[i + 1];
          const current = !next || ms < next.start - 60;
          const isKey = keys.has(norm(w.text));
          return (
            <span
              key={i}
              style={{
                position: "relative",
                fontWeight: current ? 700 : 500,
                color: current ? "#ffffff" : "rgba(255,255,255,0.66)",
                opacity: k,
                filter: `blur(${(1 - k) * 8}px)`,
                transform: `translateY(${(1 - k) * 8}px)`,
                padding: isKey ? "0 8px" : 0,
                textShadow: "0 2px 6px rgba(0,0,0,0.6), 0 0 18px rgba(0,0,0,0.45)",
              }}
            >
              {isKey && (
                <span
                  style={{
                    position: "absolute",
                    inset: "4px -2px 2px -2px",
                    border: `3px solid ${C.blue}`,
                    background: "rgba(40,70,170,0.32)",
                    borderRadius: 4,
                  }}
                >
                  {[
                    { left: -6, top: -6 },
                    { right: -6, bottom: -6 },
                  ].map((p, j) => (
                    <span
                      key={j}
                      style={{
                        position: "absolute",
                        width: 10,
                        height: 10,
                        background: "#fff",
                        border: `2px solid ${C.blue}`,
                        borderRadius: 5,
                        ...p,
                      }}
                    />
                  ))}
                </span>
              )}
              <span
                style={{
                  position: "relative",
                  color: isKey ? "#ffffff" : undefined,
                  fontWeight: isKey ? 700 : undefined,
                }}
              >
                {w.text}
              </span>
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
