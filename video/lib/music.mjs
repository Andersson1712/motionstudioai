/**
 * Pista musical propia del proyecto: piano de fieltro, corta y arpegiada, celestial, nostálgica y
 * con esperanza (S12 y S14).
 *
 * Todo se sintetiza muestra por muestra en Node: no hay servicios de audio, ni claves, ni descargas.
 * El generador es determinista (sin azar salvo una semilla fija), así que dos corridas dan los
 * mismos bytes y el WAV puede regenerarse en cualquier momento.
 *
 * Idea musical (S14 reemplaza el carácter de S12 sin cambiar su intención):
 * - 63 BPM, 4/4, 8 compases (30,476 s exactos). A 44100 Hz el pulso son 42.000 muestras justas, así
 *   que el loop dura un número entero de muestras y la costura no cae a mitad de muestra.
 * - Re mayor: vi–IV–I–V(sus4) | vi–IV–I–I con voces add9 y sus4. El relativo menor abre con
 *   nostalgia, el IV sube, el I es casa y el V queda suspendido (sin la tercera) para que la vuelta
 *   al vi no se sienta triste sino abierta. El color es de S12; lo que cambia es cómo se toca.
 * - Instrumento: piano de fieltro sintetizado, no pad. Martillo de 8 ms, decadencia exponencial
 *   (sin sostenido), parciales estirados por la rigidez de la cuerda, agudos que mueren antes que la
 *   fundamental y dos cuerdas apenas desafinadas por nota para el batido lento. El fieltro es a
 *   propósito: un piano brillante pelea con la voz en los 2–5 kHz; el fieltro deja la voz adelante.
 * - Textura: el bajo entra solo, el acorde se arpega (roll de la mano izquierda) y una figura de
 *   corcheas lleva el resto del compás. Ninguna tecla se mantiene más de un pulso (0,952 s) y
 *   ninguna nota, con su cola de pedal, pasa de `NOTE_SECONDS` (1,5 s): medio compás son 1,905 s.
 * - Costura: con notas cortas el cierre deja de ser solo continuo y pasa a ser musical. La última
 *   nota del compás 8 (D(add9)) es F#, que es la quinta de Bm(add9): se toca al final del compás,
 *   su cola cruza la costura y entra como quinta del acorde nuevo, así la vuelta se escucha como
 *   pregunta y respuesta y no como un corte. La cola se envuelve al inicio (`foldTail`), así que
 *   tampoco hay escalón de muestra.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

export const SAMPLE_RATE = 44100;
export const BPM = 63;
export const BEATS_PER_BAR = 4;
export const BARS = 8;
export const SAMPLES_PER_BEAT = (SAMPLE_RATE * 60) / BPM; // 42.000 exactas
export const SAMPLES_PER_BAR = SAMPLES_PER_BEAT * BEATS_PER_BAR; // 168.000
export const LOOP_SAMPLES = SAMPLES_PER_BAR * BARS; // 1.344.000
export const LOOP_SECONDS = LOOP_SAMPLES / SAMPLE_RATE;

/** Nombre de la pista dentro de `public/`, sin extensión (misma convención que los SFX). */
export const TRACK_FILE = "music/celestial";
/** Lo que pone el plan en cada video: misma pista, mismo volumen bajo. */
export const DEFAULT_MUSIC = { src: TRACK_FILE, vol: 0.06 };
/** Techo al que se normaliza la pista: -3,1 dBFS; con `vol: 0.06` queda a -27 dBFS de pico. */
export const PEAK_TARGET = 0.7;
/** Semilla de la variación de velocidad y del ruido del martillo: fija, reproducible byte a byte. */
export const NOISE_SEED = 12;

/** MIDI → Hz (La 4 = 69 = 440 Hz). */
export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

const BEAT_SECONDS = 60 / BPM;
const BAR_SECONDS = (SAMPLES_PER_BAR / SAMPLE_RATE);

/**
 * Progresión documentada. `notes` son las notas MIDI del acorde (nada por debajo de G2 = 98 Hz, para
 * no ensuciar la voz) y `degree` el grado en Re mayor. La armonía se toca, no se sostiene.
 */
