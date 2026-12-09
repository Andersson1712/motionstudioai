/** Guion, plan de escenas y validación. La IA elige piezas del kit; nunca escribe JSX. */
import { readdirSync } from "node:fs";
import path from "node:path";
import { chat, parseJson } from "./ai.mjs";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const SFX_DIR = path.join(ROOT, "public", "sfx");
export const SKIES = ["sunset", "storm", "night", "divine"];
export const ITEM_TYPES = ["name", "counter", "countpill", "cite", "bignum", "quote", "text"];
export const FIGURE_KINDS = ["elder", "jesus", "noah", "man", "david", "pedro", "shadow", "crowd"];
export const POSES = ["idle", "raise", "point", "cross", "pray", "chest", "cup", "plant"];
export const SET_TYPES = [
  "ark",
  "arkFrame",
  "arkTop",
  "ship",
  "animal",
  "building",
  "field",
  "waves",
  "mountain",
  "rainbow",
  "vine",
  "tent",
  "scroll",
  "book",
  "quill",
  "tomb",
  "tower",
  "temple",
  "brick",
  "curtain",
  "tally",
  "question",
  "shadows",
];

/** Posiciones por defecto para las piezas que las necesitan. */
const SET_DEFAULTS = {
  animal: { x: 800, y: 1430 },
  building: { x: 820, y: 1430 },
  field: { x: 540, y: 1450, L: 600 },
  waves: { y: 1450, h: 470 },
  mountain: { x: 780, y: 1430 },
  rainbow: { x: 540, y: 1300 },
  vine: { x: 540, y: 1440 },
  tent: { x: 820, y: 1440 },
  scroll: { x: 540, y: 1000 },
  book: { x: 540, y: 1000 },
  quill: { x: 600, y: 900 },
  tomb: { x: 820, y: 1440 },
  tower: { x: 820, y: 1440 },
  tally: { x: 540, y: 900 },
  question: { x: 700, y: 930 },
};

const STYLE = `Estilo visual: reel vertical 9:16 de ilustración vectorial plana animada por código.
Atardecer morado-naranja, siluetas casi negras con borde de luz dorado, cielo con sol grande pálido.
Tono: solemne e informativo, frases cortas, segunda persona puntual.`;

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clampNum = (v, lo, hi, d) => Math.min(hi, Math.max(lo, num(v, d)));

