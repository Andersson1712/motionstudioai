/** Voz con ElevenLabs: audio + alineación exacta por carácter convertida a palabras. */
import { resolveVoice } from "./env.mjs";

/** Agrupa la alineación por carácter en palabras con tiempos en milisegundos. */
function toWords(chars, starts, ends) {
  const words = [];
  let cur = "";
  let s = 0;
  let e = 0;
  chars.forEach((c, i) => {
    if (/\s/.test(c)) {
      if (cur)
        words.push({ text: cur, startMs: Math.round(s * 1000), endMs: Math.round(e * 1000) });
      cur = "";
      return;
    }
    if (!cur) s = starts[i] ?? 0;
    cur += c;
    e = ends[i] ?? s;
  });
  if (cur) words.push({ text: cur, startMs: Math.round(s * 1000), endMs: Math.round(e * 1000) });
  // Convención Whisper: cada palabra posterior empieza con espacio, que es lo que espera el
  // componente de subtítulos del kit para saber dónde cortar.
  return words.map((w, i) => ({
    ...w,
    text: i === 0 ? w.text : ` ${w.text}`,
    timestampMs: w.startMs,
    confidence: 1,
  }));
}

async function request(apiKey, voiceId, modelId, text, attempt) {
  const body = { text, model_id: attempt === 0 ? modelId : "eleven_multilingual_v2" };
  if (attempt === 0 && modelId === "eleven_v3") {
    body.language_code = "es";
    body.voice_settings = { stability: 0.5, similarity_boost: 0.75 };
  }
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "content-type": "application/json", "xi-api-key": apiKey },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

/**
 * Devuelve { audio: Buffer, captions, durationSec }.
 * `durationSec` viene del último tiempo de la alineación: no hace falta ffprobe.
 */
export async function synthesize(script) {
  const { apiKey, voiceId, modelId } = resolveVoice();
  let data;
  try {
    data = await request(apiKey, voiceId, modelId, script, 0);
  } catch (err) {
    console.warn(`Eleven v3 falló (${err.message}); reintento con multilingual_v2`);
    data = await request(apiKey, voiceId, modelId, script, 1);
  }
  const al = data.alignment ?? data.normalized_alignment;
  if (!al?.characters) throw new Error("ElevenLabs no devolvió alineación por carácter.");
  const captions = toWords(
    al.characters,
    al.character_start_times_seconds,
    al.character_end_times_seconds,
  );
  const last = captions[captions.length - 1];
  return {
    audio: Buffer.from(data.audio_base64, "base64"),
    captions,
    durationSec: last ? last.endMs / 1000 : 0,
  };
}
