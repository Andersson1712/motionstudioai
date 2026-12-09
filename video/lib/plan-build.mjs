/** Guion, plan de escenas y validación. La IA elige piezas del pack; nunca escribe JSX. */
import { ROW, cutAtWord } from "../styles/explainer/layout.mjs";
import { readdirSync } from "node:fs";
import path from "node:path";
import { chat, parseJson } from "./ai.mjs";
import { CAPTION_BAND, CAPTION_CLEARANCE } from "./caption-layout.mjs";
import { DEFAULT_PACK, getPack } from "../packs.mjs";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const SFX_DIR = path.join(ROOT, "public", "sfx");
export const ITEM_TYPES = [
  "name",
  "counter",
  "countpill",
  "cite",
  "bignum",
  "quote",
  "text",
  "bubble",
];

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clampNum = (v, lo, hi, d) => Math.min(hi, Math.max(lo, num(v, d)));

export function buildScriptPrompt(topic, hints = "", packName = DEFAULT_PACK) {
  const pack = getPack(packName);
  return [
    {
      role: "system",
      content: `${pack.style}\nEscribes guiones para videos hablados de 60 a 75 segundos (150-185 palabras, ~150 palabras por minuto).`,
    },
    {
      role: "user",
      content: `Tema: ${topic}${hints ? `\nContexto: ${hints}` : ""}

Escribe SOLO el texto que se va a leer en voz alta. Sin acotaciones, sin títulos, sin marcas de escena.
Requisitos: gancho en la primera frase, un dato verificable con cifras o una coincidencia, cierre con una idea
que se recuerde. Nada inventado: si un dato es discutible, dilo en el propio texto.`,
    },
  ];
}

export function buildPlanPrompt(script, duration, packName = DEFAULT_PACK) {
  const pack = getPack(packName);
  const themeRule = pack.themeHint ? `- ${pack.themeHint}\n` : "";
  // El kicker de sección solo existe en los packs que lo declaran (explicativo); sin `kickerHint`
  // el prompt de los otros dos queda byte por byte igual que antes.
  const kickerRule = pack.kickerHint ? `- ${pack.kickerHint}\n` : "";
  // Los textos de las secciones son del pack cuando el pack los redefine, y si no los de siempre.
  const figuresLabel = pack.figuresLabel ?? 'PERSONAJES ("figure")';
  const figuresRule =
    pack.figureRule ?? "varía el personaje, no repitas el mismo en todo el video";
  // T20: las palabras del mockup son contenido, no decoración: salen del guion o no van.
  const wordsRule = pack.mockupWords
    ? `
- "title" y "rows" son las palabras REALES que se leen en la pantalla: "title" es el titular corto
  (máximo 4 palabras) y "rows" son hasta 4 renglones de 2 a 4 palabras para la lista. Salen del guion;
  no inventes marcas, precios ni platillos, y no los repitas si ya los dice el subtítulo.`
    : "";
  const posesList = pack.posesHint ?? pack.poses.join(", ");
  const setsLabel = pack.setsLabel ?? 'DECORADOS ("sets")';
  const setsRule =
    pack.setsRule ?? "úsalos para que cada escena tenga un lugar distinto";
  const scale = pack.scaleRange ?? [0.7, 1.5];
  const kickerExample = pack.kickerHint ? `"kicker":"ESCANEA",` : "";
  const sfxList = readdirSync(SFX_DIR)
    .filter((f) => f.endsWith(".wav"))
    .map((f) => f.replace(/\.wav$/, ""))
    .join(", ");
  // Los decorados tampoco pueden caer sobre los subtítulos: la franja sale del módulo compartido
  // con el renderer y la compuerta, así que mover el texto mueve también lo que el prompt pide.
  const captionFree = CAPTION_CLEARANCE;
  const setYRule = `x entre 100 y 980. En y, dejá libre la franja de los subtítulos
  (${CAPTION_BAND.top}-${CAPTION_BAND.bottom}): usá y entre 850 y ${CAPTION_BAND.top - captionFree}, o entre ${CAPTION_BAND.bottom + captionFree} y 1500`;
  return [
    {
      role: "system",
      content: `${pack.style}
Devuelves JSON válido y nada más. Nunca escribes código ni HTML.`,
    },
    {
      role: "user",
      content: `Guion ya grabado (${duration.toFixed(1)} s):
"""
${script}
"""

Divide el audio en 10 a 18 escenas que sigan lo que se dice. Reglas:
${themeRule}${kickerRule}- Cada escena dura entre 3 y 7 segundos. La primera empieza en 0 y la última termina en ${duration.toFixed(1)}.
- "sky": ${pack.skiesHint}.
- "at" es el segundo relativo al inicio de la escena en que aparece un elemento.

${figuresLabel}: ${figuresRule}.
- "kind": ${pack.figuresHint}.
- "pose": ${posesList}.
- Posición: x entre ${pack.figureBox.x[0]} y ${pack.figureBox.x[1]} (540 = centro), y entre ${pack.figureBox.y[0]} y ${pack.figureBox.y[1]},
  "scale" entre ${scale[0]} y ${scale[1]} (1 = alto normal), "flip" para mirar al otro lado.
- Puedes usar "figures": [...] con dos personajes cuando haya diálogo, confrontación o multitud.
${wordsRule}

${setsLabel}: ${setsRule}.
- ${pack.setsHint}.
- Coordenadas: ${setYRule}.

ELEMENTOS GRÁFICOS ("items"), máximo 2 por escena:
- name (nombre o título, máximo dos veces en el video), counter (número con unidad), countpill,
  cite (referencia), bignum (cifra protagonista), quote (cita), text (2 a 4 palabras),
  bubble (globo de diálogo con la frase textual, solo si alguien habla).
- No uses "text" para repetir lo que ya dice el subtítulo.

OTROS CAMPOS:
- "sfx": solo de esta lista: ${sfxList}.
- "tr": "cut", "fade" o "zoom".
- "camera": {"from":[x,y,zoom],"to":[x,y,zoom]} con x e y normalizados entre 0 y 1 (0.5 = centro) y zoom entre 1 y 1.9. Varíala en al menos la mitad de las escenas.
- Solo texto que aparezca literalmente en el guion; no inventes citas ni cifras.

Formato exacto:
{"keywords":["palabras","clave"],"scenes":[{"from":0,"to":5.2,${kickerExample}"sky":"${pack.skies[0]}","figure":{"kind":"${pack.figures[0]}","pose":"${pack.poses[0]}","x":430,"y":1440},"sets":[{"t":"${pack.sets[0]}"}],"items":[{"t":"name","at":0.4,"text":"TÍTULO"}],"sfx":["whoosh"],"tr":"fade","camera":{"from":[0.5,0.55,1.05],"to":[0.5,0.5,1.25]}}]}`,
    },
  ];
}

