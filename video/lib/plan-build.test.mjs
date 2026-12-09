/**
 * Tests de la normalización del plan: la IA no puede romper el render con una forma inesperada.
 * Ejecutar: node --test video/lib/plan-build.test.mjs
 */
import assert from "node:assert/strict";
import test from "node:test";

import { buildPlanPrompt, planIsStale, validatePlan } from "./plan-build.mjs";

const duration = 4;
const captions = [{ text: "hola", startMs: 0, endMs: 4000 }];

function planWith(items) {
  return {
    keywords: ["hola"],
    scenes: [
      {
        from: 0,
        to: 4,
        sky: "day",
        figure: { kind: "hero", pose: "idle", x: 540, y: 1440 },
        items,
      },
    ],
  };
}

test("un counter con text y sin value se normaliza a value", () => {
  const plan = validatePlan(
    planWith([{ t: "counter", text: "450 nm", at: 1 }]),
    duration,
    "cartoon",
  );
  const item = plan.scenes[0].items[0];
  assert.equal(item.value, "450 nm");
});

test("un quote con text y sin lines se convierte en una línea", () => {
  const plan = validatePlan(
    planWith([{ t: "quote", text: "no está pintado de azul" }]),
    duration,
    "cartoon",
  );
  const item = plan.scenes[0].items[0];
  assert.ok(Array.isArray(item.lines), "se esperaban lines");
  assert.equal(item.lines[0][0][0], "no está pintado de azul");
});

test("un quote ya formado conserva sus líneas", () => {
  const lines = [[["uno", 1]], [["dos", 2]]];
  const plan = validatePlan(planWith([{ t: "quote", lines }]), duration, "cartoon");
  assert.deepEqual(plan.scenes[0].items[0].lines, lines);
});

test("un elemento sin texto se descarta en vez de romper el render", () => {
  const plan = validatePlan(
    planWith([{ t: "name" }, { t: "text", text: "ok" }]),
    duration,
    "cartoon",
  );
  assert.equal(plan.scenes[0].items.length, 1);
  assert.equal(plan.scenes[0].items[0].text, "ok");
});

test("un tipo de elemento desconocido es un error", () => {
  assert.throws(
    () => validatePlan(planWith([{ t: "inventado", text: "x" }]), duration, "cartoon"),
    /elemento desconocido/,
  );
});

test("un decorado del otro pack se descarta", () => {
  const plan = validatePlan(
    {
      keywords: [],
      scenes: [
        {
          from: 0,
          to: 4,
          sky: "day",
          figure: { kind: "hero" },
          sets: [{ t: "ark" }, { t: "tree" }],
        },
      ],
    },
    duration,
    "cartoon",
  );
  assert.deepEqual(
    plan.scenes[0].sets.map((s) => s.t),
    ["tree"],
  );
});

test("un cielo del otro pack cae al primero del pack", () => {
  const plan = validatePlan(
    { keywords: [], scenes: [{ from: 0, to: 4, sky: "divine", figure: { kind: "hero" } }] },
    duration,
    "cartoon",
  );
  assert.equal(plan.scenes[0].sky, "day");
});

test("un personaje del otro pack cae al primero del pack", () => {
  const plan = validatePlan(
    { keywords: [], scenes: [{ from: 0, to: 4, sky: "day", figure: { kind: "elder" } }] },
    duration,
    "cartoon",
  );
  assert.equal(plan.scenes[0].figures[0].kind, "hero");
});

// El plan embebe las captions del audio que lo originó. Si la voz se regenera y el plan se
// reutiliza, los frames quedan corridos respecto del audio sin que nada avise.
test("un plan con las mismas captions está fresco", () => {
  const plan = { captions: [{ text: "hola", startMs: 0, endMs: 4000 }] };
  assert.equal(planIsStale(plan, [{ text: "hola", startMs: 0, endMs: 4000 }]), false);
});

test("un plan con otra cantidad de captions es de otro audio", () => {
  const plan = { captions: [{ text: "hola", startMs: 0, endMs: 4000 }] };
  assert.equal(planIsStale(plan, [{ text: "hola", startMs: 0, endMs: 4000 }, { text: "chau", startMs: 4000, endMs: 8000 }]), true);
});

test("un plan con la misma cantidad pero otro tiempo de palabra es de otro audio", () => {
  const plan = { captions: [{ text: "hola", startMs: 0, endMs: 4000 }] };
  assert.equal(planIsStale(plan, [{ text: "hola", startMs: 120, endMs: 4000 }]), true);
});

