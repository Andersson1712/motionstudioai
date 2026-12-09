/**
 * Tests de la matemática de las transiciones de escena.
 * Ejecutar: node --test video/lib/transition.test.mjs
 *
 * El defecto que cubren: la transición arrancaba en opacidad 0 y las escenas no se
 * solapan, así que el primer fotograma de cada escena con "fade" o "zoom" salía negro
 * y la compuerta lo frenaba (black-frame).
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  OPACITY_FLOOR,
  TRANSITION_FRAMES,
  transitionFrames,
  transitionStyle,
} from "./transition.mjs";

const KINDS = ["fade", "zoom"];

test("un fade arranca visible: el fotograma 0 no es negro", () => {
  const { opacity } = transitionStyle("fade", 0);
  assert.ok(opacity > 0, `la opacidad del fotograma 0 es ${opacity}`);
  assert.ok(
    opacity >= OPACITY_FLOOR,
    `la opacidad del fotograma 0 (${opacity}) queda bajo el piso ${OPACITY_FLOOR}`,
  );
});

test("un zoom arranca visible: el fotograma 0 no es negro", () => {
  const { opacity } = transitionStyle("zoom", 0);
  assert.ok(opacity > 0, `la opacidad del fotograma 0 es ${opacity}`);
  assert.ok(
    opacity >= OPACITY_FLOOR,
    `la opacidad del fotograma 0 (${opacity}) queda bajo el piso ${OPACITY_FLOOR}`,
  );
});

test("cada transición declara su largo y llega a opacidad 1 en ese largo", () => {
  for (const kind of KINDS) {
    const frames = TRANSITION_FRAMES[kind];
    assert.ok(frames > 0, `${kind} no declara un largo válido: ${frames}`);
    assert.equal(transitionFrames(kind), frames);
    assert.equal(
      transitionStyle(kind, frames).opacity,
      1,
      `${kind} no llega a opacidad 1 en ${frames} fotogramas`,
    );
    assert.equal(transitionStyle(kind, frames + 20).opacity, 1, `${kind} se apaga después`);
    assert.equal(transitionStyle(kind, frames * 3).opacity, 1, `${kind} se apaga después`);
  }
});

test("la opacidad nunca baja del piso ni retrocede durante la transición", () => {
  for (const kind of KINDS) {
    let prev = -Infinity;
    for (let f = 0; f <= TRANSITION_FRAMES[kind]; f++) {
      const { opacity } = transitionStyle(kind, f);
      assert.ok(
        opacity >= OPACITY_FLOOR,
        `${kind} en el fotograma ${f} baja al piso: opacidad ${opacity}`,
      );
      assert.ok(opacity <= 1, `${kind} en el fotograma ${f} pasa de 1: opacidad ${opacity}`);
      assert.ok(
        opacity >= prev,
        `${kind} retrocede en el fotograma ${f}: ${opacity} < ${prev}`,
      );
      prev = opacity;
    }
  }
});

test("el zoom conserva el movimiento de escala y no se queda ampliado", () => {
  const start = transitionStyle("zoom", 0).scale;
  const end = transitionStyle("zoom", TRANSITION_FRAMES.zoom).scale;
  assert.ok(start > 1, `el zoom no arranca ampliado: escala ${start}`);
  assert.equal(end, 1);
  assert.equal(transitionStyle("zoom", TRANSITION_FRAMES.zoom + 30).scale, 1);
});

test("un fade no toca la escala", () => {
  assert.equal(transitionStyle("fade", 0).scale, 1);
  assert.equal(transitionStyle("fade", 4).scale, 1);
  assert.equal(transitionStyle("fade", TRANSITION_FRAMES.fade).scale, 1);
});

test("una transición desconocida, ausente o 'cut' deja la escena opaca", () => {
  for (const tr of [undefined, null, "cut", "wipe", ""]) {
    for (const f of [0, 4, 120]) {
      assert.deepEqual(transitionStyle(tr, f), { opacity: 1, scale: 1 }, `${tr} en ${f}`);
    }
  }
});

test("el piso sigue por encima del 0.5 que mantiene visible una escena oscura", () => {
  // Ojo: el umbral de la compuerta (qc.mjs, minLuma 14) se mide sobre el cuadro
  // compuesto; una escena oscura a media opacidad tiene que quedar arriba de eso.
  // Bajar este piso reabre el defecto del fotograma negro.
  assert.ok(OPACITY_FLOOR >= 0.5, `el piso bajó a ${OPACITY_FLOOR}`);
  assert.ok(OPACITY_FLOOR < 1, `el piso ${OPACITY_FLOOR} no deja ver el fundido`);
});
