#!/usr/bin/env node
/**
 * CLI de creación de video por código.
 *
 *   node video/cli.mjs run    --topic "Matusalén y el diluvio"
 *   node video/cli.mjs run    --from-file guiones/salmo-23.txt [--slug salmo-23]
 *   node video/cli.mjs script --topic "..." [--hints "..."]
 *   node video/cli.mjs script --from-file guiones/salmo-23.txt [--slug salmo-23]
 *   node video/cli.mjs voice  --slug matusalen
 *   node video/cli.mjs plan   --slug matusalen
 *   node video/cli.mjs stills --slug matusalen [--times 1,3,6]
 *   node video/cli.mjs render --slug matusalen
 *   node video/cli.mjs music
 *
 * Un paso se puede repetir sin rehacer los anteriores: cada uno lee lo que dejó el previo.
 *
 * Con `--from-file` el guion lo aporta el usuario: se importa tal cual (solo se normaliza el
 * espaciado) y no se le pide a la IA que lo escriba. La voz, los tiempos y las escenas salen de ese
 * texto.
 */
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { planIsStale, validatePlan, writePlan, writeScript } from "./lib/plan-build.mjs";
import { checkPlan, checkStills, formatProblems } from "./lib/qc.mjs";
import { DEFAULT_PACK, getPack, PACK_NAMES } from "./packs.mjs";
import { synthesize } from "./lib/voice.mjs";
import { TRACK_FILE, writeTrack } from "./lib/music.mjs";
import { importScript, slugify } from "./lib/script-import.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "video", "out");
const PUBLIC = path.join(ROOT, "public", "videos");
/** Raíz de los estáticos: acá viven `sfx/` y la pista propia en `music/`. */
const ASSETS = path.join(ROOT, "public");
const MUSIC_FILE = path.join(ASSETS, `${TRACK_FILE}.wav`);

const args = process.argv.slice(2);
const cmd = args[0] ?? "help";
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};

function paths(slug) {
  const work = path.join(OUT, slug);
  const pub = path.join(PUBLIC, slug);
  return {
    work,
    pub,
    script: path.join(work, "script.txt"),
    captions: path.join(work, "captions.json"),
    plan: path.join(work, "plan.json"),
    audio: path.join(pub, "voz.mp3"),
    video: path.join(work, "video.mp4"),
    stills: path.join(work, "stills"),
    sheet: path.join(work, "sheet.jpg"),
  };
}

function makeDirs(p) {
  mkdirSync(p.work, { recursive: true });
  mkdirSync(p.pub, { recursive: true });
}

const read = (file, what) => {
  if (!existsSync(file))
    throw new Error(`Falta ${what}: ${path.relative(ROOT, file)}. Ejecuta el paso anterior.`);
  return readFileSync(file, "utf8");
};

/**
 * Resuelve el `src` de la música igual que `PlanVideo.tsx`: con carpeta es `public/<src>.wav` (la pista
 * propia vive en `public/music/`) y sin carpeta es `public/sfx/<src>.wav`, como los planes viejos.
 */
const musicFile = (src) =>
  src.includes("/") ? path.join(ASSETS, `${src}.wav`) : path.join(ASSETS, "sfx", `${src}.wav`);

// ---------- pasos ----------

/**
 * Pista celestial propia (S12): se sintetiza acá, sin servicios de audio ni claves. Determinista, así
 * que regenerarla deja exactamente el mismo archivo.
 */
function stepMusic() {
  const track = writeTrack({ publicDir: ASSETS });
  const peak = 20 * Math.log10(track.peak);
  const level = 20 * Math.log10(track.rms);
  console.log(
    `Pista celestial: ${path.relative(ROOT, track.file)} — ${track.seconds.toFixed(2)} s, ` +
      `${track.sampleRate} Hz, ${track.channels} canal, pico ${peak.toFixed(1)} dBFS, ` +
      `RMS ${level.toFixed(1)} dBFS`,
  );
  return track;
}

/** La pista es la misma para todos los videos: si falta, se genera al armar el plan. */
function ensureMusic() {
  if (existsSync(MUSIC_FILE)) return;
  console.log("Falta la pista celestial: se genera ahora (una sola vez).");
  stepMusic();
}

async function stepScript(topic, hints, pack = DEFAULT_PACK) {
  if (!topic) throw new Error('Falta --topic (por ejemplo --topic "Matusalén y el diluvio").');
  const slug = slugify(topic);
  const p = paths(slug);
  makeDirs(p);
  console.log(`Guion para: ${topic}`);
  const script = await writeScript(topic, hints, pack);
  writeFileSync(p.script, script + "\n");
  const words = script.split(/\s+/).filter(Boolean).length;
  console.log(`\n${script}\n\n${words} palabras (~${(words / 150).toFixed(1)} min de voz)`);
  console.log(`Guardado en ${path.relative(ROOT, p.script)}`);
  return slug;
}

/**
 * Guion del usuario (S13): se importa tal cual, sin pasar por la IA. `--slug` gana sobre el nombre del
 * archivo; sin `--slug` el slug sale del nombre. La validación corre antes de escribir, así que un
 * archivo vacío o demasiado corto no deja un `script.txt` a medias ni pisa el anterior.
 */