test("un plan sin captions no se puede validar y no se declara viejo", () => {
  assert.equal(planIsStale({}, [{ text: "hola", startMs: 0, endMs: 4000 }]), false);
  assert.equal(planIsStale({ captions: [] }, [{ text: "hola", startMs: 0, endMs: 4000 }]), true);
});

// S9: nada interrumpe el flujo narrativo con placas de capítulo. El prompt no las pide y el plan
// las descarta aunque el modelo igual las devuelva.
test("el prompt del plan no menciona tarjetas de capítulo", () => {
  const messages = buildPlanPrompt("Un guion cualquiera sobre el número tres.", 10, "cartoon");
  const prompt = messages.map((m) => m.content).join("\n\n");
  assert.doesNotMatch(prompt, /card/i);
});

// S11: el pack bíblico no ofrece relleno. Una cancha de fútbol y unas siluetas genéricas no son
// material bíblico ni salen del guion, así que el prompt no puede listarlos.
test("el prompt del pack bíblico no ofrece la cancha ni las siluetas de relleno", () => {
  const messages = buildPlanPrompt("Un guion bíblico sobre confiar a los hijos a Dios.", 10);
  const prompt = messages.map((m) => m.content).join("\n\n");
  assert.doesNotMatch(prompt, /\bfield\b/, "el decorado 'field' (cancha) no debe ofrecerse");
  assert.doesNotMatch(prompt, /\bshadows\b/, "el decorado 'shadows' no debe ofrecerse");
  assert.doesNotMatch(prompt, /\bshadow\b/, "el personaje 'shadow' no debe ofrecerse");
  assert.doesNotMatch(prompt, /\bcrowd\b/, "el personaje 'crowd' no debe ofrecerse");
});

// S11: armonía y esperanza con enfoque bíblico, y nada ajeno a la narración. La instrucción vive en
// el prompt; si alguien la borra, esto falla antes de que salga otro video fuera de tema.
test("el prompt del pack bíblico exige tema bíblico, armonía y esperanza, sin elementos ajenos", () => {
  const messages = buildPlanPrompt("Un guion bíblico sobre confiar a los hijos a Dios.", 10);
  const prompt = messages.map((m) => m.content).join("\n\n");
  assert.match(prompt, /bíblico/);
  assert.match(prompt, /armonía y esperanza/);
  assert.match(prompt, /ajeno a la narración/);
});

// Los planes viejos todavía piden la cancha y las siluetas. Reventar no sirve: el decorado
// desconocido se descarta y el personaje desconocido cae al primero del pack.
test("un plan con la cancha y las siluetas retiradas degrada sin romper", () => {
  const plan = validatePlan(
    {
      keywords: [],
      scenes: [
        {
          from: 0,
          to: 4,
          sky: "sunset",
          figure: { kind: "shadow", pose: "idle" },
          sets: [{ t: "field" }, { t: "shadows" }, { t: "mountain" }],
        },
      ],
    },
    duration,
  );
  assert.deepEqual(
    plan.scenes[0].sets.map((s) => s.t),
    ["mountain"],
  );
  assert.equal(plan.scenes[0].figures[0].kind, "elder");
});

// Lo que sobrevive del pack tiene que seguir funcionando igual que antes del retiro.
test("los personajes y decorados que sobreviven se siguen aceptando", () => {
  const plan = validatePlan(
    {
      keywords: [],
      scenes: [
        {
          from: 0,
          to: 2,
          sky: "sunset",
          figures: [
            { kind: "elder" },
            { kind: "jesus" },
            { kind: "noah" },
            { kind: "man" },
            { kind: "david" },
            { kind: "pedro" },
          ],
          sets: [{ t: "ark" }, { t: "mountain" }, { t: "tomb" }, { t: "temple" }],
        },
        { from: 2, to: 4, sky: "divine", figure: { kind: "man" }, sets: [{ t: "rainbow" }] },
      ],
    },
    duration,
  );
  assert.deepEqual(
    plan.scenes[0].figures.map((f) => f.kind),
    ["elder", "jesus", "noah", "man", "david", "pedro"],
  );
  assert.deepEqual(
    plan.scenes[0].sets.map((s) => s.t),
    ["ark", "mountain", "tomb", "temple"],
  );
  assert.deepEqual(
    plan.scenes[1].sets.map((s) => s.t),
    ["rainbow"],
  );
});

test("un plan con cards en la raíz los descarta sin romper", () => {
  const plan = validatePlan(
    {
      ...planWith([]),
      cards: [{ from: 0, to: 2, kicker: "capítulo 01", title: "Tres días" }],
    },
    duration,
    "cartoon",
  );
  assert.equal(Object.hasOwn(plan, "cards"), false, "se esperaba un plan sin cards");
});