export const CHORDS = [
  { name: "Bm(add9)", degree: "vi", notes: [47, 54, 62, 73] },
  { name: "G(add9)", degree: "IV", notes: [43, 50, 59, 69] },
  { name: "D(add9)", degree: "I", notes: [50, 57, 64, 66] },
  { name: "Asus4", degree: "V", notes: [45, 52, 57, 62] },
  { name: "Bm(add9)", degree: "vi", notes: [47, 54, 62, 73] },
  { name: "G(add9)", degree: "IV", notes: [43, 50, 59, 69] },
  { name: "D(add9)", degree: "I", notes: [50, 57, 64, 66] },
  { name: "D(add9)", degree: "I", notes: [50, 57, 64, 66] },
];

/**
 * Figura de corcheas que lleva la segunda mitad del compás (beats 1 a 3,5). `tone` indexa las notas
 * del acorde y `oct` la octava que se le suma: el arpegio sube hasta la octava y vuelve al centro,
 * así el contorno hace de melodía implícita en vez de barrer sin fin.
 */
export const ARP_PATTERN = [
  { beat: 1.0, tone: 2, oct: 0 },
  { beat: 1.5, tone: 3, oct: 0 },
  { beat: 2.0, tone: 1, oct: 12 },
  { beat: 2.5, tone: 2, oct: 12 },
  { beat: 3.0, tone: 3, oct: 12 },
  { beat: 3.5, tone: 2, oct: 0 },
];

/**
 * Cierre del último compás. La nota final es la tercera del acorde (en D(add9) es F#, quinta de
 * Bm(add9)) en la octava alta y se toca tarde, a propósito, para que su cola cruce la costura del
 * loop y entre como quinta del acorde con el que vuelve a empezar.
 */
export const SEAM_PATTERN = [
  ...ARP_PATTERN.slice(0, 5),
  { beat: 3.5, tone: 3, oct: 12 },
];

/** Ataque del martillo: 8 ms de coseno alzado. Rápido, pero sin el clic de un impulso de 1 ms. */
export const ATTACK_SECONDS = 0.008;
/** Tope de una nota, de la pulsación al silencio: 1,5 s. Medio compás son 1,905 s. */
export const NOTE_SECONDS = 1.5;
/** Ninguna tecla se mantiene más de un pulso (0,952 s): el pedal es lo único que solapa notas. */
export const GATE_BEATS = 1;
/** Parciales por nota y techo de frecuencia: nada de agudos ásperos sobre la voz. */
export const MAX_PARTIALS = 8;
export const MAX_PARTIAL_HZ = 5000;

/** Apagado del pedal al final de la nota: 150 ms de coseno alzado hasta cero, sin escalón. */
const RELEASE_SECONDS = 0.15;
/** Caída extra del fieltro sobre los parciales altos: el fieltro come los agudos. */
const FELT_TILT = 5;
/** Separación entre las notas del acorde arpeado (roll de mano izquierda). */
const ROLL_STEP_SECONDS = 0.062;
/** Dos cuerdas por nota, apenas desafinadas: el batido lento es lo que suena a piano. */
const TWIN_DETUNE = 1.00035;
/** Ruido de martillo: 12 ms de golpe filtrado, muy bajo, solo para el ataque. */
const HAMMER_SECONDS = 0.012;
const HAMMER_LEVEL = 0.05;
const NOTE_LEVEL = 0.34;
/** Cola seca: la última nota termina de decaer dentro del buffer antes de envolverla. */
const DRY_TAIL = NOTE_SECONDS + 0.5;
const REVERB_TAIL = 3.5;
const REVERB_MIX = 0.42;

/**
 * Constante de decaimiento de la fundamental, en segundos. Las cuerdas graves duran más que las
 * agudas, como en un piano de verdad; el rango queda entre 0,28 s y 1,15 s.
 */
export function decayFor(freq) {
  const tau = 0.62 * (261.63 / Math.max(60, freq)) ** 0.42;
  return Math.min(1.15, Math.max(0.28, tau));
}

/**
 * Largo total de una nota, de la pulsación al silencio: la tecla (`gate`) más la cola del pedal
 * (tres constantes de decaimiento), con el techo de `NOTE_SECONDS`.
 */
export function noteLengthSeconds(midi, gate) {
  const ring = Math.max(0.3, 3 * decayFor(hz(midi)));
  return Math.min(NOTE_SECONDS, gate + ring);
}

/**
 * Parciales de una cuerda estirada: `k·f0·sqrt(1+B·k²)` (por eso el piano no es un acorde de senos),
 * amplitud que cae con `k` y un tilt extra de fieltro, y decaimiento que se acelera con `k`, así los
 * agudos se apagan antes que la fundamental y la nota se percibe como pulsada.
 */
