/**
 * Tests de la geometría compartida de los subtítulos quemados (S15 / T26).
 * Ejecutar: node --test video/lib/caption-layout.test.mjs
 *
 * El defecto que cubren: la posición del texto la decidía el renderer (`top={190}` en
 * PlanVideo) y la banda de colisiones de la compuerta era otra copia del número, escrita a
 * mano en qc.mjs. Mover una sin la otra apaga la regla `caption-collision` en silencio: la
 * banda se queda arriba, donde ya no hay texto, y la zona nueva queda sin protección.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  CAPTION_BAND,
  CAPTION_LAYOUT,
  FRAME,
  captionHeight,
} from "./caption-layout.mjs";
import { CAPTION_BAND as GATE_BAND, checkPlan } from "./qc.mjs";
import { buildPlanPrompt } from "./plan-build.mjs";
import { getPack } from "../packs.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const source = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

// ---------- La posición pedida: centro, un poquito por debajo ----------

test("los subtítulos arrancan un poco por debajo del centro del cuadro", () => {
  const centre = FRAME.height / 2;
  assert.ok(centre === 960, `el centro del cuadro cambió: ${centre}`);
  assert.ok(
    CAPTION_LAYOUT.top >= 1020 && CAPTION_LAYOUT.top <= 1100,
    `el borde superior ${CAPTION_LAYOUT.top} se sale del rango pedido (1020-1100)`,
  );
  const drop = CAPTION_LAYOUT.top - centre;
  assert.ok(drop > 0, "los subtítulos tienen que quedar debajo del centro, no encima");
  assert.ok(
    drop <= FRAME.height * 0.06,
    `la caída de ${drop} px respecto del centro ya no es "un poquito"`,
  );
});

test("el bloque de subtítulos queda centrado a lo ancho", () => {
  assert.equal(CAPTION_LAYOUT.x, FRAME.width / 2);
  assert.ok(CAPTION_LAYOUT.width < FRAME.width, "el bloque no puede exceder el cuadro");
});

// ---------- El peor caso: todas las líneas entran arriba de las figuras ----------

test("la banda cubre el peor caso, que es el máximo de líneas", () => {
  const lines = CAPTION_LAYOUT.maxLines;
  assert.equal(captionHeight(lines), CAPTION_BAND.bottom - CAPTION_BAND.top);
  assert.equal(CAPTION_BAND.top, CAPTION_LAYOUT.top);
  assert.equal(captionHeight(), captionHeight(lines));
  assert.equal(captionHeight(1), Math.ceil(CAPTION_LAYOUT.fontSize * CAPTION_LAYOUT.lineHeight));
  assert.ok(
    CAPTION_BAND.bottom >= CAPTION_BAND.top + lines * CAPTION_LAYOUT.fontSize,
    "la banda no cubre las líneas que se pueden dibujar",
  );
});

test("con todas las líneas, los subtítulos terminan arriba del recuadro de figuras", () => {
  // Los dos packs narrativos dibujan los subtítulos con el mismo componente.
  for (const name of ["religion", "cartoon"]) {
    const top = getPack(name).figureBox.y[0];
    assert.ok(
      CAPTION_BAND.bottom < top,
      `en ${name} la banda termina en ${CAPTION_BAND.bottom} y el recuadro de figuras empieza en ${top}`,
    );
  }
});

// ---------- Una sola fuente de verdad: renderer y compuerta ----------

test("la compuerta usa exactamente la misma banda que el renderer", () => {
  assert.deepEqual(
    GATE_BAND,
    { top: CAPTION_LAYOUT.top, bottom: CAPTION_LAYOUT.top + captionHeight() },
    "qc.mjs y caption-layout.mjs se separaron: mover uno deja la regla mirando otra zona",
  );
});

test("un elemento en la última línea de la banda es un error, y uno justo debajo no", () => {
  const planWith = (y) => ({
    duration: 1,
    captions: [{ text: "hola", startMs: 0, endMs: 1000 }],
    keywords: [],
    scenes: [
      {
        from: 0,
        to: 1,
        sky: "sunset",
        figures: [{ kind: "elder", x: 430, y: 1440, scale: 1 }],
        items: [{ t: "text", at: 0, text: "Hola", x: 540, y }],
      },
    ],
  });
  const codes = (plan) => checkPlan(plan).map((p) => p.code);
  assert.ok(
    codes(planWith(CAPTION_BAND.bottom)).includes("caption-collision"),
    "el peor caso (última línea) no está protegido",
  );
  assert.ok(codes(planWith(CAPTION_BAND.top)).includes("caption-collision"));
  assert.ok(!codes(planWith(CAPTION_BAND.bottom + 1)).includes("caption-collision"));
});

test("el renderer toma la posición del módulo y no la escribe a mano", () => {
  const planVideo = source("PlanVideo.tsx");
  const captions = source("styles/religion/captions.tsx");
  assert.doesNotMatch(
    planVideo,
    /<Captions[^>]*\btop=\{?\s*\d/,
    "PlanVideo no puede fijar el top con un número: tiene que venir del módulo compartido",
  );
  assert.doesNotMatch(
    planVideo,
    /<Captions[^>]*\bmax=\{?\s*\d/,
    "PlanVideo no puede fijar el máximo de líneas con un número",
  );
  assert.match(
    captions,
    /from "\.\.\/\.\.\/lib\/caption-layout\.mjs"/,
    "captions.tsx tiene que importar la geometría compartida",
  );
  // Solo la firma del componente: `toChunks(words, max = 6)` es el corte en palabras, no la
  // posición ni el alto del bloque.
  const component = captions.slice(captions.indexOf("export const Captions"));
  assert.doesNotMatch(
    component,
    /\btop = \d/,
    "captions.tsx no puede traer un top literal por defecto",
  );
  assert.doesNotMatch(
    component,
    /\bmax = \d/,
    "captions.tsx no puede traer un máximo de líneas literal",
  );
});

test("la compuerta no declara su banda con números propios", () => {
  const qc = source("lib/qc.mjs");
  assert.match(qc, /from "\.\/caption-layout\.mjs"/);
  assert.doesNotMatch(
    qc,
    /const CAPTION_BAND = \{\s*top: \d/,
    "la banda no se puede volver a escribir con literales en qc.mjs",
  );
});

// ---------- Los props del plan no se piden dentro de la banda ----------

test("el prompt del plan deja libre la franja de los subtítulos", () => {
  const prompt = buildPlanPrompt("Un guion bíblico sobre confiar a los hijos.", 10)
    .map((m) => m.content)
    .join("\n\n");
  assert.match(
    prompt,
    new RegExp(`${CAPTION_BAND.top}`),
    "el prompt no nombra el borde superior de la banda",
  );
  assert.match(
    prompt,
    new RegExp(`${CAPTION_BAND.bottom}`),
    "el prompt no nombra el borde inferior de la banda",
  );
  assert.doesNotMatch(
    prompt,
    /Coordenadas: x entre 100 y 980, y entre 850 y 1500\./,
    "el prompt sigue invitando a poner decorados encima de los subtítulos",
  );
});
