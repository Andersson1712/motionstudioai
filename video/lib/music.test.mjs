import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BARS,
  BEATS_PER_BAR,
  BELL_LENGTH,
  BPM,
  CHORDS,
  DEFAULT_MUSIC,
  LOOP_SAMPLES,
  LOOP_SECONDS,
  PEAK_TARGET,
  SAMPLE_RATE,
  SAMPLES_PER_BAR,
  SAMPLES_PER_BEAT,
  TRACK_FILE,
  bellEnvelope,
  buildTrack,
  foldTail,
  hz,
  padEnvelope,
  renderLoop,
} from "./music.mjs";
import { DEFAULT_PACK, PACKS } from "../packs.mjs";

/** Lee el encabezado RIFF de un WAV PCM 16 y sus datos, sin depender del sintetizador. */
function parseWav(bytes) {
  const str = (o, n) => bytes.subarray(o, o + n).toString("latin1");
  return {
    riff: str(0, 4),
    wave: str(8, 4),
    format: bytes.readUInt16LE(20),
    channels: bytes.readUInt16LE(22),
    sampleRate: bytes.readUInt32LE(24),
    bits: bytes.readUInt16LE(34),
    dataTag: str(36, 4),
    dataBytes: bytes.readUInt32LE(40),
  };
}

/** Muestras PCM 16 del bloque de datos. */
function pcm16(bytes) {
  const out = new Int16Array(bytes.readUInt32LE(40) / 2);
  for (let i = 0; i < out.length; i++) out[i] = bytes.readInt16LE(44 + i * 2);
  return out;
}

const rms = (s) => Math.sqrt(s.reduce((a, v) => a + v * v, 0) / s.length);
const dB = (x) => 20 * Math.log10(x);

// La pista se renderiza una sola vez para todos los tests que la miran por dentro.
let cached = null;
const track = () => (cached ??= buildTrack());

test("el plan armónico es la progresión documentada (vi–IV–I–V(sus4) en Re mayor)", () => {
  // S12: nostálgica pero con esperanza. El relativo menor abre, el IV sube, el I es casa y el V
  // queda suspendido (sin la tercera que pediría resolver), así que la vuelta al vi no suena triste.
  assert.equal(CHORDS.length, BARS);
  assert.deepEqual(
    CHORDS.map((c) => c.name),
    [
      "Bm(add9)",
      "G(add9)",
      "D(add9)",
      "Asus4",
      "Bm(add9)",
      "G(add9)",
      "D(add9)",
      "D(add9)",
    ],
  );
  assert.deepEqual(
    CHORDS.map((c) => c.degree),
    ["vi", "IV", "I", "V", "vi", "IV", "I", "I"],
  );

  // Cada acorde suena lo que dice ser: fundamental, quinta, y el color que lo declara.
  const pitchClasses = (notes) => [...new Set(notes.map((n) => n % 12))].sort((a, b) => a - b);
  assert.deepEqual(pitchClasses(CHORDS[0].notes), [1, 2, 6, 11]); // B D F# C# (novena)
  assert.deepEqual(pitchClasses(CHORDS[1].notes), [2, 7, 9, 11]); // G B D A (novena)
  assert.deepEqual(pitchClasses(CHORDS[2].notes), [2, 4, 6, 9]); // D F# A E (novena)
  assert.deepEqual(pitchClasses(CHORDS[3].notes), [2, 4, 9]); // A D E (sus4, sin C#)

  // La novena y el sus están de verdad en la voztura; sin ellos el acorde sería un acorde pelado.
  assert.ok(CHORDS[0].notes.some((n) => n % 12 === 1), "Bm(add9) lleva la novena (C#)");
  assert.ok(CHORDS[1].notes.some((n) => n % 12 === 9), "G(add9) lleva la novena (A)");
  assert.ok(CHORDS[2].notes.some((n) => n % 12 === 4), "D(add9) lleva la novena (E)");
  assert.ok(!CHORDS[3].notes.some((n) => n % 12 === 1), "Asus4 no lleva la tercera mayor");

  // Nada grave por debajo de 98 Hz: el pedal de los videos es la voz, no la música.
  for (const chord of CHORDS) {
    assert.ok(Math.min(...chord.notes) >= 40, `${chord.name} no baja de la zona de barro`);
  }
});

test("cada campana es una nota del acorde de su compás", () => {
  for (const chord of CHORDS) {
    const tones = new Set(chord.notes.map((n) => n % 12));
    for (const bell of chord.bells) {
      assert.ok(tones.has(bell % 12), `${chord.name}: la campana ${bell} no es del acorde`);
      assert.ok(bell > Math.max(...chord.notes), "las campanas van por encima del pad");
    }
  }
});

