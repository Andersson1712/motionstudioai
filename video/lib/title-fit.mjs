/**
 * Ajuste de ancho de un título que vive dentro de la cámara.
 *
 * El problema que resuelve (L31.3): `NameTitle` dibuja el texto dentro del grupo de `Cam`, así que
 * el zoom de la escena agranda las letras y el título se sale del cuadro aunque esté centrado en
 * x=540. Con «NO TENGAS MIEDO» a 88 px y zoom 1,24 el texto mide ~1093 px sobre un cuadro de 1080:
 * se lee cortado. La cuenta vive acá, fuera del componente, para poder probarla sin renderizar.
 *
 * Todo se mide en espacio de escena (el que ve la cámara): el ancho útil es el del cuadro dividido
 * por el zoom máximo de la escena, menos un margen de aire a cada lado.
 */

/** Aire a cada lado, en píxeles de pantalla, para que el texto no toque el borde. */
export const TITLE_MARGIN = 64;

/** Avance medio de una mayúscula en la serif bold del kit, en em. Medido sobre el render: Cinzel
 * mayúscula ronda 0,72 em; 0,78 deja aire para no volver a recortar por una letra ancha. */
export const CHAR_RATIO = 0.78;

/** Zoom máximo de una escena: la cámara nunca acerca menos que el plano, así que el piso es 1. */
const maxZoomOf = (zoom) => (Number.isFinite(zoom) && zoom > 1 ? zoom : 1);

/** Avance estimado de una línea, en espacio de escena. */
const advanceOf = (chars, size, letterSpacing) =>
  chars * CHAR_RATIO * size + Math.max(0, chars - 1) * letterSpacing;

/**
 * Tamaño con el que un título entra en el cuadro con el zoom de su escena.
 *
 * @param {object} o
 * @param {string} o.text          Texto del título (una línea; `NameTitle` no parte líneas).
 * @param {number} o.size          Tamaño pedido por el plan; es un techo, nunca se agranda.
 * @param {number} [o.letterSpacing] Espaciado pedido; se achica en la misma proporción que el tamaño.
 * @param {number} [o.zoom]        Zoom máximo de la escena.
 * @param {number} [o.width]       Ancho del cuadro, en píxeles.
 * @param {number} [o.margin]      Aire a cada lado, en píxeles de pantalla.
 * @param {number} [o.minSize]     Piso de legibilidad: por debajo no se achica, se informa `fits: false`.
 * @returns {{ size: number, letterSpacing: number, available: number, advance: number, fits: boolean,
 *   scaled: boolean }} `scaled` dice si hubo que achicar: el componente usa `available` como
 *   `textLength` para que el ancho sea exacto y no dependa de la métrica de la fuente.
 */
export function titleFit({
  text,
  size,
  letterSpacing = 0,
  zoom = 1,
  width = 1080,
  margin = TITLE_MARGIN,
  minSize = 32,
}) {
  const chars = [...String(text ?? "")].length;
  const available = (width - margin * 2) / maxZoomOf(zoom);
  const advance = advanceOf(chars, size, letterSpacing);
  const base = { available, letterSpacing };

  if (chars === 0 || advance <= available) {
    return { ...base, size, advance, fits: true, scaled: false };
  }

  // El avance es lineal en el tamaño: se achica todo (tamaño y espaciado) por el mismo factor
  // para que el título no cambie de aspecto, sólo de escala.
  const scale = available / advance;
  const fitted = size * scale;
  if (fitted < minSize) {
    return {
      ...base,
      size: minSize,
      letterSpacing: letterSpacing * (minSize / size),
      advance: advanceOf(chars, minSize, letterSpacing * (minSize / size)),
      fits: false,
      scaled: true,
    };
  }
  return {
    ...base,
    size: fitted,
    letterSpacing: letterSpacing * scale,
    advance: advanceOf(chars, fitted, letterSpacing * scale),
    fits: true,
    scaled: true,
  };
}
