/**
 * Tests de la normalización del plan: la IA no puede romper el render con una forma inesperada.
 * Ejecutar: node --test video/lib/plan-build.test.mjs
 */
import assert from "node:assert/strict";
import test from "node:test";

import { buildPlanPrompt, planIsStale, validatePlan } from "./plan-build.mjs";
import { DEFAULT_PACK, PACK_NAMES, getPack } from "../packs.mjs";
import {
  ITEM_BAND,
  cutAtWord,
  explainerSceneLayout,
  activeChunkIndex,
  keywordFlags,
  kickerLabel,
  normWord,
  safeItemY,
  subjectInitials,
} from "../styles/explainer/layout.mjs";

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

// ---------- T15 / S8: pack explainer (la interfaz es el sujeto, no hay personas) ----------

const promptOf = (pack) =>
  buildPlanPrompt("Un guion cualquiera sobre pedir la carta.", 10, pack)
    .map((m) => m.content)
    .join("\n\n");

test("el pack explainer declara estilo, cielos, sujetos, poses, props y tema", () => {
  const pack = getPack("explainer");
  assert.equal(pack.name, "explainer");
  for (const key of ["label", "style", "themeHint", "skiesHint", "figuresHint", "posesHint", "setsHint"]) {
    assert.equal(typeof pack[key], "string", `${key} debe ser texto`);
    assert.ok(pack[key].trim().length > 0, `${key} no puede estar vacío`);
  }
  for (const key of ["skies", "figures", "poses", "sets"]) {
    assert.ok(Array.isArray(pack[key]) && pack[key].length > 0, `${key} debe ser una lista`);
    assert.equal(new Set(pack[key]).size, pack[key].length, `${key} no puede repetir piezas`);
  }
  assert.deepEqual(PACK_NAMES.sort(), ["cartoon", "explainer", "religion"]);
  // El pack nuevo no puede mover el default del pipeline.
  assert.equal(DEFAULT_PACK, "religion");
});

// Sin personas dibujadas: el sujeto es la interfaz. Los personajes de los otros packs no entran.
test("el pack explainer no reusa personajes ni escenarios de los otros packs", () => {
  const explainer = getPack("explainer");
  for (const other of ["religion", "cartoon"]) {
    const pack = getPack(other);
    for (const kind of pack.figures) {
      assert.ok(!explainer.figures.includes(kind), `"${kind}" es un personaje de ${other}`);
    }
    for (const set of pack.sets) {
      assert.ok(!explainer.sets.includes(set), `"${set}" es un decorado de ${other}`);
    }
  }
  // Tampoco comparte los nombres de cielo de la narrativa ilustrada.
  for (const sky of ["sunset", "storm", "divine", "day", "room"]) {
    assert.ok(!explainer.skies.includes(sky), `"${sky}" es un cielo de otro pack`);
  }
});

// El pack tiene que poder cumplir la compuerta: con escala 1.5 y el ancho de figura que usa
// qc.mjs (110 px de medio ancho), cada x del recuadro queda dentro del cuadro con margen.
test("el figureBox del pack explainer deja las figuras dentro del cuadro", () => {
  const { x, y } = getPack("explainer").figureBox;
  const HALF = 110 * 1.5;
  const EDGE = 20;
  assert.ok(x[0] >= EDGE + HALF, `x mínimo ${x[0]} sale del cuadro`);
  assert.ok(x[1] <= 1080 - EDGE - HALF, `x máximo ${x[1]} sale del cuadro`);
  assert.ok(y[0] < y[1] && y[0] >= 800 && y[1] <= 1600, "la banda vertical no es usable");
});

test("el prompt del pack explainer ofrece solo sus propias piezas", () => {
  const pack = getPack("explainer");
  const prompt = promptOf("explainer");
  for (const piece of [...pack.skies, ...pack.figures, ...pack.poses, ...pack.sets]) {
    assert.match(prompt, new RegExp(`\\b${piece}\\b`), `falta "${piece}" en el prompt`);
  }
  for (const sky of ["sunset", "storm", "divine", "day", "room"]) {
    assert.doesNotMatch(prompt, new RegExp(`"${sky}"`), `el prompt ofrece el cielo "${sky}"`);
  }
  assert.doesNotMatch(prompt, /\bark\b/, "el prompt no puede ofrecer decorados bíblicos");
  assert.doesNotMatch(prompt, /\bchibi\b|\bhero\b/, "el prompt no puede ofrecer personajes");
});

// El kicker de sección es parte del look: pide uno por escena, sin numerar, y lo pide solo a este
// pack para que los otros dos prompts no se muevan.
test("solo el prompt del pack explainer pide el kicker de sección", () => {
  const explainer = promptOf("explainer");
  assert.match(explainer, /"kicker"/);
  assert.match(explainer, /ESCANEA/);
  // El ejemplo tiene que mostrarlo por escena: si va en la raíz, el modelo lo copia mal y el
  // video sale sin kicker (pasó en la primera corrida del smoke).
  const example = explainer.slice(explainer.indexOf("Formato exacto:") + 15).trim();
  const parsed = JSON.parse(example);
  assert.equal(parsed.keywords.length, 2);
  assert.equal(parsed.scenes[0].kicker, "ESCANEA");
  assert.doesNotMatch(promptOf("religion"), /kicker/i);
  assert.doesNotMatch(promptOf("cartoon"), /kicker/i);
});