function stepScriptFromFile(file, slugArg) {
  const { slug, script, words } = importScript({ file, slug: slugArg, outDir: OUT });
  console.log(`Guion provisto por el usuario: ${file}`);
  console.log(
    `${words} palabras (~${(words / 150).toFixed(1)} min de voz) → ${path.relative(ROOT, script)}`,
  );
  return slug;
}

async function stepVoice(slug) {
  const p = paths(slug);
  if (!existsSync(p.script)) throw new Error(`Falta video/out/${slug}/script.txt.`);
  const script = readFileSync(p.script, "utf8").trim();
  makeDirs(p);
  console.log("Generando voz con ElevenLabs (alineación por carácter)…");
  const { audio, captions, durationSec } = await synthesize(script);
  writeFileSync(p.audio, audio);
  writeFileSync(p.captions, JSON.stringify(captions, null, 0));
  console.log(
    `Audio ${durationSec.toFixed(1)} s, ${captions.length} palabras → ${path.relative(ROOT, p.audio)}`,
  );
  return durationSec;
}

function readDuration(p) {
  const captions = JSON.parse(read(p.captions, "captions.json"));
  return captions[captions.length - 1].endMs / 1000;
}

async function stepPlan(slug, opts = {}) {
  const pack = opts.pack ?? DEFAULT_PACK;
  const p = paths(slug);
  ensureMusic();
  const script = read(p.script, "script.txt").trim();
  if (existsSync(p.plan) && !opts.force) {
    const plan = JSON.parse(readFileSync(p.plan, "utf8"));
    const captions = existsSync(p.captions) ? JSON.parse(readFileSync(p.captions, "utf8")) : [];
    if (planIsStale(plan, captions)) {
      throw new Error(
        `El plan de ${slug} se armó con las captions de otro audio (la voz se regeneró), así que sus ` +
          `frames no coinciden con el audio actual. Corré "plan --slug ${slug} --force" para rehacerlo.`,
      );
    }
    const out = { ...plan, duration: plan.duration ?? readDuration(p) };
    validatePlan({ scenes: out.scenes, keywords: out.keywords }, out.duration);
    console.log("Plan existente reutilizado (usa --force para rehacerlo).");
    return out;
  }
  const duration = readDuration(p);
  console.log(`Pidiendo plan de escenas a la IA (${duration.toFixed(1)} s de audio)…`);
  console.log(`Pack visual: ${pack}`);
  const { scenes, keywords } = await writePlan(script, duration, pack);
  const plan = {
    pack,
    title: script
      .split(/(?<=[.!?])\s/)[0]
      .replace(/\s+/g, " ")
      .slice(0, 90),
    duration,
    audio: `videos/${slug}/voz.mp3`,
    captions: JSON.parse(read(p.captions, "captions.json")),
    keywords,
    music: { ...getPack(pack).music },
    scenes,
  };
  writeFileSync(p.plan, JSON.stringify(plan, null, 2));
  console.log(`${scenes.length} escenas → ${path.relative(ROOT, p.plan)}`);
  return plan;
}

async function stepStills(slug, timesArg) {
  const p = paths(slug);
  const plan = JSON.parse(read(p.plan, "plan.json"));
  const times = timesArg
    ? timesArg.split(",").map(Number)
    : Array.from({ length: 12 }, (_, i) => ((i + 0.5) * plan.duration) / 12);
  mkdirSync(p.stills, { recursive: true });
  for (const f of readdirSync(p.stills)) rmSync(path.join(p.stills, f));
  const { renderStills } = await import("./lib/render.mjs");
  console.log(`Renderizando ${times.length} stills…`);
  await renderStills(plan, times, p.stills);
  const files = readdirSync(p.stills).sort();
  // Hoja de contacto 4x4 para revisar el video de un vistazo.
  const cols = 4;
  const rows = Math.ceil(files.length / cols);
  const list = files.map((f) => `file '${path.join(p.stills, f)}'`).join("\n");
  const listFile = path.join(p.stills, "list.txt");
  writeFileSync(listFile, list);
  try {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        listFile,
        "-vf",
        `scale=320:568,tile=${cols}x${rows}`,
        "-frames:v",
        "1",
        p.sheet,
      ],
      { stdio: "pipe" },
    );
    console.log(`Hoja de contacto: ${path.relative(ROOT, p.sheet)}`);
  } catch (e) {
    console.warn(`No se pudo armar la hoja de contacto: ${e.message}`);
  }
  console.log(`Stills: ${path.relative(ROOT, p.stills)}`);
}