export function buildScriptPrompt(topic, hints = "") {
  return [
    {
      role: "system",
      content: `${STYLE}\nEscribes guiones para videos hablados de 60 a 75 segundos (150-185 palabras, ~150 palabras por minuto).`,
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

export function buildPlanPrompt(script, duration) {
  return [
    {
      role: "system",
      content: `${STYLE}
Devuelves JSON válido y nada más. Nunca escribes código ni HTML.`,
    },
    {
      role: "user",
      content: `Guion ya grabado (${duration.toFixed(1)} s):
"""
${script}
"""

Divide el audio en 10 a 18 escenas que sigan lo que se dice. Reglas:
- Cada escena dura entre 3 y 7 segundos. La primera empieza en 0 y la última termina en ${duration.toFixed(1)}.
- "sky": "storm" para tensión o amenaza, "night" para comparaciones o misterio, "sunset" para lo narrativo, "divine" para el cierre.
- "at" es el segundo relativo al inicio de la escena en que aparece un elemento.

PERSONAJES ("figure"): varía el personaje, no repitas el mismo en todo el video.
- "kind": elder (anciano encapuchado con bastón), jesus, noah, man, david, pedro, shadow (silueta sin detalle), crowd.
- "pose": idle, raise, point, cross, pray, chest, cup, plant.
- Posición: x entre 220 y 860 (540 = centro), y entre 1300 y 1520, "scale" entre 0.7 y 1.5 (1 = alto normal), "flip" para mirar al otro lado.
- Puedes usar "figures": [...] con dos personajes cuando haya diálogo, confrontación o multitud.

DECORADOS ("sets"): úsalos para que cada escena tenga un lugar distinto.
- ark (arca terminada), arkFrame (arca en construcción), arkTop (planta del arca), ship (barca),
  animal (kind: big, small, giraffe), building (ciudad), field (campo), waves (mar), mountain, rainbow,
  vine, tent (tienda), scroll (pergamino), book (libro abierto), quill (pluma), tomb (tumba),
  tower (torre en construcción), temple, brick (pared de ladrillo, para primeros planos),
  curtain (telón), tally (marcas de conteo), question (signos de interrogación), shadows.
- Coordenadas: x entre 100 y 980, y entre 850 y 1500.

ELEMENTOS GRÁFICOS ("items"), máximo 2 por escena:
- name (nombre del personaje, máximo dos veces en el video), counter (número de años), countpill,
  cite (referencia, una por escena), bignum (cifra protagonista), quote (cita dorada), text (2 a 4 palabras).

TARJETAS DE CAPÍTULO ("cards"): 2 a 4 en todo el video, de 1.5 a 2.5 s, fuera de las escenas.
{"from":12.0,"to":14.0,"kicker":"capítulo 02","title":"El número tres"} Marcan un giro del relato.

OTROS CAMPOS:
- "sfx": solo de esta lista: ${readdirSync(SFX_DIR)
        .filter((f) => f.endsWith(".wav"))
        .map((f) => f.replace(/\.wav$/, ""))
        .join(", ")}.
- "tr": "cut", "fade" o "zoom".
- "camera": {"from":[x,y,zoom],"to":[x,y,zoom]} con x e y normalizados entre 0 y 1 (0.5 = centro) y zoom entre 1 y 1.9. Varíala en al menos la mitad de las escenas.
- Solo texto que aparezca literalmente en el guion; no inventes citas ni cifras.

Formato exacto:
{"keywords":["palabras","clave"],"cards":[{"from":0,"to":2,"kicker":"capítulo 01","title":"Tres días"}],"scenes":[{"from":0,"to":5.2,"sky":"storm","figure":{"kind":"elder","pose":"point","x":430,"y":1440},"sets":[{"t":"waves","y":1450,"h":470},{"t":"ship","x":800,"y":1430}],"items":[{"t":"name","at":0.4,"text":"JONÁS","sub":"el profeta"}],"sfx":["whoosh"],"tr":"fade","camera":{"from":[0.5,0.55,1.05],"to":[0.5,0.5,1.25]}}]}`,
    },
  ];
}

export async function writeScript(topic, hints) {
  return (await chat(buildScriptPrompt(topic, hints), { temperature: 0.8, maxTokens: 900 })).trim();
}

export async function writePlan(script, duration) {
  const base = buildPlanPrompt(script, duration);
  let messages = base;
  let lastError = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    const text = await chat(messages, { temperature: 0.4, maxTokens: 6000 });
    try {
      return validatePlan(parseJson(text), duration);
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

function normalizeFigure(f, i) {
  if (!f || typeof f !== "object") return null;
  const kind = FIGURE_KINDS.includes(f.kind) ? f.kind : "elder";
  return {
    kind,
    pose: POSES.includes(f.pose) ? f.pose : "idle",
    x: clampNum(f.x, 220, 860, 430),
    y: clampNum(f.y, 1300, 1520, 1450),
    scale: clampNum(f.scale, 0.7, 1.5, 1),
    ...(f.flip ? { flip: true } : {}),
    ...(Number.isFinite(Number(f.glow)) ? { glow: clampNum(f.glow, 0, 1, 0) } : {}),
  };
}

function normalizeSet(p, i) {
  if (!p || !SET_TYPES.includes(p.t)) {
    console.warn(`Escena ${i}: se descarta el decorado desconocido "${p?.t}".`);
    return null;
  }
  const out = { ...(SET_DEFAULTS[p.t] ?? {}), t: p.t };
  for (const [k, v] of Object.entries(p)) {
    if (k === "t") continue;
    if (k === "kind" || k === "color") out[k] = v;
    else if (Number.isFinite(Number(v))) out[k] = Number(v);
  }
  return out;
}

function normalizeCard(c, duration) {
  const from = clampNum(c.from, 0, duration, 0);
  const to = clampNum(c.to, 0, duration, Math.min(duration, from + 2));
  if (to <= from || !c.title) return null;
  return {
    from,
    to,
    title: String(c.title).slice(0, 60),
    ...(c.kicker ? { kicker: String(c.kicker).slice(0, 30) } : {}),
  };
}

/** Falla temprano si el plan no se puede renderizar. */
export function validatePlan(raw, duration) {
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
    const sky = SKIES.includes(s.sky) ? s.sky : "sunset";
    const items = (Array.isArray(s.items) ? s.items : []).map((it) => {
      if (!ITEM_TYPES.includes(it?.t))
        throw new Error(`Escena ${i}: elemento desconocido "${it?.t}".`);
      return { ...it, at: Number.isFinite(Number(it.at)) ? Number(it.at) : 0 };
    });
    const sets = (Array.isArray(s.sets) ? s.sets : [])
      .map((p) => normalizeSet(p, i))
      .filter(Boolean);
    const figures = (Array.isArray(s.figures) ? s.figures : [])
      .map((f) => normalizeFigure(f, i))
      .filter(Boolean);
    const single = s.figure && s.figure !== "none" ? normalizeFigure(s.figure, i) : null;
    const sfx = (Array.isArray(s.sfx) ? s.sfx : []).filter((n) => {
      if (!sfxAvailable.has(n)) {
        console.warn(`Escena ${i}: se descarta el efecto desconocido "${n}".`);
        return false;
      }
      return true;
    });
    const tr = ["cut", "fade", "zoom"].includes(s.tr) ? s.tr : "cut";
    return {
      from,
      to,
      sky,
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

  const cards = (Array.isArray(raw.cards) ? raw.cards : [])
    .map((c) => normalizeCard(c, duration))
    .filter(Boolean);

  return {
    keywords: (Array.isArray(raw.keywords) ? raw.keywords : []).filter(
      (k) => typeof k === "string" && k.trim(),
    ),
    scenes: clean,
    ...(cards.length ? { cards } : {}),
  };
}
