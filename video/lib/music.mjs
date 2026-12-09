/**
 * Pista musical propia del proyecto: celestial, nostálgica y con esperanza (S12).
 *
 * Todo se sintetiza muestra por muestra en Node: no hay servicios de audio, ni claves, ni descargas.
 * El generador es determinista (sin azar salvo una semilla fija), así que dos corridas dan los
 * mismos bytes y el WAV puede regenerarse en cualquier momento.
 *
 * Idea musical:
 * - 63 BPM, 4/4, 8 compases (30,476 s exactos). A 44100 Hz el pulso son 42.000 muestras justas, así
 *   que el loop dura un número entero de muestras y la costura no cae a mitad de muestra.
 * - Re mayor: vi–IV–I–V(sus4) | vi–IV–I–I con vozturas add9 y sus4. El relativo menor abre con
 *   nostalgia, el IV sube, el I es casa y el V queda suspendido (sin la tercera) para que la vuelta
 *   al vi no se sienta triste sino abierta.
 * - Pad cálido como lecho, campanas suaves por encima, octava alta con trémolo, aire filtrado y una
 *   reverb larga. Sin batería: el pedal es la voz.
 * - El loop cierra sin clic: las capas continuas son periódicas y tanto la cola de las notas como la
 *   de la reverb se envuelven al inicio (`foldTail`), así que el último sample continúa en el primero.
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
/** Semilla del colchón de aire: fija, para que la pista sea reproducible byte por byte. */
export const NOISE_SEED = 12;

/** MIDI → Hz (La 4 = 69 = 440 Hz). */
export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/**
 * Progresión documentada. `notes` son notas MIDI del pad (nada por debajo de G2 = 98 Hz, para no
 * ensuciar la voz), `bells` son las campanas de ese compás y `degree` el grado en Re mayor.
 */
export const CHORDS = [
  { name: "Bm(add9)", degree: "vi", notes: [47, 54, 62, 73], bells: [78, 83] },
  { name: "G(add9)", degree: "IV", notes: [43, 50, 59, 69], bells: [74, 79] },
  { name: "D(add9)", degree: "I", notes: [50, 57, 64, 66], bells: [74, 78] },
  { name: "Asus4", degree: "V", notes: [45, 52, 57, 62], bells: [69, 76] },
  { name: "Bm(add9)", degree: "vi", notes: [47, 54, 62, 73], bells: [83, 78] },
  { name: "G(add9)", degree: "IV", notes: [43, 50, 59, 69], bells: [79, 74] },
  { name: "D(add9)", degree: "I", notes: [50, 57, 64, 66], bells: [78, 74] },
  { name: "D(add9)", degree: "I", notes: [50, 57, 64, 66], bells: [74, 78] },
];

/** Ritmo de las campanas, en pulsos dentro del compás. Alterna dos figuras para que respire. */
export const BELL_PATTERNS = [
  [0, 2.5],
  [1, 3.5],
];

/**
 * Cruce entre acordes: mientras el pad nuevo entra (`PAD_ATTACK`), el anterior se apaga
 * (`PAD_CROSSFADE`), así el cambio de armonía no deja un hueco ni un escalón.
 */
const PAD_CROSSFADE = 1.9; // s
const PAD_ATTACK = 1.1; // s
const PAD_LEVEL = 0.1;
const BELL_LEVEL = 0.1;
const SHIMMER_LEVEL = 0.04;
const AIR_LEVEL = 0.008;
/** La reverb se renderiza más allá del loop y esa cola se envuelve al inicio. */
const REVERB_TAIL = 4.0; // s
const DRY_TAIL = 3.0; // s
/** Los sobres trabajan en muestras, igual que el render (no en segundos). */
const PAD_ATTACK_SAMPLES = Math.round(PAD_ATTACK * SAMPLE_RATE);
const PAD_RELEASE_SAMPLES = Math.round(PAD_CROSSFADE * SAMPLE_RATE);

/**
 * Sobre del pad: coseno alzado en ataque y en caída, y sostenido en el medio. `pos`, `len`, `attack`
 * y `release` van en muestras.
 */
