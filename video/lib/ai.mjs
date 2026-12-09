/** Cliente mínimo OpenAI-compatible para guion y plan de escenas. */
import { randomUUID } from "node:crypto";
import { resolveProvider } from "./env.mjs";

/** OpenCode Go exige una sesión por request para poder rutear la solicitud. */
const SESSION = process.env.VIDEO_OPENCODE_SESSION ?? `video-cli-${randomUUID()}`;

async function post(body) {
  const { provider, baseUrl, model, apiKey } = resolveProvider();
  const headers = { "content-type": "application/json", authorization: `Bearer ${apiKey}` };
  if (provider === "opencode-go") {
    headers["x-opencode-session"] = SESSION;
    headers["user-agent"] = "motionstudio-video-cli/1.0";
    // Sin esto el modelo gasta todo el presupuesto en razonamiento y devuelve contenido vacío.
    body.reasoning_effort = "low";
  }
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({ model, ...body }),
  });
  if (!res.ok) throw new Error(`IA ${res.status}: ${(await res.text()).slice(0, 400)}`);
  const json = await res.json();
  const choice = json?.choices?.[0];
  const text = choice?.message?.content ?? "";
  if (!text.trim()) {
    const trimmed = choice?.finish_reason === "length";
    const err = new Error(
      trimmed
        ? `La IA cortó la respuesta por límite de tokens (${body.max_tokens}). Sube el límite.`
        : "La IA respondió vacío.",
    );
    err.empty = true;
    throw err;
  }
  return text;
}

export async function chat(messages, { temperature = 0.7, maxTokens = 2048 } = {}) {
  let budget = maxTokens;
  for (let attempt = 0; ; attempt++) {
    try {
      return await post({ messages, temperature, max_tokens: budget });
    } catch (err) {
      if (!err.empty || attempt >= 2 || budget >= 12000) throw err;
      budget *= 2;
      console.warn(`Respuesta vacía; reintento con max_tokens=${budget}.`);
    }
  }
}

/** Extrae el primer objeto JSON del texto, tolerando vallas de código, prosa y comas finales. */
export function parseJson(text) {
  const clean = text
    .replace(/^\s*```(?:json)?/i, "")
    .replace(/```\s*$/, "")
    .trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error(`Respuesta sin JSON: ${text.slice(0, 200)}`);
  const body = clean.slice(start, end + 1);
  try {
    return JSON.parse(body);
  } catch {
    // Los modelos dejan comas antes de } y ]: se limpian y se reintenta una vez.
    const fixed = body.replace(/,(\s*[}\]])/g, "$1");
    try {
      return JSON.parse(fixed);
    } catch (err) {
      throw new Error(`JSON inválido: ${err.message}. Fragmento: ${body.slice(0, 300)}`);
    }
  }
}

export async function chatJson(messages, opts) {
  const text = await chat(messages, opts);
  return parseJson(text);
}
