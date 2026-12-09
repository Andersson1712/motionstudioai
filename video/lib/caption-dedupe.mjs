/**
 * Un ítem `text` de una escena que repite lo que el subtítulo ya está diciendo no aporta nada y,
 * desde que los subtítulos viven en el centro del cuadro (S15), queda pegado debajo de ellos y se
 * lee como un subtítulo duplicado.
 *
 * Con los subtítulos arriba el mismo ítem pasaba desapercibido: el título quedaba en la zona baja
 * y el texto hablado en el borde superior, a media pantalla de distancia. Al bajar el subtítulo al
 * centro los dos bloques se apilan. Mover otra vez el subtítulo no es una salida; la salida es no
 * decir dos veces lo mismo.
 *
 * La regla es de contenido, no de píxeles: el ítem se descarta solo si su texto está contenido en
 * lo que se dice mientras ese ítem está en pantalla. Un título que dice algo distinto se conserva
 * aunque esté cerca del subtítulo, y uno que repite una frase de otra escena también.
 *
 * Módulo puro (sin React ni Node): lo consume `PlanVideo.tsx` y lo prueban los tests con
 * `node --test`.
 */

/** Mínimo de palabras para considerar que un ítem repite lo hablado. */
export const MIN_WORDS = 2;

/**
 * Cuánto mira hacia atrás la ventana de la escena, en segundos. Un bloque de subtítulo no
 * desaparece cuando termina su última palabra: se queda hasta que arranca el bloque siguiente, y
 * con tres palabras por bloque y este tempo eso es poco más de un segundo. Sin esta cola, un ítem
 * que aparece al principio de la escena repetiría una frase que todavía se está leyendo en el
 * subtítulo y la regla no lo vería. En el short bíblico la frase «sigue orando» se dice en
 * 8,57-9,63 s y el ítem de la escena que arranca en 10 s la repite mientras el subtítulo todavía
 * la muestra.
 */
export const CAPTION_TAIL_SECONDS = 1.2;

/**
 * Texto comparable: minúsculas, sin acentos, sin puntuación y con espacios colapsados. Así
 * «¡Sigue orando!» y «sigue  orando» son la misma frase.
 * @param {string} text
 */
export function normalizeText(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Lo que se dice entre dos instantes (en segundos), en la misma forma comparable. Una palabra que
 * empieza antes del corte o termina después cuenta: se solapa con la ventana.
 * @param {Array<{ text: string, startMs: number, endMs: number }>} captions
 * @param {number} from segundos
 * @param {number} to segundos
 */
export function spokenText(captions, from, to) {
  const a = Math.min(from, to) * 1000;
  const b = Math.max(from, to) * 1000;
  const spoken = (captions ?? [])
    .filter((c) => c.endMs >= a && c.startMs <= b)
    .map((c) => c.text ?? "")
    .join(" ");
  return normalizeText(spoken);
}

/**
 * ¿El texto del ítem ya lo dice el subtítulo?
 * @param {string} text
 * @param {string} spoken texto ya normalizado
 */
export function isRedundantText(text, spoken) {
  const key = normalizeText(text);
  const words = key.split(" ").filter(Boolean);
  if (words.length < MIN_WORDS) return false;
  return ` ${spoken} `.includes(` ${key} `);
}

/**
 * Los ítems de la escena que se pueden dibujar: los `text` redundantes con lo hablado afuera.
 * @param {{ from?: number, to?: number, items?: Array<{ t?: string, text?: string }> }} scene
 * @param {Array<{ text: string, startMs: number, endMs: number }>} captions
 */
export function visibleItems(scene, captions) {
  const items = scene?.items ?? [];
  if (!items.length || !captions?.length) return items;
  const from = (scene.from ?? 0) - CAPTION_TAIL_SECONDS;
  const spoken = spokenText(captions, from, scene.to ?? 0);
  return items.filter((it) => !(it?.t === "text" && isRedundantText(it.text ?? "", spoken)));
}
