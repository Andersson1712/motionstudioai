/**
 * Helpers puros del pack explicativo (interfaz como sujeto): numeración del kicker de sección,
 * reconocimiento de palabras clave en los subtítulos y banda vertical de los elementos gráficos.
 *
 * No importa React a propósito: los tests lo cargan con `node --test`.
 */

/**
 * Banda donde viven los elementos gráficos del pack. En este estilo los subtítulos van abajo
 * y centrados, así que nada de lo que se dibuja encima puede caer ahí.
 */
export const ITEM_BAND = { top: 560, bottom: 1290 };

/**
 * Renglón de la lista del celular (T20). El ancho útil es el que queda entre las dos barras de la
 * fila; la palabra se corta ahí y el componente dibuja con esta misma fuente. Una sola fuente para
 * el plan y para el dibujo: el plan recorta y el renderer vuelve a recortar, porque un `plan.json`
 * editado a mano no pasa por la normalización.
 */
export const ROW = { maxChars: 16, font: 22, width: 188 };

/** Recorta al ancho disponible en el límite de palabra: cortar por la mitad inventa una palabra. */
export function cutAtWord(text, cap) {
  const s = String(text ?? "").trim();
  if (s.length <= cap) return s;
  const slice = s.slice(0, cap);
  const space = slice.lastIndexOf(" ");
  return space >= cap * 0.4 ? slice.slice(0, space) : slice.trimEnd();
}

/** La palabra de un renglón, ya recortada al ancho del renglón. */
export function fitRow(text) {
  return cutAtWord(text, ROW.maxChars);
}

/** Palabras que no aportan inicial: «Lo de Moni» es LM, no LDM. */
const PARTICLES = new Set(["de", "del", "la", "las", "los", "el", "y", "con", "para", "en"]);

/**
 * Iniciales del sujeto (T21). La miniatura de cada fila llevaba un degradado genérico —la «esfera»
 * que no dice nada—; con las palabras del guion ya en el plan, la miniatura puede decir a qué
 * pertenece: las iniciales de hasta dos palabras con contenido.
 */
export function subjectInitials(text) {
  const words = String(text ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .filter((w) => !PARTICLES.has(w.toLowerCase()));
  if (!words.length) return "";
  return words
    .slice(0, 2)
    .map((w) => [...w][0].toUpperCase())
    .join("");
}

/** Lleva la `y` de un elemento a la banda segura; si no es un número, usa el default. */
export function safeItemY(y, fallback = 900, band = ITEM_BAND) {
  const raw = Number.isFinite(Number(y)) ? Number(y) : fallback;
  return Math.min(band.bottom, Math.max(band.top, raw));
}

/** Franja del texto cuando la escena también tiene un mockup: arriba, sin tocarlo (T22). */
export const TEXT_ABOVE_SUBJECT = { top: 190, bottom: 430 };

/** Dónde queda el mockup cuando comparte escena con texto: abajo, dejando la franja de arriba. */
export const SUBJECT_WITH_TEXT_Y = 1620;

/** Un mockup centrado, sin texto que esquivar. */
export const SUBJECT_ALONE_Y = 1400;

/** Tipos de elemento que ocupan una línea de texto y por lo tanto necesitan su franja. */
const TEXT_ITEMS = new Set(["name", "text", "quote", "cite", "bubble"]);

/**
 * Reparto vertical de una escena del pack explicativo (T22).
 *
 * El texto del plan no puede pisar el mockup: si la escena tiene sujeto de interfaz y además texto,
 * el mockup baja y el texto se queda en la franja de arriba. Si no hay texto, el mockup va centrado
 * y los elementos numéricos usan la banda de siempre.
 */
export function explainerSceneLayout({ items = [], hasSubject = false } = {}) {
  const hasText = items.some((i) => TEXT_ITEMS.has(i?.t));
  if (!hasSubject || !hasText) {
    return { subjectY: SUBJECT_ALONE_Y, band: ITEM_BAND };
  }
  return { subjectY: SUBJECT_WITH_TEXT_Y, band: TEXT_ABOVE_SUBJECT };
}

/**
 * Kicker de sección: número de dos dígitos que pone el código y etiqueta en mayúsculas que
 * escribe el guion. `kickerLabel(9, " qué pido ")` → `{ num: "10", text: "QUÉ PIDO" }`.
 */
export function kickerLabel(index, text) {
  const n = Number(index);
  const num = String((Number.isFinite(n) && n > 0 ? Math.floor(n) : 0) + 1).padStart(2, "0");
  return { num, text: typeof text === "string" ? text.trim().toUpperCase() : "" };
}

/** Palabra normalizada: sin mayúsculas, sin tildes y sin puntuación. */
export function normWord(word) {
  return String(word ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9ñ]/g, "");
}

/** Marca, palabra por palabra, cuáles son clave (las que se pintan de naranja). */
export function keywordFlags(words, keywords) {
  const keys = new Set((keywords ?? []).map(normWord).filter(Boolean));
  return (words ?? []).map((w) =>
    keys.has(normWord(typeof w === "string" ? w : w?.text)),
  );
}

/**
 * Índice del bloque de subtítulos visible en este instante (ms de video).
 * Devuelve -1 antes del primer bloque y después del margen del último.
 */
export function activeChunkIndex(chunks, ms, pad = 60) {
  if (!Array.isArray(chunks) || chunks.length === 0) return -1;
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const next = chunks[i + 1];
    if (ms >= chunk.start - pad && (next ? ms < next.start - pad : ms < chunk.end + 900))
      return i;
  }
  return -1;
}