export function partialPlan(freq, { count = MAX_PARTIALS } = {}) {
  // La rigidez pesa más en el registro grave: B = 0,0004 en Do4 y sube al bajar.
  const stiffness = 0.0004 * (261.63 / Math.max(60, freq)) ** 0.6;
  const tau0 = decayFor(freq);
  const out = [];
  for (let k = 1; k <= count; k++) {
    const ratio = k * Math.sqrt(1 + stiffness * k * k);
    const f = freq * ratio;
    if (f > MAX_PARTIAL_HZ) break;
    out.push({
      k,
      hz: f,
      ratio,
      amp: k ** -1.65 * Math.exp(-(k - 1) / FELT_TILT),
      tau: tau0 / (1 + 0.5 * (k - 1)),
    });
  }
  return out;
}

/**
 * Sobre de una nota de piano (en muestras): ataque de coseno alzado, decadencia exponencial y un
 * apagado de pedal al final que llega a cero. Nunca hay meseta: si el sobre sostiene, es un pad.
 */
export function noteEnvelope(pos, len, { attack = ATTACK_SECONDS, tau = 0.5 } = {}) {
  if (!(pos >= 0) || pos >= len) return 0;
  const a = Math.max(1, Math.min(Math.round(attack * SAMPLE_RATE), Math.floor(len / 4)));
  const r = Math.max(1, Math.min(Math.round(RELEASE_SECONDS * SAMPLE_RATE), Math.floor(len / 2)));
  let env;
  if (pos < a) env = 0.5 - 0.5 * Math.cos((Math.PI * pos) / a);
  else env = Math.exp(-((pos - a) / SAMPLE_RATE) / tau);
  const fromEnd = len - 1 - pos;
  if (fromEnd < r) env *= 0.5 - 0.5 * Math.cos((Math.PI * fromEnd) / r);
  return env;
}

/** PRNG determinista (mulberry32): la única fuente de azar, con semilla fija. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Acento por posición: el pulso del compás pesa más que la parte débil. La variación fina la pone
 * el jitter determinista de `noteSchedule`, para que ninguna nota quede idéntica a su vecina.
 */
function accentFor(beatInBar) {
  if (beatInBar === 0) return 1;
  if (Number.isInteger(beatInBar)) return 0.86;
  return 0.72;
}

/**
 * Las notas que suenan, en orden: `start` y `len` en muestras, `gate` en segundos. Es la partitura
 * del instrumento y lo que mira la prueba del tope de duración, no el render.
 */
export function noteSchedule({ bars = BARS } = {}) {
  const events = [];
  const rnd = mulberry32(NOISE_SEED);
  const add = (bar, beat, midi, gateBeats, voice, accent) => {
    const gate = gateBeats * BEAT_SECONDS;
    events.push({
      bar,
      beat,
      midi,
      voice,
      gate,
      start: bar * SAMPLES_PER_BAR + Math.round(beat * SAMPLES_PER_BEAT),
      len: Math.round(noteLengthSeconds(midi, gate) * SAMPLE_RATE),
      velocity: accent * (0.9 + 0.2 * rnd()),
      seed: events.length,
    });
  };

  for (let bar = 0; bar < bars; bar++) {
    const chord = CHORDS[bar % CHORDS.length];
    const tones = chord.notes;
    // Bajo: una sola nota en la cabeza del compás.
    add(bar, 0, tones[0], 1, "bass", 1);
    // Acorde arpeado: la mano entra nota por nota, como se arpega un acorde con pedal.
    const roll = tones.slice(1);
    roll.forEach((midi, k) => {
      const beat = (k * ROLL_STEP_SECONDS) / BEAT_SECONDS;
      add(bar, beat, midi, 0.9, "roll", 0.92 - k * 0.06);
    });
    // Corcheas: el arpegio que lleva la armonía y dibuja el contorno.
    const pattern = bar === bars - 1 ? SEAM_PATTERN : ARP_PATTERN;
    for (const step of pattern) {
      add(bar, step.beat, tones[step.tone] + step.oct, 0.5, "arp", accentFor(step.beat));
    }
  }
  return events;
}

/** Suma una sinusoide con sobre usando la recurrencia de dos muestras (sin `Math.sin` por muestra). */
function addPartial(buf, start, len, freq, amp, tau, phase) {
  const w = (2 * Math.PI * freq) / SAMPLE_RATE;
  const c2 = 2 * Math.cos(w);
  let y1 = Math.sin(phase);
  let y0 = Math.sin(phase - w);
  for (let k = 0; k < len; k++) {
    const idx = start + k;
    if (idx >= buf.length) break;
    const env = noteEnvelope(k, len, { tau });
    if (env > 0) buf[idx] += amp * env * y1;
    const y2 = c2 * y1 - y0;
    y0 = y1;
    y1 = y2;
  }
}