test("el tempo y el largo del loop son exactos: 63 BPM, 1.344.000 muestras", () => {
  assert.equal(BPM, 63);
  assert.equal(BEATS_PER_BAR, 4);
  assert.equal(SAMPLES_PER_BEAT, 42_000); // 44100 * 60 / 63, entero: la costura no cae a mitad de muestra
  assert.equal(SAMPLES_PER_BAR, 168_000);
  assert.equal(LOOP_SAMPLES, 1_344_000);
  assert.equal(LOOP_SECONDS, LOOP_SAMPLES / SAMPLE_RATE);
  assert.ok(Math.abs(LOOP_SECONDS - 30.48) < 0.01);
  assert.equal(LOOP_SAMPLES % SAMPLES_PER_BAR, 0, "el loop son compases enteros");
});

test("dos corridas dan exactamente los mismos bytes", () => {
  const a = buildTrack().bytes;
  const b = buildTrack().bytes;
  assert.deepEqual(a, b);
});

test("el WAV declara 44100 Hz, un canal y 16 bits, con la duración pedida", () => {
  const head = parseWav(track().bytes);
  assert.equal(head.riff, "RIFF");
  assert.equal(head.wave, "WAVE");
  assert.equal(head.format, 1); // PCM
  assert.equal(head.channels, 1);
  assert.equal(head.sampleRate, SAMPLE_RATE);
  assert.equal(head.sampleRate, 44_100);
  assert.equal(head.bits, 16);
  assert.equal(head.dataTag, "data");
  assert.equal(head.dataBytes, LOOP_SAMPLES * 2);
  assert.equal(track().seconds, LOOP_SAMPLES / SAMPLE_RATE);
});

test("ninguna muestra recorta la escala completa y queda cabeza para la voz", () => {
  const { samples, bytes } = track();
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  assert.ok(peak <= 1, `el pico flotante ${peak} se sale de escala`);
  assert.ok(peak > 0.5, "el pico no puede ser tímido o la pista queda casi muda");
  assert.ok(Math.abs(peak - PEAK_TARGET) < 0.02, `el pico se normaliza a ${PEAK_TARGET}`);

  // Ningún sample toca el techo de 16 bits (eso sería recorte audible).
  const ints = pcm16(bytes);
  let intPeak = 0;
  for (let i = 0; i < ints.length; i++) intPeak = Math.max(intPeak, Math.abs(ints[i]));
  assert.ok(intPeak < 32_000, `pico PCM ${intPeak}: hay recorte`);
  assert.ok(Math.abs(intPeak - PEAK_TARGET * 32_767) < 200, "el pico PCM coincide con el flotante");

  // Nada de silencio, y con el volumen del plan queda claramente debajo de la narración.
  const level = dB(rms(samples));
  assert.ok(level > -30, `RMS ${level.toFixed(1)} dBFS: la pista es demasiado débil`);
  assert.ok(level < -8, `RMS ${level.toFixed(1)} dBFS: la pista es demasiado fuerte`);
  const underNarration = level + dB(DEFAULT_MUSIC.vol);
  assert.ok(underNarration < -30, `RMS ${underNarration.toFixed(1)} dBFS no deja lugar a la voz`);
  assert.ok(underNarration > -60, `RMS ${underNarration.toFixed(1)} dBFS: la música no se oiría`);
});

test("la costura del loop es continua: la última muestra sigue a la primera", () => {
  const { samples } = track();
  const n = samples.length;
  let maxInterior = 0;
  for (let i = 1; i < n; i++) {
    const d = Math.abs(samples[i] - samples[i - 1]);
    if (d > maxInterior) maxInterior = d;
  }
  const seam = Math.abs(samples[0] - samples[n - 1]);
  assert.ok(
    seam <= maxInterior,
    `salto en la costura ${seam.toFixed(5)} > salto máximo interno ${maxInterior.toFixed(5)}`,
  );
  // El salto de la costura tiene que parecerse a la pendiente que la rodea: si hubiera un escalón
  // de verdad, sería mucho más grande que el paso de las muestras vecinas.
  const around = Math.max(
    Math.abs(samples[1] - samples[0]),
    Math.abs(samples[n - 1] - samples[n - 2]),
  );
  assert.ok(
    seam <= around * 3 + 1e-4,
    `la costura (${seam.toFixed(5)}) no sigue la pendiente local (${around.toFixed(5)})`,
  );
  // El loop no arranca en silencio: si arrancara, el arranque de cada vuelta sonaría a hueco.
  const head = rms(Array.from(samples.subarray(0, SAMPLE_RATE / 10)));
  const body = rms(Array.from(samples.subarray(SAMPLE_RATE * 10, SAMPLE_RATE * 10.1)));
  assert.ok(head > body * 0.4, "la cabeza del loop no es un hueco");
});

