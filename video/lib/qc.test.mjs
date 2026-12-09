/**
 * Tests de la compuerta de revisión previa al render.
 * Ejecutar: node --test video/lib/qc.test.mjs
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import test from "node:test";

import { CAPTION_BAND, checkPlan, checkStills } from "./qc.mjs";

const captions = [
  { text: "Tres", startMs: 0, endMs: 500 },
  { text: " días", startMs: 500, endMs: 1000 },
  { text: " dentro", startMs: 1000, endMs: 1500 },
];

/** Plan mínimo válido: una escena que cubre el audio, con figura y decorado. */
function planOk(overrides = {}) {
  return {
    title: "prueba",
    duration: 1.5,
    audio: "sfx/pop.wav",
    captions,
    keywords: ["días"],
    scenes: [
      {
        from: 0,
        to: 1.5,
        sky: "sunset",
        figures: [{ kind: "elder", x: 430, y: 1440, scale: 1 }],
        sets: [{ t: "waves", y: 1450, h: 470 }],
        items: [{ t: "name", at: 0.2, text: "JONÁS" }],
      },
    ],
    ...overrides,
  };
}

const codes = (plan) => checkPlan(plan).map((p) => p.code);

test("un plan completo no reporta problemas", () => {
  assert.deepEqual(checkPlan(planOk()), []);
});

test("una escena sin figura, sin decorado y sin elementos es un error", () => {
  const plan = planOk();
  plan.scenes[0].figures = [];
  plan.scenes[0].sets = [];
  plan.scenes[0].items = [];
  assert.ok(codes(plan).includes("empty-scene"));
});

// S15: los subtítulos viven en el centro, un poco por debajo (ver lib/caption-layout.mjs).
// La banda de la compuerta se mudó con ellos: si se quedaba arriba, la zona nueva quedaba
// sin protección y estos casos lo único que probaban era la banda vieja.
test("un elemento dentro de la banda de subtítulos es un error", () => {
  const plan = planOk();
  // Primera línea del bloque de texto, que ahora arranca un poco debajo del centro del cuadro.
  plan.scenes[0].items = [
    { t: "text", at: 0, text: "Hola", x: 540, y: CAPTION_BAND.top + 20 },
  ];
  assert.ok(codes(plan).includes("caption-collision"));
});

// El peor caso es el que más importa: si la banda se calculara para una sola línea, un subtítulo
// de tres se saldría por abajo y la compuerta no vería la colisión.
test("un elemento en la última línea de la banda es un error", () => {
  const plan = planOk();
  plan.scenes[0].items = [{ t: "text", at: 0, text: "Hola", x: 540, y: CAPTION_BAND.bottom }];
  const found = checkPlan(plan).find((p) => p.code === "caption-collision");
  assert.ok(found, "se esperaba caption-collision en la última línea de la banda");
  assert.equal(found.level, "error");
});

test("un elemento por debajo de la banda de subtítulos no colisiona", () => {
  const plan = planOk();
  plan.scenes[0].items = [{ t: "text", at: 0, text: "Hola", x: 540, y: 1500 }];
  assert.ok(!codes(plan).includes("caption-collision"));
});

test("una figura que se sale del cuadro es un error", () => {
  const plan = planOk();
  plan.scenes[0].figures = [{ kind: "elder", x: 60, y: 1440, scale: 1.4 }];
  assert.ok(codes(plan).includes("figure-bounds"));
});

test("un hueco en la línea de tiempo es un error", () => {
  const plan = planOk();
  plan.duration = 4;
  plan.scenes = [
    { from: 0, to: 1.5, sky: "sunset", figures: [{ kind: "elder", x: 430, y: 1440, scale: 1 }] },
    { from: 2.5, to: 4, sky: "night", figures: [{ kind: "man", x: 540, y: 1440, scale: 1 }] },
  ];
  assert.ok(codes(plan).includes("timeline-gap"));
});

test("si las escenas no llegan al final del audio es un error", () => {
  const plan = planOk();
  plan.duration = 10;
  assert.ok(codes(plan).includes("timeline-end"));
});

test("una duración que no coincide con los subtítulos es un error", () => {
  const plan = planOk();
  plan.duration = 9;
  plan.scenes[0].to = 9;
  assert.ok(codes(plan).includes("duration-mismatch"));
});

test("una figura sobre otra en la misma posición es un aviso", () => {
  const plan = planOk();
  plan.scenes[0].figures = [
    { kind: "elder", x: 430, y: 1440, scale: 1 },
    { kind: "man", x: 435, y: 1445, scale: 1 },
  ];
  const found = checkPlan(plan).find((p) => p.code === "figures-overlap");
  assert.ok(found, "se esperaba figures-overlap");
  assert.equal(found.level, "warn");
});

test("un still negro es un error y uno con contenido no", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "qc-"));
  try {
    const black = path.join(dir, "negro.jpg");
    const color = path.join(dir, "color.jpg");
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      "color=c=black:s=320x568",
      "-frames:v",
      "1",
      black,
    ]);
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      "color=c=orange:s=320x568",
      "-frames:v",
      "1",
      color,
    ]);
    assert.ok(checkStills([black]).some((p) => p.code === "black-frame"));
    assert.deepEqual(checkStills([color]), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
