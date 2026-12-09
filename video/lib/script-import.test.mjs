/**
 * Tests del guion provisto por el usuario (S13/T24): normalización, validación y slug.
 *
 * El guion es la fuente de verdad: el import solo toca el espaciado, nunca el texto. Se valida antes
 * de escribir, así que un archivo rechazado no deja un `script.txt` a medias ni pisa el anterior.
 *
 * Ejecutar: node --test video/lib/script-import.test.mjs
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import {
  MIN_SCRIPT_WORDS,
  countWords,
  importScript,
  normalizeScript,
  readScriptFile,
  slugFromScriptFile,
  slugify,
} from "./script-import.mjs";

/** Guion bíblico de prueba: supera el mínimo con holgura. */
const GUION = [
  "El Señor es mi pastor; nada me faltará.",
  "En lugares de delicados pastos me hará descansar;",
  "junto a aguas de reposo me pastoreará.",
  "Confortará mi alma; me guiará por sendas de justicia por amor de su nombre.",
].join("\n\n");

/** Carpeta temporal fuera del árbol de trabajo, borrada al final del test. */
function scratch(t) {
  const dir = mkdtempSync(path.join(tmpdir(), "script-import-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const writeFixture = (dir, name, text) => {
  const file = path.join(dir, name);
  writeFileSync(file, text);
  return file;
};

test("normalizeScript unifica saltos, quita BOM y espacios finales, y colapsa líneas en blanco", () => {
  // Un guion pegado desde un procesador de texto: BOM, CRLF, líneas en blanco de más y espacios
  // finales. Nada de eso puede llegar a la voz ni al plan.
  const pegado =
    "\uFEFFGénesis 1:1\r\n\r\n\r\n\r\nEn el principio creó Dios los cielos.   \r\n\t\r\n" +
    "Y la tierra estaba desordenada.\n\n\n\n";

  assert.equal(
    normalizeScript(pegado),
    "Génesis 1:1\n\nEn el principio creó Dios los cielos.\n\nY la tierra estaba desordenada.",
  );
});

test("normalizeScript es idempotente", () => {
  const casos = [
    "\uFEFFuno\r\n\r\n\r\ndos   \r\n\r\n",
    "   \n\n\n   ",
    "Salmos 119:105\n\nLámpara es a mis pies tu palabra.",
    GUION,
  ];
  for (const caso of casos) {
    const una = normalizeScript(caso);
    assert.equal(normalizeScript(una), una);
  }
});

test("normalizeScript no reescribe el texto: solo el espaciado", () => {
  const versiculo = "«Lámpara es a mis pies tu palabra, y lumbrera a mi camino.» Salmos 119:105";
  assert.ok(normalizeScript(`x\r\n\r\n\r\n${versiculo}  \r\n`).includes(versiculo));
  // Las palabras son las mismas antes y después de normalizar.
  assert.equal(countWords(normalizeScript(GUION)), countWords(GUION));
});

test("countWords cuenta palabras separadas por saltos de línea y espacios", () => {
  assert.equal(countWords("uno dos\n\ntres   cuatro\tcinco"), 5);
  assert.equal(countWords("   \n\n "), 0);
});

test("un archivo vacío o solo con espacios se rechaza y no deja script.txt", (t) => {
  const dir = scratch(t);
  for (const [name, text] of [
    ["guion-vacio.txt", ""],
    ["guion-espacios.txt", " \n\t\r\n  \r\n"],
  ]) {
    const file = writeFixture(dir, name, text);
    assert.throws(
      () => importScript({ file, outDir: dir }),
      (err) => /vacío/.test(err.message) && /No se escribió nada/.test(err.message),
    );
    assert.equal(existsSync(path.join(dir, slugFromScriptFile(file))), false);
  }
});

test("un guion más corto que el mínimo se rechaza con el conteo y el mínimo", (t) => {
  const dir = scratch(t);
  const file = writeFixture(dir, "guion-corto.txt", "Hola mundo.\n");

  assert.throws(
    () => importScript({ file, outDir: dir }),
    (err) =>
      err.message.includes(String(countWords("Hola mundo."))) &&
      err.message.includes(String(MIN_SCRIPT_WORDS)) &&
      /No se escribió nada/.test(err.message),
  );
  assert.equal(existsSync(path.join(dir, "guion-corto")), false);
});

test("un guion rechazado no pisa el script.txt anterior", (t) => {
  const dir = scratch(t);
  const previo = path.join(dir, "mi-guion", "script.txt");
  mkdirSync(path.dirname(previo), { recursive: true });
  writeFileSync(previo, "guion anterior intacto\n");
  const file = writeFixture(dir, "guion-vacio.txt", "\r\n\r\n");

  assert.throws(() => importScript({ file, slug: "mi-guion", outDir: dir }), /vacío/);
  assert.equal(readFileSync(previo, "utf8"), "guion anterior intacto\n");
});

test("un archivo inexistente se rechaza sin escribir nada", (t) => {
  const dir = scratch(t);
  const file = path.join(dir, "no-existe.txt");

  assert.throws(
    () => importScript({ file, outDir: dir }),
    (err) => /No existe el archivo/.test(err.message),
  );
  assert.equal(existsSync(path.join(dir, "no-existe")), false);
});

test("readScriptFile devuelve el texto normalizado y su conteo de palabras", (t) => {
  const dir = scratch(t);
  const file = writeFixture(dir, "salmo.txt", `\uFEFF${GUION.replace(/\n/g, "\r\n")}\r\n\r\n\r\n`);

  const { text, words } = readScriptFile(file);
  assert.equal(text, normalizeScript(GUION));
  assert.equal(words, countWords(GUION));
  assert.ok(words >= MIN_SCRIPT_WORDS);
});

test("el slug sale del nombre del archivo, sin extensión y sin acentos", () => {
  assert.equal(slugFromScriptFile("/tmp/guiones/Jonás y el pez.txt"), "jonas-y-el-pez");
  assert.equal(slugFromScriptFile("/tmp/guiones/Salmos 91.md"), "salmos-91");
  assert.equal(slugFromScriptFile("guion.txt"), "guion");
});

test("un nombre de archivo sin letras ni números se rechaza pidiendo --slug", () => {
  assert.throws(() => slugFromScriptFile("/tmp/guiones/—.txt"), /--slug/);
});

test("importScript deriva el slug del archivo y escribe el guion normalizado", (t) => {
  const dir = scratch(t);
  const file = writeFixture(dir, "Jonás y el pez.txt", `${GUION}\r\n\r\n\r\n`);

  const r = importScript({ file, outDir: dir });
  assert.equal(r.slug, "jonas-y-el-pez");
  assert.equal(r.script, path.join(dir, "jonas-y-el-pez", "script.txt"));
  assert.equal(r.words, countWords(GUION));
  // Exactamente el texto normalizado con un salto final: ni una palabra de más ni de menos.
  assert.equal(readFileSync(r.script, "utf8"), `${normalizeScript(GUION)}\n`);
  assert.equal(r.text, normalizeScript(GUION));
});

test("--slug gana sobre el nombre del archivo", (t) => {
  const dir = scratch(t);
  const file = writeFixture(dir, "Jonás y el pez.txt", GUION);

  const r = importScript({ file, slug: "salmo-23", outDir: dir });
  assert.equal(r.slug, "salmo-23");
  assert.equal(r.script, path.join(dir, "salmo-23", "script.txt"));
  assert.equal(existsSync(path.join(dir, "jonas-y-el-pez")), false);
});

test("el slug explícito se normaliza y no puede escapar de out/", (t) => {
  const dir = scratch(t);
  const file = writeFixture(dir, "salmo.txt", GUION);

  const r = importScript({ file, slug: "Salmo 23 — David", outDir: dir });
  assert.equal(r.slug, "salmo-23-david");
  // Nada de `..` sobrevive al slugify, así que el archivo cae siempre dentro de out/.
  const fuera = importScript({ file, slug: "../escapes", outDir: dir });
  assert.equal(fuera.slug, "escapes");
  assert.equal(path.dirname(fuera.script), path.join(dir, "escapes"));
});

test("un slug explícito que queda vacío se rechaza", (t) => {
  const dir = scratch(t);
  const file = writeFixture(dir, "salmo.txt", GUION);

  assert.throws(() => importScript({ file, slug: "///", outDir: dir }), /slug/);
  assert.equal(existsSync(path.join(dir, "script.txt")), false);
});

test("slugify conserva el slug del flujo --topic (regresión)", () => {
  // Este slug es el que ya usa `video/out/` para el video existente: no puede cambiar.
  assert.equal(
    slugify("Jonás y los tres días dentro del pez"),
    "jonas-y-los-tres-dias-dentro-del-pez",
  );
  assert.equal(slugify("Matusalén y el diluvio"), "matusalen-y-el-diluvio");
  assert.equal(slugify("  Hola!!!  "), "hola");
  assert.equal(slugify("x".repeat(80)).length, 60);
});
