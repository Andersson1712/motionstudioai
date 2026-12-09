/**
 * Tests de la regla que evita que un ítem de texto repita el subtítulo (S15).
 * `node --test video/lib/*.test.mjs`
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  MIN_WORDS,
  isRedundantText,
  normalizeText,
  spokenText,
  visibleItems,
} from "./caption-dedupe.mjs";

/** Palabras con tiempos, como las deja la alineación de ElevenLabs. */
const words = (list) => {
  let t = 0;
  return list.map((text) => {
    const startMs = t;
    t += 300;
    return { text: ` ${text}`, startMs, endMs: t };
  });
};

test("normalizeText compara sin acentos, mayúsculas ni puntuación", () => {
  assert.equal(normalizeText("¡Sigue  ORANDO!"), "sigue orando");
  assert.equal(normalizeText("Oración"), "oracion");
  assert.equal(normalizeText("  "), "");
  assert.equal(normalizeText(undefined), "");
});

test("spokenText arma la frase de la ventana y respeta los bordes", () => {
  const captions = words(["Sigue", "orando", "sin", "miedo"]); // 0-0.3, 0.3-0.6, ...
  assert.equal(spokenText(captions, 0, 0.3), "sigue orando");
  // Una palabra que se solapa con el corte cuenta: «sin» arranca justo en el borde.
  assert.equal(spokenText(captions, 0.1, 0.6), "sigue orando sin");
  // Ventana vacía: no hay texto.
  assert.equal(spokenText(captions, 5, 6), "");
});

test("un ítem de texto que repite lo hablado es redundante", () => {
  const spoken = normalizeText("Sigue orando, sigue");
  assert.equal(isRedundantText("Sigue orando", spoken), true);
  assert.equal(isRedundantText("¡SIGUE ORANDO!", spoken), true);
});

test("un ítem de texto que dice otra cosa se conserva", () => {
  const spoken = normalizeText("Sigue orando, sigue");
  assert.equal(isRedundantText("Salmos 121", spoken), false);
  assert.equal(isRedundantText("Sigue orando y confía", spoken), false);
});

test(`un ítem de una sola palabra no se descarta (mínimo de ${MIN_WORDS} palabras)`, () => {
  const spoken = normalizeText("Sigue orando, sigue");
  assert.equal(isRedundantText("Amén", spoken), false);
  assert.equal(isRedundantText("Sigue", spoken), false);
});

test("visibleItems descarta el ítem redundante de su propia escena y conserva el resto", () => {
  const captions = words(["Sigue", "orando", "sigue", "confiando"]);
  const scene = {
    from: 0,
    to: 1.2,
    items: [
      { t: "text", text: "Sigue orando" },
      { t: "text", text: "Salmos 121" },
      { t: "name", text: "Sigue orando" },
    ],
  };
  const kept = visibleItems(scene, captions);
  assert.equal(kept.length, 2);
  assert.equal(kept[0].text, "Salmos 121");
  // La regla solo toca los ítems de texto: un título con el mismo texto no es un subtítulo.
  assert.equal(kept[1].t, "name");
});

test("una frase hablada en otra escena no descarta el ítem", () => {
  const captions = words(["Sigue", "orando"]); // 0-0.6 s
  const scene = { from: 4, to: 7, items: [{ t: "text", text: "Sigue orando" }] };
  assert.equal(visibleItems(scene, captions).length, 1);
});

test("una frase que el subtítulo todavía muestra al empezar la escena sí lo descarta", () => {
  // El bloque de tres palabras se queda en pantalla hasta que arranca el siguiente: la frase
  // termina de decirse a 0,6 s pero se sigue leyendo cuando el ítem aparece a 1,0 s.
  const captions = words(["Sigue", "orando"]);
  const scene = { from: 1, to: 4, items: [{ t: "text", text: "Sigue orando" }] };
  assert.equal(visibleItems(scene, captions).length, 0);
});

test("sin captions o sin ítems devuelve la lista tal cual", () => {
  const scene = { from: 0, to: 3, items: [{ t: "text", text: "Sigue orando" }] };
  assert.deepEqual(visibleItems(scene, []), scene.items);
  assert.deepEqual(visibleItems({ from: 0, to: 3 }, words(["Sigue", "orando"])), []);
});