/** Compuerta: revisa el plan y los stills ya renderizados antes de gastar CPU. */
function stepCheck(slug, { force = false } = {}) {
  const p = paths(slug);
  const plan = JSON.parse(read(p.plan, "plan.json"));
  const problems = checkPlan(plan);
  if (existsSync(p.stills)) {
    const frames = readdirSync(p.stills)
      .filter((f) => f.endsWith(".jpg"))
      .map((f) => path.join(p.stills, f));
    if (frames.length) problems.push(...checkStills(frames));
  }
  console.log(formatProblems(problems));
  const errors = problems.filter((x) => x.level === "error");
  if (errors.length && !force) {
    throw new Error(
      `${errors.length} problema(s) bloqueante(s). Corregí el plan o usá --force para renderizar igual.`,
    );
  }
  return problems;
}

async function stepRender(slug, opts = {}) {
  const p = paths(slug);
  stepCheck(slug, opts);
  const plan = JSON.parse(read(p.plan, "plan.json"));
  if (!existsSync(path.join(ROOT, "public", plan.audio)))
    throw new Error(`Falta el audio public/${plan.audio}.`);
  if (plan.music && !existsSync(musicFile(plan.music.src)))
    throw new Error(
      `Falta la música ${path.relative(ROOT, musicFile(plan.music.src))}. ` +
        `Corré "node video/cli.mjs music" para regenerar la pista celestial.`,
    );
  const { renderVideo } = await import("./lib/render.mjs");
  console.log(`Renderizando ${plan.duration.toFixed(1)} s…`);
  await renderVideo(plan, p.video);
  console.log(`Video: ${path.relative(ROOT, p.video)}`);
  return p.video;
}

async function stepRun(topic, hints, pack, { fromFile, slug: slugArg } = {}) {
  const slug = fromFile
    ? stepScriptFromFile(fromFile, slugArg)
    : await stepScript(topic, hints, pack);
  await stepVoice(slug);
  await stepPlan(slug, { force: true, pack });
  await stepStills(slug);
  await stepRender(slug);
  console.log(
    `\nListo. Revisa ${path.relative(ROOT, paths(slug).sheet)} y luego ${path.relative(ROOT, paths(slug).video)}`,
  );
}

// ---------- entrada ----------

/**
 * `--from-file` con su ruta, o `undefined` si no se pasó. Una bandera sin ruta se rechaza acá para no
 * caer en el mensaje de `--topic`, que sería engañoso.
 */
const fromFileFlag = () => {
  if (!args.includes("--from-file")) return undefined;
  const file = flag("from-file");
  if (!file)
    throw new Error(
      "Falta la ruta del guion después de --from-file (por ejemplo --from-file guion.txt).",
    );
  return file;
};

const slugOf = () => {
  const explicit = flag("slug");
  const topic = flag("topic");
  if (explicit) return explicit;
  if (topic) return slugify(topic);
  const dirs = existsSync(OUT)
    ? readdirSync(OUT).filter((d) => existsSync(path.join(OUT, d, "script.txt")))
    : [];
  if (dirs.length === 1) return dirs[0];
  throw new Error(`Indica --slug. Disponibles: ${dirs.join(", ") || "ninguno"}`);
};

try {
  switch (cmd) {
    case "script": {
      const fromFile = fromFileFlag();
      if (fromFile) stepScriptFromFile(fromFile, flag("slug"));
      else await stepScript(flag("topic"), flag("hints"), flag("pack"));
      break;
    }
    case "voice":
      await stepVoice(slugOf());
      break;
    case "plan":
      await stepPlan(slugOf(), { force: args.includes("--force"), pack: flag("pack") });
      break;
    case "stills":
      await stepStills(slugOf(), flag("times"));
      break;
    case "check":
      stepCheck(slugOf(), { force: args.includes("--force") });
      break;
    case "render":
      await stepRender(slugOf(), { force: args.includes("--force") });
      break;
    case "music":
      stepMusic();
      break;
    case "run":
      await stepRun(flag("topic"), flag("hints"), flag("pack"), {
        fromFile: fromFileFlag(),
        slug: flag("slug"),
      });
      break;
    default:
      console.log(
        [
          "Uso: node video/cli.mjs <comando> [opciones]",
          "",
          '  run     --topic "..." [--hints "..."]   flujo completo',
          '  run     --from-file guion.txt [--slug x]  flujo completo con TU guion (sin IA)',
          '  script  --topic "..."                     solo el guion',
          '  script  --from-file guion.txt [--slug x]  importa TU guion a video/out/x/script.txt',
          "  voice   [--slug x]                         voz + tiempos por palabra",
          "  plan    [--slug x] [--force]               plan de escenas con IA",
          "  stills  [--slug x] [--times 1,3,6]         stills + hoja de contacto",
          "  check   [--slug x]                        compuerta de revisión (plan + stills)",
          "  render  [--slug x] [--force]              MP4 final",
          "  music                                     regenera la pista celestial propia",
          "",
          `  --pack: ${PACK_NAMES.join(" | ")} (por defecto ${DEFAULT_PACK})`,
          "",
          "  --from-file: el guion es tuyo y no se reescribe; sin --slug la carpeta sale del nombre",
          "               del archivo (Jonás y el pez.txt → jonas-y-el-pez) y --slug gana siempre.",
        ].join("\n"),
      );
  }
} catch (err) {
  console.error(`\nError: ${err.message}`);
  process.exit(1);
}