export async function writeScript(topic, hints, packName = DEFAULT_PACK) {
  return (
    await chat(buildScriptPrompt(topic, hints, packName), { temperature: 0.8, maxTokens: 900 })
  ).trim();
}

/**
 * Pide el plan y, si el modelo devuelve JSON inválido, le muestra el error y le pide el arreglo.
 * Un plan largo con decorados se rompe seguido; sin esto el pipeline se cae.
 */
export async function writePlan(script, duration, packName = DEFAULT_PACK) {
  const base = buildPlanPrompt(script, duration, packName);
  let messages = base;
  let lastError = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    const text = await chat(messages, { temperature: 0.4, maxTokens: 6000 });
    try {
      return validatePlan(parseJson(text), duration, packName);
    } catch (err) {
      lastError = err.message;
      console.warn(`Plan inválido (intento ${attempt + 1}): ${lastError.slice(0, 160)}`);
      messages = [
        ...base,
        { role: "assistant", content: text.slice(0, 6000) },
        {
          role: "user",
          content: `Ese JSON no sirve: ${lastError.slice(0, 300)}. Devolvé SOLO el JSON completo y válido, sin comentarios ni texto alrededor.`,
        },
      ];
    }
  }
  throw new Error(`No se pudo obtener un plan válido: ${lastError}`);
}

const clamp01 = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);

/**
 * La cámara se recibe normalizada ([x,y] en 0..1, zoom 1..1.9) y se pasa a píxeles del lienzo.
 * Se acota para que la IA no pueda dejar el contenido fuera de cuadro ni encogerlo.
 */
function normalizeCamera(cam) {
  if (!cam || !Array.isArray(cam.from) || !Array.isArray(cam.to)) return undefined;
  const conv = (v) => {
    const [x, y, z] = v.map(Number);
    const px = clamp01(x <= 2 ? x * 1080 : x, 340, 740);
    const py = clamp01((y <= 2 ? y * 1920 : y) || 1110, 900, 1250);
    return [px, py, clamp01(z || 1, 1, 1.9)];
  };
  return { from: conv(cam.from), to: conv(cam.to) };
}

