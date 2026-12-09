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

/** Lleva la `y` de un elemento a la banda segura; si no es un número, usa el default. */
export function safeItemY(y, fallback = 900) {
  const v = Number(y);
  if (!Number.isFinite(v)) return fallback;
  return Math.min(ITEM_BAND.bottom, Math.max(ITEM_BAND.top, v));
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
