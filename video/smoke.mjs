/** Prueba de humo del camino de render: no depende de audio ni de la IA. */
import { mkdirSync } from "node:fs";
import { renderStills } from "./lib/render.mjs";

const plan = {
  title: "smoke",
  duration: 3,
  audio: "sfx/pop.wav",
  captions: [
    { text: "Tres", startMs: 0, endMs: 500, timestampMs: 0, confidence: 1 },
    { text: " días", startMs: 500, endMs: 1100, timestampMs: 500, confidence: 1 },
    { text: " dentro", startMs: 1100, endMs: 1700, timestampMs: 1100, confidence: 1 },
    { text: " del", startMs: 1700, endMs: 2000, timestampMs: 1700, confidence: 1 },
    { text: " pez.", startMs: 2000, endMs: 2600, timestampMs: 2000, confidence: 1 },
  ],
  keywords: ["días", "pez."],
  scenes: [
    {
      from: 0,
      to: 3,
      sky: "storm",
      figure: "elder",
      items: [
        { t: "name", at: 0.3, text: "JONÁS", sub: "prueba de humo" },
        { t: "cite", at: 1.4, text: "Jonás 1:17" },
      ],
      sfx: ["whoosh"],
      tr: "fade",
    },
  ],
};

const dir = "video/out/smoke/stills";
mkdirSync(dir, { recursive: true });
const files = await renderStills(plan, [0.4, 1.6, 2.6], dir);
console.log("stills:", files.length);
