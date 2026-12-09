/**
 * Guion provisto por el usuario (S13/T24).
 *
 * El usuario pega su guion —contenido bíblico en este caso— y el video se arma a partir de ese texto:
 * la voz lo lee tal cual, los tiempos por palabra salen de esa voz y las escenas se planean sobre él.
 * Nadie reescribe, resume ni parafrasea el guion: acá solo se normaliza el **espaciado** (BOM, saltos
 * de línea, espacios finales, líneas en blanco de más) y se valida que alcance para un video.
 *
 * Todo se valida **antes** de escribir, así que un archivo rechazado no deja un `script.txt`
 * parcial ni pisa el de una corrida anterior.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * Mínimo de palabras para aceptar un guion.
 *
 * A ~150 palabras por minuto (la velocidad que ya asume el prompt del guion) 25 palabras son ~10 s
 * de voz: por debajo de eso ElevenLabs devuelve una alineación con dos o tres frases, el plan no
 * puede partir el audio en escenas con sentido y la compuerta `timeline-end`/`duration-mismatch`
 * solo puede fallar. Es un piso de cordura, no un objetivo: los guiones bíblicos reales pasan de
 * largo (el de Jonás tenía 171 palabras).
 */
export const MIN_SCRIPT_WORDS = 25;

/**
 * Slug de carpeta: minúsculas, sin acentos, solo `a-z0-9` unidos por `-`, hasta 60 caracteres.
 * Es la misma regla que usa `--topic` desde el principio, así que `video/out/` no cambia de nombres.
 */
export function slugify(s) {
  return String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

/**
 * Normaliza el espaciado del guion sin tocar una sola palabra:
 * - quita el BOM que agrega el portapapeles/editor,
 * - convierte CRLF y CR a LF,
 * - convierte el espacio duro (U+00A0) en espacio común,
 * - quita los espacios y tabuladores al final de cada línea (incluye las líneas en blanco),
 * - colapsa tres o más saltos seguidos a una sola línea en blanco,
 * - recorta el inicio y el final.
 */
export function normalizeScript(raw) {
  return String(raw)
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Palabras del guion; el mismo conteo que usa `script` para estimar la duración de la voz. */
export const countWords = (text) => String(text).split(/\s+/).filter(Boolean).length;

/** Slug derivado del nombre del archivo, sin extensión (ej. `Jonás y el pez.txt` → `jonas-y-el-pez`). */
export function slugFromScriptFile(file) {
  const base = path.basename(file, path.extname(file));
  const slug = slugify(base);
  if (!slug)
    throw new Error(
      `No se pudo derivar el slug de "${path.basename(file)}": el nombre no tiene letras ni ` +
        `números con las que armar la carpeta. Pasá --slug para elegirlo vos.`,
    );
  return slug;
}

/** Lee el guion del archivo y devuelve `{ text, words }` ya normalizado. No escribe nada. */
export function readScriptFile(file) {
  const abs = path.resolve(file);
  if (!existsSync(abs))
    throw new Error(`No existe el archivo ${file}. Revisá la ruta y volvé a correr el comando.`);
  if (!statSync(abs).isFile())
    throw new Error(`${file} no es un archivo: pasá la ruta del guion en texto plano.`);

  const text = normalizeScript(readFileSync(abs, "utf8"));
  const words = countWords(text);
  if (!text)
    throw new Error(
      `El guion ${file} está vacío (no tiene texto). No se escribió nada: ` +
        `pegá el guion en el archivo y volvé a correr el comando.`,
    );
  if (words < MIN_SCRIPT_WORDS)
    throw new Error(
      `El guion ${file} tiene ${words} palabra(s) y el mínimo es ${MIN_SCRIPT_WORDS}: ` +
        `con menos no alcanza para armar un video (son ~10 s de voz y una sola escena). ` +
        `No se escribió nada.`,
    );
  return { text, words };
}

/**
 * Importa el guion del usuario a `outDir/<slug>/script.txt`.
 *
 * - `slug` explícito gana sobre el nombre del archivo, y se normaliza igual (nunca puede escapar de
 *   `outDir`); sin `slug`, se deriva del nombre del archivo.
 * - Valida y normaliza primero, y recién después crea la carpeta y escribe.
 * - Escribe el texto normalizado con un único salto de línea final, igual que el guion generado.
 *
 * Devuelve `{ slug, script, text, words }`, con la ruta absoluta del `script.txt`.
 */
export function importScript({ file, slug, outDir }) {
  const resolved =
    slug === undefined || slug === null || slug === ""
      ? slugFromScriptFile(file)
      : slugify(slug);
  if (!resolved)
    throw new Error(
      `El slug "${slug}" quedó vacío después de normalizarlo. Usá letras o números (a-z, 0-9).`,
    );

  const { text, words } = readScriptFile(file);
  const script = path.join(outDir, resolved, "script.txt");
  mkdirSync(path.dirname(script), { recursive: true });
  writeFileSync(script, `${text}\n`);
  return { slug: resolved, script, text, words };
}
