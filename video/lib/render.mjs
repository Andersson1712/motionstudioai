/** Render con Remotion: misma ruta de código que usa el worker de Railway. */
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
export const COMPOSITION_ID = "VideoFromPlan";

let cache = {};

export async function prepare() {
  if (cache.serveUrl) return cache.serveUrl;
  const serveUrl = await bundle({
    entryPoint: path.join(ROOT, "video", "index.ts"),
    publicDir: path.join(ROOT, "public"),
    onProgress: () => {},
  });
  cache = { serveUrl };
  return serveUrl;
}

async function composition(plan) {
  const serveUrl = await prepare();
  const inputProps = { plan };
  const comp = await selectComposition({ serveUrl, id: COMPOSITION_ID, inputProps });
  return { serveUrl, comp, inputProps };
}

export async function renderVideo(plan, output) {
  const { serveUrl, comp, inputProps } = await composition(plan);
  await renderMedia({
    serveUrl,
    composition: comp,
    inputProps,
    codec: "h264",
    crf: 20,
    outputLocation: output,
    concurrency: Number(process.env.VIDEO_CONCURRENCY ?? 4),
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct % 10 === 0) process.stdout.write(`\r  render ${pct}%`);
    },
  });
  process.stdout.write("\r  render 100%\n");
  return output;
}

export async function renderStills(plan, times, dir) {
  const { serveUrl, comp, inputProps } = await composition(plan);
  const out = [];
  for (const t of times) {
    const frame = Math.min(comp.durationInFrames - 1, Math.max(0, Math.round(t * comp.fps)));
    const file = path.join(dir, `still-${String(frame).padStart(5, "0")}.jpg`);
    await renderStill({
      serveUrl,
      composition: comp,
      inputProps,
      frame,
      output: file,
      imageFormat: "jpeg",
      jpegQuality: 80,
    });
    out.push(file);
  }
  return out;
}