/**
 * Normaliza cada elemento según su tipo. La IA confunde campos (manda `text` donde va `value`,
 * u omite `lines`), y una forma inesperada rompe el render: acá se corrige o se descarta.
 */
function normalizeItem(it, sceneIndex) {
  if (!ITEM_TYPES.includes(it?.t))
    throw new Error(`Escena ${sceneIndex}: elemento desconocido "${it?.t}".`);
  const at = Number.isFinite(Number(it.at)) ? Number(it.at) : 0;
  const text = typeof it.text === "string" ? it.text.trim() : "";
  const pos = {
    ...(it.x !== undefined ? { x: Number(it.x) } : {}),
    ...(it.y !== undefined ? { y: Number(it.y) } : {}),
    ...(it.color ? { color: String(it.color) } : {}),
  };
  switch (it.t) {
    case "name":
      return text ? { t: "name", at, text, ...(it.sub ? { sub: String(it.sub) } : {}) } : null;
    case "text":
    case "bubble":
      return text ? { t: it.t, at, text, ...pos } : null;
    case "cite":
      return text ? { t: "cite", at, text } : null;
    case "counter":
      return text || it.value !== undefined
        ? {
            t: "counter",
            at,
            value: it.value ?? text,
            ...(it.label ? { label: String(it.label) } : {}),
            ...(it.color ? { color: String(it.color) } : {}),
          }
        : null;
    case "countpill":
      return Number.isFinite(Number(it.to))
        ? {
            t: "countpill",
            at,
            to: Number(it.to),
            ...(it.from !== undefined ? { from: Number(it.from) } : {}),
            ...(text ? { unit: text } : {}),
            ...(it.color ? { color: String(it.color) } : {}),
          }
        : null;
    case "bignum":
      return text || it.value !== undefined
        ? {
            t: "bignum",
            at,
            value: String(it.value ?? text),
            ...(it.color ? { color: String(it.color) } : {}),
          }
        : null;
    case "quote": {
      const lines =
        Array.isArray(it.lines) && it.lines.length ? it.lines : text ? [[[text, 1]]] : null;
      return lines ? { t: "quote", at, lines } : null;
    }
    default:
      return null;
  }
}

/** Límites de las palabras del mockup: lo que entra en la pantalla sin recortarse (T20). */
export const MAX_TITLE_CHARS = 28;
export const MAX_ROW_CHARS = ROW.maxChars;
export const MAX_ROWS = 4;

/** Palabras reales del mockup: se recortan al espacio disponible, nunca se inventan. */
function normalizeMockupWords(f) {
  const out = {};
  const title = typeof f.title === "string" ? cutAtWord(f.title, MAX_TITLE_CHARS) : "";
  if (title) out.title = title;
  const rows = (Array.isArray(f.rows) ? f.rows : [])
    .map((r) => (typeof r === "string" ? cutAtWord(r, MAX_ROW_CHARS) : ""))
    .filter(Boolean)
    .slice(0, MAX_ROWS);
  if (rows.length) out.rows = rows;
  return out;
}

function normalizeFigure(f, pack) {
  if (!f || typeof f !== "object") return null;
  const [scaleLo, scaleHi] = pack.scaleRange ?? [0.7, 1.5];
  return {
    kind: pack.figures.includes(f.kind) ? f.kind : pack.figures[0],
    pose: pack.poses.includes(f.pose) ? f.pose : pack.poses[0],
    x: clampNum(f.x, pack.figureBox.x[0], pack.figureBox.x[1], 430),
    y: clampNum(f.y, pack.figureBox.y[0], pack.figureBox.y[1], 1440),
    scale: clampNum(f.scale, scaleLo, scaleHi, 1),
    ...(f.flip ? { flip: true } : {}),
    ...(Number.isFinite(Number(f.glow)) ? { glow: clampNum(f.glow, 0, 1, 0) } : {}),
    ...(pack.mockupWords ? normalizeMockupWords(f) : {}),
  };
}

function normalizeSet(p, pack, sceneIndex) {
  if (!p || !pack.sets.includes(p.t)) {
    console.warn(`Escena ${sceneIndex}: se descarta el decorado desconocido "${p?.t}".`);
    return null;
  }
  const out = { ...(pack.setDefaults[p.t] ?? {}), t: p.t };
  for (const [k, v] of Object.entries(p)) {
    if (k === "t") continue;
    if (k === "kind" || k === "color") out[k] = v;
    else if (Number.isFinite(Number(v))) out[k] = Number(v);
  }
  return out;
}

