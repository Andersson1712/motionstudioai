/** Guion, plan de escenas y validación. La IA elige piezas del kit; nunca escribe JSX. */
import { readdirSync } from "node:fs";
import path from "node:path";
import { chat, chatJson } from "./ai.mjs";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const SFX_DIR = path.join(ROOT, "public", "sfx");
export const SKIES = ["sunset", "storm", "night", "divine"];
export const ITEM_TYPES = ["name", "counter", "countpill", "cite", "bignum", "quote", "text"];

const STYLE = `Estilo visual: reel vertical 9:16 de ilustración vectorial plana animada por código.
Atardecer morado-naranja, siluetas casi negras con borde de luz dorado, cielo con sol grande pálido.
Elementos disponibles: nombre en serif dorado, contador de años, píldora de cita, número grande, cita dorada, texto suelto.
Tono: solemne e informativo, frases cortas, segunda persona puntual.`;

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

Divide el audio en 8 a 16 escenas que sigan lo que se dice. Reglas:
- Cada escena dura entre 3 y 8 segundos. La primera empieza en 0 y la última termina en ${duration.toFixed(1)}.
- "sky": "storm" para tensión o amenaza, "night" para comparaciones o misterio, "sunset" para lo narrativo, "divine" para el cierre.
- Usa "name" cuando se presenta un personaje, "counter" para un número de años sobre el personaje, "cite" para la referencia bíblica, "bignum" para una cifra protagonista, "text" para una frase corta.
- "at" es el segundo relativo al inicio de la escena en que aparece el elemento.
- "sfx": solo de esta lista: ${readdirSync(SFX_DIR)
        .filter((f) => f.endsWith(".wav"))
        .map((f) => f.replace(/\.wav$/, ""))
        .join(", ")}.
- "tr": "cut", "fade" o "zoom".
- Máximo 2 elementos por escena: no apiles título, número y cita en la misma toma.
- No uses "text" para repetir lo que ya dice el subtítulo; úsalo para 2 a 4 palabras que refuercen.
- "name" como mucho dos veces en todo el video; "cite" una sola vez por escena.
- Varía el encuadre: define "camera" con {"from":[x,y,zoom],"to":[x,y,zoom]} en al menos la mitad de las escenas, con x e y normalizados entre 0 y 1 (0.5 = centro) y zoom entre 1 y 1.9.
- Solo texto que aparezca literalmente en el guion; no inventes citas ni cifras.

Formato exacto:
{"keywords":["palabras","clave"],"scenes":[{"from":0,"to":5.2,"sky":"storm","figure":"elder","items":[{"t":"name","at":0.4,"text":"NOMBRE","sub":"quién es"},{"t":"counter","at":1.5,"value":969,"label":"años"}],"sfx":["whoosh"],"tr":"fade"}]}`,
    },
  ];
}

export async function writeScript(topic, hints) {
  return (await chat(buildScriptPrompt(topic, hints), { temperature: 0.8, maxTokens: 900 })).trim();
}

export async function writePlan(script, duration) {
  const raw = await chatJson(buildPlanPrompt(script, duration), {
    temperature: 0.5,
    maxTokens: 3000,
  });
  return validatePlan(raw, duration);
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
      figure: s.figure === "none" ? "none" : "elder",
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
