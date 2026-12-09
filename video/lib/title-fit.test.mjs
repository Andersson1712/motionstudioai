import test from "node:test";
import assert from "node:assert/strict";
import { CHAR_RATIO, titleFit, TITLE_MARGIN } from "./title-fit.mjs";

const W = 1080;

/** Avance estimado de una línea: mismo modelo que usa el módulo. */
const advance = (text, size, letterSpacing) =>
  [...text].length * CHAR_RATIO * size + ([...text].length - 1) * letterSpacing;

/** Ancho útil en espacio de escena: la cámara agranda el texto, así que el margen se mide con zoom. */
const room = (zoom) => (W - TITLE_MARGIN * 2) / Math.max(1, zoom);

test("un título que ya entra conserva su tamaño", () => {
  const g = titleFit({ text: "JONÁS", size: 88, letterSpacing: 6, zoom: 1.06 });
  assert.equal(g.fits, true);
  assert.equal(g.size, 88);
  assert.equal(g.letterSpacing, 6);
});

test("un título que se sale con el zoom se achica hasta entrar", () => {
  // «NO TENGAS MIEDO» a 88 px mide ~882 px y con zoom 1,24 pasa de 1080: es el recorte de L31.3.
  const text = "NO TENGAS MIEDO";
  assert.ok(advance(text, 88, 6) * 1.24 > W, "el caso de partida tiene que recortarse");
  const g = titleFit({ text, size: 88, letterSpacing: 6, zoom: 1.24 });
  assert.equal(g.fits, true);
  assert.ok(g.size < 88);
  assert.ok(advance(text, g.size, g.letterSpacing) * 1.24 <= room(1) * 1.24 + 1e-9);
  assert.ok(advance(text, g.size, g.letterSpacing) * 1.24 <= W);
});

test("más zoom deja menos ancho útil, así que el título queda más chico", () => {
  const text = "NO TENGAS MIEDO";
  const suave = titleFit({ text, size: 88, letterSpacing: 6, zoom: 1.06 });
  const duro = titleFit({ text, size: 88, letterSpacing: 6, zoom: 1.4 });
  assert.ok(duro.size < suave.size);
});

test("al achicar, el espaciado entre letras mantiene su proporción", () => {
  const g = titleFit({ text: "NO TENGAS MIEDO", size: 88, letterSpacing: 6, zoom: 1.24 });
  const ratio = g.size / 88;
  assert.ok(Math.abs(g.letterSpacing - 6 * ratio) < 1e-9);
});

test("un texto de una sola letra no descuenta espaciado inexistente", () => {
  const g = titleFit({ text: "Y", size: 88, letterSpacing: 6, zoom: 1.06 });
  assert.equal(g.fits, true);
  assert.equal(g.size, 88);
});

test("un título imposible no baja del mínimo y lo informa", () => {
  const text = "NO TENGAS MIEDO POR TUS HIJOS NI POR LOS QUE VIENEN DETRÁS";
  const g = titleFit({ text, size: 88, letterSpacing: 6, zoom: 1.24, minSize: 40 });
  assert.equal(g.size, 40);
  assert.equal(g.fits, false);
});

test("se informa si hubo que achicar, para que el componente fije el ancho exacto", () => {
  assert.equal(titleFit({ text: "JONÁS", size: 88, letterSpacing: 6, zoom: 1.06 }).scaled, false);
  assert.equal(titleFit({ text: "NO TENGAS MIEDO", size: 88, letterSpacing: 6, zoom: 1.06 }).scaled, true);
});

test("el zoom por debajo de 1 no agranda el texto ni el ancho útil", () => {
  const con = titleFit({ text: "JONÁS", size: 88, letterSpacing: 6, zoom: 0.9 });
  assert.equal(con.size, 88);
  assert.equal(con.available, room(1));
});