export function padEnvelope(
  pos,
  len,
  { attack = PAD_ATTACK_SAMPLES, release = PAD_RELEASE_SAMPLES } = {},
) {
  if (!(pos >= 0) || pos >= len) return 0;
  const a = Math.min(attack, len / 2);
  const r = Math.min(release, len - a);
  if (pos < a) return 0.5 - 0.5 * Math.cos((Math.PI * pos) / a);
  const fromEnd = len - 1 - pos;
  if (r > 0 && fromEnd < r) return 0.5 - 0.5 * Math.cos((Math.PI * fromEnd) / r);
  return 1;
}

/** Largo de una campana: el sobre se apaga a cero acá, así que se corta sin clic. */
export const BELL_LENGTH = 3.2; // s

/**
 * Sobre de la campana: entrada corta, caída exponencial larga y un cierre suave (coseno alzado) en
 * los últimos `fade` segundos, para que la nota termine en cero y no deje escalón.
 */
export function bellEnvelope(pos, { attack = 0.02, decay = 2.2, fade = 1.2 } = {}) {
  if (!(pos >= 0) || pos >= BELL_LENGTH) return 0;
  const base = pos < attack ? pos / attack : Math.exp(-(pos - attack) / decay);
  const fromEnd = BELL_LENGTH - pos;
  if (fromEnd < fade) return base * (0.5 - 0.5 * Math.cos((Math.PI * fromEnd) / fade));
  return base;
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
 * Envuelve la cola de un buffer al principio: la muestra `i + loopSamples` se suma a la `i`.
 * Es lo que hace que la cola de la reverb (y la de la última campana) siga sonando al empezar la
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
export function reverbTail(input, tailSamples, { feedback = 0.88, damping = 0.32 } = {}) {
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

/** Suma una sinusoide con dos armónicos suaves (pad cálido) con su sobre. */
function addPadVoice(buf, start, len, freq, amp, phase) {
  const inc = (2 * Math.PI * freq) / SAMPLE_RATE;
  for (let k = 0; k < len; k++) {
    const idx = start + k;
    if (idx >= buf.length) break;
    const env = padEnvelope(k, len);
    if (env === 0) continue;
    const ph = inc * k + phase;    const v = Math.sin(ph) + 0.22 * Math.sin(2 * ph) + 0.08 * Math.sin(3 * ph);
    buf[idx] += v * amp * env;
  }
}

/** Suma una campana: fundamental, parcial inarmónico y un brillo muy bajo. */
function addBell(buf, start, freq, amp, phase) {
  const len = Math.round(BELL_LENGTH * SAMPLE_RATE);
  const inc = (2 * Math.PI * freq) / SAMPLE_RATE;
  const inc2 = inc * 2.76;
  const inc3 = inc * 5.4;
  for (let k = 0; k < len; k++) {
    const idx = start + k;
    if (idx >= buf.length) break;
    const env = bellEnvelope(k / SAMPLE_RATE);
    if (env < 1e-5) break;
    const v =
      Math.sin(inc * k + phase) +
      0.2 * Math.sin(inc2 * k) * env +
      0.06 * Math.sin(inc3 * k) * env * env;
    buf[idx] += v * amp * env;
  }
}

/** Filtro de un polo (pasabajos si `fc` es baja, pasaaltos si `type` es "hp"). */
function onePole(buf, fc, type = "lp") {
  const a = 1 - Math.exp((-2 * Math.PI * fc) / SAMPLE_RATE);
  let y = 0;
  for (let i = 0; i < buf.length; i++) {
    y += a * (buf[i] - y);
    if (type === "lp") buf[i] = y;
    else buf[i] -= y;
  }
  return buf;
}

/**
 * Renderiza el loop completo en flotantes (-1..1). Es puro salvo por el PRNG con semilla fija:
 * el mismo `bars` da siempre el mismo resultado.
 */
export function renderLoop({ bars = BARS } = {}) {
  const loopSamples = SAMPLES_PER_BAR * bars;
  const dry = new Float32Array(loopSamples + Math.round(DRY_TAIL * SAMPLE_RATE));
  const barSeconds = SAMPLES_PER_BAR / SAMPLE_RATE;
  const padLen = Math.round((barSeconds + PAD_CROSSFADE) * SAMPLE_RATE);

  for (let bar = 0; bar < bars; bar++) {
    const chord = CHORDS[bar % CHORDS.length];
    const start = bar * SAMPLES_PER_BAR;
    // Pad: cada nota con dos osciladores apenas desafinados (coro lento, sin vibrato evidente).
    // El desvío es muy chico (0,4 ‰) para que el batido no se oiga como un pulso sobre la voz, y
    // la fase del segundo oscilador cambia por compás para que la respiración no sea idéntica.
    chord.notes.forEach((midi, k) => {
      const detune = k % 2 === 0 ? 1.0004 : 1 / 1.0004;
      const voice = PAD_LEVEL / chord.notes.length;
      addPadVoice(dry, start, padLen, hz(midi), voice, k * 1.7);
      addPadVoice(dry, start, padLen, hz(midi) * detune, voice * 0.5, (k * 2.3 + bar * 1.7) % 6.283);
    });
    // Shimmer: la nota más aguda, dos octavas arriba, muy bajo y con trémolo lento.
    const top = chord.notes[chord.notes.length - 1];
    addShimmer(dry, start, padLen, hz(top + 24), SHIMMER_LEVEL, loopSamples, bar * 3);
    // Campanas: dos por compás, fuera del pulso para que no suene a metrónomo.
    const pattern = BELL_PATTERNS[bar % BELL_PATTERNS.length];
    pattern.forEach((beat, k) => {
      const at = start + Math.round(beat * SAMPLES_PER_BEAT);
      addBell(dry, at, hz(chord.bells[k]), BELL_LEVEL, k * 0.9);
    });
  }

  // Aire: ruido filtrado y periódico (se repite cada `loopSamples`, así la costura no chasquea).
  const rnd = mulberry32(NOISE_SEED);
  const air = new Float32Array(loopSamples);
  for (let i = 0; i < loopSamples; i++) air[i] = (rnd() * 2 - 1) * AIR_LEVEL;
  onePole(air, 2400);
  onePole(air, 260, "hp");
  for (let i = 0; i < dry.length; i++) {
    const n = i % loopSamples;
    const swell = 0.55 + 0.45 * (0.5 - 0.5 * Math.cos((2 * Math.PI * n) / loopSamples));
    dry[i] += air[n] * swell;
  }

  // Suavizado: sin agudos ásperos y sin continua. El pasaaltos va antes de envolver la cola, nunca
  // después: filtrar el loop ya cerrado dejaría el estado del filtro iniciado en cero y abriría un
  // escalón justo en la costura.
  onePole(dry, 2400);
  onePole(dry, 2400);
  onePole(dry, 28, "hp");
  const body = foldTail(dry, loopSamples);

  const wet = foldTail(reverbTail(body, Math.round(REVERB_TAIL * SAMPLE_RATE)), loopSamples);
  const out = new Float32Array(loopSamples);
  for (let i = 0; i < loopSamples; i++) {
    // Arco dinámico de un ciclo por loop: entra y sale bajo, sin saltos ni swell de golpe.
    const arch = 0.9 + 0.1 * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / loopSamples));
    out[i] = (0.78 * body[i] + 0.55 * wet[i]) * arch;
  }

  let peak = 0;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  const gain = peak > 0 ? PEAK_TARGET / peak : 0;
  for (let i = 0; i < out.length; i++) out[i] *= gain;
  return out;
}

/** Shimmer de octava alta con trémolo de ciclos enteros por loop (periódico, sin costura). */
function addShimmer(buf, start, len, freq, amp, loopSamples, phase) {
  const inc = (2 * Math.PI * freq) / SAMPLE_RATE;
  for (let k = 0; k < len; k++) {
    const idx = start + k;
    if (idx >= buf.length) break;
    const env = padEnvelope(k, len);
    if (env === 0) continue;
    const n = idx % loopSamples;
    const trem = 0.55 + 0.45 * Math.sin((2 * Math.PI * 2 * n) / loopSamples + phase);
    buf[idx] += Math.sin(inc * k + phase) * amp * env * trem;
  }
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