/** Una nota pulsada: martillo, parciales estirados, dos cuerdas y decaimiento por parcial. */
function addPianoNote(buf, { start, len, midi, velocity, seed }) {
  const plan = partialPlan(hz(midi));
  let norm = 0;
  for (const p of plan) norm += p.amp;
  const gain = (velocity * NOTE_LEVEL) / Math.max(norm, 1e-6);
  // Fase distinta por parcial: si todos entraran en fase, el ataque sería un chasquido.
  const base = (midi * 0.37) % 6.283;
  plan.forEach((p, i) => {
    const phase = (base + i * 1.7) % 6.283;
    addPartial(buf, start, len, p.hz, gain * p.amp, p.tau, phase);
    if (p.k <= 3) addPartial(buf, start, len, p.hz * TWIN_DETUNE, gain * p.amp * 0.6, p.tau, phase + 1.3);
  });

  // Martillo: 12 ms de ruido filtrado, muy bajo, para que el ataque tenga cuerpo y no solo senos.
  const rnd = mulberry32(NOISE_SEED * 31 + seed);
  const hammer = Math.round(HAMMER_SECONDS * SAMPLE_RATE);
  let lp = 0;
  for (let k = 0; k < hammer; k++) {
    const idx = start + k;
    if (idx >= buf.length) break;
    lp += 0.35 * (rnd() * 2 - 1 - lp);
    const env = noteEnvelope(k, hammer, { tau: 0.004 });
    buf[idx] += lp * env * HAMMER_LEVEL * velocity;
  }
}

/**
 * Envuelve la cola de un buffer al principio: la muestra `i + loopSamples` se suma a la `i`.
 * Es lo que hace que la cola de la reverb (y la de la última nota) siga sonando al empezar la
 * vuelta siguiente en vez de cortarse con un clic.
 */
export function foldTail(samples, loopSamples) {
  const out = Float32Array.from(samples.subarray(0, loopSamples));
  for (let i = loopSamples; i < samples.length; i++) out[i % loopSamples] += samples[i];
  return out;
}

/**
 * Reverb Schroeder/Freeverb en mono: cuatro combs con amortiguación (sin agudos ásperos) y dos
 * allpass. Devuelve `input.length + tailSamples` muestras para poder envolver la cola.
 */
export function reverbTail(input, tailSamples, { feedback = 0.85, damping = 0.34 } = {}) {
  const out = new Float32Array(input.length + tailSamples);
  const scale = SAMPLE_RATE / 44100;
  const combs = [1557, 1617, 1491, 1422].map((d) => Math.round(d * scale));
  const aps = [225, 556].map((d) => Math.round(d * scale));
  const combBufs = combs.map((d) => new Float32Array(d));
  const combIdx = combs.map(() => 0);
  const combLp = combs.map(() => 0);
  const apBufs = aps.map((d) => new Float32Array(d));
  const apIdx = aps.map(() => 0);
  const n = out.length;
  for (let i = 0; i < n; i++) {
    const x = i < input.length ? input[i] : 0;
    let sum = 0;
    for (let c = 0; c < combs.length; c++) {
      const buf = combBufs[c];
      const j = combIdx[c];
      const y = buf[j];
      combLp[c] = y * (1 - damping) + combLp[c] * damping;
      buf[j] = x * 0.25 + combLp[c] * feedback;
      combIdx[c] = (j + 1) % buf.length;
      sum += y;
    }
    let v = sum * 0.25;
    for (let a = 0; a < aps.length; a++) {
      const buf = apBufs[a];
      const j = apIdx[a];
      const bufOut = buf[j];
      buf[j] = v + bufOut * 0.5;
      apIdx[a] = (j + 1) % buf.length;
      v = bufOut - v;
    }
    out[i] = v;
  }
  return out;
}

/**
 * Filtro de un polo aplicado en anillo: dos pasadas para que el estado entre caliente y el loop
 * quede exactamente periódico. Filtrar una sola vez desde cero cambiaría justo la costura.
 */