/**
 * El plan embebe las captions del audio que lo originó, y de ellas salen los frames de cada escena.
 * Si la voz se regeneró, esas captions ya no son las del audio actual: reutilizar el plan deja los
 * frames corridos en silencio. Devuelve true cuando el plan pertenece a otro audio.
 */
export function planIsStale(plan, captions) {
  const embedded = plan?.captions;
  if (!Array.isArray(embedded) || !Array.isArray(captions)) return false;
  if (embedded.length !== captions.length) return true;
  return embedded.some(
    (word, i) =>
      word?.text !== captions[i]?.text ||
      word?.startMs !== captions[i]?.startMs ||
      word?.endMs !== captions[i]?.endMs,
  );
}

/** Falla temprano si el plan no se puede renderizar. */
export function validatePlan(raw, duration, packName = DEFAULT_PACK) {
  const pack = getPack(packName);
  if (!raw || typeof raw !== "object") throw new Error("Plan vacío.");
  const scenes = Array.isArray(raw.scenes) ? raw.scenes : null;
  if (!scenes?.length) throw new Error("El plan no trae escenas.");
  const sfxAvailable = new Set(
    readdirSync(SFX_DIR)
      .filter((f) => f.endsWith(".wav"))
      .map((f) => f.replace(/\.wav$/, "")),
  );

  const clean = scenes.map((s, i) => {
    const from = Number(s.from);
    const to = Number(s.to);
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) {
      throw new Error(`Escena ${i}: tiempos inválidos (from=${s.from}, to=${s.to}).`);
    }
    if (to > duration + 0.5)
      throw new Error(`Escena ${i}: termina en ${to}s y el audio dura ${duration.toFixed(1)}s.`);
    const sky = pack.skies.includes(s.sky) ? s.sky : pack.skies[0];
    const items = (Array.isArray(s.items) ? s.items : [])
      .map((it) => normalizeItem(it, i))
      .filter(Boolean);
    const sets = (Array.isArray(s.sets) ? s.sets : [])
      .map((p) => normalizeSet(p, pack, i))
      .filter(Boolean);
    const figures = (Array.isArray(s.figures) ? s.figures : [])
      .map((f) => normalizeFigure(f, pack))
      .filter(Boolean);
    const single = s.figure && s.figure !== "none" ? normalizeFigure(s.figure, pack) : null;
    const sfx = (Array.isArray(s.sfx) ? s.sfx : []).filter((n) => {
      if (!sfxAvailable.has(n)) {
        console.warn(`Escena ${i}: se descarta el efecto desconocido "${n}".`);
        return false;
      }
      return true;
    });
    const tr = ["cut", "fade", "zoom"].includes(s.tr) ? s.tr : "cut";
    // El kicker de sección es del pack que lo declara: en los otros el plan queda igual que antes.
    const kicker =
      pack.kickerHint && typeof s.kicker === "string" ? s.kicker.trim().slice(0, 32) : "";
    return {
      from,
      to,
      sky,
      ...(kicker ? { kicker } : {}),
      ...(figures.length ? { figures } : single ? { figures: [single] } : {}),
      ...(sets.length ? { sets } : {}),
      ...(items.length ? { items } : {}),
      ...(sfx.length ? { sfx } : {}),
      tr,
      ...(s.camera ? { camera: normalizeCamera(s.camera) } : {}),
    };
  });

  clean.sort((a, b) => a.from - b.from);

  // Las escenas deben cubrir el audio sin huecos: en un hueco no se dibuja nada y el frame sale negro.
  clean[0].from = 0;
  for (let i = 0; i < clean.length - 1; i++) clean[i].to = clean[i + 1].from;
  clean[clean.length - 1].to = Math.min(clean[clean.length - 1].to, duration);
  for (let i = 0; i < clean.length; i++) {
    if (clean[i].to <= clean[i].from)
      throw new Error(`Escena ${i}: quedó sin duración al ajustar los tiempos.`);
  }

  return {
    keywords: (Array.isArray(raw.keywords) ? raw.keywords : []).filter(
      (k) => typeof k === "string" && k.trim(),
    ),
    scenes: clean,
  };
}
