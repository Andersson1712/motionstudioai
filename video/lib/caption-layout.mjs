/**
 * Geometría de los subtítulos quemados. Módulo puro: no importa React ni nada de Node, así que
 * lo cargan igual el renderer (`styles/religion/captions.tsx`, vía `PlanVideo.tsx`) y la
 * compuerta de revisión (`qc.mjs`) con `node --test`.
 *
 * Vive acá y no en cada lado porque la posición la necesitan los dos: si el texto se mueve y la
 * banda de `caption-collision` se queda donde estaba, la compuerta deja de detectar colisiones
 * justo en la zona nueva. Eso no es un cambio cosmético, es una pérdida silenciosa de la única
 * red que frena el render antes de gastar CPU.
 *
 * S15: los subtítulos van al centro del cuadro, un poco por debajo del centro.
 */

/** Lienzo del video (S7): 1080×1920, 9:16. */
export const FRAME = { width: 1080, height: 1920 };

export const CAPTION_LAYOUT = {
  /** Eje horizontal del bloque: el centro del cuadro. */
  x: 540,
  /** Ancho del bloque de texto. */
  width: 900,
  /**
   * Borde superior del bloque. El centro del cuadro es y=960, así que 1040 cae 80 px por debajo
   * (4,2 % de la altura): lo que el pedido llama "un poquito más debajo del centro", no "abajo".
   * Con las tres líneas del máximo el bloque termina en 1229, o sea 71 px arriba del techo del
   * recuadro de figuras que declaran los packs narrativos (1300), y bastante arriba de la base
   * de las figuras (1440-1520), que es donde se dibujan los cuerpos.
   */
  top: 1040,
  fontSize: 48,
  lineHeight: 1.3,
  /** Líneas antes de cortar el bloque en palabras. */
  maxLines: 3,
  /** Aire alrededor del bloque para el fondo suave que lo separa del dibujo. */
  pad: 70,
};

/**
 * Alto de una línea, redondeado hacia arriba: redondear hacia abajo dejaría la última línea
 * fuera de la banda de la compuerta por una fracción de píxel.
 */
export const CAPTION_LINE_HEIGHT = Math.ceil(CAPTION_LAYOUT.fontSize * CAPTION_LAYOUT.lineHeight);

/**
 * Alto del bloque para `lines` líneas (por defecto, el máximo que se puede dibujar).
 * @param {number} [lines]
 */
export function captionHeight(lines = CAPTION_LAYOUT.maxLines) {
  const n = Number(lines);
  const count = Number.isFinite(n) && n > 0 ? Math.floor(n) : CAPTION_LAYOUT.maxLines;
  return count * CAPTION_LINE_HEIGHT;
}

/**
 * Banda vertical que ocupan los subtítulos en el peor caso (todas las líneas). La regla
 * `caption-collision` de la compuerta usa exactamente esta banda.
 */
export const CAPTION_BAND = {
  top: CAPTION_LAYOUT.top,
  bottom: CAPTION_LAYOUT.top + captionHeight(CAPTION_LAYOUT.maxLines),
};

/**
 * Aire que el prompt del plan le pide dejar libre arriba y abajo de la banda, para que un
 * decorado no quede pegado al texto aunque no lo pise.
 */
export const CAPTION_CLEARANCE = 40;