test("el empalme del loop suma la cola de la reverb al inicio", () => {
  const folded = foldTail(Float32Array.from([1, 2, 3, 4, 5, 6, 7]), 4);
  assert.deepEqual(Array.from(folded), [1 + 5, 2 + 6, 3 + 7, 4]);
});

test("el empalme es estable: renderizar el mismo loop corto da el mismo resultado", () => {
  const a = renderLoop({ bars: 2 });
  const b = renderLoop({ bars: 2 });
  assert.deepEqual(a, b);
  assert.equal(a.length, SAMPLES_PER_BAR * 2);
  let maxInterior = 0;
  for (let i = 1; i < a.length; i++) {
    maxInterior = Math.max(maxInterior, Math.abs(a[i] - a[i - 1]));
  }
  const seam = Math.abs(a[0] - a[a.length - 1]);
  assert.ok(seam <= maxInterior, "el loop corto también cierra sin salto");
});

test("el sobre del pad y el de la campana son continuos y no dejan clics", () => {
  // El sobre trabaja en muestras, igual que el render.
  const len = 4 * SAMPLE_RATE;
  const env = { attack: Math.round(1.1 * SAMPLE_RATE), release: Math.round(1.9 * SAMPLE_RATE) };
  assert.equal(padEnvelope(-1, len, env), 0);
  assert.equal(padEnvelope(0, len, env), 0);
  assert.equal(padEnvelope(len, len, env), 0);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const v = padEnvelope(i, len, env);
    assert.ok(v >= 0 && v <= 1, `sobre fuera de rango en ${i}`);
    assert.ok(Math.abs(v - prev) < 0.01, `el sobre salta en ${i}`);
    prev = v;
  }
  assert.ok(padEnvelope(len / 2, len, env) === 1, "el pad sostiene en el medio");

  assert.equal(bellEnvelope(-1), 0);
  assert.ok(bellEnvelope(0) === 0, "la campana entra desde cero");
  assert.ok(bellEnvelope(0.021) > 0.9, "la campana llega rápido al pico");
  assert.ok(bellEnvelope(1) > 0.5, "a un segundo todavía está sonando, como una campana");
  assert.equal(bellEnvelope(BELL_LENGTH), 0, "la campana se apaga en cero, sin cortarse");
  let jump = 0;
  for (let i = 1; i < BELL_LENGTH * 1000; i++) {
    jump = Math.max(jump, Math.abs(bellEnvelope(i / 1000) - bellEnvelope((i - 1) / 1000)));
  }
  assert.ok(jump < 0.1, `la campana no tiene escalones (salto máximo ${jump.toFixed(3)})`);
});

test("el lecho respira despacio: ningún cambio de acorde da un salto de nivel", () => {
  // "Sin swells de golpe": el colchón sube y baja, pero nunca en escalón ni bombeando por compás.
  const { samples } = track();
  const w = Math.round(SAMPLES_PER_BAR / 8);
  const levels = [];
  for (let i = 0; i + w <= samples.length; i += w) {
    let sum = 0;
    for (let k = 0; k < w; k++) sum += samples[i + k] * samples[i + k];
    levels.push(dB(Math.sqrt(sum / w)));
  }
  for (let i = 1; i < levels.length; i++) {
    const step = Math.abs(levels[i] - levels[i - 1]);
    assert.ok(
      step < 3,
      `salto de ${step.toFixed(1)} dB entre los tramos ${i - 1} y ${i} (${levels[i - 1].toFixed(1)} → ${levels[i].toFixed(1)} dBFS)`,
    );
  }
  const spread = Math.max(...levels) - Math.min(...levels);
  assert.ok(spread < 8, `la dinámica se mueve ${spread.toFixed(1)} dB en total: demasiado para un colchón`);
});

test("solo el pack bíblico estrena lecho: los otros dos siguen iguales", () => {
  // El cambio es de audio y nada más: cartoon y explainer conservan lo que ya tenían.
  assert.equal(DEFAULT_PACK, "religion");
  assert.deepEqual(PACKS.religion.music, DEFAULT_MUSIC);
  assert.deepEqual(PACKS.cartoon.music, { src: "m_night", vol: 0.06 });
  assert.deepEqual(PACKS.explainer.music, { src: "m_night", vol: 0.06 });
});

test("la pista es la misma para todos los videos y se guarda en public/music", () => {
  // S12: "esta sea la pista que acompañe a los videos" → un solo nombre, un solo volumen.
  assert.equal(TRACK_FILE, "music/celestial");
  assert.deepEqual(DEFAULT_MUSIC, { src: "music/celestial", vol: 0.06 });
  assert.ok(hz(69) === 440);
});