test("el prompt sin pack es el del default y no menciona el pack nuevo", () => {
  assert.equal(
    buildPlanPrompt("guion", 10).map((m) => m.content).join("\n"),
    buildPlanPrompt("guion", 10, DEFAULT_PACK).map((m) => m.content).join("\n"),
  );
  for (const pack of ["religion", "cartoon"]) {
    const prompt = promptOf(pack);
    assert.doesNotMatch(prompt, /\bexplainer\b/);
    assert.doesNotMatch(prompt, /\bphone\b|\bdashboard\b/);
  }
});

test("un plan del pack explainer acepta sus sujetos y props y descarta los ajenos", () => {
  const plan = validatePlan(
    {
      keywords: [],
      scenes: [
        {
          from: 0,
          to: 4,
          sky: "amber",
          kicker: "  escanea  ",
          figures: [{ kind: "ring", pose: "scan", x: 540, y: 1400 }],
          sets: [{ t: "qr" }, { t: "ark" }, { t: "dashboard" }],
        },
      ],
    },
    duration,
    "explainer",
  );
  assert.equal(plan.scenes[0].sky, "amber");
  assert.equal(plan.scenes[0].kicker, "escanea");
  assert.deepEqual(
    plan.scenes[0].figures.map((f) => [f.kind, f.pose]),
    [["ring", "scan"]],
  );
  assert.deepEqual(
    plan.scenes[0].sets.map((s) => s.t),
    ["qr", "dashboard"],
  );
});

// El kicker es del pack que lo declara: en los otros dos el plan queda igual que antes.
test("el kicker se descarta en los packs que no lo declaran", () => {
  const plan = validatePlan(
    {
      keywords: [],
      scenes: [{ from: 0, to: 4, sky: "day", kicker: "ESCANEA", figure: { kind: "hero" } }],
    },
    duration,
    "cartoon",
  );
  assert.equal(Object.hasOwn(plan.scenes[0], "kicker"), false);
});

test("un sujeto desconocido cae al primero del pack explainer", () => {
  const plan = validatePlan(
    {
      keywords: [],
      scenes: [{ from: 0, to: 4, sky: "ink", figure: { kind: "elder", pose: "pray" } }],
    },
    duration,
    "explainer",
  );
  assert.deepEqual(
    [plan.scenes[0].figures[0].kind, plan.scenes[0].figures[0].pose],
    ["phone", "idle"],
  );
});

// ---------- Helpers puros del pack (kicker, palabras clave, banda de elementos) ----------

test("el kicker se numera con dos dígitos y se pone en mayúsculas", () => {
  assert.deepEqual(kickerLabel(0, "escanea"), { num: "01", text: "ESCANEA" });
  assert.deepEqual(kickerLabel(9, "  qué pido "), { num: "10", text: "QUÉ PIDO" });
  assert.equal(kickerLabel(0, "").text, "");
  assert.equal(kickerLabel(0, "   ").num, "01");
});

test("las palabras clave se reconocen sin tildes, mayúsculas ni puntuación", () => {
  assert.equal(normWord("Mesa."), "mesa");
  assert.equal(normWord("¿Qué?"), "que");
  assert.equal(normWord("MENÚ"), "menu");
  assert.deepEqual(
    keywordFlags(["Mesa", "5", "y", "menú."], ["mesa", "MENÚ"]),
    [true, false, false, true],
  );
});

test("el bloque de subtítulos activo es el que contiene el instante", () => {
  const chunks = [
    { start: 0, end: 900 },
    { start: 900, end: 1800 },
    { start: 1800, end: 2600 },
  ];
  assert.equal(activeChunkIndex(chunks, -200), -1);
  assert.equal(activeChunkIndex(chunks, 0), 0);
  assert.equal(activeChunkIndex(chunks, 1000), 1);
  assert.equal(activeChunkIndex(chunks, 2500), 2);
  assert.equal(activeChunkIndex(chunks, 9000), -1);
  assert.equal(activeChunkIndex([], 100), -1);
});

// En este pack los subtítulos van abajo: los elementos gráficos nunca pueden caer ahí.
test("los elementos gráficos del pack explainer se quedan fuera de la banda de subtítulos", () => {
  assert.ok(ITEM_BAND.bottom <= 1300, "la banda no puede invadir los subtítulos de abajo");
  assert.equal(safeItemY(undefined, 900), 900);
  assert.equal(safeItemY(1600, 900), ITEM_BAND.bottom);
  assert.equal(safeItemY(200, 900), ITEM_BAND.top);
  assert.equal(safeItemY(1000, 900), 1000);
});

