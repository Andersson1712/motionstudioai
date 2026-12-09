import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ARP_PATTERN,
  ATTACK_SECONDS,
  BARS,
  BEATS_PER_BAR,
  BPM,
  CHORDS,
  DEFAULT_MUSIC,
  GATE_BEATS,
  LOOP_SAMPLES,
  LOOP_SECONDS,
  NOTE_SECONDS,
  PEAK_TARGET,
  SAMPLES_PER_BAR,
  SAMPLES_PER_BEAT,
  SAMPLE_RATE,
  TRACK_FILE,
  buildTrack,
  foldTail,
  hz,
  noteEnvelope,
  noteSchedule,
  partialPlan,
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
const spanRms = (samples, from, to) => {
  let sum = 0;
  for (let i = from; i < to; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / (to - from));
};
const BEAT_SECONDS = 60 / BPM;
const BAR_SECONDS = (SAMPLES_PER_BAR / SAMPLE_RATE);

/** Biquad pasaaltos (RBJ, orden 2): dos pasadas dan la banda alta sin la fuga de un polo. */
function highpassBiquad(samples, fc, q = 0.707) {
  const w = (2 * Math.PI * fc) / SAMPLE_RATE;
  const cw = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  const b0 = (1 + cw) / 2;
  const b1 = -(1 + cw);
  const b2 = (1 + cw) / 2;
  const a0 = 1 + alpha;
  const a1 = -2 * cw;
  const a2 = 1 - alpha;
  const out = new Float64Array(samples.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i];
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

/** Niveles RMS cada `hop` muestras: sirve para ver ataques y para detectar un lecho plano. */
function hopLevelsDb(samples, hop) {
  const out = [];
  for (let i = 0; i + hop <= samples.length; i += hop) {
    out.push(dB(spanRms(samples, i, i + hop) + 1e-9));
  }
  return out;
}

// La pista se renderiza una sola vez para todos los tests que la miran por dentro.
let cached = null;
const track = () => (cached ??= buildTrack());

test("el plan armónico es la progresión documentada (vi–IV–I–V(sus4) en Re mayor)", () => {
  // S12: nostálgica pero con esperanza. El relativo menor abre, el IV sube, el I es casa y el V
  // queda suspendido (sin la tercera que pediría resolver), así que la vuelta al vi no suena triste.
  assert.equal(CHORDS.length, BARS);
  assert.deepEqual(
    CHORDS.map((c) => c.name),
    ["Bm(add9)", "G(add9)", "D(add9)", "Asus4", "Bm(add9)", "G(add9)", "D(add9)", "D(add9)"],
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

test("el timbre de piano: ataque corto, parciales inarmónicos y agudos que mueren antes", () => {
  // S14: el instrumento es un piano de fieltro. La inarmonicidad de la cuerda estirada es lo que
  // separa un piano de un acorde de senos, y que los agudos decaigan antes es lo que lo hace
  // percusivo en vez de sostenido.
  const plan = partialPlan(hz(62)); // D4
  assert.ok(plan.length >= 5, "un piano tiene varios parciales, no un seno con dos adornos");
  assert.equal(plan[0].k, 1);

  for (let i = 1; i < plan.length; i++) {
    const p = plan[i];
    assert.ok(p.ratio > p.k, `el parcial ${p.k} no está estirado por encima de ${p.k}·f0`);
    assert.ok(p.amp < plan[i - 1].amp, `el parcial ${p.k} no decae en amplitud`);
    assert.ok(p.tau < plan[i - 1].tau, `el parcial ${p.k} no muere antes que el anterior`);
  }
  assert.ok(plan[1].ratio > 2 && plan[1].ratio < 2.02, "la desviación es chica, como en un piano");
  assert.ok(plan.every((p) => p.hz < 5000), "ningún parcial en la zona áspera");

  // El registro grave es más rígido: el mismo modelo desafina más la cuerda grave que la aguda.
  const low = partialPlan(hz(43));
  const high = partialPlan(hz(81));
  assert.ok(low[1].ratio > high[1].ratio, "la cuerda grave se estira más que la aguda");
  assert.ok(low[0].tau > high[0].tau, "la nota grave dura más que la aguda");

  // Ataque rápido: 5–15 ms, ni un golpe de 1 ms (clic) ni la entrada lenta de un pad de 1,1 s.
  assert.ok(ATTACK_SECONDS >= 0.005 && ATTACK_SECONDS <= 0.015);
});

test("el sobre de la nota decae de forma monótona y se apaga en cero, sin meseta", () => {
  const tau = 0.5;
  const len = Math.round(1.2 * SAMPLE_RATE);
  const env = (pos) => noteEnvelope(pos, len, { tau });

  assert.equal(env(-1), 0);
  assert.equal(env(len), 0);
  assert.ok(env(0) === 0, "la nota entra desde cero");

  // Ataque: llega al 90 % del pico en menos de 15 ms.
  const attack = Math.round(ATTACK_SECONDS * SAMPLE_RATE);
  let reached = null;
  for (let i = 0; i <= attack; i++) if (env(i) >= 0.9) { reached = i; break; }
  assert.ok(reached !== null, "el ataque no llega al 90 % en los primeros 15 ms");
  assert.ok(reached / SAMPLE_RATE < 0.015, `el ataque tarda ${(reached / SAMPLE_RATE).toFixed(3)} s`);

  // Después del pico no hay ni un rebote ni un tramo plano (eso sería un pad): cada 10 ms la nota
  // tiene que haber bajado de verdad, medido en proporción, porque un sostenido baja 0 %.
  let prev = env(attack);
  for (let i = attack + 1; i < len; i++) {
    const v = env(i);
    assert.ok(v >= 0 && v <= 1, `sobre fuera de rango en ${i}`);
    assert.ok(v <= prev + 1e-12, `el sobre sube de nuevo en ${i}`);
    prev = v;
  }
  const hop = Math.round(0.01 * SAMPLE_RATE);
  for (let i = attack; i + hop < len; i += hop) {
    const a = env(i);
    if (a < 1e-3) continue; // ya está en silencio: ahí no importa la pendiente
    const b = env(i + hop);
    assert.ok(b < a, `el sobre se queda plano en ${i} a ${a.toFixed(4)}: eso es un sostenido`);
    assert.ok(a / b > 1.002, `en ${i} el sobre cae ${((1 - b / a) * 100).toFixed(3)} % en 10 ms`);
  }
  assert.ok(env(attack + hop) < 0.995, "la nota se queda en el pico: no decae");

  // A mitad de la nota ya bajó fuerte, y al final está en silencio: no queda una cola cortada.
  assert.ok(env(Math.round(len * 0.5)) < 0.5, "a mitad de nota todavía debería estar cayendo");
  assert.ok(env(len - 1) < 0.001, "el final de la nota no llega a cero");
  // Suavidad: ni un salto audible en toda la nota.
  let jump = 0;
  prev = 0;
  for (let i = 0; i < len; i += 7) {
    const v = env(i);
    jump = Math.max(jump, Math.abs(v - prev));
    prev = v;
  }
  assert.ok(jump < 0.06, `el sobre salta ${jump.toFixed(3)}: eso se oye como clic`);
});

test("ninguna nota se sostiene: tope de duración y de compás", () => {
  // S14 / L30: «notas muy largas». El techo es una nota de 1,5 s y NINGUNA se mantiene más de un
  // pulso (0,952 s); medio compás son 1,905 s, así que ni la nota más larga se acerca a un acorde
  // sostenido.
  assert.ok(NOTE_SECONDS <= 1.5, `el techo declarado es ${NOTE_SECONDS} s`);
  assert.ok(NOTE_SECONDS < BAR_SECONDS / 2, "una nota no puede llegar a medio compás");
  assert.equal(GATE_BEATS, 1, "el pedal no mantiene una tecla más de un pulso");

  const events = noteSchedule();
  assert.ok(events.length >= BARS * 8, `solo ${events.length} notas: esto sigue siendo un pad`);

  for (const ev of events) {
    const len = ev.len / SAMPLE_RATE;
    assert.ok(len <= NOTE_SECONDS + 1e-9, `nota ${ev.midi} de ${len.toFixed(3)} s pasa el techo`);
    assert.ok(ev.gate <= NOTE_SECONDS, `la tecla ${ev.midi} se mantiene ${ev.gate.toFixed(3)} s`);
    assert.ok(len < BAR_SECONDS, "ninguna nota dura un compás entero");
    assert.ok(len > ev.gate, "el pedal tiene que dejar sonar la nota más allá de la tecla");
    assert.ok(ev.len > 0);
  }

  // Ningún compás es un acorde sostenido: cada uno lleva varias pulsaciones separadas.
  for (let bar = 0; bar < BARS; bar++) {
    const inBar = events.filter((e) => e.bar === bar);
    assert.ok(inBar.length >= 8, `el compás ${bar} tiene solo ${inBar.length} notas`);
    const onsets = new Set(inBar.map((e) => e.start - bar * SAMPLES_PER_BAR));
    assert.ok(onsets.size >= 8, `el compás ${bar} tiene ${onsets.size} ataques distintos`);
  }
});

test("la armonía la llevan arpegios y acordes arpeados, no un pad", () => {
  // El color de S12 sigue: todos los tonos del arpegio son del acorde de su compás.
  for (let bar = 0; bar < BARS; bar++) {
    const chord = CHORDS[bar % CHORDS.length];
    const tones = new Set(chord.notes.map((n) => n % 12));
    const inBar = noteSchedule().filter((e) => e.bar === bar && e.voice === "arp");
    assert.equal(inBar.length, ARP_PATTERN.length);
    for (const ev of inBar) {
      assert.ok(tones.has(ev.midi % 12), `${chord.name}: el arpegio toca ${ev.midi}, ajeno al acorde`);
    }
  }

  // Acorde arpeado: las notas del roll entran una tras otra, no todas juntas.
  const roll = noteSchedule().filter((e) => e.bar === 0 && e.voice === "roll");
  assert.ok(roll.length >= 3, "el compás abre con un acorde arpeado");
  for (let i = 1; i < roll.length; i++) {
    const gapSamples = roll[i].start - roll[i - 1].start;
    assert.ok(gapSamples > SAMPLE_RATE * 0.04, "las notas del roll caen casi simultáneas");
    assert.ok(roll[i].midi > roll[i - 1].midi, "el roll sube, como una mano que arpega");
  }

  // El bajo entra solo, en la cabeza del compás, y ninguna nota queda fuera del acorde.
  const bass = noteSchedule().filter((e) => e.voice === "bass");
  assert.equal(bass.length, BARS, "una nota de bajo por compás");
  for (const ev of bass) {
    assert.equal(ev.start, ev.bar * SAMPLES_PER_BAR);
    assert.ok(CHORDS[ev.bar % CHORDS.length].notes.includes(ev.midi));
  }
});

test("velocidad por nota: el mismo material no sale todas las veces al mismo volumen", () => {
  const events = noteSchedule();
  const velocities = events.map((e) => e.velocity);
  assert.ok(Math.max(...velocities) - Math.min(...velocities) > 0.1, "todas las notas suenan igual");
  for (const v of velocities) assert.ok(v > 0.5 && v <= 1.15, `velocidad fuera de rango: ${v}`);
  // El pulso fuerte del compás pega más que la parte débil.
  const down = events.filter((e) => e.beat === 0);
  const off = events.filter((e) => !Number.isInteger(e.beat));
  assert.ok(
    Math.min(...down.map((e) => e.velocity)) > Math.min(...off.map((e) => e.velocity)),
    "el ataque del compás no está acentuado",
  );
  // Determinista: la misma consulta da la misma dinámica.
  assert.deepEqual(noteSchedule(), events);
});

test("el loop cierra la pregunta musical: la última nota suena dentro del primer compás", () => {
  // S14/T25: con notas cortas la costura deja de ser solo un problema de muestra continua y pasa a
  // ser musical. La última nota del compás 8 (D(add9)) es F#, quinta de Bm(add9): se toca al final
  // del compás y su cola cruza la costura, así entra como quinta del acorde nuevo en vez de cortarse.
  const events = noteSchedule();
  const last = events.reduce((a, b) => (b.start > a.start ? b : a));
  const tail = last.start + last.len;
  assert.ok(tail > LOOP_SAMPLES, "la última nota no llega a sonar dentro de la vuelta siguiente");

  const lastChord = CHORDS[(BARS - 1) % CHORDS.length];
  const firstChord = CHORDS[0];
  const pcs = (notes) => notes.map((n) => n % 12);
  assert.ok(pcs(lastChord.notes).includes(last.midi % 12), "la nota de cierre es ajena al último acorde");
  assert.ok(
    pcs(firstChord.notes).includes(last.midi % 12),
    "la nota que cruza la costura choca con el primer acorde",
  );
  assert.equal(last.voice, "arp", "el cierre tiene que ser una nota del arpegio, no una cola de reverb");

  // Y suena de verdad al principio: el primer tramo del loop no es un hueco, es la cola de esa nota
  // más el acorde nuevo.
  const { samples } = track();
  const head = spanRms(samples, 0, Math.round(0.05 * SAMPLE_RATE));
  const body = spanRms(samples, SAMPLE_RATE * 10, SAMPLE_RATE * 10 + Math.round(0.05 * SAMPLE_RATE));
  assert.ok(head > body * 0.3, "la cabeza del loop es un hueco");
  // Nada de bulto en la costura: el pulso del loop tiene que pegar como cualquier otro compás, no
  // más. Se mide el escalón de nivel de 80 ms antes a 80 ms después en las siete fronteras internas
  // y en la costura; si la costura pegara más que un compás normal, sería un bulto artificial.
  const w = Math.round(0.08 * SAMPLE_RATE);
  const stepAt = (at) => dB(spanRms(samples, at, at + w)) - dB(spanRms(samples, at - w, at));
  const interior = [];
  for (let bar = 1; bar < BARS; bar++) interior.push(stepAt(bar * SAMPLES_PER_BAR));
  const seamStep = dB(spanRms(samples, 0, w)) - dB(spanRms(samples, LOOP_SAMPLES - w, LOOP_SAMPLES));
  const loudestBar = Math.max(...interior);
  assert.ok(
    seamStep <= loudestBar + 3,
    `la costura pega ${seamStep.toFixed(1)} dB y un compás interno pega ${loudestBar.toFixed(1)} dB`,
  );
  assert.ok(seamStep < 18, `la costura pega ${seamStep.toFixed(1)} dB: eso se oye como un golpe`);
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

test("sin agudos ásperos: los armónicos viven lejos de la zona que pelea con la voz", () => {
  const { samples } = track();
  // Banda alta = dos biquads pasaaltos de 4 kHz (24 dB/oct): mide lo que de verdad está sobre
  // 4 kHz, sin la fuga de un filtro de un polo que contaría la zona de 2–4 kHz.
  const hi = highpassBiquad(highpassBiquad(samples, 4000), 4000);
  const ratioDb = dB(rms(Array.from(hi)) / rms(Array.from(samples)));
  assert.ok(ratioDb < -30, `energía sobre 4 kHz a ${ratioDb.toFixed(1)} dB: demasiado brillante`);
});

test("no es un pad: el nivel vuelve a atacar en cada compás en vez de quedarse plano", () => {
  const { samples } = track();
  const hop = Math.round(0.025 * SAMPLE_RATE);
  const levels = hopLevelsDb(samples, hop);

  // Ataques: subas de nivel de más de 3 dB entre tramos consecutivos. Un pad sostenido no tiene.
  let onsets = 0;
  for (let i = 1; i < levels.length; i++) if (levels[i] - levels[i - 1] > 3) onsets += 1;
  const perBar = onsets / BARS;
  assert.ok(perBar >= 4, `solo ${perBar.toFixed(1)} ataques por compás: esto todavía es un colchón`);

  // Y cada compás tiene caída real dentro suyo: el pico del compás está muy por encima del mínimo.
  const hopsPerBar = Math.round(BAR_SECONDS / 0.025);
  for (let bar = 0; bar < BARS; bar++) {
    const slice = levels.slice(bar * hopsPerBar, (bar + 1) * hopsPerBar);
    const swing = Math.max(...slice) - Math.min(...slice);
    assert.ok(swing > 6, `el compás ${bar} se mueve solo ${swing.toFixed(1)} dB: suena sostenido`);
  }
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
  const around = Math.max(
    Math.abs(samples[1] - samples[0]),
    Math.abs(samples[n - 1] - samples[n - 2]),
  );
  assert.ok(
    seam <= around * 3 + 1e-4,
    `la costura (${seam.toFixed(5)}) no sigue la pendiente local (${around.toFixed(5)})`,
  );
  // El final del loop tampoco se apaga antes de tiempo: la nota de cierre sigue sonando.
  const tail = spanRms(samples, n - Math.round(0.1 * SAMPLE_RATE), n);
  const whole = dB(rms(samples));
  assert.ok(
    dB(tail) > whole - 12,
    `los últimos 100 ms (${dB(tail).toFixed(1)} dB) están ${(whole - dB(tail)).toFixed(1)} dB bajo la media`,
  );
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
