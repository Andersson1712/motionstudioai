/**
 * Matemática de las transiciones de escena, aislada del TSX para poder testearla.
 *
 * Solo hay dos transiciones animadas: "fade" y "zoom". Las escenas de un plan no se
 * solapan (un `Sequence` empieza donde termina el anterior), así que durante la entrada de
 * una escena no hay nada dibujado debajo: si la opacidad arrancara en 0, el primer
 * fotograma sería negro y la compuerta lo frenaría (regla `black-frame` de qc.mjs).
 *
 * Por eso la entrada no anima la opacidad desde 0 sino desde un piso visible
 * (`OPACITY_FLOOR`) hasta 1, y el zoom conserva su movimiento de escala. Con el piso en 0.5
 * una escena oscura a media opacidad sigue muy por encima del umbral de luma de la
 * compuerta (medido: la escena más oscura del plan rinde ~50 de luma media a opacidad
 * plena, así que a media opacidad queda alrededor de 25-30, contra un umbral de 14).
 */

/** Piso de opacidad al inicio de una transición: nunca 0, nunca apagado. */
export const OPACITY_FLOOR = 0.5;

/** Largo documentado de cada transición, en fotogramas, desde que la escena entra. */
export const TRANSITION_FRAMES = { fade: 8, zoom: 8 };

/** Largo de la transición pedida; 0 para corte o transición desconocida. */
export function transitionFrames(tr) {
  return TRANSITION_FRAMES[tr] ?? 0;
}

/**
 * Estilo de una escena en el fotograma `frame` (relativo al inicio de la escena, 30 fps).
 * `opacity` va del piso visible a 1; `scale` solo se mueve en el zoom.
 *
 * @param {string | null | undefined} tr transición pedida por el plan
 * @param {number} frame fotograma dentro de la escena
 * @returns {{opacity: number, scale: number}}
 */
export function transitionStyle(tr, frame) {
  const frames = transitionFrames(tr);
  if (!frames) return { opacity: 1, scale: 1 };
  // 0 = primer fotograma de la escena, 1 = transición terminada.
  const k = Math.min(1, Math.max(0, frame / frames));
  return {
    opacity: OPACITY_FLOOR + (1 - OPACITY_FLOOR) * k,
    scale: tr === "zoom" ? 1 + 0.12 * (1 - k) : 1,
  };
}