function ringFilter(buf, fc, type = "lp", passes = 2) {
  const a = 1 - Math.exp((-2 * Math.PI * fc) / SAMPLE_RATE);
  let y = 0;
  for (let p = 0; p < passes; p++) {
    for (let i = 0; i < buf.length; i++) {
      y += a * (buf[i] - y);
      if (type === "lp") buf[i] = y;
      else buf[i] -= y;
    }
  }
  return buf;
}

/**
 * Renderiza el loop completo en flotantes (-1..1). Es puro salvo por los PRNG con semilla fija:
 * el mismo `bars` da siempre el mismo resultado.
 */
export function renderLoop({ bars = BARS } = {}) {
  const loopSamples = SAMPLES_PER_BAR * bars;
  const dry = new Float32Array(loopSamples + Math.round(DRY_TAIL * SAMPLE_RATE));
  for (const note of noteSchedule({ bars })) addPianoNote(dry, note);

  // La cola de la última nota se envuelve primero: así el filtro trabaja sobre un ciclo cerrado y
  // la costura queda continua de verdad, no por suerte.
  const body = foldTail(dry, loopSamples);
  ringFilter(body, 2400);
  ringFilter(body, 30, "hp");

  const wet = foldTail(reverbTail(body, Math.round(REVERB_TAIL * SAMPLE_RATE)), loopSamples);
  const out = new Float32Array(loopSamples);
  for (let i = 0; i < loopSamples; i++) {
    // Arco dinámico de un ciclo por loop: entra y sale bajo, sin saltos ni swell de golpe.
    const arch = 0.88 + 0.12 * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / loopSamples));
    out[i] = ((1 - REVERB_MIX) * body[i] + REVERB_MIX * wet[i]) * arch;
  }

  let peak = 0;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  const gain = peak > 0 ? PEAK_TARGET / peak : 0;
  for (let i = 0; i < out.length; i++) out[i] *= gain;
  return out;
}

/** WAV PCM 16 bits mono con encabezado RIFF. */
export function wavBytes(samples, { sampleRate = SAMPLE_RATE, channels = 1 } = {}) {
  const dataBytes = samples.length * 2 * channels;
  const bytes = Buffer.alloc(44 + dataBytes);
  bytes.write("RIFF", 0, "latin1");
  bytes.writeUInt32LE(36 + dataBytes, 4);
  bytes.write("WAVE", 8, "latin1");
  bytes.write("fmt ", 12, "latin1");
  bytes.writeUInt32LE(16, 16); // tamaño del bloque fmt
  bytes.writeUInt16LE(1, 20); // PCM
  bytes.writeUInt16LE(channels, 22);
  bytes.writeUInt32LE(sampleRate, 24);
  bytes.writeUInt32LE(sampleRate * 2 * channels, 28); // byte rate
  bytes.writeUInt16LE(2 * channels, 32); // block align
  bytes.writeUInt16LE(16, 34); // bits por muestra
  bytes.write("data", 36, "latin1");
  bytes.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    const int = Math.round(v * 32767);
    const at = 44 + i * 2 * channels;
    for (let c = 0; c < channels; c++) bytes.writeInt16LE(int, at + c * 2);
  }
  return bytes;
}

/** Pista completa en memoria, con sus números para reportar. */
export function buildTrack() {
  const samples = renderLoop();
  const bytes = wavBytes(samples);
  let peak = 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = Math.abs(samples[i]);
    if (v > peak) peak = v;
    sum += samples[i] * samples[i];
  }
  return {
    samples,
    bytes,
    peak,
    rms: Math.sqrt(sum / samples.length),
    seconds: samples.length / SAMPLE_RATE,
    sampleRate: SAMPLE_RATE,
    channels: 1,
  };
}

/**
 * Genera la pista y la escribe en `public/music/celestial.wav` (o en el `public/` que se indique).
 * Es idempotente: siempre deja los mismos bytes.
 */
export function writeTrack({ publicDir } = {}) {
  const dir = publicDir ?? path.resolve(import.meta.dirname, "..", "..", "public");
  const { bytes, peak, rms, seconds, sampleRate, channels } = buildTrack();
  const file = path.resolve(dir, `${TRACK_FILE}.wav`);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, bytes);
  return { file, bytes: bytes.length, peak, rms, seconds, sampleRate, channels };
}

// `node video/lib/music.mjs` genera la pista por defecto.
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const { file, seconds, sampleRate, channels } = writeTrack();
  console.log(`${file} — ${seconds.toFixed(2)} s, ${sampleRate} Hz, ${channels} canal`);
}