// T20: los mockups del pack explicativo dejan de dibujar barras de relleno. Las palabras tienen que
// venir del guion, así que el contrato arranca en el plan: el prompt las pide y la normalización las
// conserva. Sin esto, `subjects.tsx` sólo podría inventar texto, que es justo lo que S11 prohíbe.
test("el prompt del pack explicativo pide las palabras reales del mockup", () => {
  const messages = buildPlanPrompt("Un guion sobre pedir delivery.", 10, "explainer");
  const prompt = messages.map((m) => m.content).join("\n\n");
  assert.match(prompt, /"title"/);
  assert.match(prompt, /"rows"/);
  assert.match(prompt, /del guion/);
});

test("el plan del pack explicativo conserva las palabras del mockup", () => {
  const plan = validatePlan(
    {
      keywords: [],
      scenes: [
        {
          from: 0,
          to: 4,
          sky: "night",
          figure: {
            kind: "phone",
            pose: "idle",
            title: "  Pedido  ",
            rows: ["Milanesa napolitana", "  Lo de Moni  ", "", "fila tres", "fila cuatro", "fila cinco"],
          },
        },
      ],
    },
    duration,
    "explainer",
  );
  const f = plan.scenes[0].figures[0];
  assert.equal(f.title, "Pedido");
  // «Milanesa napolitana» no entra en el renglón: se corta en la palabra, no por la mitad.
  assert.deepEqual(f.rows, ["Milanesa", "Lo de Moni", "fila tres", "fila cuatro"]);
});

test("un renglón que no entra se corta en el límite de palabra, no por la mitad", () => {
  assert.equal(cutAtWord("Milanesa napolitana", 16), "Milanesa");
  assert.equal(cutAtWord("Flan casero", 16), "Flan casero");
  assert.equal(cutAtWord("Napolitana", 16), "Napolitana");
});

test("un renglón larguísimo se recorta en vez de salirse de la pantalla", () => {
  const plan = validatePlan(
    {
      keywords: [],
      scenes: [
        {
          from: 0,
          to: 4,
          sky: "night",
          figure: { kind: "phone", pose: "idle", rows: ["x".repeat(200)] },
        },
      ],
    },
    duration,
    "explainer",
  );
  assert.equal(plan.scenes[0].figures[0].rows[0].length, 16);
});

test("el pack bíblico descarta las palabras de mockup: son personas, no pantallas", () => {
  const plan = validatePlan(
    {
      keywords: [],
      scenes: [
        {
          from: 0,
          to: 4,
          sky: "sunset",
          figure: { kind: "elder", pose: "idle", title: "Pedido", rows: ["Uno"] },
        },
      ],
    },
    duration,
  );
  const f = plan.scenes[0].figures[0];
  assert.equal(f.title, undefined);
  assert.equal(f.rows, undefined);
});

// T22: el texto del plan no puede pisar el mockup. Es geometría, no criterio del modelo: si la escena
// tiene sujeto de interfaz y texto, el mockup baja y el texto se queda en la franja de arriba.
test("con mockup y texto, el texto va arriba y el mockup abajo", () => {
  const l = explainerSceneLayout({ items: [{ t: "name", text: "PEDIDO" }], hasSubject: true });
  assert.deepEqual(l.band, { top: 190, bottom: 430 });
  assert.ok(l.subjectY > ITEM_BAND.bottom, "el mockup tiene que despejar la franja del texto");
  assert.ok(l.subjectY - 880 > l.band.bottom, "el alto del celular no puede invadir el texto");
});

test("sin texto, o sin mockup, se mantiene el reparto de siempre", () => {
  assert.deepEqual(explainerSceneLayout({ items: [], hasSubject: true }), {
    subjectY: 1400,
    band: ITEM_BAND,
  });
  assert.deepEqual(explainerSceneLayout({ items: [{ t: "name", text: "X" }], hasSubject: false }), {
    subjectY: 1400,
    band: ITEM_BAND,
  });
});

test("un elemento numérico no fuerza el reparto: sólo el texto ocupa franja", () => {
  const l = explainerSceneLayout({ items: [{ t: "counter", value: "3" }], hasSubject: true });
  assert.deepEqual(l.band, ITEM_BAND);
});

// El default de un elemento también es una posición: si la escena cambió de franja, el default no
// puede quedarse en la de siempre. Sin esto, el titular se dibujaba sobre el mockup aunque el
// reparto le hubiera dado la franja de arriba.
test("el default de un elemento también respeta la banda de la escena", () => {
  assert.equal(safeItemY(undefined, 760, { top: 190, bottom: 430 }), 430);
  assert.equal(safeItemY(undefined, 100, { top: 190, bottom: 430 }), 190);
  assert.equal(safeItemY(1200, 760, { top: 190, bottom: 430 }), 430);
  assert.equal(safeItemY(undefined, 760), 760);
});

// T21: el sujeto tiene que significar algo. La miniatura de cada fila pasa de degradado genérico a
// las iniciales de la palabra que etiqueta; las partículas no cuentan.
test("la miniatura lleva las iniciales de la palabra, sin partículas", () => {
  assert.equal(subjectInitials("Milanesa"), "M");
  assert.equal(subjectInitials("Lo de Moni"), "LM");
  assert.equal(subjectInitials("Empanada de carne"), "EC");
  assert.equal(subjectInitials("de la"), "");
  assert.equal(subjectInitials(""), "");
});
